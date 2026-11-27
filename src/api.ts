/**
 * Jedina veza sajta ka Springu. scripts/prebaci-izgled.sh ovaj fajl nikad ne prepisuje.
 * Ekrani iz AI Studija i dalje crtaju probne oglase dok se pozivi ne prebace ovde.
 */
const API_ROOT = "/api/v1";

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_ROOT}${path}`, {
    headers: { Accept: "application/json" },
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error(`Zahtev ${path} nije uspeo (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function getAds(params: Record<string, string> = {}) {
  const query = new URLSearchParams(params).toString();
  return getJson<unknown>(`/ads${query ? `?${query}` : ""}`);
}

export function getAd(id: string) {
  return getJson<unknown>(`/ads/${encodeURIComponent(id)}`);
}
