import { EquipmentItem } from '../types/rental';

export interface TrendPoint {
  date: Date;
  isoDate: string;
  price: number;
}

export interface PeerTrendSeries {
  id: string;
  title: string;
  shortLabel: string;
  city: string;
  isRealListing: boolean;
  points: TrendPoint[];
  latestPrice: number;
}

export interface CategoryBandPoint {
  date: Date;
  isoDate: string;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
}

export interface CategoryPriceTrendsData {
  timelineIso: string[];
  currentSeries: TrendPoint[];
  peerSeries: PeerTrendSeries[];
  categoryBands: CategoryBandPoint[];
  summary: {
    currentPrice: number;
    categoryAvgNow: number;
    categoryMinNow: number;
    categoryMaxNow: number;
    diffFromAvgPct: number;
    position: 'below' | 'average' | 'above';
    realPeersCount: number;
    totalPeersCount: number;
  };
}

export function getListingBasePrice(item: EquipmentItem): number {
  const section = item.section ?? 'iznajmljivanje';
  if (section === 'kupovina_prodaja') return item.salePrice ?? item.pricePerDay;
  if (section === 'usluge') return item.serviceRate ?? item.pricePerDay;
  return item.rates?.day ?? item.pricePerDay;
}

export interface WeeklyPriceChange {
  direction: 'up' | 'down';
  deltaPct: number;
  deltaRsd: number;
  previousPrice: number;
  currentPrice: number;
}

export function getWeeklyPriceChange(item: EquipmentItem): WeeklyPriceChange | null {
  const raw = item.priceHistory ?? [];
  if (raw.length < 2) return null;

  const sorted = [...raw].sort((a, b) => a.date.localeCompare(b.date));
  const currentPrice = getListingBasePrice(item);
  const lastEntry = sorted[sorted.length - 1];

  // If the live price was edited after the last recorded point, compare directly to that point
  if (lastEntry && lastEntry.price !== currentPrice && lastEntry.price > 0) {
    const deltaRsd = currentPrice - lastEntry.price;
    const deltaPct = Math.round((deltaRsd / lastEntry.price) * 100);
    if (deltaPct === 0) return null;
    return {
      direction: deltaRsd < 0 ? 'down' : 'up',
      deltaPct,
      deltaRsd,
      previousPrice: lastEntry.price,
      currentPrice,
    };
  }

  // Otherwise compare the latest recorded price against the price from at least 7 days earlier
  const latestMs = parseIsoToDate(lastEntry.date).getTime();
  const weekCutoffMs = latestMs - 7 * 24 * 60 * 60 * 1000;

  let referenceEntry = sorted[sorted.length - 2];
  for (let i = sorted.length - 2; i >= 0; i -= 1) {
    const candidateMs = parseIsoToDate(sorted[i].date).getTime();
    if (candidateMs <= weekCutoffMs) {
      referenceEntry = sorted[i];
      break;
    }
  }

  if (!referenceEntry || referenceEntry.price <= 0) return null;
  const deltaRsd = currentPrice - referenceEntry.price;
  const deltaPct = Math.round((deltaRsd / referenceEntry.price) * 100);
  if (deltaPct === 0) return null;

  return {
    direction: deltaRsd < 0 ? 'down' : 'up',
    deltaPct,
    deltaRsd,
    previousPrice: referenceEntry.price,
    currentPrice,
  };
}

function parseIsoToDate(isoDate: string): Date {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number);
  return new Date(year || 2026, Math.max(0, (month || 1) - 1), day || 1);
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function roundToMarketStep(value: number): number {
  if (value >= 100000) return Math.max(1000, Math.round(value / 1000) * 1000);
  if (value >= 10000) return Math.max(500, Math.round(value / 500) * 500);
  return Math.max(100, Math.round(value / 50) * 50);
}

const DEFAULT_TIMELINE_ISO = [
  '2026-09-12',
  '2026-10-04',
  '2026-10-24',
  '2026-11-10',
  '2026-11-26',
] as const;

const BENCHMARK_PROFILES = [
  {
    city: 'Beograd',
    label: 'Sličan oglas · Beograd',
    levelFactor: 1.11,
    multipliers: [1.06, 1.04, 1.02, 1.01, 1.0],
  },
  {
    city: 'Novi Sad',
    label: 'Sličan oglas · Novi Sad',
    levelFactor: 0.96,
    multipliers: [1.02, 1.01, 0.99, 1.0, 1.0],
  },
  {
    city: 'Niš',
    label: 'Sličan oglas · Niš',
    levelFactor: 0.89,
    multipliers: [0.97, 0.99, 1.0, 1.01, 1.0],
  },
  {
    city: 'Kragujevac',
    label: 'Sličan oglas · Kragujevac',
    levelFactor: 1.05,
    multipliers: [1.04, 1.02, 1.03, 1.01, 1.0],
  },
] as const;

function interpolatePriceAtDate(
  sortedPoints: { isoDate: string; price: number }[],
  targetIso: string
): number {
  if (sortedPoints.length === 0) return 0;
  if (sortedPoints.length === 1) return sortedPoints[0].price;

  const targetMs = parseIsoToDate(targetIso).getTime();
  const firstMs = parseIsoToDate(sortedPoints[0].isoDate).getTime();
  const lastMs = parseIsoToDate(sortedPoints[sortedPoints.length - 1].isoDate).getTime();

  if (targetMs <= firstMs) return sortedPoints[0].price;
  if (targetMs >= lastMs) return sortedPoints[sortedPoints.length - 1].price;

  for (let i = 0; i < sortedPoints.length - 1; i += 1) {
    const p0 = sortedPoints[i];
    const p1 = sortedPoints[i + 1];
    const ms0 = parseIsoToDate(p0.isoDate).getTime();
    const ms1 = parseIsoToDate(p1.isoDate).getTime();
    if (targetMs >= ms0 && targetMs <= ms1) {
      if (ms1 === ms0) return p1.price;
      const ratio = (targetMs - ms0) / (ms1 - ms0);
      return roundToMarketStep(p0.price + (p1.price - p0.price) * ratio);
    }
  }

  return sortedPoints[sortedPoints.length - 1].price;
}

function buildListingRawPoints(item: EquipmentItem): { isoDate: string; price: number }[] {
  const currentPrice = getListingBasePrice(item);
  const raw = item.priceHistory ?? [];
  if (raw.length >= 2) {
    const sorted = [...raw]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((entry) => ({ isoDate: entry.date.slice(0, 10), price: entry.price }));
    const last = sorted[sorted.length - 1];
    if (last && last.price !== currentPrice) {
      const nextDate = (item.availabilityUpdatedAt ?? '2026-11-26').slice(0, 10);
      if (nextDate > last.isoDate) {
        sorted.push({ isoDate: nextDate, price: currentPrice });
      } else {
        sorted[sorted.length - 1] = { isoDate: last.isoDate, price: currentPrice };
      }
    }
    return sorted;
  }

  return DEFAULT_TIMELINE_ISO.map((isoDate) => ({
    isoDate,
    price: currentPrice,
  }));
}

function shortenTitle(title: string): string {
  const cleaned = title.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 30) return cleaned;
  return `${cleaned.slice(0, 29).trimEnd()}…`;
}

export function buildCategoryPriceTrends(
  item: EquipmentItem,
  allItems: EquipmentItem[]
): CategoryPriceTrendsData {
  const currentPrice = getListingBasePrice(item);
  const currentRaw = buildListingRawPoints(item);

  // Collect real peers from the same section & category
  const realPeers = allItems.filter(
    (candidate) =>
      candidate.id !== item.id &&
      (candidate.section ?? 'iznajmljivanje') === (item.section ?? 'iznajmljivanje') &&
      candidate.category === item.category
  );

  // Build unified 5-point sorted timeline anchored to item's own history or default checkpoints
  const dateSet = new Set<string>(DEFAULT_TIMELINE_ISO);
  if (item.priceHistory && item.priceHistory.length >= 2) {
    dateSet.clear();
    for (const pt of currentRaw) {
      dateSet.add(pt.isoDate);
    }
    // Ensure at least 4 checkpoints for smooth D3 curves
    if (dateSet.size < 4) {
      for (const fallback of DEFAULT_TIMELINE_ISO) {
        dateSet.add(fallback);
        if (dateSet.size >= 5) break;
      }
    }
  }
  const timelineIso = Array.from(dateSet).sort((a, b) => a.localeCompare(b));

  const currentSeries: TrendPoint[] = timelineIso.map((isoDate, idx) => ({
    date: parseIsoToDate(isoDate),
    isoDate,
    price:
      idx === timelineIso.length - 1
        ? currentPrice
        : interpolatePriceAtDate(currentRaw, isoDate),
  }));

  const peerSeries: PeerTrendSeries[] = [];

  // 1. Add real catalog peers
  for (const peer of realPeers.slice(0, 4)) {
    const peerRaw = buildListingRawPoints(peer);
    const peerPriceNow = getListingBasePrice(peer);
    const points: TrendPoint[] = timelineIso.map((isoDate, idx) => ({
      date: parseIsoToDate(isoDate),
      isoDate,
      price:
        idx === timelineIso.length - 1
          ? peerPriceNow
          : interpolatePriceAtDate(peerRaw, isoDate),
    }));
    peerSeries.push({
      id: peer.id,
      title: peer.title,
      shortLabel: shortenTitle(peer.title),
      city: peer.city.split('-')[0],
      isRealListing: true,
      points,
      latestPrice: peerPriceNow,
    });
  }

  // 2. Supplement with deterministic market comparables from the same category when fewer than 3 real peers exist
  const targetPeersCount = 3;
  const neededBenchmarks = Math.max(0, targetPeersCount - peerSeries.length);
  if (neededBenchmarks > 0) {
    const seedHash = hashString(`${item.section}:${item.category}`);
    // Anchor benchmark market mean slightly above or near item's initial price so comparisons feel authentic
    const itemAnchor =
      currentRaw.length >= 2
        ? Math.round(currentRaw.reduce((sum, pt) => sum + pt.price, 0) / currentRaw.length)
        : currentPrice;
    const realPeerPrices = peerSeries.map((p) => p.latestPrice);
    const marketAnchor =
      realPeerPrices.length > 0
        ? Math.round(
            (itemAnchor + realPeerPrices.reduce((s, v) => s + v, 0)) /
              (realPeerPrices.length + 1)
          )
        : itemAnchor;

    for (let i = 0; i < neededBenchmarks; i += 1) {
      const profileIdx = (seedHash + i) % BENCHMARK_PROFILES.length;
      const profile = BENCHMARK_PROFILES[profileIdx];
      const jitter = (((seedHash >> (i * 3)) % 9) - 4) * 0.01; // -4% to +4%
      const basePeerNow = roundToMarketStep(marketAnchor * (profile.levelFactor + jitter));

      const points: TrendPoint[] = timelineIso.map((isoDate, tIdx) => {
        const multIdx = Math.min(
          profile.multipliers.length - 1,
          Math.round((tIdx / Math.max(1, timelineIso.length - 1)) * (profile.multipliers.length - 1))
        );
        const rawVal =
          tIdx === timelineIso.length - 1
            ? basePeerNow
            : roundToMarketStep(basePeerNow * profile.multipliers[multIdx]);
        return {
          date: parseIsoToDate(isoDate),
          isoDate,
          price: rawVal,
        };
      });

      peerSeries.push({
        id: `bench-${item.id}-${i}`,
        title: `${profile.label} (${item.category})`,
        shortLabel: profile.label,
        city: profile.city,
        isRealListing: false,
        points,
        latestPrice: basePeerNow,
      });
    }
  }

  // Compute category average and min-max corridor at each timestamp across all similar listings
  const categoryBands: CategoryBandPoint[] = timelineIso.map((isoDate, idx) => {
    const peerPricesAtDate = peerSeries.map((p) => p.points[idx]?.price ?? p.latestPrice);
    const minPrice = Math.min(...peerPricesAtDate);
    const maxPrice = Math.max(...peerPricesAtDate);
    const avgPrice = Math.round(
      peerPricesAtDate.reduce((sum, v) => sum + v, 0) / Math.max(1, peerPricesAtDate.length)
    );
    return {
      date: parseIsoToDate(isoDate),
      isoDate,
      avgPrice,
      minPrice,
      maxPrice,
    };
  });

  const latestBand = categoryBands[categoryBands.length - 1];
  const categoryAvgNow = latestBand?.avgPrice ?? currentPrice;
  const categoryMinNow = latestBand?.minPrice ?? currentPrice;
  const categoryMaxNow = latestBand?.maxPrice ?? currentPrice;

  const diffFromAvgPct =
    categoryAvgNow > 0
      ? Math.round(((currentPrice - categoryAvgNow) / categoryAvgNow) * 100)
      : 0;

  let position: 'below' | 'average' | 'above' = 'average';
  if (diffFromAvgPct <= -4) {
    position = 'below';
  } else if (diffFromAvgPct >= 4) {
    position = 'above';
  }

  return {
    timelineIso,
    currentSeries,
    peerSeries,
    categoryBands,
    summary: {
      currentPrice,
      categoryAvgNow,
      categoryMinNow,
      categoryMaxNow,
      diffFromAvgPct,
      position,
      realPeersCount: realPeers.length,
      totalPeersCount: peerSeries.length,
    },
  };
}
