"use client"

// Design QA gallery: every Wrapped card for every fixture, static (no auto-advance).
import React, { useMemo } from "react"
import { useAdminAuth } from "@/app/admin/admin-auth-context"
import { WrappedCardView, renderableCards } from "@/components/wrapped/cards"
import { FIXTURE_KEYS, getFixture } from "@/lib/wrapped/fixtures"
import type { CardContext, StoryData } from "@/lib/wrapped/types"
import { WrappedBrand } from "@/components/wrapped/brand"

const DEV = process.env.NODE_ENV !== "production"

function FixtureRow({ name, story }: { name: string; story: StoryData }) {
  const cards = useMemo(() => renderableCards(story), [story])
  return (
    <section className="mb-12">
      <h2 className="mb-3 text-lg font-bold text-white">
        {name} <span className="text-sm font-medium text-slate-300">· {story.isp.name} · {cards.length} cards</span>
      </h2>
      <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, 270px)" }}>
        {cards.map((card, i) => {
          const ctx: CardContext = {
            year: story.year, mode: story.mode, edition: story.edition, currency: story.currency, isp: story.isp,
            archetype: story.archetype, publicMode: false, reduced: true, index: i, total: cards.length, cards: story.cards,
          }
          return (
            <figure key={`${card.id}-${i}`} className="m-0">
              <div className="relative overflow-hidden rounded-[22px] shadow-xl ring-1 ring-white/10" style={{ width: 270, height: 480 }}>
                <WrappedCardView card={card} ctx={ctx} />
              </div>
              <figcaption className="mt-1 text-center text-xs font-semibold text-slate-300">{i + 1}. {card.id}</figcaption>
            </figure>
          )
        })}
      </div>
    </section>
  )
}

export default function WrappedGalleryPage() {
  const { user, loading } = useAdminAuth()
  const allowed = DEV || !!user?.is_superuser
  if (!DEV && loading) return null
  if (!allowed) return <div className="p-8 text-slate-700">The Wrapped gallery is for development and superusers only.</div>
  return (
    <main className="min-h-screen p-6" style={{ background: "#0b0d1a" }}>
      <WrappedBrand className="mb-3 text-sm" />
      <h1 className="mb-6 text-2xl font-extrabold text-white">Netily Wrapped gallery</h1>
      {FIXTURE_KEYS.map((key) => {
        const story = getFixture(key)
        return story ? <FixtureRow key={key} name={key} story={story} /> : null
      })}
    </main>
  )
}
