import { adminApi } from "@/lib/admin-api"

export interface SmartOLTConfigState {
  configured: boolean
  subdomain?: string
  api_key_hint?: string
  is_active?: boolean
  last_verified_at?: string | null
  last_error?: string
}
export interface OnuCounts { total: number; online: number; offline: number; los: number; power_fail: number; other: number }
export interface SmartOLTOlt {
  id: string; name: string; hardware: string; ip: string; subscription_expired: boolean
  uptime: string; env_temp: string; voltage: number | null; power_state: string | null; onus: OnuCounts
}
export interface SmartOLTOverview { olts: SmartOLTOlt[]; totals: OnuCounts; stale: boolean }
export interface SmartOLTOnu {
  external_id: string; sn: string; name: string; olt_id: string; olt_name: string
  board: string; port: string; onu: string; onu_type: string; zone_name: string; odb_name: string
  address: string; status: string; signal: string; signal_1310: string; signal_1490: string
  distance: string; administrative_status: string; mode: string; ip_address: string; authorization_date: string
}
export interface SmartOLTOnuPage {
  count: number; page: number; page_size: number; total_pages: number
  counts: OnuCounts; stale: boolean; results: SmartOLTOnu[]
}
export interface UnconfiguredOnu { sn: string; olt_id: string; olt_name: string; board: string; port: string; pon_type: string; onu_type: string }
export interface SmartOLTReference {
  onu_types: Array<{ id: string; name: string; pon_type: string; capability: string }>
  zones: Array<{ id: string; name: string }>
  speed_profiles: Array<{ id: string; name: string; speed: string; direction: string; type: string }>
}

const qs = (o: Record<string, string | number | undefined | null>) => {
  const p = new URLSearchParams()
  Object.entries(o).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") p.set(k, String(v)) })
  const s = p.toString()
  return s ? `?${s}` : ""
}
const post = (body: unknown) => ({ method: "POST", body: JSON.stringify(body ?? {}) })
const R = adminApi.rawRequest.bind(adminApi)
const enc = encodeURIComponent

export const smartolt = {
  getConfig: () => R<SmartOLTConfigState>("/network/smartolt/config/"),
  saveConfig: (subdomain: string, api_key: string) =>
    R<SmartOLTConfigState>("/network/smartolt/config/", post({ subdomain, api_key })),
  removeConfig: () => R<void>("/network/smartolt/config/", { method: "DELETE" }),
  getOverview: (refresh = false) => R<SmartOLTOverview>(`/network/smartolt/overview/${qs({ refresh: refresh ? 1 : undefined })}`),
  getOutages: () => R<{ total_pons: number }>("/network/smartolt/outages/"),
  getPonPorts: (oltId: string) => R<{ results: Record<string, any>[] }>(`/network/smartolt/olts/${enc(oltId)}/pon-ports/`),
  getOnus: (p: { page?: number; page_size?: number; q?: string; status?: string; olt_id?: string; refresh?: boolean }) =>
    R<SmartOLTOnuPage>(`/network/smartolt/onus/${qs({ ...p, refresh: p.refresh ? 1 : undefined })}`),
  getUnconfigured: () => R<{ results: UnconfiguredOnu[] }>("/network/smartolt/onus/unconfigured/"),
  getReference: () => R<SmartOLTReference>("/network/smartolt/reference/"),
  getOnuDetail: (id: string) => R<{ onu: SmartOLTOnu | null; live: Record<string, any> }>(`/network/smartolt/onus/${enc(id)}/`),
  onuAction: (id: string, action: "reboot" | "enable" | "disable" | "delete" | "resync") =>
    R<{ ok: boolean; message: string }>(`/network/smartolt/onus/${enc(id)}/${action}/`, post({})),
  setSpeedProfile: (id: string, upload_speed_profile: string, download_speed_profile: string) =>
    R<{ ok: boolean; message: string }>(`/network/smartolt/onus/${enc(id)}/speed-profile/`, post({ upload_speed_profile, download_speed_profile })),
  authorize: (payload: Record<string, string>) =>
    R<{ ok: boolean }>("/network/smartolt/onus/authorize/", post(payload)),
}