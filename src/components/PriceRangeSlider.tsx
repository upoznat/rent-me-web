import { useEffect, useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { RentalUnit } from '../types/rental';
import { formatRsd, getUnitPhrase } from '../data/mockMarketplace';

interface PriceRangeSliderProps {
  min: number;
  max: number;
  step: number;
  value: [number, number];
  unit: RentalUnit;
  rangeLabel?: string;
  onChange: (next: [number, number]) => void;
  onReset: () => void;
}

export function PriceRangeSlider({
  min,
  max,
  step,
  value,
  unit,
  rangeLabel,
  onChange,
  onReset,
}: PriceRangeSliderProps) {
  const effectiveLabel = rangeLabel ?? `Opseg cene (${getUnitPhrase(unit)})`;
  const [minVal, maxVal] = value;
  const [minDraft, setMinDraft] = useState(String(minVal));
  const [maxDraft, setMaxDraft] = useState(String(maxVal));

  useEffect(() => {
    setMinDraft(String(minVal));
    setMaxDraft(String(maxVal));
  }, [minVal, maxVal]);

  const span = Math.max(max - min, 1);
  const minPercent = Math.min(100, Math.max(0, ((minVal - min) / span) * 100));
  const maxPercent = Math.min(100, Math.max(0, ((maxVal - min) / span) * 100));
  const isFiltered = minVal > min || maxVal < max;
  const isDisabled = max <= min;

  // Raise min thumb above max thumb when it approaches the upper bound so thumbs never lock
  const raiseMinThumb = minVal > min + span * 0.8;

  const handleMinSliderChange = (rawValue: number) => {
    const nextMin = Math.min(rawValue, maxVal);
    onChange([nextMin, maxVal]);
  };

  const handleMaxSliderChange = (rawValue: number) => {
    const nextMax = Math.max(rawValue, minVal);
    onChange([minVal, nextMax]);
  };

  const commitMinDraft = () => {
    const parsed = Number(minDraft.replace(/[^\d]/g, ''));
    if (!Number.isFinite(parsed) || minDraft.trim() === '') {
      setMinDraft(String(minVal));
      return;
    }
    const clamped = Math.max(min, Math.min(parsed, maxVal));
    onChange([clamped, maxVal]);
    setMinDraft(String(clamped));
  };

  const commitMaxDraft = () => {
    const parsed = Number(maxDraft.replace(/[^\d]/g, ''));
    if (!Number.isFinite(parsed) || maxDraft.trim() === '') {
      setMaxDraft(String(maxVal));
      return;
    }
    const clamped = Math.min(max, Math.max(parsed, minVal));
    onChange([minVal, clamped]);
    setMaxDraft(String(clamped));
  };

  return (
    <div
      className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl px-4 py-3.5 sm:px-5 sm:py-4"
      aria-label={effectiveLabel}
    >
      <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
        {/* Left label & active range readout */}
        <div className="flex items-center justify-between lg:justify-start gap-3 shrink-0 lg:min-w-[235px]">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal
              className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                {effectiveLabel}
              </div>
              <div className="text-sm font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] mt-0.5">
                {formatRsd(minVal)} — {formatRsd(maxVal)}
              </div>
            </div>
          </div>

          {isFiltered && (
            <button
              type="button"
              onClick={onReset}
              className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Poništi
            </button>
          )}
        </div>

        {/* Center dual-thumb range track */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="relative h-6 flex items-center">
            {/* Base track */}
            <div className="w-full h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#263244]" />

            {/* Active range highlight */}
            <div
              className="absolute h-1.5 rounded-full bg-[#1D4ED8] dark:bg-[#3B82F6] pointer-events-none"
              style={{
                left: `${minPercent}%`,
                width: `${Math.max(maxPercent - minPercent, 0)}%`,
              }}
            />

            {/* Min range input */}
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={minVal}
              disabled={isDisabled}
              onChange={(e) => handleMinSliderChange(Number(e.target.value))}
              aria-label={`Minimalna cena ${getUnitPhrase(unit)}`}
              aria-valuetext={formatRsd(minVal)}
              className={`price-range-input absolute inset-0 w-full h-full focus:outline-none ${
                raiseMinThumb ? 'z-30' : 'z-20'
              }`}
            />

            {/* Max range input */}
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={maxVal}
              disabled={isDisabled}
              onChange={(e) => handleMaxSliderChange(Number(e.target.value))}
              aria-label={`Maksimalna cena ${getUnitPhrase(unit)}`}
              aria-valuetext={formatRsd(maxVal)}
              className="price-range-input absolute inset-0 w-full h-full z-20 focus:outline-none"
            />
          </div>

          {/* Min / Max bounds scale */}
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] mt-1">
            <span>{formatRsd(min)}</span>
            <span>{formatRsd(max)}</span>
          </div>
        </div>

        {/* Right synchronized numeric Od / Do fields + Desktop reset */}
        <div className="flex items-center gap-2 shrink-0">
          <label className="flex items-center gap-1.5 bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#334155] focus-within:border-[#1D4ED8] dark:focus-within:border-[#60A5FA] rounded-lg px-2.5 py-1.5 transition-colors">
            <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">Od</span>
            <input
              type="text"
              inputMode="numeric"
              value={minDraft}
              disabled={isDisabled}
              onChange={(e) => setMinDraft(e.target.value)}
              onBlur={commitMinDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitMinDraft();
                  e.currentTarget.blur();
                }
              }}
              aria-label={`Unesi minimalnu cenu ${getUnitPhrase(unit)} u dinarima`}
              className="w-[74px] bg-transparent text-xs font-mono tabular-nums font-medium text-[#111827] dark:text-[#F9FAFB] text-right focus:outline-none"
            />
            <span className="text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF]">RSD</span>
          </label>

          <span className="text-xs text-[#9CA3AF] dark:text-[#6B7280]" aria-hidden="true">
            –
          </span>

          <label className="flex items-center gap-1.5 bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#334155] focus-within:border-[#1D4ED8] dark:focus-within:border-[#60A5FA] rounded-lg px-2.5 py-1.5 transition-colors">
            <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">Do</span>
            <input
              type="text"
              inputMode="numeric"
              value={maxDraft}
              disabled={isDisabled}
              onChange={(e) => setMaxDraft(e.target.value)}
              onBlur={commitMaxDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitMaxDraft();
                  e.currentTarget.blur();
                }
              }}
              aria-label={`Unesi maksimalnu cenu ${getUnitPhrase(unit)} u dinarima`}
              className="w-[74px] bg-transparent text-xs font-mono tabular-nums font-medium text-[#111827] dark:text-[#F9FAFB] text-right focus:outline-none"
            />
            <span className="text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF]">RSD</span>
          </label>

          {isFiltered && (
            <button
              type="button"
              onClick={onReset}
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] hover:bg-[#EFF6FF] dark:hover:bg-[#1D4ED8]/15 rounded-lg transition-colors whitespace-nowrap"
              title="Poništi opseg cene"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Poništi
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
