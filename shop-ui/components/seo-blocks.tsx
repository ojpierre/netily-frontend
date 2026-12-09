// Server-rendered SEO building blocks for shop pages. No "use client": the
// text ships in the HTML so crawlers and AI assistants read it without JS.
import Link from "next/link"
import { ChevronDown, ChevronRight } from "lucide-react"
import type { Crumb, QA } from "@/shop-ui/lib/shop-seo"
import { HEADING_FONT } from "@/shop-ui/lib/shop-helpers"

export function JsonLd({ data }: { data: object }) {
  // Escape "<" so product text can never close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
}

export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#56656f]">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1
          return (
            <li key={c.path} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight className="h-3 w-3" aria-hidden="true" />}
              {last ? (
                <span className="font-medium text-[#17252d]" aria-current="page">{c.name}</span>
              ) : (
                <Link href={c.path} className="hover:text-[#0874cf]">{c.name}</Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** Visible FAQ. Pass the same list to faqJsonLd so page text and schema match. */
export function FaqList({ faqs, title, id = "questions" }: { faqs: QA[]; title: string; id?: string }) {
  if (!faqs.length) return null
  return (
    <section className="border-t border-[#dce4e8]" aria-labelledby={`${id}-heading`}>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        <h2 id={`${id}-heading`} className={`${HEADING_FONT} text-2xl font-semibold tracking-tight text-[#17252d]`}>{title}</h2>
        <div className="mt-6 divide-y divide-[#dce4e8] rounded-xl border border-[#dce4e8] bg-white">
          {faqs.map((f, i) => (
            <details key={f.q} className="group" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-[#17252d] outline-none hover:bg-[#f3f7f8] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0874cf] [&::-webkit-details-marker]:hidden">
                <h3 className="font-semibold">{f.q}</h3>
                <ChevronDown className="h-4 w-4 shrink-0 text-[#56656f] transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
              </summary>
              <p className="px-5 pb-5 text-sm leading-7 text-[#56656f]">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
