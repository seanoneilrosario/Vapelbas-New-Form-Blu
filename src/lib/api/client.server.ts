/**
 * Server-only HTTP client for the customer's own backend API.
 *
 * Nothing in here ever reaches the browser: every caller is a server
 * function handler. Configure with env vars:
 *   BACKEND_API_URL   - base URL of your backend (e.g. https://api.example.com)
 *   BACKEND_API_KEY   - optional bearer token sent on every request
 */

export class BackendError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "BackendError";
  }
}

export function backendConfigured(): boolean {
  return Boolean(process.env["BACKEND_API_URL"]);
}

export async function backendFetch<T>(
  path: string,
  init?: { method?: string; body?: unknown; timeoutMs?: number },
): Promise<T> {
  const baseUrl = process.env["BACKEND_API_URL"];
  if (!baseUrl) throw new BackendError("BACKEND_API_URL is not configured");

  const apiKey = process.env["BACKEND_API_KEY"];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), init?.timeoutMs ?? 15000);

  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
      method: init?.method ?? "GET",
      headers: {
        "content-type": "application/json",
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
      ...(init?.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      signal: controller.signal,
    });

    if (!res.ok) {
      // Log detail server-side; callers surface a friendly message only.
      const detail = await res.text().catch(() => "");
      console.error(`[backend] ${init?.method ?? "GET"} ${path} -> ${res.status} ${detail}`);
      throw new BackendError(`Backend request failed`, res.status);
    }

    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof BackendError) throw err;
    console.error(`[backend] ${path} request error`, err);
    throw new BackendError("Backend unavailable");
  } finally {
    clearTimeout(timer);
  }
}
