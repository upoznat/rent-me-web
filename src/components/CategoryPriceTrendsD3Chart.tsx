import { useEffect, useId, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { BarChart3, ExternalLink, Layers, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { EquipmentItem } from '../types/rental';
import { formatRsd } from '../data/mockMarketplace';
import {
  CategoryBandPoint,
  TrendPoint,
  buildCategoryPriceTrends,
} from '../services/categoryPriceTrends';

interface CategoryPriceTrendsD3ChartProps {
  item: EquipmentItem;
  allItems: EquipmentItem[];
  onSelectItemById?: (equipmentId: string) => void;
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

function formatSerbianDateShort(date: Date): string {
  const day = date.getDate();
  const month = SERBIAN_MONTHS_SHORT[date.getMonth()] ?? '';
  return `${day}. ${month}`;
}

function formatSerbianDateFull(date: Date): string {
  const day = date.getDate();
  const month = SERBIAN_MONTHS_SHORT[date.getMonth()] ?? '';
  return `${day}. ${month} ${date.getFullYear()}.`;
}

function formatAxisRsd(value: number): string {
  if (value >= 100000) return `${Math.round(value / 1000)}k`;
  return value.toLocaleString('sr-RS');
}

function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

export function CategoryPriceTrendsD3Chart({
  item,
  allItems,
  onSelectItemById,
}: CategoryPriceTrendsD3ChartProps) {
  const chartUid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(640);
  const [showIndividualPeers, setShowIndividualPeers] = useState<boolean>(true);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [highlightedPeerId, setHighlightedPeerId] = useState<string | null>(null);
  const isDark = useIsDarkMode();

  const section = item.section ?? 'iznajmljivanje';
  const unitSuffix =
    section === 'iznajmljivanje'
      ? '/ dan'
      : section === 'usluge'
        ? item.servicePricingLabel || 'po dolasku'
        : '';

  const trends = useMemo(
    () => buildCategoryPriceTrends(item, allItems),
    [item, allItems]
  );

  // Observe responsive container width
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(280, Math.floor(el.getBoundingClientRect().width));
      setContainerWidth(next);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const chartHeight = 205;
  const margin = useMemo(
    () => ({ top: 14, right: 16, bottom: 26, left: 54 }),
    []
  );
  const innerWidth = Math.max(120, containerWidth - margin.left - margin.right);
  const innerHeight = Math.max(80, chartHeight - margin.top - margin.bottom);

  const primaryStrokeColor =
    trends.summary.position === 'below'
      ? isDark
        ? '#34D399'
        : '#059669'
      : trends.summary.position === 'above'
        ? isDark
          ? '#FBBF24'
          : '#D97706'
        : isDark
          ? '#60A5FA'
          : '#1D4ED8';

  const avgLineColor = isDark ? '#93C5FD' : '#2563EB';
  const bandFillColor = isDark ? 'rgba(96, 165, 250, 0.13)' : 'rgba(29, 78, 216, 0.08)';
  const gridStrokeColor = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.28)';
  const axisTextColor = isDark ? '#9CA3AF' : '#6B7280';
  const dotOutlineColor = isDark ? '#111827' : '#FFFFFF';
  const peerBaseStroke = isDark ? '#64748B' : '#94A3B8';
  const peerHighlightStroke = isDark ? '#E2E8F0' : '#334155';

  // Render D3 visualization imperatively inside SVG
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || trends.currentSeries.length < 2) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const dates = trends.currentSeries.map((pt) => pt.date);
    const xExtent = d3.extent(dates) as [Date, Date];

    const allPrices: number[] = [
      ...trends.currentSeries.map((p) => p.price),
      ...trends.categoryBands.flatMap((b) => [b.minPrice, b.maxPrice, b.avgPrice]),
      ...(showIndividualPeers
        ? trends.peerSeries.flatMap((peer) => peer.points.map((p) => p.price))
        : []),
    ];

    const rawMin = d3.min(allPrices) ?? 0;
    const rawMax = d3.max(allPrices) ?? 1000;
    const spread = Math.max(100, rawMax - rawMin);
    const yPad = Math.round(spread * 0.18);
    const yMin = Math.max(0, Math.floor((rawMin - yPad) / 100) * 100);
    const yMax = Math.ceil((rawMax + yPad) / 100) * 100;

    const xScale = d3.scaleTime().domain(xExtent).range([0, innerWidth]);
    const yScale = d3.scaleLinear().domain([yMin, yMax]).range([innerHeight, 0]);

    const rootG = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // 1. Horizontal gridlines
    const yTicks = yScale.ticks(4);
    rootG
      .append('g')
      .attr('class', 'd3-grid')
      .selectAll('line')
      .data(yTicks)
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', gridStrokeColor)
      .attr('stroke-dasharray', '3 3');

    // 2. Category min-max shaded range band (d3.area)
    const bandArea = d3
      .area<CategoryBandPoint>()
      .x((d) => xScale(d.date))
      .y0((d) => yScale(d.minPrice))
      .y1((d) => yScale(d.maxPrice))
      .curve(d3.curveMonotoneX);

    rootG
      .append('path')
      .datum(trends.categoryBands)
      .attr('fill', bandFillColor)
      .attr('d', bandArea);

    // 3. Individual peer trend lines (optional toggle)
    const trendLine = d3
      .line<TrendPoint>()
      .x((d) => xScale(d.date))
      .y((d) => yScale(d.price))
      .curve(d3.curveMonotoneX);

    if (showIndividualPeers) {
      const peersGroup = rootG.append('g').attr('class', 'd3-peers');
      for (const peer of trends.peerSeries) {
        const isHighlighted = highlightedPeerId === peer.id;
        peersGroup
          .append('path')
          .datum(peer.points)
          .attr('fill', 'none')
          .attr('stroke', isHighlighted ? peerHighlightStroke : peerBaseStroke)
          .attr('stroke-width', isHighlighted ? 2 : 1.25)
          .attr('stroke-opacity', isHighlighted ? 0.95 : 0.45)
          .attr('d', trendLine);
      }
    }

    // 4. Category average dashed trend line
    const avgLine = d3
      .line<CategoryBandPoint>()
      .x((d) => xScale(d.date))
      .y((d) => yScale(d.avgPrice))
      .curve(d3.curveMonotoneX);

    rootG
      .append('path')
      .datum(trends.categoryBands)
      .attr('fill', 'none')
      .attr('stroke', avgLineColor)
      .attr('stroke-width', 1.75)
      .attr('stroke-dasharray', '5 4')
      .attr('d', avgLine);

    // 5. Current listing highlighted line + subtle area gradient
    const defs = svg.append('defs');
    const grad = defs
      .append('linearGradient')
      .attr('id', `d3-current-grad-${chartUid}`)
      .attr('x1', '0%')
      .attr('x2', '0%')
      .attr('y1', '0%')
      .attr('y2', '100%');
    grad
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', primaryStrokeColor)
      .attr('stop-opacity', 0.16);
    grad
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', primaryStrokeColor)
      .attr('stop-opacity', 0.0);

    const currentArea = d3
      .area<TrendPoint>()
      .x((d) => xScale(d.date))
      .y0(innerHeight)
      .y1((d) => yScale(d.price))
      .curve(d3.curveMonotoneX);

    rootG
      .append('path')
      .datum(trends.currentSeries)
      .attr('fill', `url(#d3-current-grad-${chartUid})`)
      .attr('d', currentArea);

    rootG
      .append('path')
      .datum(trends.currentSeries)
      .attr('fill', 'none')
      .attr('stroke', primaryStrokeColor)
      .attr('stroke-width', 2.5)
      .attr('d', trendLine);

    // Data point nodes for current listing
    rootG
      .append('g')
      .selectAll('circle')
      .data(trends.currentSeries)
      .join('circle')
      .attr('cx', (d) => xScale(d.date))
      .attr('cy', (d) => yScale(d.price))
      .attr('r', (_, idx) => (hoveredIndex === idx ? 5 : 3.5))
      .attr('fill', primaryStrokeColor)
      .attr('stroke', dotOutlineColor)
      .attr('stroke-width', 1.75);

    // 6. Active hover crosshair & average marker
    if (hoveredIndex !== null && trends.currentSeries[hoveredIndex]) {
      const hoveredPoint = trends.currentSeries[hoveredIndex];
      const hoveredBand = trends.categoryBands[hoveredIndex];
      const cx = xScale(hoveredPoint.date);

      rootG
        .append('line')
        .attr('x1', cx)
        .attr('x2', cx)
        .attr('y1', 0)
        .attr('y2', innerHeight)
        .attr('stroke', isDark ? '#475569' : '#94A3B8')
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '3 3');

      if (hoveredBand) {
        rootG
          .append('circle')
          .attr('cx', cx)
          .attr('cy', yScale(hoveredBand.avgPrice))
          .attr('r', 4)
          .attr('fill', avgLineColor)
          .attr('stroke', dotOutlineColor)
          .attr('stroke-width', 1.5);
      }
    }

    // 7. X & Y axes via d3.axisBottom / d3.axisLeft
    const xAxis = d3
      .axisBottom<Date>(xScale)
      .tickValues(dates)
      .tickFormat((d) => formatSerbianDateShort(d))
      .tickSize(0)
      .tickPadding(8);

    const yAxis = d3
      .axisLeft<number>(yScale)
      .ticks(4)
      .tickFormat((d) => formatAxisRsd(Number(d)))
      .tickSize(0)
      .tickPadding(8);

    const xAxisG = rootG
      .append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis);
    xAxisG.select('.domain').remove();
    xAxisG
      .selectAll('text')
      .attr('fill', axisTextColor)
      .style('font-size', '11px')
      .style('font-family', 'inherit');

    const yAxisG = rootG.append('g').call(yAxis);
    yAxisG.select('.domain').remove();
    yAxisG
      .selectAll('text')
      .attr('fill', axisTextColor)
      .style('font-size', '11px')
      .style('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace');

    // 8. Interactive bisector hover overlay
    const bisectDate = d3.bisector<TrendPoint, Date>((d) => d.date).center;

    const handlePointer = (event: PointerEvent | MouseEvent) => {
      const [mx] = d3.pointer(event);
      const hoveredDate = xScale.invert(mx);
      const idx = bisectDate(trends.currentSeries, hoveredDate);
      const clampedIdx = Math.max(0, Math.min(trends.currentSeries.length - 1, idx));
      setHoveredIndex(clampedIdx);
    };

    rootG
      .append('rect')
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair')
      .on('mousemove', handlePointer)
      .on('pointerdown', handlePointer)
      .on('mouseleave', () => setHoveredIndex(null));
  }, [
    trends,
    innerWidth,
    innerHeight,
    margin,
    showIndividualPeers,
    hoveredIndex,
    highlightedPeerId,
    isDark,
    chartUid,
    primaryStrokeColor,
    avgLineColor,
    bandFillColor,
    gridStrokeColor,
    axisTextColor,
    dotOutlineColor,
    peerBaseStroke,
    peerHighlightStroke,
  ]);

  const activePoint =
    hoveredIndex !== null ? trends.currentSeries[hoveredIndex] ?? null : null;
  const activeBand =
    hoveredIndex !== null ? trends.categoryBands[hoveredIndex] ?? null : null;
  const activeDiffPct =
    activePoint && activeBand && activeBand.avgPrice > 0
      ? Math.round(((activePoint.price - activeBand.avgPrice) / activeBand.avgPrice) * 100)
      : 0;

  const tooltipLeftPct =
    hoveredIndex !== null && trends.currentSeries.length > 1
      ? (hoveredIndex / (trends.currentSeries.length - 1)) * 100
      : 50;

  const verdictLabel =
    trends.summary.position === 'below'
      ? `Ispod proseka kategorije (${trends.summary.diffFromAvgPct}%)`
      : trends.summary.position === 'above'
        ? `Iznad proseka kategorije (+${trends.summary.diffFromAvgPct}%)`
        : 'U proseku kategorije';

  const realPeerListings = trends.peerSeries.filter((p) => p.isRealListing);

  return (
    <div className="space-y-4">
      {/* Header & market position verdict */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
            <BarChart3
              className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">Trendovi cena u kategoriji: {item.category}</span>
          </div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Poređenje kretanja cene ovog oglasa sa {trends.summary.totalPeersCount} sličnih oglasa iz
            iste kategorije (D3.js)
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
            trends.summary.position === 'below'
              ? 'text-[#047857] dark:text-[#34D399]'
              : trends.summary.position === 'above'
                ? 'text-[#B45309] dark:text-[#FBBF24]'
                : 'text-[#1D4ED8] dark:text-[#60A5FA]'
          }`}
        >
          {trends.summary.position === 'below' ? (
            <TrendingDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : trends.summary.position === 'above' ? (
            <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Minus className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          {verdictLabel}
        </span>
      </div>

      {/* Legend & interactive peer-line toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#4B5563] dark:text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-3.5 h-0.5 rounded-full"
              style={{ backgroundColor: primaryStrokeColor }}
              aria-hidden="true"
            />
            <span className="font-medium text-[#111827] dark:text-[#F9FAFB]">Ovaj oglas</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-3.5 border-t-2 border-dashed"
              style={{ borderColor: avgLineColor }}
              aria-hidden="true"
            />
            <span>Prosek kategorije</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-3.5 h-2.5 rounded-xs"
              style={{ backgroundColor: bandFillColor, border: `1px solid ${avgLineColor}44` }}
              aria-hidden="true"
            />
            <span>Raspon sličnih oglasa</span>
          </span>
        </div>

        <button
          type="button"
          aria-pressed={showIndividualPeers}
          onClick={() => setShowIndividualPeers((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            showIndividualPeers
              ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 border-[#BFDBFE] dark:border-[#1D4ED8]/50 text-[#1D4ED8] dark:text-[#93C5FD]'
              : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
          }`}
        >
          <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Slični oglasi ({trends.peerSeries.length})
        </button>
      </div>

      {/* Responsive D3 SVG container + interactive hover tooltip */}
      <div ref={containerRef} className="relative w-full">
        <svg
          ref={svgRef}
          width={containerWidth}
          height={chartHeight}
          role="img"
          aria-label={`D3 grafikon trendova cena sličnih oglasa u kategoriji ${item.category}`}
          className="block w-full overflow-visible select-none"
        />

        {activePoint && activeBand && hoveredIndex !== null && (
          <div
            className="pointer-events-none absolute top-1 z-20 w-56 sm:w-64 rounded-lg bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xs border border-[#E5E7EB] dark:border-[#334155] shadow-md px-3 py-2.5 text-xs space-y-1.5"
            style={{
              left: tooltipLeftPct > 55 ? 'auto' : `calc(${Math.min(55, tooltipLeftPct)}% + 12px)`,
              right: tooltipLeftPct > 55 ? `calc(${Math.min(55, 100 - tooltipLeftPct)}% + 12px)` : 'auto',
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#F3F4F6] dark:border-[#1E293B]">
              <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                {formatSerbianDateFull(activePoint.date)}
              </span>
              <span
                className={`font-mono tabular-nums font-semibold text-[11px] ${
                  activeDiffPct < 0
                    ? 'text-[#047857] dark:text-[#34D399]'
                    : activeDiffPct > 0
                      ? 'text-[#B45309] dark:text-[#FBBF24]'
                      : 'text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                {activeDiffPct === 0
                  ? '0% vs prosek'
                  : activeDiffPct < 0
                    ? `${activeDiffPct}% vs prosek`
                    : `+${activeDiffPct}% vs prosek`}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">Ovaj oglas</span>
                <span className="font-mono tabular-nums font-bold text-[#111827] dark:text-[#F9FAFB]">
                  {formatRsd(activePoint.price)}
                  {unitSuffix ? ` ${unitSuffix}` : ''}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#1D4ED8] dark:text-[#93C5FD]">
                <span>Prosek kategorije</span>
                <span className="font-mono tabular-nums font-semibold">
                  {formatRsd(activeBand.avgPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#6B7280] dark:text-[#9CA3AF]">
                <span>Raspon sličnih</span>
                <span className="font-mono tabular-nums">
                  {formatRsd(activeBand.minPrice)} – {formatRsd(activeBand.maxPrice)}
                </span>
              </div>
            </div>

            {showIndividualPeers && trends.peerSeries.length > 0 && (
              <div className="pt-1.5 border-t border-[#F3F4F6] dark:border-[#1E293B] space-y-1">
                {trends.peerSeries.map((peer) => {
                  const pt = peer.points[hoveredIndex];
                  if (!pt) return null;
                  return (
                    <div
                      key={peer.id}
                      className="flex items-center justify-between gap-2 text-[11px] text-[#4B5563] dark:text-[#9CA3AF]"
                    >
                      <span className="truncate">{peer.shortLabel}</span>
                      <span className="font-mono tabular-nums shrink-0 text-[#111827] dark:text-[#E5E7EB]">
                        {formatRsd(pt.price)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive list of similar peer series (hover highlights D3 curve; real listings clickable) */}
      {showIndividualPeers && trends.peerSeries.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <span className="text-[11px] font-medium">Upoređeni oglasi:</span>
          {trends.peerSeries.map((peer) => {
            const isHighlighted = highlightedPeerId === peer.id;
            const labelContent = (
              <>
                <span className="truncate max-w-[190px]">{peer.shortLabel}</span>
                <span className="font-mono tabular-nums text-[#111827] dark:text-[#E5E7EB]">
                  {formatRsd(peer.latestPrice)}
                </span>
                {peer.isRealListing && onSelectItemById && (
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                )}
              </>
            );

            if (peer.isRealListing && onSelectItemById) {
              return (
                <button
                  key={peer.id}
                  type="button"
                  onMouseEnter={() => setHighlightedPeerId(peer.id)}
                  onMouseLeave={() => setHighlightedPeerId(null)}
                  onFocus={() => setHighlightedPeerId(peer.id)}
                  onBlur={() => setHighlightedPeerId(null)}
                  onClick={() => onSelectItemById(peer.id)}
                  className={`inline-flex items-center gap-1.5 transition-colors rounded focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                    isHighlighted
                      ? 'text-[#1D4ED8] dark:text-[#60A5FA] underline'
                      : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]'
                  }`}
                >
                  {labelContent}
                </button>
              );
            }

            return (
              <span
                key={peer.id}
                onMouseEnter={() => setHighlightedPeerId(peer.id)}
                onMouseLeave={() => setHighlightedPeerId(null)}
                className={`inline-flex items-center gap-1.5 cursor-default transition-colors ${
                  isHighlighted
                    ? 'text-[#111827] dark:text-[#F9FAFB] font-medium'
                    : 'text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                {labelContent}
              </span>
            );
          })}
        </div>
      )}

      {/* Compact tabular summary footer */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#F3F4F6] dark:border-[#1F2937] text-xs">
        <div>
          <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Ovaj oglas</span>
          <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB]">
            {formatRsd(trends.summary.currentPrice)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
            Prosek kategorije
          </span>
          <span className="font-mono tabular-nums font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
            {formatRsd(trends.summary.categoryAvgNow)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
            Raspon ({realPeerListings.length > 0 ? `${realPeerListings.length} akt. + tržište` : `${trends.summary.totalPeersCount} sličnih`})
          </span>
          <span className="font-mono tabular-nums font-semibold text-[#4B5563] dark:text-[#D1D5DB]">
            {formatRsd(trends.summary.categoryMinNow)} – {formatRsd(trends.summary.categoryMaxNow)}
          </span>
        </div>
      </div>
    </div>
  );
}
