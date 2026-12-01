export function parseAllowedOrigins(): string[] {
  const raw = Deno.env.get('ALLOWED_ORIGINS') ?? '';
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
}

export function buildCorsHeaders(origin: string, allowMethods: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': allowMethods,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey, x-client-info',
  };
}

export function validateCorsOrigin(
  req: Request,
  allowMethods: string
): { ok: true; origin: string; headers: Record<string, string> } | { ok: false } {
  const origin = (req.headers.get('origin') ?? '').trim().replace(/\/+$/, '');
  const allowed = parseAllowedOrigins();

  if (!origin || !allowed.includes(origin)) {
    return { ok: false };
  }

  return {
    ok: true,
    origin,
    headers: buildCorsHeaders(origin, allowMethods),
  };
}

export function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}
