import { NextRequest, NextResponse } from "next/server";
import * as ort from "onnxruntime-node";
import fs from "node:fs";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_LENGTH = 128;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";
const THRESHOLD = Number(process.env.PHISHING_THRESHOLD || "0.5");

const MODEL_DIR =
  process.env.PHISHING_MODEL_DIR ||
  path.join(process.cwd(), "public", "models", "phishing-onnx");
const MODEL_PATH = path.join(MODEL_DIR, "model.onnx");
const TOKENIZER_PATH = path.join(MODEL_DIR, "tokenizer.json");

interface WordPieceTokenizer {
  vocab: Map<string, number>;
  clsId: number;
  sepId: number;
  padId: number;
  unkId: number;
}

let sessionPromise: Promise<ort.InferenceSession> | null = null;
let tokenizerCache: WordPieceTokenizer | null = null;

function getSession(): Promise<ort.InferenceSession> {
  if (!sessionPromise) {
    sessionPromise = ort.InferenceSession.create(MODEL_PATH, {
      executionProviders: ["cpu"],
    });
  }
  return sessionPromise;
}

function getTokenizer(): WordPieceTokenizer {
  if (tokenizerCache) return tokenizerCache;

  const raw = JSON.parse(fs.readFileSync(TOKENIZER_PATH, "utf-8"));
  const vocabObj: Record<string, number> = raw?.model?.vocab || {};
  const vocab = new Map<string, number>(Object.entries(vocabObj));

  const unkToken =
    typeof raw?.model?.unk_token === "string" ? raw.model.unk_token : "[UNK]";
  const clsId = vocab.get("[CLS]") ?? 101;
  const sepId = vocab.get("[SEP]") ?? 102;
  const padId = vocab.get("[PAD]") ?? 0;
  const unkId = vocab.get(unkToken) ?? 100;

  tokenizerCache = { vocab, clsId, sepId, padId, unkId };
  return tokenizerCache;
}

export function normalizeUrlForModel(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/[\x00-\x1f\x7f]/g, "");
  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    decoded = trimmed;
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(decoded);
  const candidate = hasScheme ? decoded : `http://${decoded}`;

  try {
    const parsed = new URL(candidate);
    const scheme = parsed.protocol.replace(":", "").toLowerCase();
    const host = parsed.hostname.toLowerCase().replace(/\.+$/, "");
    const portPart = parsed.port ? `:${parsed.port}` : "";
    const pathname = parsed.pathname || "/";
    const search = parsed.search || "";
    const hash = parsed.hash || "";

    if (!hasScheme) {
      return `${host}${portPart}${pathname}${search}${hash}`;
    }
    return `${scheme}://${host}${portPart}${pathname}${search}${hash}`;
  } catch {
    return decoded.toLowerCase();
  }
}

function wordPieceEncode(text: string, tok: WordPieceTokenizer): {
  inputIds: BigInt64Array;
  attentionMask: BigInt64Array;
} {
  // Lowercase to match MiniLM uncased and split on whitespace / punctuation runs
  const lower = text.toLowerCase();
  const pieces: number[] = [tok.clsId];
  const maxBodyTokens = MAX_LENGTH - 2;

  // Match word/alphanumeric runs or single punctuation/symbol characters
  const rawTokens = lower.match(/[a-z0-9]+|[^\s]/g) || [];

  for (const word of rawTokens) {
    if (pieces.length - 1 >= maxBodyTokens) break;

    if (tok.vocab.has(word)) {
      pieces.push(tok.vocab.get(word)!);
      continue;
    }

    // Greedy longest-match subword splitting
    let start = 0;
    let isUnknown = false;
    const subIds: number[] = [];

    while (start < word.length) {
      let end = word.length;
      let matchedId: number | null = null;

      while (start < end) {
        const substr = word.slice(start, end);
        const candidateTok = start === 0 ? substr : `##${substr}`;
        if (tok.vocab.has(candidateTok)) {
          matchedId = tok.vocab.get(candidateTok)!;
          break;
        }
        end -= 1;
      }

      if (matchedId === null) {
        isUnknown = true;
        break;
      }

      subIds.push(matchedId);
      start = end;
    }

    if (isUnknown) {
      pieces.push(tok.unkId);
    } else {
      for (const id of subIds) {
        if (pieces.length - 1 >= maxBodyTokens) break;
        pieces.push(id);
      }
    }
  }

  pieces.push(tok.sepId);

  const inputIds = new BigInt64Array(MAX_LENGTH);
  const attentionMask = new BigInt64Array(MAX_LENGTH);

  for (let i = 0; i < MAX_LENGTH; i++) {
    if (i < pieces.length) {
      inputIds[i] = BigInt(pieces[i]);
      attentionMask[i] = BigInt(1);
    } else {
      inputIds[i] = BigInt(tok.padId);
      attentionMask[i] = BigInt(0);
    }
  }

  return { inputIds, attentionMask };
}

function softmaxPhishingProb(logits: Float32Array | number[]): number {
  const l0 = Number(logits[0]);
  const l1 = Number(logits[1]);
  const maxLogit = Math.max(l0, l1);
  const e0 = Math.exp(l0 - maxLogit);
  const e1 = Math.exp(l1 - maxLogit);
  return e1 / (e0 + e1);
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";

    if (!rawUrl || rawUrl.length > 2048) {
      return NextResponse.json(
        { error: "Provide a valid 'url' string up to 2048 characters." },
        { status: 400, headers: corsHeaders() }
      );
    }

    const normalizedUrl = normalizeUrlForModel(rawUrl);
    const session = await getSession();
    const tokenizer = getTokenizer();
    const { inputIds, attentionMask } = wordPieceEncode(normalizedUrl, tokenizer);

    const dims = [1, MAX_LENGTH];
    const feeds: Record<string, ort.Tensor> = {
      input_ids: new ort.Tensor("int64", inputIds, dims),
      attention_mask: new ort.Tensor("int64", attentionMask, dims),
    };

    // Include token_type_ids if the ONNX graph declares it as an input
    if (session.inputNames.includes("token_type_ids")) {
      feeds.token_type_ids = new ort.Tensor(
        "int64",
        new BigInt64Array(MAX_LENGTH),
        dims
      );
    }

    const outputMap = await session.run(feeds);
    const firstOutputName = session.outputNames.includes("logits")
      ? "logits"
      : session.outputNames[0];
    const logitsData = outputMap[firstOutputName].data as Float32Array;

    const phishingProbability = softmaxPhishingProb(logitsData);
    const isPhishing = phishingProbability >= THRESHOLD;
    const riskLevel =
      phishingProbability >= 0.8
        ? "high"
        : phishingProbability >= THRESHOLD
        ? "medium"
        : "low";

    return NextResponse.json(
      {
        url: rawUrl,
        normalizedUrl,
        isPhishing,
        phishingProbability: Number(phishingProbability.toFixed(6)),
        threshold: THRESHOLD,
        riskLevel,
        modelVariant: process.env.MODEL_VARIANT || "MiniLM_AdvDomain",
      },
      { status: 200, headers: corsHeaders() }
    );
  } catch (err) {
    console.error("Phishing check error:", err);
    return NextResponse.json(
      { error: "Failed to evaluate URL." },
      { status: 500, headers: corsHeaders() }
    );
  }
}