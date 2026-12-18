import type { ApiEnvelope, QueryParams } from "./types";

const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined) ??
  "http://localhost:8000/api/v1";

const TOKEN_KEY = "chb_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler = () => {
  window.location.href = "/login";
};

export function setUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorized = handler;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

function buildUrl(path: string, params?: QueryParams): string {
  const url = new URL(`${API_URL}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: QueryParams;
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiEnvelope<T>> {
  const { body, params, headers, ...rest } = options;
  const token = getToken();

  const res = await fetch(buildUrl(path, params), {
    ...rest,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(localStorage.getItem("chb_branch_id")
        ? { "X-Branch-Id": localStorage.getItem("chb_branch_id") as string }
        : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401) {
    setToken(null);
    onUnauthorized();
    throw new ApiError(401, "Session expirée, veuillez vous reconnecter.");
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await res.json()) as ApiEnvelope<T>;
  } catch {
    // réponse non-JSON (ex. 502 HTML)
  }

  if (!res.ok) {
    const message =
      payload?.message ??
      (res.status === 404
        ? "Ressource introuvable."
        : `Erreur serveur (${res.status}).`);
    throw new ApiError(res.status, message, payload?.errors ?? undefined);
  }

  if (!payload) {
    throw new ApiError(res.status, "Réponse invalide du serveur.");
  }

  return payload;
}

export function apiGet<T>(path: string, params?: QueryParams) {
  return apiFetch<T>(path, { method: "GET", params });
}

export function apiPost<T>(path: string, body?: unknown) {
  return apiFetch<T>(path, { method: "POST", body });
}

export function apiPut<T>(path: string, body?: unknown) {
  return apiFetch<T>(path, { method: "PUT", body });
}

export function apiPatch<T>(path: string, body?: unknown) {
  return apiFetch<T>(path, { method: "PATCH", body });
}

export function apiDelete<T>(path: string) {
  return apiFetch<T>(path, { method: "DELETE" });
}

export function apiDownloadCsv(path: string, params?: QueryParams): Promise<void> {
  const token = getToken();
  return fetch(buildUrl(path, params), {
    headers: {
      Accept: "text/csv",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  }).then(async (res) => {
    if (res.status === 401) {
      setToken(null);
      onUnauthorized();
      throw new ApiError(401, "Session expirée.");
    }
    if (!res.ok) throw new ApiError(res.status, "Échec de l'export.");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${path.split("/").pop() ?? "export"}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });
}
