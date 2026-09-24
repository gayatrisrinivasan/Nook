// Tiny client-side fetch wrapper for our own API.
//   const { tags } = await api<{ tags: Tag[] }>("/api/tags");
//   await api("/api/tags", { method: "POST", json: { name, kind } });
// Throws an Error with the API's error message on non-2xx.
export async function api<T = unknown>(
  url: string,
  init: Omit<RequestInit, "body"> & { json?: unknown } = {}
): Promise<T> {
  const { json, ...rest } = init;
  const res = await fetch(url, {
    ...rest,
    headers: json !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}
