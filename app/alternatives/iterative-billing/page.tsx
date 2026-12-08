import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Check, CircleHelp, Minus } from "lucide-react"
import { brandTitle } from "@/lib/brand"
import {
  COMPARISON_SIZES, ITERATIVE, NETILY, PRICE_CROSSOVER, iterativeMonthly, netilyMonthly, questions,
} from "@/lib/competitors/iterative"
import { publicAlternativePages } from "@/lib/alternatives-data"

/*
 * Iterative Billing comparison. Replaces the shared /alternatives/[slug] template
 * for this one competitor because it is our largest non-brand search query
 * ("iterative billing system", ~1,000 impressions in 3 months, position 3-5).
 *
 * Every Iterative figure comes from lib/competitors/iterative.ts with its
 * check date. Copy rules: specific numbers, honest trade-offs, no em dashes.
 */

const URL = "https://netily.co.ke/alternatives/iterative-billing"
const TITLE = "Iterative Billing System: Prices and Alternative"
const DESCRIPTION =
  "Iterative Billing prices worked out for 20 to 1,000 customers, next to Internetily. See where each one is cheaper and 6 questions to ask before you switch."

export const metadata: Metadata = {
  title: { absolute: brandTitle(TITLE) },
  description: DESCRIPTION,
  keywords: [
    "Iterative billing system", "Iterative billing", "Iterative billing alternative", "Iterative billing pricing",
    "Iterative vs Internetily", "Iterative vs Netily", "ISP billing software Kenya", "M-Pesa ISP billing",
  ],
  alternates: { canonical: URL },
  openGraph: {
    title: brandTitle(TITLE),
    description: DESCRIPTION,
    url: URL,
    type: "article",
    images: [{ url: "/og-image.svg", width: 1200, height: 630, alt: "Iterative Billing and Internetily prices compared" }],
  },
  twitter: { card: "summary_large_image", title: brandTitle(TITLE), description: DESCRIPTION, images: ["/og-image.svg"] },
}

const ksh = (n: number) => `KSh ${n.toLocaleString("en-KE")}`
const I = ITERATIVE.pricing

const atAGlance: [string, string, string][] = [
  ["How you pay", `${ksh(I.perCustomer)} per active PPPoE or static-IP customer, capped`, `${ksh(NETILY.perCustomer)} per billable PPPoE customer, no cap`],
  ["Monthly minimum", ksh(I.monthlyMinimum), ksh(NETILY.monthlyMinimum)],
  ["Hotspot", `${I.hotspotPercent}% of hotspot revenue, capped at ${ksh(I.hotspotCap)}`, `${NETILY.hotspotPercent}% of confirmed hotspot revenue`],
  ["Monthly cap", `${ksh(I.capUpTo500)} up to 500 customers, ${ksh(I.capUpTo1000)} up to 1,000`, "None"],
  ["One-time fee", `${ksh(I.accountFee)} account fee after the trial`, `${ksh(NETILY.activation)} activation after the trial`],
  ["Free trial", `${I.trialDays} days`, `${NETILY.trialDays} days, with setup help`],
  ["How you run it", "Operator app on iPhone and Android", "Web dashboard, installable on your phone's home screen"],
  ["Routers and hotspot sites", "Not metered separately", "Unlimited, not metered separately"],
]

const faqs: [string, string][] = [
  [
    "Is Internetily cheaper than Iterative Billing?",
    `Below ${PRICE_CROSSOVER} PPPoE customers, yes: Internetily's minimum is ${ksh(NETILY.monthlyMinimum)} a month against Iterative's ${ksh(I.monthlyMinimum)}. From ${PRICE_CROSSOVER} customers up, Iterative is cheaper per customer because it charges ${ksh(I.perCustomer)} and caps the bill. At 500 customers Iterative costs ${ksh(iterativeMonthly(500) ?? 0)} and Internetily costs ${ksh(netilyMonthly(500))}.`,
  ],
  [
    "Can I move my subscribers from Iterative to Internetily?",
    "Yes. You bulk import your subscribers, connect your M-Pesa Paybill or Till and your MikroTik routers, then test one payment through to reconnection before you switch customers over. The Internetily team does the setup with you.",
  ],
  [
    "Does Internetily have a mobile app like Iterative?",
    "Internetily runs in the browser on phone and desktop, and you can install the dashboard on your phone's home screen so it opens like an app. There is no separate app store download.",
  ],
  [
    "Does Internetily include TR-069 for customer routers?",
    "Yes. Every workspace includes a hosted TR-069 ACS, so you can change a customer's Wi-Fi name, reboot or factory reset their router or ONT from the subscriber's page.",
  ],
  [
    "Where do Iterative's prices on this page come from?",
    `From Iterative's published Kenya pricing, checked on ${ITERATIVE.checkedOnLabel}. Prices change, so confirm on Iterative's own pricing page before you decide.`,
  ],
]

export default function IterativeAlternativePage() {
  const rows = COMPARISON_SIZES.map((n) => {
    const it = iterativeMonthly(n)
    const ne = netilyMonthly(n)
    return { n, it, ne, diff: it === null ? null : ne - it }
  })
  const at500 = rows.find((r) => r.n === 500)

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${URL}#page`,
        url: URL,
        name: brandTitle(TITLE),
        description: DESCRIPTION,
        dateModified: ITERATIVE.checkedOn,
        about: [
          { "@type": "SoftwareApplication", name: "Internetily", alternateName: "Netily", applicationCategory: "BusinessApplication", operatingSystem: "Web" },
          { "@type": "SoftwareApplication", name: ITERATIVE.name, url: ITERATIVE.site, applicationCategory: "BusinessApplication" },
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://netily.co.ke" },
          { "@type": "ListItem", position: 2, name: "Alternatives", item: "https://netily.co.ke/alternatives" },
          { "@type": "ListItem", position: 3, name: "Iterative Billing", item: URL },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
  }

  return (
    <main className="public-site min-h-screen bg-zinc-950 text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      {/* Hero: brand + promise + news (Ogilvy) */}
      <section className="border-b border-zinc-800 px-4 pb-16 pt-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <nav aria-label="Breadcrumb" className="text-sm text-zinc-500">
            <Link href="/alternatives" className="hover:text-white">Alternatives</Link>
            <span className="mx-2" aria-hidden>/</span>
            <span className="text-zinc-300">Iterative Billing</span>
          </nav>
          <p className="mt-8 text-sm font-semibold uppercase tracking-[0.2em] text-amber-300">
            Iterative Billing alternative · prices checked {ITERATIVE.checkedOnLabel}
          </p>
          <h1 className="mt-4 max-w-4xl text-4xl font-normal leading-[1.1] tracking-tight md:text-6xl">
            Iterative Billing or Internetily? Both bills worked out, and what the difference buys you.
          </h1>
          <div className="mt-6 max-w-3xl space-y-3 text-lg leading-relaxed text-zinc-300">
            <p>
              Iterative charges {ksh(I.perCustomer)} per customer and caps the bill. Internetily charges {ksh(NETILY.perCustomer)} with no cap,
              so Iterative is cheaper once you pass {PRICE_CROSSOVER} PPPoE customers.
            </p>
            <p className="text-zinc-400">
              For the difference, Internetily runs more of your network from one dashboard: payments that settle into your bank,
              a TR-069 server for customer routers, a branded hotspot portal and revenue per router.
              If price per head is all that matters to you, choose Iterative.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/#contact" className="inline-flex items-center gap-2 bg-white px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">
              Try Internetily free for {NETILY.trialDays} days <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="/demo" className="inline-flex items-center gap-2 border border-zinc-700 px-6 py-3 text-sm font-semibold text-zinc-200 hover:border-amber-500/60 hover:text-amber-200">
              Open the live demo <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* At a glance */}
      <section className="px-4 py-16 sm:px-6 lg:px-8" aria-labelledby="glance">
        <div className="mx-auto max-w-5xl">
          <h2 id="glance" className="text-3xl font-normal tracking-tight">At a glance</h2>
          <p className="mt-2 text-sm text-zinc-500">Kenya pricing, per month. Iterative figures from their published pricing, effective 1 October 2026.</p>
          {/* Phones: one card per row, so the Internetily answer is never cut off. */}
          <dl className="mt-6 divide-y divide-zinc-800 border border-zinc-800 sm:hidden">
            {atAGlance.map(([k, a, b]) => (
              <div key={k} className="p-4">
                <dt className="text-sm font-semibold text-white">{k}</dt>
                <dd className="mt-2 grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1.5 text-sm">
                  <span className="text-zinc-500">Iterative</span><span className="text-zinc-300">{a}</span>
                  <span className="text-amber-300">Internetily</span><span className="text-zinc-100">{b}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 hidden overflow-x-auto border border-zinc-800 sm:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900 text-xs uppercase tracking-wide text-zinc-400">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">&nbsp;</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Iterative Billing</th>
                  <th scope="col" className="px-5 py-3 font-semibold text-amber-300">Internetily</th>
                </tr>
              </thead>
              <tbody>
                {atAGlance.map(([k, a, b]) => (
                  <tr key={k} className="border-t border-zinc-800 align-top">
                    <th scope="row" className="px-5 py-4 font-semibold text-white">{k}</th>
                    <td className="px-5 py-4 text-zinc-300">{a}</td>
                    <td className="px-5 py-4 text-zinc-100">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Price at your size */}
      <section className="border-y border-zinc-800 bg-zinc-900 px-4 py-16 sm:px-6 lg:px-8" aria-labelledby="price">
        <div className="mx-auto max-w-5xl">
          <h2 id="price" className="text-3xl font-normal tracking-tight">What each one costs at your size</h2>
          <p className="mt-3 max-w-3xl text-zinc-400">
            Monthly platform fee for PPPoE customers only. Hotspot fees come on top for both: Iterative takes {I.hotspotPercent}% up to {ksh(I.hotspotCap)},
            Internetily takes {NETILY.hotspotPercent}%.
          </p>
          <div className="mt-6 overflow-x-auto border border-zinc-800 bg-zinc-950">
            <table className="w-full text-sm">
              <caption className="sr-only">Monthly cost by number of PPPoE customers</caption>
              <thead className="bg-zinc-900 text-xs uppercase tracking-wide text-zinc-400">
                <tr>
                  <th scope="col" className="px-3 py-3 text-left font-semibold sm:px-5"><span className="sm:hidden">Customers</span><span className="hidden sm:inline">PPPoE customers</span></th>
                  <th scope="col" className="px-3 py-3 text-right font-semibold sm:px-5">Iterative</th>
                  <th scope="col" className="px-3 py-3 text-right font-semibold text-amber-300 sm:px-5">Internetily</th>
                  <th scope="col" className="hidden px-5 py-3 text-right font-semibold sm:table-cell">Cheaper</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {rows.map((r) => (
                  <tr key={r.n} className="border-t border-zinc-800">
                    <th scope="row" className="px-3 py-3 text-left font-semibold text-white sm:px-5">{r.n.toLocaleString("en-KE")}</th>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-zinc-300 sm:px-5">{r.it === null ? "Ask Iterative" : ksh(r.it)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-zinc-100 sm:px-5">{ksh(r.ne)}</td>
                    <td className="hidden whitespace-nowrap px-5 py-3 text-right sm:table-cell">
                      {r.diff === null ? <span className="text-zinc-500">n/a</span>
                        : r.diff < 0 ? <span className="text-emerald-300">Internetily by {ksh(-r.diff)}</span>
                        : r.diff === 0 ? <span className="text-zinc-400">Same</span>
                        : <span className="text-zinc-300">Iterative by {ksh(r.diff)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-400">
            At 500 customers you would pay Internetily {at500?.diff ? ksh(at500.diff) : "more"} more a month.
            Work out what that buys before you decide: the questions below cover the jobs Internetily does in the same dashboard.
          </p>
        </div>
      </section>

      {/* Questions to ask (Netily strengths, phrased for any vendor) */}
      <section className="px-4 py-16 sm:px-6 lg:px-8" aria-labelledby="questions">
        <div className="mx-auto max-w-5xl">
          <h2 id="questions" className="text-3xl font-normal tracking-tight">Six questions to ask before you choose</h2>
          <p className="mt-3 max-w-3xl text-zinc-400">
            Put these to Iterative, and to us. Each answer below is what Internetily does today, with a link to see it.
          </p>
          <ol className="mt-8 grid gap-4 md:grid-cols-2">
            {questions.map((item, i) => (
              <li key={item.q} className="flex gap-4 border border-zinc-800 bg-zinc-900 p-5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-amber-500 text-sm font-bold text-black" aria-hidden>{i + 1}</span>
                <div>
                  <h3 className="font-medium text-white">{item.q}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.netily}</p>
                  <Link href={item.href} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-amber-300 hover:text-white">
                    See how it works <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Who each is for: honesty builds trust (competitor-pages skill) */}
      <section className="border-y border-zinc-800 bg-zinc-900 px-4 py-16 sm:px-6 lg:px-8" aria-labelledby="fit">
        <div className="mx-auto max-w-5xl">
          <h2 id="fit" className="text-3xl font-normal tracking-tight">Which one fits your ISP</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="border border-zinc-800 bg-zinc-950 p-6">
              <h3 className="text-lg font-medium text-white">Choose Iterative if</h3>
              <ul className="mt-4 space-y-3 text-sm text-zinc-300">
                {[
                  `You bill more than ${PRICE_CROSSOVER} PPPoE customers and the lowest fee per customer decides it.`,
                  "Your staff prefer a native app from the App Store or Google Play.",
                  "Billing and renewals are the only jobs you need the software to do.",
                ].map((t) => (
                  <li key={t} className="flex gap-3"><Minus className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden />{t}</li>
                ))}
              </ul>
            </div>
            <div className="border border-amber-500/40 bg-zinc-950 p-6">
              <h3 className="text-lg font-medium text-white">Choose Internetily if</h3>
              <ul className="mt-4 space-y-3 text-sm text-zinc-300">
                {[
                  `You are under ${PRICE_CROSSOVER} customers, or growing toward it, and want the lower ${ksh(NETILY.monthlyMinimum)} minimum.`,
                  "You run hotspots and fibre CPE and want them in the same dashboard as billing.",
                  "You want M-Pesa payments to land in your own bank or SACCO account.",
                  "You also sell in Uganda, where Internetily takes MTN MoMo and Airtel Money.",
                ].map((t) => (
                  <li key={t} className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden />{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Switching */}
      <section className="px-4 py-16 sm:px-6 lg:px-8" aria-labelledby="switch">
        <div className="mx-auto max-w-5xl">
          <h2 id="switch" className="text-3xl font-normal tracking-tight">Moving from Iterative in four steps</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              ["Import", "Bulk import your subscribers, plans and expiry dates."],
              ["Connect", "Add your M-Pesa Paybill, Till or bank Paybill, and run the MikroTik setup script."],
              ["Test", "Pay for one test account and watch it reconnect on its own."],
              ["Switch", "Point customers to the new payment prompt. Keep Iterative until the first cycle closes."],
            ].map(([t, d], i) => (
              <li key={t} className="border border-zinc-800 bg-zinc-900 p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">Step {i + 1}</p>
                <h3 className="mt-2 font-medium text-white">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ (mirrors the FAQPage schema) */}
      <section className="border-t border-zinc-800 bg-zinc-900 px-4 py-16 sm:px-6 lg:px-8" aria-labelledby="faq">
        <div className="mx-auto max-w-3xl">
          <h2 id="faq" className="flex items-center gap-2 text-3xl font-normal tracking-tight">
            <CircleHelp className="h-6 w-6 text-amber-300" aria-hidden />Questions ISPs ask
          </h2>
          <div className="mt-6 divide-y divide-zinc-800 border-y border-zinc-800">
            {faqs.map(([q, a]) => (
              <details key={q} className="group py-4">
                <summary className="cursor-pointer list-none font-medium text-white marker:hidden">
                  <span className="flex items-start justify-between gap-4">
                    {q}
                    <span className="text-amber-300 transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-xs text-zinc-500">
            Iterative Billing is a trademark of its owner. Prices from{" "}
            <a href={ITERATIVE.pricingUrl} rel="nofollow noopener" target="_blank" className="underline hover:text-zinc-300">Iterative&apos;s pricing page</a>, checked {ITERATIVE.checkedOnLabel}.
          </p>
        </div>
      </section>

      {/* CTA + related comparisons */}
      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="border border-amber-500/30 bg-amber-500 p-8 text-black md:p-10">
            <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <h2 className="text-2xl font-normal tracking-tight md:text-3xl">Run your real numbers through Internetily for {NETILY.trialDays} days</h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-black/70">
                  Connect one MikroTik and one M-Pesa account, take a real payment, and see the reconnection happen. Our team sets it up with you.
                </p>
              </div>
              <Link href="/#contact" className="inline-flex items-center justify-center gap-2 bg-black px-6 py-3 text-sm font-semibold text-white hover:bg-zinc-900">
                Start the free trial <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
          <div className="mt-10">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Other comparisons</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {publicAlternativePages.filter((p) => p.slug !== "iterative-billing").map((p) => (
                <Link key={p.slug} href={`/alternatives/${p.slug}`} className="border border-zinc-800 px-3 py-2 text-sm text-zinc-300 hover:border-amber-500/50 hover:text-white">
                  Internetily vs {p.competitor}
                </Link>
              ))}
              {[["Splynx", "/compare/splynx"], ["Platypus", "/compare/platypus"]].map(([name, href]) => (
                <Link key={href} href={href} className="border border-zinc-800 px-3 py-2 text-sm text-zinc-300 hover:border-amber-500/50 hover:text-white">
                  Internetily vs {name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
