import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CreditCard,
  Plus,
  QrCode,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  EquipmentItem,
  FeaturedPlanId,
  MarketplaceSection,
  PaymentMethod,
} from '../types/rental';
import {
  DEFAULT_FEATURED_PLANS,
  FeaturedPromoPlan,
  ListingPricingConfig,
  computeFeaturedUntilDate,
  formatFeaturedDate,
  isListingCurrentlyFeatured,
} from '../services/listingPricing';
import { formatRsd, getItemDisplayPrice } from '../data/mockMarketplace';
import { SafeImage } from './SafeImage';

interface PromoteListingModalProps {
  myListings: EquipmentItem[];
  initialListingId?: string | null;
  pricingConfig: ListingPricingConfig;
  onConfirmPromote: (
    itemId: string,
    plan: FeaturedPromoPlan,
    paymentMethod: PaymentMethod
  ) => void;
  onRemoveFeatured?: (itemId: string) => void;
  onCreateNewListing?: () => void;
  onClose: () => void;
}

const SECTION_LABELS: Record<MarketplaceSection, string> = {
  iznajmljivanje: 'Iznajmljivanje',
  kupovina_prodaja: 'Kupovina-prodaja',
  usluge: 'Usluge',
};

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  sub: string;
  icon: typeof CreditCard;
}[] = [
  {
    id: 'card',
    label: 'Platna kartica',
    sub: 'Visa / Mastercard / DinaCard',
    icon: CreditCard,
  },
  {
    id: 'ips_qr',
    label: 'IPS QR plaćanje',
    sub: 'Instant plaćanje iz mBanking aplikacije',
    icon: QrCode,
  },
  {
    id: 'wallet',
    label: 'Rentirajme novčanik',
    sub: 'Brza naplata sa postojećeg balansa',
    icon: Wallet,
  },
];

export function PromoteListingModal({
  myListings,
  initialListingId = null,
  pricingConfig,
  onConfirmPromote,
  onRemoveFeatured,
  onCreateNewListing,
  onClose,
}: PromoteListingModalProps) {
  const plans = pricingConfig.featuredPlans?.length
    ? pricingConfig.featuredPlans
    : DEFAULT_FEATURED_PLANS;

  const activeListings = useMemo(
    () => myListings.filter((item) => item.available !== false),
    [myListings]
  );

  const [selectedItemId, setSelectedItemId] = useState<string>(() => {
    if (initialListingId && myListings.some((item) => item.id === initialListingId)) {
      return initialListingId;
    }
    const firstNonFeatured = activeListings.find((item) => !isListingCurrentlyFeatured(item));
    return firstNonFeatured?.id ?? activeListings[0]?.id ?? myListings[0]?.id ?? '';
  });

  const [selectedPlanId, setSelectedPlanId] = useState<FeaturedPlanId>('featured-14');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const selectedItem = useMemo(
    () => myListings.find((item) => item.id === selectedItemId) ?? null,
    [myListings, selectedItemId]
  );

  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.id === selectedPlanId) ?? plans[0],
    [plans, selectedPlanId]
  );

  const isSelectedAlreadyFeatured = selectedItem ? isListingCurrentlyFeatured(selectedItem) : false;

  const projectedEndDate = useMemo(() => {
    if (!selectedPlan) return '';
    const baseIso = isSelectedAlreadyFeatured ? selectedItem?.featuredUntil : undefined;
    return computeFeaturedUntilDate(selectedPlan.durationDays, baseIso);
  }, [selectedPlan, isSelectedAlreadyFeatured, selectedItem?.featuredUntil]);

  const baseDailyRate = useMemo(() => {
    const shortest = plans[0];
    if (!shortest || shortest.durationDays <= 0) return 0;
    return shortest.priceRsd / shortest.durationDays;
  }, [plans]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !selectedPlan) return;
    onConfirmPromote(selectedItem.id, selectedPlan, paymentMethod);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promote-listing-modal-title"
      className="fixed inset-0 z-50 bg-[#111827]/60 dark:bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-[#FFFBEB] dark:bg-[#78350F]/35 text-[#B45309] dark:text-[#FBBF24] flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="promote-listing-modal-title"
                className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F9FAFB] truncate"
              >
                Istaknuti oglas na naslovnoj strani
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Plaćena promocija postavlja vaš oglas direktno u vrh naslovne strane
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori promociju oglasa"
            className="p-2 rounded-lg text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {myListings.length === 0 ? (
          <div className="p-8 text-center space-y-4">
            <p className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Još uvek nemate nijedan postavljen oglas za isticanje.
            </p>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] max-w-md mx-auto leading-relaxed">
              Prvo objavite oglas u sekciji Iznajmljivanje, Kupovina-prodaja ili Usluge, a zatim ga
              možete odmah istaći na naslovnoj strani.
            </p>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]"
              >
                Zatvori
              </button>
              {onCreateNewListing && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onCreateNewListing();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Postavi novi oglas
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* Step 1: Select listing to promote */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="promote-listing-select"
                    className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]"
                  >
                    1. Izaberite svoj oglas za naslovnu stranu
                  </label>
                  <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums">
                    {myListings.length} {myListings.length === 1 ? 'oglas' : 'oglasa'}
                  </span>
                </div>

                <select
                  id="promote-listing-select"
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#D1D5DB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                >
                  {myListings.map((listing) => {
                    const featured = isListingCurrentlyFeatured(listing);
                    const statusSuffix = !listing.available
                      ? ' (Pauziran — biće aktiviran)'
                      : featured && listing.featuredUntil
                        ? ` (Već istaknuto do ${formatFeaturedDate(listing.featuredUntil)})`
                        : '';
                    return (
                      <option key={listing.id} value={listing.id}>
                        {listing.title} · {SECTION_LABELS[listing.section ?? 'iznajmljivanje']}
                        {statusSuffix}
                      </option>
                    );
                  })}
                </select>

                {selectedItem && (
                  <div className="flex items-center gap-3.5 p-3 bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-lg">
                    <div className="w-16 h-12 rounded-md overflow-hidden bg-[#ECEFF3] dark:bg-[#1E293B] shrink-0">
                      <SafeImage
                        src={selectedItem.imageUrl}
                        alt={selectedItem.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                        {selectedItem.title}
                      </div>
                      <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 flex items-center flex-wrap gap-1.5">
                        <span>{SECTION_LABELS[selectedItem.section ?? 'iznajmljivanje']}</span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedItem.city}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB]">
                          {formatRsd(getItemDisplayPrice(selectedItem, 'day'))}
                        </span>
                      </div>
                      {isSelectedAlreadyFeatured && selectedItem.featuredUntil && (
                        <div className="text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24] mt-0.5">
                          Trenutno istaknuto na naslovnoj do{' '}
                          {formatFeaturedDate(selectedItem.featuredUntil)} · nova uplata produžava
                          trajanje
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: Select paid promotion duration */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    2. Izaberite trajanje isticanja
                  </span>
                  <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    Orijentacione cene · Administrator može ažurirati cenovnik
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {plans.map((plan) => {
                    const isSelected = plan.id === selectedPlanId;
                    const dailyCost = Math.round(plan.priceRsd / plan.durationDays);
                    const savingsPct =
                      baseDailyRate > 0 && dailyCost < baseDailyRate
                        ? Math.round(((baseDailyRate - dailyCost) / baseDailyRate) * 100)
                        : 0;

                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`text-left p-4 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'bg-[#EFF6FF]/75 dark:bg-[#1D4ED8]/20 border-[#1D4ED8] dark:border-[#60A5FA]'
                            : 'bg-white dark:bg-[#161F2E] border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#111827] dark:text-[#F9FAFB]">
                              {plan.durationDays} dana
                            </span>
                            {isSelected && (
                              <Check
                                className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="text-lg font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                            {formatRsd(plan.priceRsd)}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                            ~{dailyCost.toLocaleString('sr-RS')} RSD / dan
                            {savingsPct > 0 && (
                              <span className="text-[#047857] dark:text-[#34D399] font-semibold ml-1.5">
                                -{savingsPct}%
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF] leading-snug">
                          {plan.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Payment method */}
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  3. Način plaćanja promocije
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {PAYMENT_METHODS.map((method) => {
                    const Icon = method.icon;
                    const active = paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={`text-left p-3 rounded-lg border transition-colors flex items-start gap-2.5 ${
                          active
                            ? 'bg-[#EFF6FF]/70 dark:bg-[#1D4ED8]/20 border-[#1D4ED8] dark:border-[#60A5FA]'
                            : 'bg-white dark:bg-[#161F2E] border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            active
                              ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                              : 'text-[#6B7280] dark:text-[#9CA3AF]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                            {method.label}
                          </div>
                          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] leading-snug">
                            {method.sub}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Order Summary */}
              {selectedPlan && (
                <div className="p-4 rounded-xl bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 text-[#4B5563] dark:text-[#9CA3AF]">
                    <span>Paket promocije</span>
                    <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      {selectedPlan.name} ({selectedPlan.durationDays} dana)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[#4B5563] dark:text-[#9CA3AF]">
                    <span>Pozicija prikaza</span>
                    <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      Naslovna strana · Istaknuti oglasi
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[#4B5563] dark:text-[#9CA3AF]">
                    <span>Važi do</span>
                    <span className="font-mono tabular-nums font-semibold text-[#047857] dark:text-[#34D399]">
                      {formatFeaturedDate(projectedEndDate)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#263244] flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      Ukupno za uplatu
                    </span>
                    <span className="text-base font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                      {formatRsd(selectedPlan.priceRsd)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                {isSelectedAlreadyFeatured && selectedItem && onRemoveFeatured ? (
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveFeatured(selectedItem.id);
                      onClose();
                    }}
                    className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171] hover:underline whitespace-nowrap"
                  >
                    Ukloni sa naslovne
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                    Aktivacija odmah po potvrdi
                  </span>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                >
                  Odustani
                </button>
                <button
                  type="submit"
                  disabled={!selectedItem || !selectedPlan}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Award className="w-4 h-4" aria-hidden="true" />
                  {isSelectedAlreadyFeatured ? 'Produži isticanje' : 'Aktiviraj istaknuti oglas'} ·{' '}
                  {selectedPlan ? formatRsd(selectedPlan.priceRsd) : ''}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
