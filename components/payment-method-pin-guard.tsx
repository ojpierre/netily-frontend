"use client"

import { ReactNode, useCallback, useEffect, useRef, useState } from "react"
import { ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { adminApi, type PaymentMethodPinStatus } from "@/lib/admin-api"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { OtpCard, type OtpCardStatus } from "@/components/otp-card"

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "The security check could not be completed."
}

type PinStep = "verify" | "setup" | "setup-confirm" | "reset-otp" | "reset-pin" | "reset-confirm"

export interface PaymentMethodPinPromptOptions {
  onSuccess: () => void | Promise<void>
}

export function PaymentMethodPinDialog({
  open,
  onOpenChange,
  status,
  onStatusChange,
  onVerified,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  status: PaymentMethodPinStatus | null
  onStatusChange: (status: PaymentMethodPinStatus) => void
  onVerified: () => void | Promise<void>
}) {
  const [step, setStep] = useState<PinStep>("verify")
  const [cardStatus, setCardStatus] = useState<OtpCardStatus>("idle")
  const [error, setError] = useState("")
  const [firstPin, setFirstPin] = useState("")
  const [resetOtp, setResetOtp] = useState("")
  const [emailHint, setEmailHint] = useState("")
  const [sendingOtp, setSendingOtp] = useState(false)
  const [codeKey, setCodeKey] = useState(0)

  // Reset modal state whenever opened
  useEffect(() => {
    if (!open) return
    setStep(status && !status.configured ? "setup" : "verify")
    setCardStatus("idle")
    setError("")
    setFirstPin("")
    setResetOtp("")
    setCodeKey((k) => k + 1)
  }, [open, status?.configured])

  const finishUnlock = async (next: PaymentMethodPinStatus) => {
    onStatusChange(next)
    setCardStatus("success")
    await new Promise((r) => setTimeout(r, 350))
    onOpenChange(false)
    await onVerified()
  }

  const handleRequestResetOtp = async () => {
    if (sendingOtp) return
    setSendingOtp(true)
    setError("")
    try {
      const res = await adminApi.requestPaymentMethodPinReset()
      setEmailHint(res.email_hint || "your admin email")
      toast.success(res.detail || "Verification code sent to your email.")
      setStep("reset-otp")
      setCardStatus("idle")
      setCodeKey((k) => k + 1)
    } catch (err) {
      setError(errorMessage(err))
      toast.error(errorMessage(err))
    } finally {
      setSendingOtp(false)
    }
  }

  const handleComplete = async (code: string): Promise<boolean> => {
    setError("")

    if (step === "verify") {
      try {
        const next = await adminApi.verifyPaymentMethodPin(code)
        await finishUnlock(next)
        return true
      } catch (err) {
        setError(errorMessage(err))
        return false
      }
    }

    if (step === "setup") {
      setFirstPin(code)
      setStep("setup-confirm")
      setCardStatus("idle")
      setCodeKey((k) => k + 1)
      return true
    }

    if (step === "setup-confirm") {
      if (code !== firstPin) {
        setError("PINs do not match. Please try again.")
        setFirstPin("")
        setStep("setup")
        setCodeKey((k) => k + 1)
        return false
      }
      try {
        await adminApi.setupPaymentMethodPin(firstPin, code)
        const next = await adminApi.verifyPaymentMethodPin(code)
        toast.success("Payment Methods PIN created.")
        await finishUnlock(next)
        return true
      } catch (err) {
        setError(errorMessage(err))
        setFirstPin("")
        setStep("setup")
        setCodeKey((k) => k + 1)
        return false
      }
    }

    if (step === "reset-otp") {
      setResetOtp(code)
      setStep("reset-pin")
      setCardStatus("idle")
      setCodeKey((k) => k + 1)
      return true
    }

    if (step === "reset-pin") {
      setFirstPin(code)
      setStep("reset-confirm")
      setCardStatus("idle")
      setCodeKey((k) => k + 1)
      return true
    }

    if (step === "reset-confirm") {
      if (code !== firstPin) {
        setError("PINs do not match. Please try again.")
        setFirstPin("")
        setStep("reset-pin")
        setCodeKey((k) => k + 1)
        return false
      }
      try {
        const next = await adminApi.confirmPaymentMethodPinReset(resetOtp, firstPin, code)
        toast.success("Payment Methods PIN has been reset.")
        await finishUnlock(next)
        return true
      } catch (err) {
        setError(errorMessage(err))
        setFirstPin("")
        setStep("reset-otp")
        setCodeKey((k) => k + 1)
        return false
      }
    }

    return false
  }

  const meta: Record<
    PinStep,
    { title: string; description: string; helpLabel?: string; helpLinkText?: string; onHelpClick?: () => void }
  > = {
    verify: {
      title: "Enter PIN",
      description: "Enter your 6-digit Payment Methods PIN to modify payment channels.",
      helpLabel: "Forgot PIN?",
      helpLinkText: sendingOtp ? "Sending code..." : "Reset via email",
      onHelpClick: () => {
        void handleRequestResetOtp()
      },
    },
    setup: {
      title: "Set a PIN",
      description: "Create a 6-digit PIN to protect changes to your payment channels.",
    },
    "setup-confirm": {
      title: "Confirm PIN",
      description: "Re-enter your 6-digit PIN to finish setup.",
      helpLabel: "Start over?",
      helpLinkText: "Re-enter PIN",
      onHelpClick: () => {
        setFirstPin("")
        setError("")
        setStep("setup")
        setCardStatus("idle")
        setCodeKey((k) => k + 1)
      },
    },
    "reset-otp": {
      title: "Enter OTP",
      description: `We sent a 6-digit code to ${emailHint || "your admin email"}. Enter it to reset your PIN.`,
      helpLabel: "Didn't get it?",
      helpLinkText: sendingOtp ? "Sending..." : "Resend code",
      onHelpClick: () => {
        void handleRequestResetOtp()
      },
    },
    "reset-pin": {
      title: "New PIN",
      description: "Choose a new 6-digit Payment Methods PIN.",
    },
    "reset-confirm": {
      title: "Confirm PIN",
      description: "Re-enter your new 6-digit PIN to save it.",
      helpLabel: "Start over?",
      helpLinkText: "Re-enter PIN",
      onHelpClick: () => {
        setFirstPin("")
        setError("")
        setStep("reset-pin")
        setCardStatus("idle")
        setCodeKey((k) => k + 1)
      },
    },
  }

  const current = meta[step]
  const blockedSetup = step === "setup" && status && !status.can_setup

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-0 bg-transparent p-0 shadow-none sm:max-w-[380px]">
        <DialogTitle className="sr-only">{current.title}</DialogTitle>
        {blockedSetup ? (
          <div className="rounded-2xl border bg-background p-6 shadow-xl">
            <Alert>
              <ShieldCheck className="h-4 w-4" />
              <AlertDescription>
                Only the tenant administrator can create the Payment Methods PIN before channels can be changed.
              </AlertDescription>
            </Alert>
          </div>
        ) : (
          <OtpCard
            key={`${step}-${codeKey}`}
            length={6}
            autoFocus
            title={current.title}
            description={error || current.description}
            status={cardStatus}
            statusMessage={error || undefined}
            helpLabel={current.helpLabel}
            helpLinkText={current.helpLinkText}
            onHelpClick={current.onHelpClick}
            onComplete={handleComplete}
            onReset={() => {
              setError("")
              setCardStatus("idle")
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

/**
 * Hook that gates payment-channel mutations behind the Payment Methods PIN
 * while allowing anyone with page access to view payment methods freely.
 */
export function usePaymentMethodPinGate() {
  const [status, setStatus] = useState<PaymentMethodPinStatus | null>(null)
  const [open, setOpen] = useState(false)
  const pendingActionRef = useRef<(() => void | Promise<void>) | null>(null)

  const refreshStatus = useCallback(async () => {
    const next = await adminApi.getPaymentMethodPinStatus()
    setStatus(next)
    return next
  }, [])

  const requirePin = useCallback(
    async (action: () => void | Promise<void>) => {
      try {
        const current = await refreshStatus()
        if (current.bypass || current.unlocked) {
          await action()
          return
        }
        pendingActionRef.current = action
        setOpen(true)
      } catch (err) {
        toast.error(errorMessage(err))
      }
    },
    [refreshStatus],
  )

  const handleVerified = useCallback(async () => {
    const action = pendingActionRef.current
    pendingActionRef.current = null
    if (action) await action()
  }, [])

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen)
    if (!nextOpen) pendingActionRef.current = null
  }, [])

  const pinDialog = (
    <PaymentMethodPinDialog
      open={open}
      onOpenChange={handleOpenChange}
      status={status}
      onStatusChange={setStatus}
      onVerified={handleVerified}
    />
  )

  return { requirePin, pinDialog, status, refreshStatus }
}

/**
 * Kept as a pass-through so any other route importing PaymentMethodPinGuard
 * continues to compile cleanly.
 */
export function PaymentMethodPinGuard({ children }: { children: ReactNode }) {
  return <>{children}</>
}
