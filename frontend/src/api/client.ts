const TOKEN_KEY = 'fines_token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(status: number, message: string, data: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

interface RequestOpts {
  method?: string;
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
}

async function request<T>(url: string, opts: RequestOpts = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.formData) {
    body = opts.formData;
  } else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }

  const res = await fetch(url, {
    method: opts.method ?? (body ? 'POST' : 'GET'),
    headers,
    body,
    signal: opts.signal,
  });

  const ct = res.headers.get('content-type') ?? '';
  const isJson = ct.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : await res.text();

  if (!res.ok) {
    const message =
      (isJson && data && typeof data === 'object' && 'error' in data && (data as any).error) ||
      `HTTP ${res.status}`;
    throw new ApiError(res.status, String(message), data);
  }
  return data as T;
}

export const api = {
  get: <T,>(url: string, opts?: RequestOpts) => request<T>(url, { ...opts, method: 'GET' }),
  post: <T,>(url: string, body?: unknown, opts?: RequestOpts) =>
    request<T>(url, { ...opts, method: 'POST', body }),
  patch: <T,>(url: string, body?: unknown, opts?: RequestOpts) =>
    request<T>(url, { ...opts, method: 'PATCH', body }),
  del: <T,>(url: string, opts?: RequestOpts) => request<T>(url, { ...opts, method: 'DELETE' }),
  upload: <T,>(url: string, formData: FormData, opts?: RequestOpts) =>
    request<T>(url, { ...opts, method: 'POST', formData }),
};

export function downloadAuthed(url: string, filename: string): Promise<void> {
  const token = getToken();
  return fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    .then(async (r) => {
      if (!r.ok) throw new ApiError(r.status, `HTTP ${r.status}`, null);
      const blob = await r.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(href);
    });
}
