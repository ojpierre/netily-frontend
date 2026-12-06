import { getApiBaseUrl } from "@/lib/subdomain"

const base = () => (process.env.NEXT_PUBLIC_API_URL || getApiBaseUrl()).replace(/\/+$/, "")

export async function retentionRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null
  const response = await fetch(`${base()}/retention/${path.replace(/^\/+/, "")}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.detail || `Retention request failed (${response.status})`)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}
