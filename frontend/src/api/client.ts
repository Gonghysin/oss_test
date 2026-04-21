import type { PaginationResponse } from "../types";

const API_BASE = import.meta.env.VITE_API_BASE || "/api";

async function fetchApi<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    credentials: "include",
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || res.statusText);
  }
  return res.json() as Promise<T>;
}

export async function submitForm(data: FormData): Promise<unknown> {
  return fetchApi("/submissions", {
    method: "POST",
    body: data,
  });
}

export async function loginAdmin(
  username: string,
  password: string
): Promise<{ success: boolean }> {
  return fetchApi("/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
}

export async function logoutAdmin(): Promise<{ success: boolean }> {
  return fetchApi("/admin/logout", { method: "POST" });
}

export async function getAdminMe(): Promise<unknown> {
  return fetchApi("/admin/me");
}

export async function listSubmissions(params: Record<string, string>): Promise<PaginationResponse> {
  const query = new URLSearchParams(params).toString();
  return fetchApi(`/admin/submissions?${query}`);
}

export async function getDownloadUrl(id: string): Promise<{ download_url: string }> {
  return fetchApi(`/admin/submissions/${id}/download`);
}

export async function deleteSubmission(id: string): Promise<{ success: boolean }> {
  return fetchApi(`/admin/submissions/${id}`, { method: "DELETE" });
}
