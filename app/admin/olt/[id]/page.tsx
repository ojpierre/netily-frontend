"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, RefreshCw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { smartolt, type SmartOLTOlt } from "@/lib/smartolt-api"

export default function OLTDetailPage() {
  const { id } = useParams() as { id: string }
  const [olt, setOlt] = useState<SmartOLTOlt | null>(null)
  const [ports, setPorts] = useState<Record<string, any>[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const [ov, pp] = await Promise.all([smartolt.getOverview(), smartolt.getPonPorts(id)])
        if (!alive) return
        setOlt(ov.olts.find((o) => o.id === id) || null)
        setPorts(pp.results || [])
      } catch (e: any) {
        if (alive) setError(e.message)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [id])

  if (loading) return <div className="flex h-96 items-center justify-center"><RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" /></div>

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild><Link href="/admin/olt"><ArrowLeft className="h-4 w-4" /></Link></Button>
        <div>
          <h1 className="text-2xl font-bold">{olt?.name || `OLT ${id}`}</h1>
          {olt && <p className="text-muted-foreground">{olt.hardware} · {olt.ip} · {olt.onus.online}/{olt.onus.total} ONUs online</p>}
        </div>
        <Button className="ml-auto" asChild><Link href={`/admin/onu?olt=${id}`}>View ONUs</Link></Button>
      </div>

      {error && <Card className="border-destructive/40"><CardContent className="pt-6 text-sm text-destructive">{error}</CardContent></Card>}

      <Card>
        <CardHeader><CardTitle>PON ports</CardTitle><CardDescription>{ports.length} ports</CardDescription></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Port</TableHead><TableHead>Type</TableHead><TableHead>Admin</TableHead>
                <TableHead>Status</TableHead><TableHead>ONUs</TableHead><TableHead>Avg signal</TableHead>
                <TableHead>TX power</TableHead><TableHead>Range</TableHead><TableHead>Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ports.map((p, i) => (
                <TableRow key={`${p.board}-${p.pon_port}-${i}`}>
                  <TableCell className="font-mono">{p.board}/{p.pon_port}</TableCell>
                  <TableCell>{p.pon_type}</TableCell>
                  <TableCell>{p.admin_status}</TableCell>
                  <TableCell>
                    <Badge variant={String(p.operational_status).toLowerCase() === "up" ? "default" : "destructive"}>{p.operational_status}</Badge>
                  </TableCell>
                  <TableCell><span className="text-success">{p.online_onus_count}</span>/{p.onus_count}</TableCell>
                  <TableCell>{p.average_signal || "—"}</TableCell>
                  <TableCell>{p.tx_power}</TableCell>
                  <TableCell>{p.min_range} – {p.max_range}</TableCell>
                  <TableCell className="text-muted-foreground">{p.description}</TableCell>
                </TableRow>
              ))}
              {ports.length === 0 && (
                <TableRow><TableCell colSpan={9} className="py-8 text-center text-muted-foreground">No PON ports returned</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}