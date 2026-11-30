"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { MoreVertical, Power, RefreshCw, RotateCcw, Search, Trash2, Eye, Play, Gauge } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { usePagePermissions } from "@/hooks/use-page-permissions"
import {
  smartolt, type OnuCounts, type SmartOLTOlt, type SmartOLTOnu, type SmartOLTReference, type UnconfiguredOnu,
} from "@/lib/smartolt-api"

const statusKey = (s: string) => (s || "unknown").toLowerCase().replace(/\s+/g, "_")

function StatusBadge({ status }: { status: string }) {
  const k = statusKey(status)
  const variant = k === "online" ? "default" : k === "offline" ? "secondary" : k === "los" || k === "power_fail" ? "destructive" : "outline"
  return <Badge variant={variant} className="capitalize">{(status || "Unknown").replace(/_/g, " ")}</Badge>
}

function signalClass(signal: string) {
  const s = (signal || "").toLowerCase()
  if (s.includes("good")) return "text-success"
  if (s.includes("warn")) return "text-warning"
  if (s.includes("crit")) return "text-destructive"
  return "text-muted-foreground"
}

type PendingAction = { onu: SmartOLTOnu; action: "reboot" | "delete" | "enable" | "disable" } | null

export default function ONUManagementPage() {
  const perms = usePagePermissions("/admin/onu")
  const [tab, setTab] = useState<"registered" | "unconfigured">("registered")
  const [rows, setRows] = useState<SmartOLTOnu[]>([])
  const [counts, setCounts] = useState<OnuCounts | null>(null)
  const [olts, setOlts] = useState<SmartOLTOlt[]>([])
  const [unconf, setUnconf] = useState<UnconfiguredOnu[]>([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [q, setQ] = useState("")
  const [dq, setDq] = useState("")
  const [statusF, setStatusF] = useState("all")
  const [oltF, setOltF] = useState("all")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stale, setStale] = useState(false)
  const [pending, setPending] = useState<PendingAction>(null)
  const [acting, setActing] = useState(false)
  const [detail, setDetail] = useState<{ onu: SmartOLTOnu | null; live: Record<string, any> } | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [authFor, setAuthFor] = useState<UnconfiguredOnu | null>(null)
  const [speedFor, setSpeedFor] = useState<SmartOLTOnu | null>(null)
  const reqId = useRef(0)

  // initial ?olt= filter (read from URL without useSearchParams to avoid Suspense build errors)
  useEffect(() => {
    const o = new URLSearchParams(window.location.search).get("olt")
    if (o) setOltF(o)
  }, [])

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => { setDq(q); setPage(1) }, 300)
    return () => clearTimeout(t)
  }, [q])

  const loadRegistered = useCallback(async (refresh = false) => {
    const id = ++reqId.current
    try {
      setError(null)
      const r = await smartolt.getOnus({
        page, page_size: 25, q: dq,
        status: statusF === "all" ? undefined : statusF,
        olt_id: oltF === "all" ? undefined : oltF,
        refresh,
      })
      if (id !== reqId.current) return
      setRows(r.results); setCounts(r.counts); setPages(r.total_pages); setTotal(r.count); setStale(r.stale)
    } catch (e: any) {
      if (id === reqId.current) setError(e.message)
    } finally {
      if (id === reqId.current) setLoading(false)
    }
  }, [page, dq, statusF, oltF])

  const loadUnconf = useCallback(async () => {
    try { setUnconf((await smartolt.getUnconfigured()).results) }
    catch (e: any) { setError(e.message) }
  }, [])

  useEffect(() => { if (tab === "registered") loadRegistered() }, [tab, loadRegistered])
  useEffect(() => { if (tab === "unconfigured") loadUnconf() }, [tab, loadUnconf])
  useEffect(() => { smartolt.getOverview().then((o) => setOlts(o.olts)).catch(() => {}) }, [])

  const refresh = async () => {
    setRefreshing(true)
    await (tab === "registered" ? loadRegistered(true) : loadUnconf())
    setRefreshing(false)
  }

  const runAction = async () => {
    if (!pending) return
    setActing(true)
    try {
      const r = await smartolt.onuAction(pending.onu.external_id, pending.action)
      toast.success(typeof r.message === "string" ? r.message : `ONU ${pending.action} sent`)
      setPending(null)
      await loadRegistered()
    } catch (e: any) {
      toast.error(e.message || "Action failed")
    } finally { setActing(false) }
  }

  const openDetail = async (onu: SmartOLTOnu) => {
    setDetail({ onu, live: {} }); setDetailOpen(true)
    try { setDetail(await smartolt.getOnuDetail(onu.external_id)) }
    catch (e: any) { toast.error(e.message || "Could not load live status") }
  }

  const faults = (counts?.los ?? 0) + (counts?.power_fail ?? 0)

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">ONU Management</h1>
          <p className="text-muted-foreground">Authorize, monitor and control customer ONUs via SmartOLT</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild><Link href="/admin/tr069">TR-069 devices</Link></Button>
          <Button variant="outline" onClick={refresh} disabled={refreshing}>
            <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-destructive/40">
          <CardContent className="flex items-center justify-between pt-6 text-sm text-destructive">
            <span>{error}</span>
            {/not connected|api key/i.test(error) && <Button size="sm" asChild><Link href="/admin/olt">Connect SmartOLT</Link></Button>}
          </CardContent>
        </Card>
      )}
      {stale && <Card className="border-warning/40"><CardContent className="pt-6 text-sm">SmartOLT is rate-limiting or unreachable — showing last known data.</CardContent></Card>}

      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Total", counts?.total ?? 0, ""], ["Online", counts?.online ?? 0, "text-success"],
          ["Offline", counts?.offline ?? 0, ""], ["LOS / Power fail", faults, "text-destructive"],
        ].map(([label, val, cls]) => (
          <Card key={label as string}><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{label}</CardTitle></CardHeader>
            <CardContent><div className={`text-2xl font-bold ${cls}`}>{val}</div></CardContent></Card>
        ))}
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
        <TabsList>
          <TabsTrigger value="registered">Registered ONUs</TabsTrigger>
          <TabsTrigger value="unconfigured">
            Unconfigured {unconf.length > 0 && <Badge variant="destructive" className="ml-2">{unconf.length}</Badge>}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "registered" ? (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-col gap-3 md:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder="Search serial, name, address, IP, OLT…" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <Select value={statusF} onValueChange={(v) => { setStatusF(v); setPage(1) }}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All status</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                  <SelectItem value="los">LOS</SelectItem>
                  <SelectItem value="power_fail">Power fail</SelectItem>
                </SelectContent>
              </Select>
              <Select value={oltF} onValueChange={(v) => { setOltF(v); setPage(1) }}>
                <SelectTrigger className="w-[200px]"><SelectValue placeholder="OLT" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All OLTs</SelectItem>
                  {olts.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ONU</TableHead><TableHead>OLT / PON</TableHead><TableHead>Location</TableHead>
                  <TableHead>Status</TableHead><TableHead>Signal</TableHead><TableHead>Distance</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && <TableRow><TableCell colSpan={7} className="py-8 text-center"><RefreshCw className="mx-auto h-5 w-5 animate-spin" /></TableCell></TableRow>}
                {!loading && rows.map((o) => (
                  <TableRow key={o.external_id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{o.name || o.sn}</span>
                        <span className="font-mono text-xs text-muted-foreground">{o.sn} · {o.onu_type}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col text-sm">
                        <span>{o.olt_name}</span>
                        <span className="text-xs text-muted-foreground">{o.board}/{o.port}/{o.onu}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{o.zone_name}{o.address ? <div className="text-xs text-muted-foreground">{o.address}</div> : null}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <StatusBadge status={o.status} />
                        {o.administrative_status.toLowerCase() === "disabled" && <Badge variant="outline">Disabled</Badge>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className={`text-sm font-medium ${signalClass(o.signal)}`}>{o.signal_1310 ? `${o.signal_1310} dBm` : "—"}</div>
                      <div className="text-xs text-muted-foreground">{o.signal}</div>
                    </TableCell>
                    <TableCell className="text-sm">{o.distance ? `${o.distance} m` : "—"}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openDetail(o)}><Eye className="mr-2 h-4 w-4" />Live status</DropdownMenuItem>
                          {perms.canEdit && (
                            <>
                              <DropdownMenuItem onClick={() => setPending({ onu: o, action: "reboot" })}><RotateCcw className="mr-2 h-4 w-4" />Reboot</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setSpeedFor(o)}><Gauge className="mr-2 h-4 w-4" />Change speed</DropdownMenuItem>
                              {o.administrative_status.toLowerCase() === "disabled"
                                ? <DropdownMenuItem onClick={() => setPending({ onu: o, action: "enable" })}><Power className="mr-2 h-4 w-4" />Enable</DropdownMenuItem>
                                : <DropdownMenuItem onClick={() => setPending({ onu: o, action: "disable" })}><Power className="mr-2 h-4 w-4" />Disable (suspend)</DropdownMenuItem>}
                            </>
                          )}
                          {perms.canDelete && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive" onClick={() => setPending({ onu: o, action: "delete" })}>
                                <Trash2 className="mr-2 h-4 w-4" />Delete ONU
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && rows.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No ONUs match your filters</TableCell></TableRow>
                )}
              </TableBody>
            </Table>

            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{total} ONUs</span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                <span>Page {page} / {pages}</span>
                <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Serial</TableHead><TableHead>OLT</TableHead><TableHead>PON</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Action</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {unconf.map((u) => (
                  <TableRow key={`${u.olt_id}-${u.sn}`}>
                    <TableCell className="font-mono">{u.sn}</TableCell>
                    <TableCell>{u.olt_name || u.olt_id}</TableCell>
                    <TableCell>{u.board}/{u.port} <span className="text-muted-foreground">{u.pon_type}</span></TableCell>
                    <TableCell>{u.onu_type || "—"}</TableCell>
                    <TableCell className="text-right">
                      {perms.canEdit && <Button size="sm" onClick={() => setAuthFor(u)}><Play className="mr-2 h-4 w-4" />Authorize</Button>}
                    </TableCell>
                  </TableRow>
                ))}
                {unconf.length === 0 && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No unconfigured ONUs detected</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Confirm action */}
      <Dialog open={!!pending} onOpenChange={(o) => !o && !acting && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="capitalize">{pending?.action} ONU</DialogTitle>
            <DialogDescription>
              {pending?.action === "delete"
                ? "This removes the ONU from the OLT and SmartOLT. The customer will lose service. This cannot be undone."
                : pending?.action === "disable"
                ? "The customer's fibre link will be switched off until you enable it again."
                : pending?.action === "reboot" ? "The ONU will restart; the customer is offline for about a minute." : "Switch the ONU back on."}
              {" "}<b>{pending?.onu.name || pending?.onu.sn}</b>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)} disabled={acting}>Cancel</Button>
            <Button variant={pending?.action === "delete" ? "destructive" : "default"} onClick={runAction} disabled={acting}>
              {acting ? "Working…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Live status */}
      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>{detail?.onu?.name || detail?.onu?.sn}</SheetTitle>
            <SheetDescription>{detail?.onu?.onu_type} · {detail?.onu?.olt_name} {detail?.onu?.board}/{detail?.onu?.port}/{detail?.onu?.onu}</SheetDescription>
          </SheetHeader>
          <div className="mt-6 space-y-4 text-sm">
            {detail?.onu && (
              <div className="grid grid-cols-2 gap-3">
                {([["Status", detail.onu.status], ["Admin", detail.onu.administrative_status], ["Signal 1310", detail.onu.signal_1310 && `${detail.onu.signal_1310} dBm`],
                  ["Signal 1490", detail.onu.signal_1490 && `${detail.onu.signal_1490} dBm`], ["Distance", detail.onu.distance && `${detail.onu.distance} m`],
                  ["Mode", detail.onu.mode], ["IP", detail.onu.ip_address], ["Zone", detail.onu.zone_name], ["Authorized", detail.onu.authorization_date]] as [string, string][]).map(([k, v]) => (
                  <div key={k}><Label className="text-muted-foreground">{k}</Label><p className="font-medium">{v || "—"}</p></div>
                ))}
              </div>
            )}
            <Label className="text-muted-foreground">Live data from OLT</Label>
            {Object.keys(detail?.live || {}).length === 0
              ? <p className="text-muted-foreground">Loading…</p>
              : <pre className="max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs">{JSON.stringify(detail?.live, null, 2)}</pre>}
          </div>
        </SheetContent>
      </Sheet>

      <AuthorizeDialog onu={authFor} onClose={() => setAuthFor(null)} onDone={() => { setAuthFor(null); loadUnconf() }} />
      <SpeedDialog onu={speedFor} onClose={() => setSpeedFor(null)} />
    </div>
  )
}

function useReference(open: boolean) {
  const [ref, setRef] = useState<SmartOLTReference | null>(null)
  useEffect(() => {
    if (open && !ref) smartolt.getReference().then(setRef).catch((e) => toast.error(e.message))
  }, [open, ref])
  return ref
}

function AuthorizeDialog({ onu, onClose, onDone }: { onu: UnconfiguredOnu | null; onClose: () => void; onDone: () => void }) {
  const ref = useReference(!!onu)
  const [f, setF] = useState({ onu_type: "", onu_mode: "Routing", zone: "", name: "", vlan: "", upload_speed_profile: "", download_speed_profile: "" })
  const [busy, setBusy] = useState(false)
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }))

  useEffect(() => { if (onu) setF((s) => ({ ...s, onu_type: onu.onu_type || "", name: "" })) }, [onu])

  const types = (ref?.onu_types || []).filter((t) => !onu?.pon_type || t.pon_type?.toLowerCase() === onu.pon_type.toLowerCase())
  const up = (ref?.speed_profiles || []).filter((p) => p.direction?.toLowerCase() === "upload")
  const down = (ref?.speed_profiles || []).filter((p) => p.direction?.toLowerCase() === "download")

  const submit = async () => {
    if (!onu) return
    setBusy(true)
    try {
      await smartolt.authorize({
        olt_id: onu.olt_id, pon_type: onu.pon_type, board: onu.board, port: onu.port, sn: onu.sn,
        ...Object.fromEntries(Object.entries(f).filter(([, v]) => v !== "")),
      } as Record<string, string>)
      toast.success("ONU authorized")
      onDone()
    } catch (e: any) { toast.error(e.message || "Authorization failed") } finally { setBusy(false) }
  }

  return (
    <Dialog open={!!onu} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Authorize ONU</DialogTitle>
          <DialogDescription className="font-mono">{onu?.sn} · {onu?.olt_name} {onu?.board}/{onu?.port}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid gap-1"><Label>ONU type</Label>
            <Select value={f.onu_type} onValueChange={(v) => set("onu_type", v)}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>{types.map((t) => <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>)}</SelectContent>
            </Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1"><Label>Mode</Label>
              <Select value={f.onu_mode} onValueChange={(v) => set("onu_mode", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="Routing">Routing</SelectItem><SelectItem value="Bridging">Bridging</SelectItem></SelectContent>
              </Select></div>
            <div className="grid gap-1"><Label>VLAN</Label><Input value={f.vlan} onChange={(e) => set("vlan", e.target.value)} placeholder="e.g. 100" /></div>
          </div>
          <div className="grid gap-1"><Label>Zone</Label>
            <Select value={f.zone} onValueChange={(v) => set("zone", v)}>
              <SelectTrigger><SelectValue placeholder="Select zone" /></SelectTrigger>
              <SelectContent>{(ref?.zones || []).map((z) => <SelectItem key={z.id} value={z.name}>{z.name}</SelectItem>)}</SelectContent>
            </Select></div>
          <div className="grid gap-1"><Label>Customer / ONU name</Label><Input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="John Doe – Kileleshwa" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1"><Label>Upload speed</Label>
              <Select value={f.upload_speed_profile} onValueChange={(v) => set("upload_speed_profile", v)}>
                <SelectTrigger><SelectValue placeholder="Default" /></SelectTrigger>
                <SelectContent>{up.map((p) => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}</SelectContent>
              </Select></div>
            <div className="grid gap-1"><Label>Download speed</Label>
              <Select value={f.download_speed_profile} onValueChange={(v) => set("download_speed_profile", v)}>
                <SelectTrigger><SelectValue placeholder="Default" /></SelectTrigger>
                <SelectContent>{down.map((p) => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}</SelectContent>
              </Select></div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy || !f.onu_type || !f.zone}>{busy ? "Authorizing…" : "Authorize"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SpeedDialog({ onu, onClose }: { onu: SmartOLTOnu | null; onClose: () => void }) {
  const ref = useReference(!!onu)
  const [up, setUp] = useState("")
  const [down, setDown] = useState("")
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (onu) { setUp(""); setDown("") } }, [onu])

  const submit = async () => {
    if (!onu) return
    setBusy(true)
    try { await smartolt.setSpeedProfile(onu.external_id, up, down); toast.success("Speed profile updated"); onClose() }
    catch (e: any) { toast.error(e.message || "Update failed") } finally { setBusy(false) }
  }
  const ups = (ref?.speed_profiles || []).filter((p) => p.direction?.toLowerCase() === "upload")
  const downs = (ref?.speed_profiles || []).filter((p) => p.direction?.toLowerCase() === "download")

  return (
    <Dialog open={!!onu} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Change speed</DialogTitle><DialogDescription>{onu?.name || onu?.sn}</DialogDescription></DialogHeader>
        <div className="grid grid-cols-2 gap-3 py-2">
          <div className="grid gap-1"><Label>Upload</Label>
            <Select value={up} onValueChange={setUp}><SelectTrigger><SelectValue placeholder="Keep current" /></SelectTrigger>
              <SelectContent>{ups.map((p) => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid gap-1"><Label>Download</Label>
            <Select value={down} onValueChange={setDown}><SelectTrigger><SelectValue placeholder="Keep current" /></SelectTrigger>
              <SelectContent>{downs.map((p) => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}</SelectContent></Select></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy || (!up && !down)}>{busy ? "Saving…" : "Apply"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}