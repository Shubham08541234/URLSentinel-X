import type { ScanFeatures } from '@/lib/db/schema'

export type Classification = 'legitimate' | 'phishing' | 'suspicious'
export type Prediction = { classification: Classification; riskScore: number; confidence: number | null; predictionProvider: 'mock' }
export interface PredictionProvider { analyzeURL(url: string, features: ScanFeatures): Promise<Prediction> }

/** Deterministic simulation only. Replace this adapter with a secured Python API client when the model is ready. */
export class MockPredictionProvider implements PredictionProvider {
  async analyzeURL(url: string, features: ScanFeatures): Promise<Prediction> {
    const normalized = url.toLowerCase()
    const explicitThreatFixture = /(phish|credential|verify-account|secure-login|gift-card|wallet-connect)/.test(normalized)
    const riskScore = Math.min(98, Math.max(4, (explicitThreatFixture ? 82 : 8) + (features.containsIPAddress ? 18 : 0) + (features.hasSuspiciousPatterns ? 14 : 0) + (features.usesHttps ? 0 : 10) + Math.min(features.subdomainCount * 4, 16) + (features.urlLength > 100 ? 12 : 0)))
    return { classification: riskScore >= 65 ? 'phishing' : riskScore >= 30 ? 'suspicious' : 'legitimate', riskScore, confidence: null, predictionProvider: 'mock' }
  }
}
export const predictionProvider: PredictionProvider = new MockPredictionProvider()
