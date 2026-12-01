// Fixture payloads for design QA (dev gallery / ?fixture=...). Not used in production data flow.
import type { PlatformWrappedPayload, StoryData, WrappedPayload } from "./types"
import { toStoryData, toPlatformStoryData } from "./story-data"

const period = { start: "2026-01-01", end: "2026-12-02", partial: true }

export const bigIsp: WrappedPayload = {
  year: 2026,
  edition: "full",
  generated_at: "2026-12-02T02:31:00+03:00",
  period,
  currency: "KES",
  isp: { name: "Pink4 Networks", logo_url: null, brand_color: "#e11d74", joined_on: "2025-03-04", days_with_netily: 638, first_year: false },
  archetype: { id: "night_owl", title: "The Night Owl Network", line: "Your network comes alive when the city sleeps." },
  cards: [
    { id: "intro" },
    { id: "tenure", days: 638, joined_on: "2025-03-04", first_year: false },
    { id: "customers", new_customers: 318, total_active: 540, growth: 2.4, peak_month: "2026-03", peak_month_count: 61, matatus: null },
    { id: "data", bytes: 48_200_000_000_000, matches: 16067, youtube_hours: 48200, voice_notes_millions: 482.0 },
    { id: "hours", hours: 1_900_000, years: 216.9 },
    { id: "peak", at: "2026-11-14T21:00:00+03:00", concurrent: 742 },
    { id: "hotspot", sessions: 23480, unique_people: 4300, top_plan: { name: "1 Hour", price: 20, count: 9112 } },
    { id: "payments", count: 31207, every_minutes: 17, revenue: 4_100_000 },
    { id: "loyalty", repeat_rate: 61, oldest_customer_year: 2023 },
    { id: "router", name: "Kahawa-West-CCR", share_pct: 38 },
    { id: "support", resolved: 186, median_first_response_minutes: 95 },
    { id: "archetype" },
    { id: "thanks" },
    {
      id: "summary",
      highlights: [
        { key: "customers", label: "New customers", value: 318 },
        { key: "data", label: "Data delivered", value: 48_200_000_000_000, unit: "bytes" },
        { key: "payments", label: "Payments received", value: 31207 },
        { key: "hotspot", label: "Hotspot sessions", value: 23480 },
      ],
    },
  ],
}

export const tinyIsp: WrappedPayload = {
  year: 2026,
  edition: "full",
  generated_at: "2026-12-02T02:31:00+03:00",
  period,
  currency: "KES",
  isp: { name: "Mwanzo Fibre Kitale", logo_url: null, brand_color: null, joined_on: "2026-06-12", days_with_netily: 173, first_year: true },
  archetype: { id: "steady_hand", title: "The Steady Hand", line: "Reliable, consistent, always on. The best ISPs are." },
  cards: [
    { id: "intro" },
    { id: "tenure", days: 173, joined_on: "2026-06-12", first_year: true },
    { id: "customers", new_customers: 41, total_active: 41, growth: null, peak_month: "2026-09", peak_month_count: 12, matatus: 3 },
    { id: "data", bytes: 240_000_000_000, matches: 80, youtube_hours: 240, voice_notes_millions: 2.4 },
    { id: "payments", count: 212, every_minutes: 1400, revenue: 184_000 },
    { id: "archetype" },
    { id: "thanks" },
    {
      id: "summary",
      highlights: [
        { key: "customers", label: "New customers", value: 41 },
        { key: "data", label: "Data delivered", value: 240_000_000_000, unit: "bytes" },
        { key: "payments", label: "Payments received", value: 212 },
      ],
    },
  ],
}

export const hotspotIsp: WrappedPayload = {
  year: 2026,
  edition: "full",
  generated_at: "2026-12-02T02:31:00+03:00",
  period,
  currency: "KES",
  isp: { name: "Mwangaza Wi-Fi Kisumu", logo_url: null, brand_color: "#0ea5a4", joined_on: "2024-08-19", days_with_netily: 835, first_year: false },
  archetype: { id: "hotspot_hustler", title: "The Hotspot Hustler", line: "Coins, codes and connections: you made Wi-Fi a business." },
  cards: [
    { id: "intro" },
    { id: "tenure", days: 835, joined_on: "2024-08-19", first_year: false },
    { id: "data", bytes: 9_600_000_000_000, matches: 3200, youtube_hours: 9600, voice_notes_millions: 96.0 },
    { id: "hours", hours: 412_000, years: 47.0 },
    { id: "peak", at: "2026-10-31T20:00:00+03:00", concurrent: 318 },
    { id: "hotspot", sessions: 88210, unique_people: 21400, top_plan: { name: "Daily Unlimited", price: 50, count: 30211 } },
    { id: "payments", count: 88100, every_minutes: 6, revenue: 3_900_000 },
    { id: "loyalty", repeat_rate: 47, oldest_customer_year: null },
    { id: "archetype" },
    { id: "thanks" },
    {
      id: "summary",
      highlights: [
        { key: "hotspot", label: "Hotspot sessions", value: 88210 },
        { key: "data", label: "Data delivered", value: 9_600_000_000_000, unit: "bytes" },
        { key: "payments", label: "Payments received", value: 88100 },
        { key: "hours", label: "Hours online", value: 412000 },
      ],
    },
  ],
}

export const welcomeIsp: WrappedPayload = {
  year: 2026,
  edition: "welcome",
  generated_at: "2026-12-02T02:31:00+03:00",
  period,
  currency: "KES",
  isp: { name: "Baraka Connect Nakuru", logo_url: null, brand_color: "#7c3aed", joined_on: "2026-11-02", days_with_netily: 30, first_year: true },
  archetype: null,
  cards: [
    { id: "intro" },
    { id: "tenure", days: 30, joined_on: "2026-11-02", first_year: true },
    { id: "customers", new_customers: 7, total_active: 7, growth: null, peak_month: null, peak_month_count: null, matatus: 1 },
    { id: "payments", count: 12, every_minutes: 3600, revenue: 14_400 },
    { id: "thanks" },
    {
      id: "summary",
      highlights: [
        { key: "customers", label: "First customers", value: 7 },
        { key: "payments", label: "Payments received", value: 12 },
      ],
    },
  ],
}

export const platformPayload: PlatformWrappedPayload = {
  year: 2026,
  generated_at: "2026-12-02T03:10:00+03:00",
  period,
  currency: "KES",
  cards: [
    { id: "intro" },
    { id: "isps", total: 128, new_this_year: 42 },
    { id: "people", total_customers: 51234, new_customers: 18210 },
    { id: "data", bytes: 1.2e15, matches: 400000, youtube_hours: 1_200_000, voice_notes_millions: 12000.0 },
    { id: "payments", count: 912000, revenue: 210_000_000 },
    { id: "hotspot", sessions: 2_400_000, unique_people: 310000 },
    { id: "peak", concurrent: 742, at: "2026-11-14T21:00:00+03:00", isp_name: "Pink4 Networks" },
    {
      id: "towns",
      towns: [
        { name: "Nairobi", isps: 61 }, { name: "Kisumu", isps: 9 }, { name: "Mombasa", isps: 8 },
        { name: "Nakuru", isps: 7 }, { name: "Eldoret", isps: 6 }, { name: "Thika", isps: 5 },
        { name: "Kitale", isps: 4 }, { name: "Meru", isps: 3 },
      ],
    },
    {
      id: "fastest_growing",
      isps: [
        { name: "Pink4 Networks", new_customers: 318, growth: 2.4 },
        { name: "Mwangaza Wi-Fi Kisumu", new_customers: 290, growth: 1.9 },
        { name: "Kahawa Link Fibre", new_customers: 241, growth: 1.7 },
        { name: "Baraka Connect Nakuru", new_customers: 198, growth: 3.1 },
        { name: "Lakeside Net Homa Bay", new_customers: 164, growth: 1.5 },
      ],
    },
    { id: "support", resolved: 4100 },
    { id: "thanks" },
  ],
}

export type FixtureKey = "big" | "tiny" | "hotspot" | "welcome" | "platform"
export const FIXTURE_KEYS: FixtureKey[] = ["big", "tiny", "hotspot", "welcome", "platform"]

export function getFixture(key: string | null | undefined): StoryData | null {
  switch (key) {
    case "big": return toStoryData(bigIsp)
    case "tiny": return toStoryData(tinyIsp)
    case "hotspot": return toStoryData(hotspotIsp)
    case "welcome": return toStoryData(welcomeIsp)
    case "platform": return toPlatformStoryData(platformPayload)
    default: return null
  }
}
