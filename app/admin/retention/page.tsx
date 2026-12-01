"use client"

import { RetentionStudio } from "@/components/retention/retention-studio"
import { buildTenantDataset, tenantConfig } from "@/lib/retention/demo-tenant"

export default function AdminRetentionPage() {
  return <RetentionStudio build={buildTenantDataset} fallbackConfig={tenantConfig} />
}
