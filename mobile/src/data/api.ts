// Cliente de la API con renovación de sesión.
import { secrets } from './secrets';

/** Dirección del servidor. Vacía: la app funciona solo en local. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

type Session = { accessToken: string; refreshToken: string; expiresAt: number };
type Tokens = { accessToken: string; refreshToken: string; expiresInSeconds: number };

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function send<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 20_000);
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1${path}`, {
      method,
      signal: abort.signal,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'offline', 'No se pudo conectar con el servidor.');
  } finally {
    clearTimeout(timer);
  }
  const text = await response.text();
  const parsed = text ? safeJson(text) : null;
  if (!response.ok) {
    const problem = (parsed ?? {}) as { code?: string; detail?: string };
    const fallback = response.status === 400 ? 'Revisa los datos enviados.' : `El servidor respondió ${response.status}.`;
    throw new ApiError(response.status, problem.code ?? 'error', problem.code && problem.detail ? problem.detail : fallback);
  }
  return parsed as T;
}

const safeJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

async function readSession(): Promise<Session | null> {
  const raw = await secrets.read();
  return raw ? (JSON.parse(raw) as Session) : null;
}

async function store(tokens: Tokens): Promise<Session> {
  const session = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: Date.now() + tokens.expiresInSeconds * 1000,
  };
  await secrets.write(JSON.stringify(session));
  return session;
}

let refreshing: Promise<Session> | null = null;

/** Una sola renovación a la vez, también entre pestañas: reutilizar un token cierra la sesión. */
function renew(): Promise<Session> {
  const work = async () => {
    const current = await readSession();
    if (!current) throw new ApiError(401, 'signed_out', 'Inicia sesión.');
    if (current.expiresAt > Date.now() + 30_000) return current;
    try {
      return await store(await send<Tokens>('POST', '/auth/refresh', { refreshToken: current.refreshToken }));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) await secrets.clear();
      throw e;
    }
  };
  const locks = (globalThis.navigator as unknown as { locks?: { request<T>(name: string, task: () => Promise<T>): Promise<T> } })?.locks;
  refreshing ??= (locks ? locks.request('trazada-session', work) : work()).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export const hasSession = async () => (await readSession()) !== null;

/** Llamada autenticada. */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  let session = await readSession();
  if (!session) throw new ApiError(401, 'signed_out', 'Inicia sesión.');
  if (session.expiresAt <= Date.now() + 30_000) session = await renew();
  return send<T>(method, path, body, session.accessToken);
}

export const publicApi = <T = null>(path: string, body: unknown) => send<T>('POST', path, body);

export async function signIn(email: string, password: string): Promise<void> {
  await store(await send<Tokens>('POST', '/auth/login', { email, password }));
}

/** Cierra la sesión en este dispositivo; sin red, el token caduca solo. */
export async function signOut(): Promise<void> {
  const session = await readSession();
  await secrets.clear();
  if (session) await publicApi('/auth/logout', { refreshToken: session.refreshToken }).catch(() => {});
}
