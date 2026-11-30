"use client"

import React, { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { AlertTriangle, ChevronRight, Clock, RefreshCw, Server, Settings, Thermometer, Wifi } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { usePagePermissions } from "@/hooks/use-page-permissions"
import { SmartOLTConnectCard } from "@/components/smartolt/connect-card"
import { smartolt, type SmartOLTConfigState, type SmartOLTOverview } from "@/lib/smartolt-api"

export default function OLTPage() {
  const perms = usePagePermissions("/admin/olt")
  const [config, setConfig] = useState<SmartOLTConfigState | null>(null)
  const [overview, setOverview] = useState<SmartOLTOverview | null>(null)
  const [outagePons, setOutagePons] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  const load = useCallback(async (refresh = false) => {
    try {
      setError(null)
      const cfg = await smartolt.getConfig()
      setConfig(cfg)
      if (cfg.configured) {
        const [ov, out] = await Promise.allSettled([smartolt.getOverview(refresh), smartolt.getOutages()])
        if (ov.status === "fulfilled") setOverview(ov.value)
        else setError((ov.reason as Error)?.message || "Could not load OLTs")
        if (out.status === "fulfilled") setOutagePons(out.value.total_pons || 0)
      }
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const refresh = async () => { setRefreshing(true); await load(true); setRefreshing(false) }

  if (loading) {
    return <div className="flex h-96 items-center justify-center"><RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" /></div>
  }

  if (!config?.configured) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">OLT Management</h1>
          <p className="text-muted-foreground">Powered by SmartOLT. Connect your account to manage OLTs and ONUs from here.</p>
        </div>
        <SmartOLTConnectCard config={config} canEdit={perms.canEdit} onChanged={() => load()} />
      </div>
    )
  }

  const t = overview?.totals
  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">OLT Management</h1>
          <p className="text-muted-foreground">Live view of your OLTs via SmartOLT ({config.subdomain}.smartolt.com)</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowSettings((s) => !s)}>
            <Settings className="mr-2 h-4 w-4" />Connection
          </Button>
          <Button variant="outline" onClick={refresh} disabled={refreshing}>
            <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />Refresh
          </Button>
          <Button asChild><Link href="/admin/onu">Manage ONUs</Link></Button>
        </div>
      </div>

      {showSettings && <SmartOLTConnectCard config={config} canEdit={perms.canEdit} onChanged={() => load()} />}

      {error && <Card className="border-destructive/40"><CardContent className="pt-6 text-sm text-destructive">{error}</CardContent></Card>}
      {overview?.stale && (
        <Card className="border-warning/40"><CardContent className="pt-6 text-sm">SmartOLT is rate-limiting or unreachable — showing last known ONU data.</CardContent></Card>
      )}
      {outagePons > 0 && (
        <Card className="border-destructive/40">
          <CardContent className="flex items-center gap-2 pt-6 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4" />{outagePons} PON port{outagePons > 1 ? "s" : ""} currently in outage
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">OLTs</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{overview?.olts.length ?? 0}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">ONUs</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{t?.total ?? 0}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Online</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-success">{t?.online ?? 0}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">LOS / Power fail</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-destructive">{(t?.los ?? 0) + (t?.power_fail ?? 0)}</div></CardContent></Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {overview?.olts.map((olt) => (
          <Link key={olt.id} href={`/admin/olt/${olt.id}`}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base"><Server className="h-4 w-4" />{olt.name}</CardTitle>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
                <CardDescription>{olt.hardware} · {olt.ip}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {olt.subscription_expired && <Badge variant="destructive">SmartOLT subscription expired</Badge>}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                  {olt.uptime && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{olt.uptime}</span>}
                  {olt.env_temp && <span className="flex items-center gap-1"><Thermometer className="h-3 w-3" />{olt.env_temp}</span>}
                  {olt.power_state && olt.power_state !== "normal" && (
                    <Badge variant="destructive" className="capitalize">{olt.power_state.replace("_", " ")}</Badge>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1"><Wifi className="h-3 w-3 text-success" /><b className="text-success">{olt.onus.online}</b>/{olt.onus.total} online</span>
                  {olt.onus.los + olt.onus.power_fail > 0 && (
                    <span className="text-destructive">{olt.onus.los + olt.onus.power_fail} fault</span>
                  )}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
        {overview && overview.olts.length === 0 && (
          <p className="text-sm text-muted-foreground">No OLTs found in your SmartOLT account.</p>
        )}
      </div>
    </div>
  )
}