import { EquipmentItem, FeaturedPlanId } from '../types/rental';

export type ListingTierId = 'tier-10' | 'tier-20' | 'tier-50' | 'tier-100' | 'tier-500';

export interface ListingPricingTier {
  id: ListingTierId;
  name: string;
  maxListings: number;
  monthlyPriceRsd: number;
  description: string;
  isFreeTier: boolean;
}

export interface FeaturedPromoPlan {
  id: FeaturedPlanId;
  name: string;
  durationDays: 7 | 14 | 30;
  priceRsd: number;
  description: string;
}

export interface ListingPricingConfig {
  freeListingsLimit: number;
  singleExtraListingPriceRsd: number;
  indicativeNotice: string;
  updatedAt: string;
  updatedBy: string;
  tiers: ListingPricingTier[];
  featuredPlans: FeaturedPromoPlan[];
}

export interface AdvertiserSubscriptionState {
  activeTierId: ListingTierId;
  extraListingCredits: number;
  activatedAt?: string;
}

export type AdminAuthMode = 'env' | 'claimed' | 'unclaimed';

export interface AdminAuthStatus {
  mode: AdminAuthMode;
  authenticated: boolean;
}

export const FREE_LISTINGS_LIMIT = 10;

export const DEFAULT_FEATURED_PLANS: FeaturedPromoPlan[] = [
  {
    id: 'featured-7',
    name: 'Istaknuto 7 dana',
    durationDays: 7,
    priceRsd: 690,
    description: 'Pozicija u sekciji Istaknuti oglasi na naslovnoj strani 7 dana.',
  },
  {
    id: 'featured-14',
    name: 'Istaknuto 14 dana',
    durationDays: 14,
    priceRsd: 1190,
    description: 'Dve nedelje na naslovnoj strani sa nižom dnevnom cenom promocije.',
  },
  {
    id: 'featured-30',
    name: 'Istaknuto 30 dana',
    durationDays: 30,
    priceRsd: 1990,
    description: 'Ceo mesec na naslovnoj strani za maksimalan broj pregleda i upita.',
  },
];

export const DEFAULT_LISTING_PRICING_CONFIG: ListingPricingConfig = {
  freeListingsLimit: FREE_LISTINGS_LIMIT,
  singleExtraListingPriceRsd: 250,
  indicativeNotice:
    'Cene paketa i plaćenog isticanja na naslovnoj strani su trenutno orijentacione i administrator sajta ih može ažurirati u svakom trenutku.',
  updatedAt: '2026-11-26T00:00:00.000Z',
  updatedBy: 'Podrazumevani cenovnik',
  tiers: [
    {
      id: 'tier-10',
      name: 'Start 10',
      maxListings: 10,
      monthlyPriceRsd: 0,
      description: 'Do 10 oglasa po oglašivaču potpuno besplatno, bez mesečne naknade.',
      isFreeTier: true,
    },
    {
      id: 'tier-20',
      name: 'Pro 20',
      maxListings: 20,
      monthlyPriceRsd: 1900,
      description: 'Za aktivne oglašivače sa više nekretnina, vozila, alata ili opreme.',
      isFreeTier: false,
    },
    {
      id: 'tier-50',
      name: 'Biznis 50',
      maxListings: 50,
      monthlyPriceRsd: 3900,
      description: 'Za agencije, rent-a-car servise, radionice i manje timove.',
      isFreeTier: false,
    },
    {
      id: 'tier-100',
      name: 'Studio 100',
      maxListings: 100,
      monthlyPriceRsd: 6900,
      description: 'Za profesionalne rentale i firme sa većim inventarom.',
      isFreeTier: false,
    },
    {
      id: 'tier-500',
      name: 'Enterprise 500',
      maxListings: 500,
      monthlyPriceRsd: 24900,
      description: 'Za velike distributere, lance iznajmljivanja i profesionalne kataloge.',
      isFreeTier: false,
    },
  ],
  featuredPlans: DEFAULT_FEATURED_PLANS,
};

export const DEFAULT_ADVERTISER_SUBSCRIPTION: AdvertiserSubscriptionState = {
  activeTierId: 'tier-10',
  extraListingCredits: 0,
};

const SUBSCRIPTION_STORAGE_KEY = 'rentirajme_advertiser_subscription_v1';
const PRICING_CACHE_STORAGE_KEY = 'rentirajme_listing_pricing_cache_v1';

export function loadAdvertiserSubscription(): AdvertiserSubscriptionState {
  try {
    const raw = localStorage.getItem(SUBSCRIPTION_STORAGE_KEY);
    if (!raw) return DEFAULT_ADVERTISER_SUBSCRIPTION;
    const parsed = JSON.parse(raw) as Partial<AdvertiserSubscriptionState>;
    const validIds = new Set<ListingTierId>([
      'tier-10',
      'tier-20',
      'tier-50',
      'tier-100',
      'tier-500',
    ]);
    const activeTierId =
      parsed.activeTierId && validIds.has(parsed.activeTierId)
        ? parsed.activeTierId
        : 'tier-10';
    const extraCredits =
      typeof parsed.extraListingCredits === 'number' &&
      Number.isFinite(parsed.extraListingCredits) &&
      parsed.extraListingCredits >= 0
        ? Math.floor(parsed.extraListingCredits)
        : 0;
    return {
      activeTierId,
      extraListingCredits: extraCredits,
      activatedAt: typeof parsed.activatedAt === 'string' ? parsed.activatedAt : undefined,
    };
  } catch {
    return DEFAULT_ADVERTISER_SUBSCRIPTION;
  }
}

export function saveAdvertiserSubscription(sub: AdvertiserSubscriptionState): void {
  try {
    localStorage.setItem(SUBSCRIPTION_STORAGE_KEY, JSON.stringify(sub));
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizePricingConfig(
  raw: Partial<ListingPricingConfig> | null | undefined
): ListingPricingConfig {
  if (!raw || !Array.isArray(raw.tiers) || raw.tiers.length !== 5) {
    return DEFAULT_LISTING_PRICING_CONFIG;
  }
  const featuredPlans =
    Array.isArray(raw.featuredPlans) && raw.featuredPlans.length === 3
      ? raw.featuredPlans
      : DEFAULT_FEATURED_PLANS;
  return {
    freeListingsLimit: raw.freeListingsLimit ?? FREE_LISTINGS_LIMIT,
    singleExtraListingPriceRsd:
      typeof raw.singleExtraListingPriceRsd === 'number'
        ? raw.singleExtraListingPriceRsd
        : DEFAULT_LISTING_PRICING_CONFIG.singleExtraListingPriceRsd,
    indicativeNotice: raw.indicativeNotice || DEFAULT_LISTING_PRICING_CONFIG.indicativeNotice,
    updatedAt: raw.updatedAt || DEFAULT_LISTING_PRICING_CONFIG.updatedAt,
    updatedBy: raw.updatedBy || DEFAULT_LISTING_PRICING_CONFIG.updatedBy,
    tiers: raw.tiers,
    featuredPlans,
  };
}

export function loadCachedPricingConfig(): ListingPricingConfig {
  try {
    const raw = localStorage.getItem(PRICING_CACHE_STORAGE_KEY);
    if (!raw) return DEFAULT_LISTING_PRICING_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ListingPricingConfig>;
    return normalizePricingConfig(parsed);
  } catch {
    return DEFAULT_LISTING_PRICING_CONFIG;
  }
}

export function saveCachedPricingConfig(config: ListingPricingConfig): void {
  try {
    localStorage.setItem(PRICING_CACHE_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTierById(
  config: ListingPricingConfig,
  tierId: ListingTierId
): ListingPricingTier {
  return config.tiers.find((tier) => tier.id === tierId) ?? config.tiers[0];
}

export function getEffectiveQuotaLimit(
  subscription: AdvertiserSubscriptionState,
  config: ListingPricingConfig
): number {
  const activeTier = getTierById(config, subscription.activeTierId);
  return activeTier.maxListings + Math.max(0, subscription.extraListingCredits);
}

export function getNextUpgradeTier(
  currentLimit: number,
  config: ListingPricingConfig
): ListingPricingTier | null {
  const sorted = [...config.tiers].sort((a, b) => a.maxListings - b.maxListings);
  return sorted.find((tier) => tier.maxListings > currentLimit) ?? null;
}

export function getRecommendedTierForCount(
  listingCount: number,
  config: ListingPricingConfig
): ListingPricingTier {
  const sorted = [...config.tiers].sort((a, b) => a.maxListings - b.maxListings);
  return (
    sorted.find((tier) => tier.maxListings >= Math.max(1, listingCount)) ??
    sorted[sorted.length - 1]
  );
}

export function getUnitPricePerListing(tier: ListingPricingTier): number {
  if (tier.isFreeTier || tier.monthlyPriceRsd <= 0 || tier.maxListings <= 0) return 0;
  return Math.round(tier.monthlyPriceRsd / tier.maxListings);
}

export function getScalingSavingsPercent(
  tier: ListingPricingTier,
  tiers: ListingPricingTier[]
): number {
  if (tier.isFreeTier || tier.monthlyPriceRsd <= 0) return 0;
  const basePaidTier = tiers.find((t) => !t.isFreeTier && t.monthlyPriceRsd > 0);
  if (!basePaidTier || basePaidTier.id === tier.id) return 0;
  const baseUnit = basePaidTier.monthlyPriceRsd / basePaidTier.maxListings;
  const currentUnit = tier.monthlyPriceRsd / tier.maxListings;
  if (baseUnit <= 0 || currentUnit >= baseUnit) return 0;
  return Math.round(((baseUnit - currentUnit) / baseUnit) * 100);
}

export function formatPricingTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}. u ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeFeaturedUntilDate(durationDays: number, baseIso?: string): string {
  const todayIso = getLocalTodayIso();
  const startIso = baseIso && baseIso > todayIso ? baseIso : todayIso;
  const parts = startIso.split('-').map(Number);
  const date =
    parts.length === 3 && parts.every((n) => Number.isFinite(n))
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
  date.setDate(date.getDate() + Math.max(1, Math.floor(durationDays)));
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isListingCurrentlyFeatured(item: EquipmentItem): boolean {
  if (!item.isFeatured || item.available === false) return false;
  if (!item.featuredUntil) return true;
  return item.featuredUntil >= getLocalTodayIso();
}

export function getFeaturedDaysRemaining(item: EquipmentItem): number {
  if (!isListingCurrentlyFeatured(item) || !item.featuredUntil) return 0;
  const todayParts = getLocalTodayIso().split('-').map(Number);
  const endParts = item.featuredUntil.split('-').map(Number);
  if (todayParts.length !== 3 || endParts.length !== 3) return 0;
  const startMs = new Date(todayParts[0], todayParts[1] - 1, todayParts[2]).getTime();
  const endMs = new Date(endParts[0], endParts[1] - 1, endParts[2]).getTime();
  return Math.max(1, Math.ceil((endMs - startMs) / (1000 * 60 * 60 * 24)));
}

export function getFeaturedPlanById(
  config: ListingPricingConfig,
  planId: FeaturedPlanId
): FeaturedPromoPlan {
  const plans = config.featuredPlans?.length ? config.featuredPlans : DEFAULT_FEATURED_PLANS;
  return plans.find((plan) => plan.id === planId) ?? plans[0];
}

export function formatFeaturedDate(isoDate?: string): string {
  if (!isoDate) return '';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}.`;
}

export async function fetchPricingConfig(): Promise<ListingPricingConfig> {
  const res = await fetch('/api/pricing', {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Nije moguće učitati cenovnik sa servera.');
  }
  const raw = (await res.json()) as Partial<ListingPricingConfig>;
  const data = normalizePricingConfig(raw);
  saveCachedPricingConfig(data);
  return data;
}

export async function fetchAdminStatus(token: string | null): Promise<AdminAuthStatus> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch('/api/admin/status', { headers });
  if (!res.ok) {
    throw new Error('Provera administratorskog statusa nije uspela.');
  }
  return (await res.json()) as AdminAuthStatus;
}

export async function claimAdminPasscode(
  password: string
): Promise<{ token: string; mode: AdminAuthMode }> {
  const res = await fetch('/api/admin/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json()) as { token?: string; mode?: AdminAuthMode; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Podešavanje administratorske lozinke nije uspelo.');
  }
  return { token: data.token, mode: data.mode ?? 'claimed' };
}

export async function loginAdmin(
  password: string
): Promise<{ token: string; mode: AdminAuthMode }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json()) as { token?: string; mode?: AdminAuthMode; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Neispravna administratorska lozinka.');
  }
  return { token: data.token, mode: data.mode ?? 'claimed' };
}

export async function logoutAdmin(token: string | null): Promise<void> {
  if (!token) return;
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Ignore network error on logout
  }
}

export async function saveAdminPricingConfig(
  token: string,
  payload: Pick<
    ListingPricingConfig,
    'singleExtraListingPriceRsd' | 'indicativeNotice' | 'tiers' | 'featuredPlans'
  >
): Promise<ListingPricingConfig> {
  const res = await fetch('/api/admin/pricing', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as Partial<ListingPricingConfig> & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Čuvanje izmenjenih cena nije uspelo.');
  }
  const normalized = normalizePricingConfig(data);
  saveCachedPricingConfig(normalized);
  return normalized;
}

export async function resetAdminPricingConfig(token: string): Promise<ListingPricingConfig> {
  const res = await fetch('/api/admin/pricing/reset', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  const data = (await res.json()) as Partial<ListingPricingConfig> & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Vraćanje podrazumevanih cena nije uspelo.');
  }
  const normalized = normalizePricingConfig(data);
  saveCachedPricingConfig(normalized);
  return normalized;
}
