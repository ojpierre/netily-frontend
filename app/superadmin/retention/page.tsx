"use client"

import { RetentionStudio } from "@/components/retention/retention-studio"
import { buildPlatformDataset, platformConfig } from "@/lib/retention/demo-platform"

export default function SuperadminRetentionPage() {
  return <RetentionStudio build={buildPlatformDataset} fallbackConfig={platformConfig} />
}
