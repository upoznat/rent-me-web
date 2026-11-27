import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  PlusCircle,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AdvertiserSubscriptionState,
  ListingPricingConfig,
  ListingTierId,
  formatPricingTimestamp,
  getEffectiveQuotaLimit,
  getRecommendedTierForCount,
  getScalingSavingsPercent,
  getTierById,
  getUnitPricePerListing,
} from '../services/listingPricing';

interface ListingPlansPanelProps {
  currentListingsCount: number;
  pricingConfig: ListingPricingConfig;
  subscription: AdvertiserSubscriptionState;
  onSelectTier: (tierId: ListingTierId) => void;
  onAddExtraListingCredit: () => void;
  onOpenAdminModeration: () => void;
}

const CALCULATOR_PRESETS = [10, 20, 50, 100, 500] as const;

export function ListingPlansPanel({
  currentListingsCount,
  pricingConfig,
  subscription,
  onSelectTier,
  onAddExtraListingCredit,
  onOpenAdminModeration,
}: ListingPlansPanelProps) {
  const [plannedCount, setPlannedCount] = useState<number>(() =>
    Math.max(10, Math.min(500, currentListingsCount || 10))
  );

  const activeTier = useMemo(
    () => getTierById(pricingConfig, subscription.activeTierId),
    [pricingConfig, subscription.activeTierId]
  );

  const effectiveLimit = useMemo(
    () => getEffectiveQuotaLimit(subscription, pricingConfig),
    [subscription, pricingConfig]
  );

  const remainingSlots = Math.max(0, effectiveLimit - currentListingsCount);
  const usagePercent = Math.min(
    100,
    Math.round((currentListingsCount / Math.max(1, effectiveLimit)) * 100)
  );
  const isAtOrOverLimit = currentListingsCount >= effectiveLimit;

  const recommendedTier = useMemo(
    () => getRecommendedTierForCount(plannedCount, pricingConfig),
    [plannedCount, pricingConfig]
  );

  return (
    <section
      aria-label="Paketi i kvote oglasa"
      className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F2937]">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1">
            <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight">
              Paketi oglašavanja i besplatna kvota
            </h2>
            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
              ·
            </span>
            <span className="text-xs font-semibold text-[#047857] dark:text-[#34D399]">
              Prvih {pricingConfig.freeListingsLimit} oglasa besplatno
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed max-w-2xl">
            {pricingConfig.indicativeNotice}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAdminModeration}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] rounded-lg transition-colors whitespace-nowrap"
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            Moderacija cena (Admin)
          </button>
        </div>
      </div>

      {/* Current Quota Summary Strip */}
      <div className="px-5 sm:px-6 py-4 bg-[#F7F8FA]/80 dark:bg-[#0F172A]/60 border-b border-[#E5E7EB] dark:border-[#1F2937] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-3 flex-wrap text-xs sm:text-sm">
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
              <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                Aktivan paket: {activeTier.name}
              </span>
              <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
                {activeTier.isFreeTier
                  ? '0 RSD / mes'
                  : `${activeTier.monthlyPriceRsd.toLocaleString('sr-RS')} RSD / mes`}
              </span>
              {subscription.extraListingCredits > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                    +{subscription.extraListingCredits} dodatnih slotova
                  </span>
                </>
              )}
            </div>

            <span
              className={`font-mono tabular-nums font-bold ${
                isAtOrOverLimit
                  ? 'text-[#B45309] dark:text-[#FBBF24]'
                  : 'text-[#111827] dark:text-[#F9FAFB]'
              }`}
            >
              {currentListingsCount} / {effectiveLimit} oglasa
            </span>
          </div>

          {/* Progress track */}
          <div
            role="progressbar"
            aria-valuenow={currentListingsCount}
            aria-valuemin={0}
            aria-valuemax={effectiveLimit}
            aria-label="Iskorišćenost kvote oglasa"
            className="h-2 w-full bg-[#E5E7EB] dark:bg-[#1E293B] rounded-full overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isAtOrOverLimit
                  ? 'bg-[#D97706] dark:bg-[#F59E0B]'
                  : 'bg-[#1D4ED8] dark:bg-[#3B82F6]'
              }`}
              style={{ width: `${usagePercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span>
              {isAtOrOverLimit
                ? 'Dostigli ste limit trenutnog paketa. Izaberite veći paket ili dodajte pojedinačan oglas za nastavak objave.'
                : activeTier.isFreeTier
                  ? `Preostalo vam je još ${remainingSlots} besplatnih oglasa u okviru osnovne kvote.`
                  : `Preostalo vam je još ${remainingSlots} slobodnih mesta za oglase u aktivnom paketu.`}
            </span>
            <span className="font-mono tabular-nums">
              Pojedinačni dodatni oglas:{' '}
              {pricingConfig.singleExtraListingPriceRsd.toLocaleString('sr-RS')} RSD
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddExtraListingCredit}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] bg-white dark:bg-[#111827] border border-[#BFDBFE] dark:border-[#1E3A8A] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-center"
        >
          <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
          +1 dodatni oglas ({pricingConfig.singleExtraListingPriceRsd.toLocaleString('sr-RS')} RSD)
        </button>
      </div>

      {/* Scaling Tiers Grid: 10, 20, 50, 100, 500 */}
      <div className="p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {pricingConfig.tiers.map((tier) => {
            const isSelected = subscription.activeTierId === tier.id;
            const isRecommended = recommendedTier.id === tier.id && !isSelected;
            const unitPrice = getUnitPricePerListing(tier);
            const savingsPct = getScalingSavingsPercent(tier, pricingConfig.tiers);
            const isTooSmallForCurrent = currentListingsCount > tier.maxListings;

            return (
              <div
                key={tier.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                  isSelected
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#EFF6FF]/65 dark:bg-[#1D4ED8]/15'
                    : isRecommended
                      ? 'border-[#93C5FD] dark:border-[#1E40AF] bg-[#F7F8FA]/80 dark:bg-[#161F2E]/70'
                      : 'border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                      {tier.name}
                    </h3>
                    <span className="text-xs font-mono tabular-nums font-semibold text-[#1D4ED8] dark:text-[#60A5FA] whitespace-nowrap">
                      do {tier.maxListings}
                    </span>
                  </div>

                  <div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] leading-tight">
                      {tier.isFreeTier
                        ? 'Besplatno'
                        : `${tier.monthlyPriceRsd.toLocaleString('sr-RS')} RSD`}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                      {tier.isFreeTier
                        ? '0 RSD / mesečno'
                        : `mesečno · ~${unitPrice.toLocaleString('sr-RS')} RSD / oglas`}
                    </div>
                  </div>

                  {savingsPct > 0 && (
                    <div className="text-[11px] font-semibold text-[#047857] dark:text-[#34D399]">
                      Ušteda {savingsPct}% po oglasu u odnosu na paket 20
                    </div>
                  )}

                  <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                    {tier.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#F3F4F6] dark:border-[#1F2937]">
                  {isSelected ? (
                    <div className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#047857] dark:text-[#34D399] bg-[#ECFDF5] dark:bg-[#064E3B]/35 border border-[#A7F3D0] dark:border-[#047857] rounded-lg whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Aktivan paket
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isTooSmallForCurrent}
                      onClick={() => onSelectTier(tier.id)}
                      title={
                        isTooSmallForCurrent
                          ? `Imate ${currentListingsCount} oglasa — obrišite višak da biste prešli na paket od ${tier.maxListings} oglasa`
                          : undefined
                      }
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-45 disabled:pointer-events-none ${
                        tier.isFreeTier
                          ? 'bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] text-[#111827] dark:text-[#F9FAFB] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA]'
                          : 'bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      {tier.isFreeTier ? 'Vrati na besplatni' : 'Aktiviraj paket'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Scaling Calculator */}
        <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#1F2937] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <label
                htmlFor="listing-plan-calculator"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]"
              >
                <SlidersHorizontal
                  className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]"
                  aria-hidden="true"
                />
                Kalkulator broja oglasa:
              </label>
              <div className="flex items-center flex-wrap gap-1.5">
                {CALCULATOR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPlannedCount(preset)}
                    className={`px-2.5 py-1 text-xs font-mono tabular-nums font-semibold rounded-md border transition-colors whitespace-nowrap ${
                      plannedCount === preset
                        ? 'bg-[#111827] dark:bg-[#2563EB] border-[#111827] dark:border-[#2563EB] text-white'
                        : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#4B5563] dark:text-[#D1D5DB] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <input
              id="listing-plan-calculator"
              type="range"
              min={1}
              max={500}
              step={1}
              value={plannedCount}
              onChange={(e) => setPlannedCount(Number(e.target.value))}
              className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6] cursor-pointer"
            />
          </div>

          <div className="md:w-80 shrink-0 md:border-l md:border-[#E5E7EB] dark:md:border-[#1F2937] md:pl-5 space-y-0.5 text-xs">
            <div className="text-[#6B7280] dark:text-[#9CA3AF]">
              Za{' '}
              <strong className="font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                {plannedCount}
              </strong>{' '}
              {plannedCount === 1 ? 'oglas' : 'oglasa'} preporučen paket:
            </div>
            <div className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB] font-mono tabular-nums">
              {recommendedTier.name} ·{' '}
              {recommendedTier.isFreeTier
                ? 'Besplatno (0 RSD)'
                : `${recommendedTier.monthlyPriceRsd.toLocaleString('sr-RS')} RSD / mes`}
            </div>
            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              Ažurirano: {formatPricingTimestamp(pricingConfig.updatedAt)} ·{' '}
              {pricingConfig.updatedBy}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
