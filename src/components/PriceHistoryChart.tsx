import { useId, useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { EquipmentItem, PriceHistoryPoint } from '../types/rental';
import { formatRsd } from '../data/mockMarketplace';
import { CategoryPriceTrendsD3Chart } from './CategoryPriceTrendsD3Chart';

interface PriceHistoryChartProps {
  item: EquipmentItem;
  allItems?: EquipmentItem[];
  onSelectItemById?: (equipmentId: string) => void;
  mode?: 'both' | 'history' | 'trends';
  embedded?: boolean;
}

const SERBIAN_MONTHS_SHORT = [
  'jan',
  'feb',
  'mar',
  'apr',
  'maj',
  'jun',
  'jul',
  'avg',
  'sep',
  'okt',
  'nov',
  'dec',
] as const;

function formatShortDate(isoDate: string): string {
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || !parts[1] || !parts[2]) return isoDate;
  const monthIdx = Math.max(0, Math.min(11, parts[1] - 1));
  return `${parts[2]}. ${SERBIAN_MONTHS_SHORT[monthIdx]}`;
}

function formatFullDate(isoDate: string): string {
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return isoDate;
  const monthIdx = Math.max(0, Math.min(11, parts[1] - 1));
  return `${parts[2]}. ${SERBIAN_MONTHS_SHORT[monthIdx]} ${parts[0]}.`;
}

function formatAxisPrice(value: number): string {
  if (value >= 100000) {
    return `${Math.round(value / 1000)}k`;
  }
  return value.toLocaleString('sr-RS');
}

interface ChartPoint {
  date: string;
  shortDate: string;
  fullDate: string;
  price: number;
  note?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: ChartPoint;
    value?: number;
  }>;
  avgPrice: number;
  unitLabel: string;
}

function PriceChartTooltip({ active, payload, avgPrice, unitLabel }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const diffPct = avgPrice > 0 ? Math.round(((point.price - avgPrice) / avgPrice) * 100) : 0;

  return (
    <div className="bg-white dark:bg-[#0F172A] border border-[#E5E7EB] dark:border-[#334155] rounded-lg shadow-md px-3 py-2 text-xs space-y-1">
      <div className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
        {point.fullDate}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-sm font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
          {formatRsd(point.price)}
        </span>
        {unitLabel && (
          <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">{unitLabel}</span>
        )}
      </div>
      <div
        className={`text-[11px] font-medium font-mono tabular-nums ${
          diffPct < 0
            ? 'text-[#047857] dark:text-[#34D399]'
            : diffPct > 0
              ? 'text-[#B45309] dark:text-[#FBBF24]'
              : 'text-[#6B7280] dark:text-[#9CA3AF]'
        }`}
      >
        {diffPct === 0
          ? 'Na nivou proseka'
          : diffPct < 0
            ? `${diffPct}% u odnosu na prosek`
            : `+${diffPct}% u odnosu na prosek`}
      </div>
      {point.note && (
        <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] pt-0.5 border-t border-[#F3F4F6] dark:border-[#1E293B]">
          {point.note}
        </div>
      )}
    </div>
  );
}

export function PriceHistoryChart({
  item,
  allItems = [],
  onSelectItemById,
  mode = 'both',
  embedded = false,
}: PriceHistoryChartProps) {
  const gradientId = useId().replace(/:/g, '');
  const section = item.section ?? 'iznajmljivanje';
  const currentBasePrice =
    section === 'kupovina_prodaja'
      ? (item.salePrice ?? item.pricePerDay)
      : section === 'usluge'
        ? (item.serviceRate ?? item.pricePerDay)
        : (item.rates?.day ?? item.pricePerDay);

  const chartData = useMemo<ChartPoint[]>(() => {
    const rawHistory: PriceHistoryPoint[] = item.priceHistory ?? [];
    if (rawHistory.length < 2) return [];

    const sorted = [...rawHistory].sort((a, b) => a.date.localeCompare(b.date));
    const points = sorted.map((entry) => ({
      date: entry.date,
      shortDate: formatShortDate(entry.date),
      fullDate: formatFullDate(entry.date),
      price: entry.price,
      note: entry.note,
    }));

    // Ensure the last point reflects the live current base price if edited
    const last = points[points.length - 1];
    if (last && last.price !== currentBasePrice) {
      points.push({
        date: item.availabilityUpdatedAt ?? last.date,
        shortDate: 'Sada',
        fullDate: 'Trenutna cena',
        price: currentBasePrice,
        note: 'Aktuelna cena oglasa',
      });
    }

    return points;
  }, [item.priceHistory, item.availabilityUpdatedAt, currentBasePrice]);

  const stats = useMemo(() => {
    if (chartData.length < 2) return null;
    const prices = chartData.map((p) => p.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const avgPrice = Math.round(prices.reduce((sum, v) => sum + v, 0) / prices.length);
    const firstPrice = prices[0];
    const currentPrice = prices[prices.length - 1];
    const deltaFromFirst = currentPrice - firstPrice;
    const deltaFromFirstPct =
      firstPrice > 0 ? Math.round(((currentPrice - firstPrice) / firstPrice) * 100) : 0;
    const deltaFromAvgPct =
      avgPrice > 0 ? Math.round(((currentPrice - avgPrice) / avgPrice) * 100) : 0;

    let verdict: 'favorable' | 'stable' | 'elevated' = 'stable';
    if (currentPrice <= minPrice || deltaFromAvgPct <= -4) {
      verdict = 'favorable';
    } else if (deltaFromAvgPct >= 4) {
      verdict = 'elevated';
    }

    const padding = Math.max(100, Math.round((maxPrice - minPrice) * 0.25) || Math.round(avgPrice * 0.08));
    const yMin = Math.max(0, Math.floor((minPrice - padding) / 100) * 100);
    const yMax = Math.ceil((maxPrice + padding) / 100) * 100;

    return {
      minPrice,
      maxPrice,
      avgPrice,
      firstPrice,
      currentPrice,
      deltaFromFirst,
      deltaFromFirstPct,
      deltaFromAvgPct,
      verdict,
      yMin,
      yMax,
    };
  }, [chartData]);

  const hasListingHistory = Boolean(stats && chartData.length >= 2);

  const unitLabel =
    section === 'iznajmljivanje'
      ? '/ dan'
      : section === 'usluge'
        ? item.servicePricingLabel || 'po dolasku'
        : '';

  const strokeColor =
    stats?.verdict === 'favorable'
      ? '#059669'
      : stats?.verdict === 'elevated'
        ? '#D97706'
        : '#1D4ED8';

  const verdictLabel = !stats
    ? ''
    : stats.verdict === 'favorable'
      ? stats.currentPrice <= stats.minPrice && stats.deltaFromFirst < 0
        ? `Povoljna cena · Najniža dosad (${stats.deltaFromFirstPct}%)`
        : `Povoljna cena · ${Math.abs(stats.deltaFromAvgPct)}% ispod proseka`
      : stats.verdict === 'elevated'
        ? `Viša cena · +${stats.deltaFromAvgPct}% iznad proseka`
        : 'Stabilna cena · U nivou proseka';

  const showHistory = mode === 'both' || mode === 'history';
  const showTrends = mode === 'both' || mode === 'trends';

  const wrapperClassName = embedded
    ? 'space-y-6'
    : 'bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-5 space-y-6';

  return (
    <section
      aria-label={
        mode === 'history'
          ? 'Istorija promene cene oglasa'
          : mode === 'trends'
            ? 'Trendovi cena u kategoriji'
            : 'Kretanje cene oglasa i trendovi u kategoriji'
      }
      className={wrapperClassName}
    >
      {showHistory && hasListingHistory && stats && (
        <div className="space-y-4">
      {/* Compact header & price favorability verdict */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Istorija promene cene
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            {section === 'iznajmljivanje'
              ? 'Kretanje dnevne cene (RSD / dan) · isprekidana linija označava prosek'
              : section === 'kupovina_prodaja'
                ? 'Kretanje prodajne cene (RSD) · isprekidana linija označava prosek'
                : 'Kretanje cene usluge (RSD) · isprekidana linija označava prosek'}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
            stats.verdict === 'favorable'
              ? 'text-[#047857] dark:text-[#34D399]'
              : stats.verdict === 'elevated'
                ? 'text-[#B45309] dark:text-[#FBBF24]'
                : 'text-[#1D4ED8] dark:text-[#60A5FA]'
          }`}
        >
          {stats.verdict === 'favorable' ? (
            <TrendingDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : stats.verdict === 'elevated' ? (
            <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Minus className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          {verdictLabel}
        </span>
      </div>

      {/* Compact Recharts area line graph */}
      <div className="w-full h-[175px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id={`price-fill-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.22} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#94A3B8"
              strokeOpacity={0.22}
            />
            <XAxis
              dataKey="shortDate"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#6B7280', fontSize: 11 }}
              dy={6}
            />
            <YAxis
              domain={[stats.yMin, stats.yMax]}
              axisLine={false}
              tickLine={false}
              tickFormatter={formatAxisPrice}
              tick={{ fill: '#6B7280', fontSize: 11 }}
              width={56}
            />
            <Tooltip
              content={<PriceChartTooltip avgPrice={stats.avgPrice} unitLabel={unitLabel} />}
              cursor={{ stroke: '#94A3B8', strokeDasharray: '3 3', strokeOpacity: 0.5 }}
            />
            <ReferenceLine
              y={stats.avgPrice}
              stroke="#94A3B8"
              strokeDasharray="4 4"
              strokeOpacity={0.65}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke={strokeColor}
              strokeWidth={2.25}
              fill={`url(#price-fill-${gradientId})`}
              dot={{ r: 3.5, fill: strokeColor, strokeWidth: 1.5, stroke: '#FFFFFF' }}
              activeDot={{ r: 5, fill: strokeColor, strokeWidth: 2, stroke: '#FFFFFF' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Compact min / avg / max reference row */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#F3F4F6] dark:border-[#1F2937] text-xs">
        <div>
          <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Najniža</span>
          <span className="font-mono tabular-nums font-semibold text-[#047857] dark:text-[#34D399]">
            {formatRsd(stats.minPrice)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Prosečna</span>
          <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB]">
            {formatRsd(stats.avgPrice)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Najviša</span>
          <span className="font-mono tabular-nums font-semibold text-[#4B5563] dark:text-[#D1D5DB]">
            {formatRsd(stats.maxPrice)}
          </span>
        </div>
      </div>
        </div>
      )}

      {showHistory && !hasListingHistory && mode === 'history' && (
        <div className="py-6 text-center space-y-1.5">
          <p className="text-sm font-medium text-[#111827] dark:text-[#F9FAFB]">
            Nema zabeleženih promena cene
          </p>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Za ovaj oglas cena do sada nije menjana, pa grafikon istorije još nije dostupan.
          </p>
        </div>
      )}

      {/* D3.js visualization of similar listings price trends in the same category */}
      {showTrends && (
        <div
          className={
            showHistory && hasListingHistory
              ? 'border-t border-[#E5E7EB] dark:border-[#263244] pt-5'
              : ''
          }
        >
          <CategoryPriceTrendsD3Chart
            item={item}
            allItems={allItems}
            onSelectItemById={onSelectItemById}
          />
        </div>
      )}
    </section>
  );
}
