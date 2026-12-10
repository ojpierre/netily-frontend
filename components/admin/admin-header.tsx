"use client"

// The tenant dashboard top bar.
//
// Its width depends on the sidebar (open, collapsed, or off-canvas below lg),
// so it lays itself out with container queries on its own width rather than
// on the viewport. Each zone gives up its least useful parts first:
//
//   width      what shows
//   < 21rem    menu, SMS count ("12K"), countdown only when due soon, bell, avatar
//   21rem+     search icon
//   23rem+     exact SMS count, top-up "+" chip, countdown always, second countdown unit
//   28rem+     full provider balance ("KES 12,345.50")
//   34rem+     search field instead of the icon (full placeholder from 60rem)
//   40rem+     theme toggle
//   44rem+     Customer portal (icon), "Top up" label
//   56rem+     zones spread end to end, portal label, "SMS" word
//   64rem+     account name and role, "Renews in" prefix
//
// Everything hidden here is still reachable from the account menu
// (Theme, Customer portal, Search).
import Link from "next/link"
import { Bell, Globe, Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AdminProfileMenu, type ProfileUser } from "@/components/admin-profile-menu"
import { RingingIcon } from "@/components/ringing"
import { AnimatedBellBadge, AnimatedThemeToggle, HeaderSearchButton, HoverLift, MotionIcon } from "@/components/admin-header-motion"
import { ProviderBalanceButton, SmsBalanceButton, SubscriptionCountdown, type SubscriptionDeadline } from "@/components/admin/header-status"
import type { ProviderBalance } from "@/components/sms/provider-balance-sheet"
import { cn } from "@/lib/utils"

export interface AdminHeaderProps {
  className?: string
  onOpenMenu: () => void
  onOpenSearch: () => void
  smsUnits: number | null
  onTopUpSms: () => void
  providerBalance: ProviderBalance | null
  onOpenProviderBalance: () => void
  deadline: SubscriptionDeadline | null
  now: Date
  unreadNotifications: number
  user?: ProfileUser | null
  canInstall?: boolean
  onInstall?: () => void
  onLogout: () => void
}

export function AdminHeader({
  className,
  onOpenMenu,
  onOpenSearch,
  smsUnits,
  onTopUpSms,
  providerBalance,
  onOpenProviderBalance,
  deadline,
  now,
  unreadNotifications,
  user,
  canInstall,
  onInstall,
  onLogout,
}: AdminHeaderProps) {
  const hasStatus = smsUnits != null || providerBalance != null || deadline != null

  return (
    <header
      className={cn(
        "netily-admin-header @container fixed inset-x-0 top-0 z-40 h-14 border-b border-border bg-card/95 px-2 shadow-sm backdrop-blur-xl sm:h-16 sm:px-4 lg:top-4 lg:right-6 lg:rounded-2xl lg:border lg:px-5 lg:shadow-xl lg:shadow-black/5 dark:lg:shadow-black/25",
        className,
      )}
    >
      <div className="flex h-full min-w-0 items-center gap-1 @min-[23rem]:gap-1.5 @min-[34rem]:gap-3">
        {/* Find: menu and search */}
        <div className="flex min-w-0 flex-1 items-center gap-1 @min-[34rem]:gap-2 @min-[56rem]:flex-none @min-[56rem]:basis-[clamp(16rem,32cqw,28rem)]">
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 lg:hidden" onClick={onOpenMenu} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="hidden min-w-0 flex-1 @min-[21rem]:block @min-[34rem]:max-w-md">
            <HeaderSearchButton onClick={onOpenSearch} />
          </div>
        </div>

        {/* Status: SMS balance and the one subscription countdown */}
        {hasStatus && (
          <div
            role="group"
            aria-label="Account status"
            className="flex min-w-0 shrink-0 items-center justify-end gap-1.5 @min-[34rem]:gap-2 @min-[56rem]:flex-1 @min-[56rem]:justify-center"
          >
            {smsUnits != null ? (
              <SmsBalanceButton units={smsUnits} onTopUp={onTopUpSms} />
            ) : providerBalance ? (
              <ProviderBalanceButton balance={providerBalance} onOpen={onOpenProviderBalance} />
            ) : null}
            {deadline && <SubscriptionCountdown deadline={deadline} now={now} />}
          </div>
        )}

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-0.5 @min-[34rem]:gap-1.5">
          <HoverLift className="hidden @min-[44rem]:inline-flex">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-9 shrink-0 gap-2 border-primary/20 bg-primary/10 px-2.5 text-primary hover:bg-primary/15 hover:text-primary"
            >
              <Link href="/customer/login" aria-label="Customer portal" title="Customer portal">
                <MotionIcon hover={{ rotate: 360, transition: { duration: 0.8, ease: "easeInOut" } }}>
                  <Globe className="h-4 w-4" />
                </MotionIcon>
                <span className="hidden @min-[56rem]:inline @min-[72rem]:hidden">Portal</span>
                <span className="hidden @min-[72rem]:inline">Customer Portal</span>
              </Link>
            </Button>
          </HoverLift>

          <div className="hidden @min-[40rem]:block">
            <AnimatedThemeToggle />
          </div>

          <Link
            href="/admin/notifications"
            aria-label={unreadNotifications > 0 ? `Notifications, ${unreadNotifications} unread` : "Notifications"}
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <HoverLift
              lift={0}
              scale={1.08}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <MotionIcon hover={{ rotate: [0, -16, 14, -10, 6, 0], transition: { duration: 0.6, ease: "easeInOut" } }}>
                <RingingIcon count={unreadNotifications}>
                  <Bell className="h-5 w-5" />
                </RingingIcon>
              </MotionIcon>
              <AnimatedBellBadge count={unreadNotifications} />
            </HoverLift>
          </Link>

          <AdminProfileMenu user={user} canInstall={canInstall} onInstall={onInstall} onOpenSearch={onOpenSearch} onLogout={onLogout} />
        </div>
      </div>
    </header>
  )
}
