"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Loader2, AlertCircle, Info } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { customerApi } from "@/lib/customer-api"
import { ParticleBackground } from "@/components/auth/particle-background"
import { LogoStrandBadge } from "@/components/auth/logo-strand-badge"
import { useCustomerPaymentLocale } from "@/hooks/use-customer-payment-locale"
import { isValidPaymentPhone, normalizePaymentPhone } from "@/lib/tenant-locale"

export default function CustomerLoginPage() {
  const router = useRouter()
  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expiredNotice, setExpiredNotice] = useState(false)
  const { locale, ready } = useCustomerPaymentLocale()

  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setExpiredNotice(new URLSearchParams(window.location.search).get("expired") === "1")
  }, [])

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (cardRef.current) {
        const rect = cardRef.current.getBoundingClientRect()
        setMouse({ x: e.clientX - rect.left, y: e.clientY - rect.top })
      }
    }
    window.addEventListener("mousemove", handleMouseMove)
    return () => window.removeEventListener("mousemove", handleMouseMove)
  }, [])

  const normalizeLocalPhone = (phone: string): string => {
    const digits = phone.replace(/\D/g, "")
    if (digits.startsWith("254") && digits.length === 12) return `0${digits.slice(3)}`
    if (digits.length === 9 && (digits.startsWith("7") || digits.startsWith("1"))) return `0${digits}`
    return digits
  }

  const isValidLocalPhone = (phone: string) => /^(07|01)\d{8}$/.test(normalizeLocalPhone(phone))
  const isValidPhone = (phone: string) => locale.country === "UG"
    ? isValidPaymentPhone(phone, locale)
    : isValidLocalPhone(phone)

  const splitAccount = (value: string) => {
    const m = value.replace(/[\s-]/g, "").match(/^(.*?)([a-zA-Z])$/)
    return m ? { phone: m[1], suffix: m[2].toUpperCase() } : { phone: value, suffix: "" }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      if (!ready) {
        setError("Checking your account settings. Please try again.")
        return
      }
      const { phone: rawPhone, suffix } = splitAccount(identifier)
      const basePhone =
        locale.country === "UG" ? normalizePaymentPhone(rawPhone, locale) : normalizeLocalPhone(rawPhone)
      const phoneNumber = basePhone + suffix
      if (!isValidPhone(rawPhone)) {
        setError("Enter a valid phone number or account number.")
        setIsLoading(false)
        return
      }

      // Expired-redirect flow: password is the phone number (without child suffix),
      // so the user only types their phone number.
      const loginPassword = expiredNotice ? basePhone : password.trim()
      const response = await customerApi.login(phoneNumber, loginPassword)

      if (response.access) {
        const storage = rememberMe ? localStorage : sessionStorage
        storage.setItem("customerToken", response.access)
        if (response.refresh) storage.setItem("customerRefreshToken", response.refresh)
        router.push(`/customer/dashboard${expiredNotice ? "?renew=1" : ""}`)
      }
    } catch (err: any) {
      setError(err.message || "Invalid credentials. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  // Everything below uses the theme tokens (--background, --card, --primary, ...) so the
  // tenant's customer portal theme (Admin → PPPoE Captive Portal) and light/dark mode apply.
  const inputClass =
    "h-11 rounded-lg bg-muted/40 border-input text-foreground placeholder:text-muted-foreground transition-all duration-200 focus-visible:bg-background focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"

  return (
    <div className="portal-canvas relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-background text-foreground">
      {/* Ambient depth — soft washes in the theme colour */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-[-250px] left-[-150px] w-[600px] h-[600px] rounded-full bg-primary/[0.08] blur-[140px]" />
        <div className="absolute bottom-[-250px] right-[-100px] w-[500px] h-[500px] rounded-full bg-accent/[0.08] blur-[150px]" />
      </div>

      <ParticleBackground />

      <Card
        ref={cardRef}
        className="relative w-full max-w-md bg-card text-card-foreground border border-border shadow-[0_1px_2px_rgba(0,0,0,0.04),0_20px_60px_-10px_rgba(15,23,42,0.14)] transition-all duration-500 animate-in fade-in slide-in-from-bottom-2 overflow-hidden"
      >
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300 opacity-[0.06]"
          style={{
            background: `radial-gradient(400px circle at ${mouse.x}px ${mouse.y}px, var(--primary), transparent 60%)`,
          }}
        />

        <CardHeader className="space-y-1 pt-8 pb-2 relative z-10">
          <LogoStrandBadge themed />
          <div className="flex items-center gap-2 mb-2">
            <div className="h-6 w-1 rounded-full bg-primary" />
            <span className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
              Netily Customer
            </span>
          </div>
          <CardTitle className="text-2xl font-semibold text-foreground tracking-tight">
            Welcome back
          </CardTitle>
          <CardDescription className="text-muted-foreground text-sm">
            Sign in to manage your subscription and stay connected.
          </CardDescription>
        </CardHeader>

        <CardContent className="relative z-10 pt-4">
          <form onSubmit={handleSubmit} className="space-y-5">
            {expiredNotice && (
              <Alert className="bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200">
                <AlertCircle className="w-4 h-4" />
                <AlertDescription>
                  Your subscription has expired. Sign in to renew and restore your internet instantly.
                  <span className="block mt-1 font-medium">
                    Just enter your phone number to continue.
                  </span>
                </AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert variant="destructive" className="bg-destructive/10 border-destructive/30 text-destructive">
                <AlertCircle className="w-4 h-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {!expiredNotice && (
              <div className="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/[0.07] px-3.5 py-3 text-[13px] leading-relaxed text-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p>
                  <span className="font-semibold">First time here?</span> Your{" "}
                  <span className="font-semibold">username and password are both your phone number</span>{" "}
                  (e.g. <span className="font-mono">0712345678</span>).
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="identifier" className="text-foreground text-sm font-medium">
                Phone or Account Number
              </Label>
              <Input
                id="identifier"
                type="text"
                inputMode="text"
                autoComplete="tel"
                placeholder={locale.phonePlaceholder}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                disabled={isLoading}
                required
                className={inputClass}
              />
              <p className="text-xs text-muted-foreground">
                Your username is your phone number. Extra accounts add a letter, e.g. 0712345678B.
              </p>
            </div>

            {!expiredNotice && (
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-foreground text-sm font-medium">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  placeholder="Enter your phone number again"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  required
                  className={inputClass}
                />
                <p className="text-xs text-muted-foreground">
                  Your password is the same phone number.
                </p>
              </div>
            )}

            <div className="flex items-center space-x-2">
              <Checkbox
                id="rememberMe"
                checked={rememberMe}
                onCheckedChange={(v) => setRememberMe(v === true)}
                disabled={isLoading}
                className="border-input data-[state=checked]:bg-primary data-[state=checked]:border-primary data-[state=checked]:text-primary-foreground"
              />
              <Label htmlFor="rememberMe" className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
                Remember me
              </Label>
            </div>

            <Button
              type="submit"
              className="w-full h-11 rounded-lg font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/20 transition-colors duration-200"
              disabled={
                isLoading ||
                !ready ||
                !isValidPhone(splitAccount(identifier).phone) ||
                (!expiredNotice && !password.trim())
              }
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}