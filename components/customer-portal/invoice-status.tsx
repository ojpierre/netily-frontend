import { cn } from "@/lib/utils"

/*
 * Invoice status chip for the customer portal.
 * Colour lives in the dot and a faint tint only; the label is always the theme's
 * foreground, so it stays readable (WCAG AA) in every portal theme, light or dark.
 */

const STATUS: Record<string, { label: string; dot: string; tint: string }> = {
  ISSUED: { label: "Unpaid", dot: "bg-primary", tint: "bg-primary/10 border-primary/25" },
  SENT: { label: "Unpaid", dot: "bg-primary", tint: "bg-primary/10 border-primary/25" },
  PARTIAL: { label: "Part paid", dot: "bg-amber-500", tint: "bg-amber-500/10 border-amber-500/30" },
  OVERDUE: { label: "Overdue", dot: "bg-destructive", tint: "bg-destructive/10 border-destructive/30" },
  PAID: { label: "Paid", dot: "bg-emerald-500", tint: "bg-emerald-500/10 border-emerald-500/30" },
  VOIDED: { label: "Cancelled", dot: "bg-muted-foreground", tint: "bg-muted border-border" },
  WRITTEN_OFF: { label: "Closed", dot: "bg-muted-foreground", tint: "bg-muted border-border" },
}

export function invoiceStatusLabel(status: string) {
  return (STATUS[status?.toUpperCase()] ?? STATUS.ISSUED).label
}

export function InvoiceStatusChip({ status, className }: { status: string; className?: string }) {
  const s = STATUS[status?.toUpperCase()] ?? STATUS.ISSUED
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold text-foreground",
        s.tint,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", s.dot)} aria-hidden="true" />
      {s.label}
    </span>
  )
}
