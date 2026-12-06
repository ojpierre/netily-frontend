import { adminApi } from "@/lib/admin-api"

export async function retentionRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  return adminApi.rawRequest<T>(`/retention/${path.replace(/^\/+/, "")}`, init)
}
