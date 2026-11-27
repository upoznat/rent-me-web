import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { OwnerProfile } from '../types/rental';

interface OwnerSuccessChartProps {
  owner: OwnerProfile;
}

interface MonthlyRow {
  month: string;
  uspesni: number;
  sporovi: number;
}

const MONTHS_SR = ['Jun', 'Jul', 'Avg', 'Sep', 'Okt', 'Nov'] as const;
const MONTH_WEIGHTS = [0.13, 0.16, 0.17, 0.16, 0.19, 0.19] as const;

function buildMonthlyTrend(
  ownerId: string,
  completedRentals: number,
  totalDisputes: number
): MonthlyRow[] {
  const seed = ownerId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const recentTotal = Math.max(6, Math.min(completedRentals, Math.round(completedRentals * 0.72)));

  let assignedSuccess = 0;
  const rows: MonthlyRow[] = MONTHS_SR.map((month, idx) => {
    const jitter = ((seed + idx * 7) % 3) - 1;
    const isLast = idx === MONTHS_SR.length - 1;
    const raw = Math.max(1, Math.round(recentTotal * MONTH_WEIGHTS[idx]) + (isLast ? 0 : jitter));
    const value = isLast ? Math.max(1, recentTotal - assignedSuccess) : raw;
    assignedSuccess += value;
    return {
      month,
      uspesni: value,
      sporovi: 0,
    };
  });

  if (totalDisputes > 0) {
    for (let i = 0; i < totalDisputes; i += 1) {
      const targetIdx = (MONTHS_SR.length - 1 - ((seed + i * 2) % MONTHS_SR.length) + MONTHS_SR.length) % MONTHS_SR.length;
      rows[targetIdx].sporovi += 1;
    }
  }

  return rows;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
}

function ChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-white dark:bg-[#0F172A] border border-[#E5E7EB] dark:border-[#334155] rounded-lg shadow-md px-3 py-2 text-xs space-y-1">
      {label && (
        <div className="font-semibold text-[#111827] dark:text-[#F9FAFB] pb-0.5 border-b border-[#F3F4F6] dark:border-[#1E293B]">
          {label} 2026.
        </div>
      )}
      {payload.map((entry, idx) => (
        <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#4B5563] dark:text-[#CBD5E1]">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: entry.color || '#10B981' }}
            />
            {entry.name}
          </span>
          <span className="font-mono tabular-nums font-bold text-[#111827] dark:text-[#F9FAFB]">
            {entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export function OwnerSuccessChart({ owner }: OwnerSuccessChartProps) {
  const completedCount = owner.completedRentals;
  const disputesCount = owner.disputesCount ?? owner.negativeRatings;
  const totalProcessed = completedCount + disputesCount;
  const successPercent =
    totalProcessed > 0 ? Math.round((completedCount / totalProcessed) * 1000) / 10 : 100;
  const formattedSuccessPercent = Number.isInteger(successPercent)
    ? `${successPercent}%`
    : `${successPercent.toFixed(1)}%`;

  const pieData = useMemo(() => {
    if (disputesCount === 0) {
      return [
        {
          name: 'Uspešno realizovani najmovi',
          value: Math.max(1, completedCount),
          color: '#10B981',
        },
      ];
    }
    return [
      {
        name: 'Uspešno realizovani najmovi',
        value: completedCount,
        color: '#10B981',
      },
      {
        name: 'Sporovi',
        value: disputesCount,
        color: '#EF4444',
      },
    ];
  }, [completedCount, disputesCount]);

  const monthlyData = useMemo(
    () => buildMonthlyTrend(owner.id, completedCount, disputesCount),
    [owner.id, completedCount, disputesCount]
  );

  return (
    <section
      aria-label={`Statistika uspešnosti najmova za ${owner.name}`}
      className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F3F4F6] dark:border-[#1F2937] pb-4">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            Reputacija i pouzdanost oglašivača
          </div>
          <h3 className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
            Odnos pozitivnih saradnji i prijavljenih prigovora
          </h3>
        </div>

        <div className="flex items-center flex-wrap gap-3 text-xs font-mono tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-[#047857] dark:text-[#34D399] font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            Uspešni: {completedCount}
          </span>
          <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
            ·
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              disputesCount > 0
                ? 'text-[#DC2626] dark:text-[#F87171]'
                : 'text-[#6B7280] dark:text-[#9CA3AF]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            Sporovi: {disputesCount}
          </span>
        </div>
      </div>

      {/* Charts grid: Donut ratio + 6-month trend bar chart */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Donut chart: Completed vs Disputes */}
        <div className="md:col-span-5 flex flex-col items-center">
          <div className="relative w-full h-[196px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={disputesCount > 0 ? 3 : 0}
                  strokeWidth={0}
                  startAngle={90}
                  endAngle={-270}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            {/* Centered KPI inside donut */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] leading-none">
                {formattedSuccessPercent}
              </span>
              <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                uspešnosti
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full pt-2 border-t border-[#F3F4F6] dark:border-[#1F2937] text-xs">
            <div className="bg-[#F7F8FA] dark:bg-[#161F2E] rounded-lg px-3 py-2">
              <div className="flex items-center gap-1.5 text-[#6B7280] dark:text-[#9CA3AF]">
                <span className="w-2 h-2 rounded-full bg-[#10B981]" aria-hidden="true" />
                Realizovani
              </div>
              <div className="text-base font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] mt-0.5">
                {completedCount}
              </div>
            </div>
            <div className="bg-[#F7F8FA] dark:bg-[#161F2E] rounded-lg px-3 py-2">
              <div className="flex items-center gap-1.5 text-[#6B7280] dark:text-[#9CA3AF]">
                <span className="w-2 h-2 rounded-full bg-[#EF4444]" aria-hidden="true" />
                Sporovi
              </div>
              <div
                className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
                  disputesCount > 0
                    ? 'text-[#DC2626] dark:text-[#F87171]'
                    : 'text-[#111827] dark:text-[#F9FAFB]'
                }`}
              >
                {disputesCount}
              </div>
            </div>
          </div>
        </div>

        {/* 6-month BarChart: Uspešni najmovi vs Sporovi */}
        <div className="md:col-span-7 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#374151] dark:text-[#D1D5DB]">
              Mesečna realizacija (poslednjih 6 meseci)
            </span>
            <div className="flex items-center gap-3 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-[#10B981]" aria-hidden="true" />
                Uspešni
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-[#EF4444]" aria-hidden="true" />
                Sporovi
              </span>
            </div>
          </div>

          <div className="w-full h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyData}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#94A3B8"
                  strokeOpacity={0.25}
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6B7280', fontSize: 11 }}
                />
                <Tooltip
                  content={<ChartTooltip />}
                  cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                />
                <Bar
                  dataKey="uspesni"
                  name="Uspešni najmovi"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="sporovi"
                  name="Sporovi"
                  fill="#EF4444"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
