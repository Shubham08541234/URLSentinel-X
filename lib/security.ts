export function hasTrustedOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  const configuredOrigins = [
    new URL(request.url).origin,
    process.env.BETTER_AUTH_URL,
    process.env.V0_RUNTIME_URL,
    process.env.V0_DEV_APP_URL,
    process.env.V0_BUILD_URL,
    process.env.V0_SANDBOX_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined,
  ]
  const normalized = new Set(configuredOrigins.flatMap((value) => {
    if (!value) return []
    try { return [new URL(value).origin] } catch { return [] }
  }))
  try { return normalized.has(new URL(origin).origin) } catch { return false }
}
