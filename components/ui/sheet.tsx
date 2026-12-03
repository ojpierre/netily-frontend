'use client'

/*
 * Sheet (side drawer).
 *
 * Two layouts:
 *
 * - "default": the drawer itself is padded and scrolls as one piece. Drop a
 *   SheetHeader and any content in and it lines up, so every existing drawer
 *   gets consistent spacing without changes.
 *
 * - "panel": for forms and long details. A fixed header (title, description,
 *   close), a scrolling SheetBody, and a fixed SheetFooter that keeps the
 *   primary action in reach however long the form is.
 *
 *     <SheetContent variant="panel" size="lg">
 *       <SheetHeader icon={<Megaphone />}>
 *         <SheetTitle>Create ad</SheetTitle>
 *         <SheetDescription>Shown on your hotspot login page.</SheetDescription>
 *       </SheetHeader>
 *       <SheetBody>…</SheetBody>
 *       <SheetFooter>…buttons…</SheetFooter>
 *     </SheetContent>
 */

import * as React from 'react'
import * as SheetPrimitive from '@radix-ui/react-dialog'
import { XIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

type SheetVariant = 'default' | 'panel'
const SheetVariantContext = React.createContext<SheetVariant>('default')

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]',
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        'motion-reduce:backdrop-blur-none',
        className,
      )}
      {...props}
    />
  )
}

const SIZES = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-xl',
  '2xl': 'sm:max-w-2xl',
} as const

function SheetContent({
  className,
  children,
  side = 'right',
  variant = 'default',
  size = 'md',
  hideClose = false,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: 'top' | 'right' | 'bottom' | 'left'
  /** "panel" = fixed header and footer with a scrolling SheetBody. */
  variant?: SheetVariant
  /** Width from the sm breakpoint up; phones always get the full width. */
  size?: keyof typeof SIZES
  hideClose?: boolean
}) {
  const vertical = side === 'right' || side === 'left'
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-variant={variant}
        className={cn(
          'bg-background text-foreground fixed z-50 flex flex-col shadow-2xl outline-none',
          'data-[state=open]:animate-in data-[state=closed]:animate-out',
          'data-[state=open]:duration-300 data-[state=closed]:duration-200 ease-out',
          'motion-reduce:data-[state=open]:duration-0 motion-reduce:data-[state=closed]:duration-0',
          variant === 'default' && 'gap-5 overflow-y-auto overscroll-contain p-6',
          variant === 'panel' && 'gap-0 overflow-hidden p-0',
          vertical && cn('inset-y-0 h-full w-full max-w-full', SIZES[size]),
          side === 'right' && 'right-0 border-l border-border/70 data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right',
          side === 'left' && 'left-0 border-r border-border/70 data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left',
          side === 'top' && 'inset-x-0 top-0 h-auto border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top',
          side === 'bottom' &&
            'inset-x-0 bottom-0 h-auto max-h-[92vh] rounded-t-2xl border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
          className,
        )}
        {...props}
      >
        <SheetVariantContext.Provider value={variant}>{children}</SheetVariantContext.Provider>
        {!hideClose && (
          <SheetPrimitive.Close
            className={cn(
              'absolute top-4 right-4 z-10 grid size-8 place-items-center rounded-md text-muted-foreground',
              'transition-colors hover:bg-muted hover:text-foreground',
              'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none disabled:pointer-events-none',
            )}
          >
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({
  className,
  icon,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  /** Optional icon shown in a tinted tile beside the title. */
  icon?: React.ReactNode
}) {
  const variant = React.useContext(SheetVariantContext)
  const panel = variant === 'panel' && 'border-b border-border/70 px-6 pt-5 pb-4'
  if (!icon) {
    // Same structure as before (a column), so existing headers keep their spacing.
    return (
      <div data-slot="sheet-header" className={cn('flex shrink-0 flex-col gap-1.5 pr-10', panel, className)} {...props}>
        {children}
      </div>
    )
  }
  return (
    <div data-slot="sheet-header" className={cn('flex shrink-0 items-start gap-3 pr-10', panel, className)} {...props}>
      <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-lg [&_svg]:size-5">
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
    </div>
  )
}

/** Scrolling middle of a "panel" sheet. */
function SheetBody({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-body"
      className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5', className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  const variant = React.useContext(SheetVariantContext)
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        'mt-auto flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end',
        variant === 'panel' && 'border-t border-border/70 bg-muted/30 px-6 py-4',
        className,
      )}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn('text-foreground text-lg leading-tight font-semibold tracking-tight', className)}
      {...props}
    />
  )
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn('text-muted-foreground text-sm leading-relaxed', className)}
      {...props}
    />
  )
}

/** A titled group of fields inside a sheet, separated from the next by a rule. */
function SheetSection({
  title,
  description,
  action,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'section'>, 'title'> & {
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <section
      data-slot="sheet-section"
      className={cn('space-y-4 border-b border-border/60 py-5 first:pt-0 last:border-b-0 last:pb-0', className)}
      {...props}
    >
      {(title || description || action) && (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h3 className="text-foreground text-sm font-semibold">{title}</h3>}
            {description && <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetSection,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
