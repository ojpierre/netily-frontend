"use client"

export default function SubscriptionPaymentCompletePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
      <section className="w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6 text-center shadow-sm">
        <h1 className="text-xl font-semibold">Return to your dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Your original dashboard tab will show the subscription payment status once it is confirmed.
        </p>
        <button type="button" onClick={() => window.close()}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          Close this tab
        </button>
      </section>
    </main>
  )
}
