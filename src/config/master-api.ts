import { siteIdentity } from '@/config/site.identity'

// Without a default, a missing .env makes every feed silently render as empty.
const DEFAULT_MASTER_API_URL = 'https://masterpanel.seoparadox.com'

export const MASTER_API_BASE = (
  process.env.NEXT_PUBLIC_MASTER_PANEL_URL ||
  process.env.NEXT_PUBLIC_MASTER_API_URL ||
  DEFAULT_MASTER_API_URL
).replace(/\/$/, '')

export const MASTER_SITE_CODE = siteIdentity.code
