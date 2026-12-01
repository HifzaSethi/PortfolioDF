import { hashIdentifier } from './crypto.ts';
import { getCallerClient, getServiceClient } from './supabaseClient.ts';

export type AdminAuthResult =
  | { ok: true; userId: string; email: string; token: string }
  | { ok: false; status: 401 | 403 | 500; error: string };

export function extractBearerToken(req: Request): string {
  const header = req.headers.get('authorization') ?? '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

export async function verifyAdminRequest(req: Request): Promise<AdminAuthResult> {
  const token = extractBearerToken(req);
  if (!token) {
    return { ok: false, status: 401, error: 'Authentication token is required.' };
  }

  let callerClient;
  try {
    callerClient = getCallerClient(token);
  } catch (err) {
    return {
      ok: false,
      status: 500,
      error: err instanceof Error ? err.message : 'Server auth configuration error.',
    };
  }

  try {
    const { data: userData, error: userError } = await callerClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return { ok: false, status: 401, error: 'Invalid or expired session token.' };
    }

    const { data: isAdminData, error: rpcError } = await callerClient.rpc('is_admin');
    if (rpcError || isAdminData !== true) {
      return { ok: false, status: 403, error: 'Administrator privileges are required.' };
    }

    return {
      ok: true,
      userId: userData.user.id,
      email: userData.user.email ?? userData.user.id,
      token,
    };
  } catch {
    return { ok: false, status: 401, error: 'Unable to verify administrator session.' };
  }
}

export async function isOptionalAdminRequest(req: Request): Promise<boolean> {
  const token = extractBearerToken(req);
  if (!token) return false;
  const result = await verifyAdminRequest(req);
  return result.ok;
}

export async function checkAdminActionRateLimit(
  userId: string,
  action: string,
  maxPerMinute = 10
): Promise<boolean> {
  try {
    const service = getServiceClient();
    const bucketKey = await hashIdentifier(`admin:${userId}:${action}`);
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();

    const { count, error } = await service
      .from('chat_rate_events')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', bucketKey)
      .gte('created_at', oneMinuteAgo);

    if (error) return true;
    if ((count ?? 0) >= maxPerMinute) return false;

    await service.from('chat_rate_events').insert({ ip_hash: bucketKey });
    return true;
  } catch {
    return true;
  }
}
