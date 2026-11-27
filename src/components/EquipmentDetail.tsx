import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BadgeCheck,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  PhoneOff,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Star,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { EquipmentItem, OwnerProfile, RentalUnit, Review } from '../types/rental';
import {
  CURRENT_USER_OWNER_ID,
  INITIAL_BOOKED_PERIODS,
  RENTAL_UNITS,
  formatDuration,
  formatFavoritesLabel,
  formatRsd,
  formatViewsLabel,
  getItemFavoritesCount,
  getItemRates,
  getItemViewsCount,
  getUnitPhrase,
} from '../data/mockMarketplace';
import { formatFeaturedDate, isListingCurrentlyFeatured } from '../services/listingPricing';
import {
  AvailabilityCalendar,
  BookedPeriod,
  addDaysToKey,
  expandDateRangeKeys,
  formatDateKey,
  formatSerbianShortDate,
  parseDateKey,
} from './AvailabilityCalendar';
import { SafeImage } from './SafeImage';
import { ContactContext } from './ContactAdvertiserModal';
import { OwnerAvatar } from './OwnerAvatar';
import { PriceHistoryChart } from './PriceHistoryChart';
import { ReviewRepliesSection, ReviewReplyDraft } from './ReviewRepliesSection';

interface EquipmentDetailProps {
  item: EquipmentItem;
  allItems?: EquipmentItem[];
  owner: OwnerProfile;
  ownerListingsCount: number;
  reviews: Review[];
  initialUnit: RentalUnit;
  isFavorite: boolean;
  isCompared?: boolean;
  backLabel?: string;
  onToggleFavorite: (itemId: string) => void;
  onToggleCompare?: (itemId: string) => void;
  onCompareWithOthers?: (itemId: string) => void;
  onPromoteItem?: (itemId: string) => void;
  onBack: () => void;
  onContactAdvertiser: (context: ContactContext) => void;
  onViewOwnerListings: (ownerId: string) => void;
  onViewOwnerReviews: (ownerId: string, sentiment?: 'all' | 'positive' | 'negative') => void;
  onSelectItemById?: (equipmentId: string) => void;
  onSaveReviewReply?: (reviewId: string, draft: ReviewReplyDraft) => void;
}

const UNIT_LIMITS: Record<RentalUnit, { min: number; max: number; defaultQty: number }> = {
  hour: { min: 1, max: 12, defaultQty: 3 },
  day: { min: 1, max: 30, defaultQty: 2 },
  month: { min: 1, max: 11, defaultQty: 1 },
  year: { min: 1, max: 3, defaultQty: 1 },
};

function computeEndLabel(
  startDateStr: string,
  startHour: string,
  quantity: number,
  unit: RentalUnit
): { startLabel: string; endLabel: string; endDateKey: string; equivalentDays: number } {
  if (unit === 'hour') {
    const [hh, mm] = startHour.split(':').map(Number);
    const start = parseDateKey(startDateStr);
    start.setHours(hh || 10, mm || 0, 0, 0);
    const end = new Date(start.getTime() + quantity * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const endDatePart = formatDateKey(end);
    const endTimePart = `${pad(end.getHours())}:${pad(end.getMinutes())}`;
    return {
      startLabel: `${startDateStr} ${startHour}`,
      endLabel: `${endDatePart} ${endTimePart}`,
      endDateKey: endDatePart,
      equivalentDays: 1,
    };
  }

  const date = parseDateKey(startDateStr);
  if (unit === 'day') {
    date.setDate(date.getDate() + quantity);
    const endDateKey = formatDateKey(date);
    return {
      startLabel: startDateStr,
      endLabel: endDateKey,
      endDateKey,
      equivalentDays: quantity,
    };
  }
  if (unit === 'month') {
    date.setMonth(date.getMonth() + quantity);
    const endDateKey = formatDateKey(date);
    return {
      startLabel: startDateStr,
      endLabel: endDateKey,
      endDateKey,
      equivalentDays: quantity * 30,
    };
  }
  date.setFullYear(date.getFullYear() + quantity);
  const endDateKey = formatDateKey(date);
  return {
    startLabel: startDateStr,
    endLabel: endDateKey,
    endDateKey,
    equivalentDays: quantity * 365,
  };
}

function findNextAvailableDate(
  fromDateKey: string,
  bookedDaysSet: Set<string>,
  spanDays: number
): string {
  for (let offset = 0; offset < 120; offset += 1) {
    const candidateStart = addDaysToKey(fromDateKey, offset);
    let hasCollision = false;
    for (let d = 0; d <= spanDays; d += 1) {
      if (bookedDaysSet.has(addDaysToKey(candidateStart, d))) {
        hasCollision = true;
        break;
      }
    }
    if (!hasCollision) return candidateStart;
  }
  return fromDateKey;
}

export function EquipmentDetail({
  item,
  allItems = [],
  owner,
  ownerListingsCount,
  reviews,
  initialUnit,
  isFavorite,
  isCompared = false,
  backLabel = 'Nazad na oglase',
  onToggleFavorite,
  onToggleCompare,
  onCompareWithOthers,
  onPromoteItem,
  onBack,
  onContactAdvertiser,
  onViewOwnerListings,
  onViewOwnerReviews,
  onSelectItemById,
  onSaveReviewReply,
}: EquipmentDetailProps) {
  const todayStr = '2026-11-24';
  const defaultPickupStr = '2026-11-25';
  const [rentalUnit, setRentalUnit] = useState<RentalUnit>(initialUnit);
  const [startDate, setStartDate] = useState(defaultPickupStr);
  const [startTime, setStartTime] = useState('10:00');
  const [quantity, setQuantity] = useState<number>(() =>
    initialUnit === 'day' ? Math.max(2, item.minDays) : UNIT_LIMITS[initialUnit].defaultQty
  );
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'positive' | 'negative'>('all');
  const reviewsSectionRef = useRef<HTMLDivElement | null>(null);

  const bookedPeriods = useMemo<BookedPeriod[]>(() => {
    return (INITIAL_BOOKED_PERIODS[item.id] ?? []).map((entry) => ({
      ...entry,
      source: 'scheduled' as const,
    }));
  }, [item.id]);

  const bookedDaysSet = useMemo(() => {
    const set = new Set<string>();
    for (const period of bookedPeriods) {
      for (const key of expandDateRangeKeys(period.startDate, period.endDate)) {
        set.add(key);
      }
    }
    return set;
  }, [bookedPeriods]);

  const nextSingleFreeDate = useMemo(
    () => findNextAvailableDate(defaultPickupStr, bookedDaysSet, 0),
    [bookedDaysSet]
  );

  const galleryImages = useMemo(
    () => (item.images && item.images.length > 0 ? item.images : [item.imageUrl]),
    [item.images, item.imageUrl]
  );

  useEffect(() => {
    setActiveImageIndex(0);
    setReviewFilter('all');
    const initialSpan = initialUnit === 'day' ? Math.max(2, item.minDays) : 0;
    setStartDate(findNextAvailableDate(defaultPickupStr, bookedDaysSet, initialSpan));
  }, [item.id, item.minDays, initialUnit, bookedDaysSet]);

  const rates = useMemo(() => getItemRates(item), [item]);
  const unitPrice = rates[rentalUnit];

  const minQuantity = rentalUnit === 'day' ? item.minDays : UNIT_LIMITS[rentalUnit].min;
  const maxQuantity = UNIT_LIMITS[rentalUnit].max;

  const handleUnitChange = (nextUnit: RentalUnit) => {
    setRentalUnit(nextUnit);
    const nextMin = nextUnit === 'day' ? item.minDays : UNIT_LIMITS[nextUnit].min;
    setQuantity(Math.max(nextMin, UNIT_LIMITS[nextUnit].defaultQty));
  };

  const { startLabel, endLabel, endDateKey, equivalentDays } = useMemo(
    () => computeEndLabel(startDate, startTime, quantity, rentalUnit),
    [startDate, startTime, quantity, rentalUnit]
  );

  const hasDateConflict = useMemo(() => {
    const selectedKeys = expandDateRangeKeys(startDate, endDateKey);
    return selectedKeys.some((key) => bookedDaysSet.has(key));
  }, [startDate, endDateKey, bookedDaysSet]);

  const nextAvailableForCurrentSpan = useMemo(() => {
    const spanDays = Math.max(0, expandDateRangeKeys(startDate, endDateKey).length - 1);
    return findNextAvailableDate(defaultPickupStr, bookedDaysSet, Math.min(spanDays, 30));
  }, [startDate, endDateKey, bookedDaysSet]);

  const ownerReviews = useMemo(
    () => reviews.filter((r) => r.ownerId === owner.id),
    [reviews, owner.id]
  );

  const positiveOwnerReviewsCount = useMemo(
    () => ownerReviews.filter((r) => r.sentiment === 'positive').length,
    [ownerReviews]
  );

  const negativeOwnerReviewsCount = useMemo(
    () => ownerReviews.filter((r) => r.sentiment === 'negative').length,
    [ownerReviews]
  );

  const filteredOwnerReviews = useMemo(() => {
    if (reviewFilter === 'all') return ownerReviews;
    return ownerReviews.filter((r) => r.sentiment === reviewFilter);
  }, [ownerReviews, reviewFilter]);

  const handleSelectReviewFilter = (
    nextFilter: 'all' | 'positive' | 'negative',
    shouldScroll = false
  ) => {
    setReviewFilter((prev) =>
      shouldScroll && prev === nextFilter && nextFilter !== 'all' ? 'all' : nextFilter
    );
    if (shouldScroll) {
      reviewsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const section = item.section ?? 'iznajmljivanje';
  const isRental = section === 'iznajmljivanje';
  const isSale = section === 'kupovina_prodaja';
  const isService = section === 'usluge';
  const isFeatured = isListingCurrentlyFeatured(item);
  const isOwnListing = owner.id === CURRENT_USER_OWNER_ID;

  const effectiveUnitPrice = isSale
    ? (item.salePrice ?? item.pricePerDay)
    : isService
      ? (item.serviceRate ?? item.pricePerDay)
      : unitPrice;
  const effectiveQuantity = isRental ? quantity : 1;
  const rentalSubtotal = effectiveUnitPrice * effectiveQuantity;
  const depositAmount = isRental ? item.deposit : 0;

  const avgAccuracy = useMemo(() => {
    if (ownerReviews.length === 0) return 5.0;
    return (
      ownerReviews.reduce((acc, r) => acc + r.accuracyRating, 0) / ownerReviews.length
    );
  }, [ownerReviews]);

  const avgCommunication = useMemo(() => {
    if (ownerReviews.length === 0) return 5.0;
    return (
      ownerReviews.reduce((acc, r) => acc + r.communicationRating, 0) / ownerReviews.length
    );
  }, [ownerReviews]);

  const avgCondition = useMemo(() => {
    if (ownerReviews.length === 0) return 5.0;
    return (
      ownerReviews.reduce((acc, r) => acc + r.conditionRating, 0) / ownerReviews.length
    );
  }, [ownerReviews]);

  const totalRatings = owner.positiveRatings + owner.negativeRatings;
  const successRate =
    totalRatings > 0
      ? Math.round((owner.positiveRatings / totalRatings) * 1000) / 10
      : 100;
  const formattedSuccessRate = Number.isInteger(successRate)
    ? `${successRate}%`
    : `${successRate.toFixed(1)}%`;

  const handleContactClick = () => {
    const priceLabel = isRental
      ? `${formatRsd(effectiveUnitPrice)} ${getUnitPhrase(rentalUnit)}`
      : isSale
        ? formatRsd(effectiveUnitPrice)
        : `${formatRsd(effectiveUnitPrice)} (${item.servicePricingLabel || 'po dolasku'})`;

    const periodSummary = isRental
      ? `${startLabel} → ${endLabel} (${formatDuration(quantity, rentalUnit)})`
      : isService
        ? `Željeni termin: ${startDate} u ${startTime}h`
        : undefined;

    onContactAdvertiser({
      item,
      owner,
      priceLabel,
      periodSummary,
    });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back navigation & favorite toggle */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA] rounded"
        >
          <ArrowLeft className="w-4 h-4" />
          {backLabel}
        </button>

        <div className="flex items-center flex-wrap gap-2 shrink-0">
          {isOwnListing && onPromoteItem && (
            <button
              type="button"
              onClick={() => onPromoteItem(item.id)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-[#F59E0B]/70 dark:border-[#B45309] bg-[#FFFBEB] dark:bg-[#78350F]/30 text-[#B45309] dark:text-[#FBBF24] hover:bg-[#FEF3C7] dark:hover:bg-[#78350F]/45 transition-colors whitespace-nowrap shrink-0"
            >
              <Award className="w-4 h-4" aria-hidden="true" />
              {isFeatured ? 'Produži isticanje' : 'Istakni na naslovnoj'}
            </button>
          )}

          {(onCompareWithOthers || onToggleCompare) && (
            <button
              type="button"
              onClick={() =>
                onCompareWithOthers
                  ? onCompareWithOthers(item.id)
                  : onToggleCompare?.(item.id)
              }
              aria-pressed={isCompared}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA] ${
                isCompared
                  ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/25 border-[#1D4ED8] dark:border-[#60A5FA] text-[#1D4ED8] dark:text-[#93C5FD]'
                  : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#374151] dark:text-[#D1D5DB] hover:border-[#CBD5E1] dark:hover:border-[#334155] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]'
              }`}
            >
              {isCompared ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Scale className="w-4 h-4" aria-hidden="true" />
              )}
              {isCompared ? 'Otvori poređenje' : 'Uporedi sa drugim oglasima'}
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleFavorite(item.id)}
            aria-pressed={isFavorite}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA] ${
              isFavorite
                ? 'bg-white dark:bg-[#7F1D1D]/25 border-[#FECACA] dark:border-[#991B1B]/60 text-[#DC2626] dark:text-[#F87171]'
                : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#374151] dark:text-[#D1D5DB] hover:border-[#CBD5E1] dark:hover:border-[#334155] hover:text-[#DC2626] dark:hover:text-[#F87171]'
            }`}
          >
            <Heart
              className={`w-4 h-4 ${
                isFavorite ? 'fill-[#DC2626] text-[#DC2626] dark:fill-[#F87171] dark:text-[#F87171]' : ''
              }`}
              aria-hidden="true"
            />
            <span>{isFavorite ? 'Sačuvano' : 'Sačuvaj'}</span>
            <span className="font-mono tabular-nums text-xs opacity-80">
              ({getItemFavoritesCount(item).toLocaleString('sr-RS')})
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Imagery, specifications, owner reputation & verified reviews */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-3">
            <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl overflow-hidden">
              <div className="aspect-[4/3] w-full bg-[#ECEFF3] dark:bg-[#1E293B] relative">
                <SafeImage
                  src={galleryImages[activeImageIndex] ?? item.imageUrl}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />

                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIndex((idx) =>
                          idx === 0 ? galleryImages.length - 1 : idx - 1
                        )
                      }
                      aria-label="Prethodna fotografija"
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-white/90 dark:bg-[#111827]/85 hover:bg-white dark:hover:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] border border-[#E5E7EB] dark:border-[#334155] shadow-sm transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIndex((idx) =>
                          idx === galleryImages.length - 1 ? 0 : idx + 1
                        )
                      }
                      aria-label="Sledeća fotografija"
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-white/90 dark:bg-[#111827]/85 hover:bg-white dark:hover:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] border border-[#E5E7EB] dark:border-[#334155] shadow-sm transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-[#111827]/75 dark:bg-[#0B0F17]/85 text-white text-xs font-mono tabular-nums">
                      {activeImageIndex + 1} / {galleryImages.length}
                    </div>
                  </>
                )}
              </div>
            </div>

            {galleryImages.length > 1 && (
              <div className="grid grid-cols-5 gap-2.5">
                {galleryImages.map((src, idx) => (
                  <button
                    key={`${idx}-${src.slice(0, 24)}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`Prikaži sliku ${idx + 1}`}
                    aria-current={activeImageIndex === idx ? 'true' : undefined}
                    className={`aspect-[4/3] rounded-lg overflow-hidden border bg-[#ECEFF3] dark:bg-[#1E293B] transition-all ${
                      activeImageIndex === idx
                        ? 'border-[#1D4ED8] dark:border-[#60A5FA] ring-2 ring-[#1D4ED8]/25 dark:ring-[#60A5FA]/30'
                        : 'border-[#E5E7EB] dark:border-[#263244] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={src}
                      alt={`${item.title} — fotografija ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description & technical specs */}
          <section className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-[#111827] dark:text-[#F9FAFB] mb-2">
                Opis opreme i uslovi korišćenja
              </h2>
              <p className="text-[15px] leading-relaxed text-[#374151] dark:text-[#D1D5DB] max-w-[68ch]">
                {item.description}
              </p>
            </div>

            <div className="border-t border-[#E5E7EB] dark:border-[#263244] pt-6">
              <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] mb-3">
                Tehničke specifikacije
              </h3>
              <dl className="divide-y divide-[#E5E7EB] dark:divide-[#263244] border-y border-[#E5E7EB] dark:border-[#263244]">
                {item.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm"
                  >
                    <dt className="text-[#6B7280] dark:text-[#9CA3AF]">{spec.label}</dt>
                    <dd className="sm:col-span-2 font-medium text-[#111827] dark:text-[#F9FAFB]">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
                <MapPin className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                Primopredaja · {item.city}, {item.district}
              </div>
              <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                {item.pickupNote}
              </p>
            </div>
          </section>

          {/* Compact price history (Recharts) & category price trends (D3) */}
          <PriceHistoryChart
            item={item}
            allItems={allItems}
            onSelectItemById={onSelectItemById}
          />

          {/* Visual Availability & Occupancy Calendar (for rentals & services) */}
          {!isSale && (
            <AvailabilityCalendar
              key={item.id}
              todayDate={todayStr}
              bookedPeriods={bookedPeriods}
              selectedStartDate={startDate}
              selectedEndDate={isService ? startDate : endDateKey}
              hasConflict={hasDateConflict}
              nextAvailableDate={nextSingleFreeDate}
              onSelectStartDate={(dateKey) => setStartDate(dateKey)}
            />
          )}

          {/* Owner reputation & visual trust statistics */}
          <section className="border-t border-[#E5E7EB] dark:border-[#263244] pt-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <OwnerAvatar name={owner.name} avatarUrl={owner.avatarUrl} size="md" className="mt-0.5" />
                <div className="space-y-1.5 min-w-0">
                  <h2 className="text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    Oglašivač: {owner.name}
                  </h2>
                {/* Explicit phone verification status & Svi oglasi directly below advertiser name */}
                <div className="flex items-center flex-wrap gap-x-3 gap-y-1">
                  {owner.verifiedPhone ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                      Verifikovan putem telefona
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                      <PhoneOff className="w-3.5 h-3.5" aria-hidden="true" />
                      Nije verifikovan putem telefona
                    </span>
                  )}
                  <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569] text-xs">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewOwnerListings(owner.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded whitespace-nowrap"
                  >
                    Svi oglasi ({ownerListingsCount})
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569] text-xs">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewOwnerReviews(owner.id, 'all')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded whitespace-nowrap"
                  >
                    Sve ocene ({owner.positiveRatings + owner.negativeRatings})
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex items-center flex-wrap gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  <span>{owner.city}</span>
                  {owner.verifiedId && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#047857] dark:text-[#34D399] font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Verifikovan identitet
                      </span>
                    </>
                  )}
                </div>
                </div>
              </div>

              {/* Interactive KP-style Positive / Negative scorecard — opens full advertiser reviews */}
              <div className="flex items-center gap-1.5 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onViewOwnerReviews(owner.id, 'positive')}
                  title={`Pogledaj sve pozitivne ocene za ${owner.name}`}
                  className="px-3 py-1.5 rounded-lg text-center hover:bg-[#ECFDF5] dark:hover:bg-[#064E3B]/45 transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
                >
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Pozitivne</div>
                  <div className="text-base font-bold font-mono tabular-nums text-[#047857] dark:text-[#34D399] flex items-center justify-center gap-1">
                    <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                    {owner.positiveRatings}
                  </div>
                </button>
                <div className="w-px h-8 bg-[#E5E7EB] dark:bg-[#263244]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onViewOwnerReviews(owner.id, 'negative')}
                  title={`Pogledaj sve negativne ocene za ${owner.name}`}
                  className="px-3 py-1.5 rounded-lg text-center hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/35 transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
                >
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Negativne</div>
                  <div
                    className={`text-base font-bold font-mono tabular-nums flex items-center justify-center gap-1 ${
                      owner.negativeRatings > 0
                        ? 'text-[#B91C1C] dark:text-[#F87171]'
                        : 'text-[#4B5563] dark:text-[#9CA3AF]'
                    }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                    {owner.negativeRatings}
                  </div>
                </button>
                <div className="w-px h-8 bg-[#E5E7EB] dark:bg-[#263244]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onViewOwnerReviews(owner.id, 'all')}
                  title={`Pogledaj sve ocene za ${owner.name}`}
                  className="px-3 py-1.5 rounded-lg text-center hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
                >
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Prosek</div>
                  <div className="text-base font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] flex items-center justify-center gap-1">
                    <Star
                      className="w-3.5 h-3.5 fill-[#111827] dark:fill-[#F9FAFB]"
                      aria-hidden="true"
                    />
                    {owner.averageRating.toFixed(1)}
                  </div>
                </button>
              </div>
            </div>

            {/* Visual Owner Trust Statistics Panel */}
            <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl overflow-hidden">
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB] dark:divide-[#263244]">
                {/* Successful rentals */}
                <div className="p-4 sm:p-5 space-y-1">
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Uspešne saradnje</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                    {owner.completedRentals}
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    ocenjenih dogovora
                  </div>
                </div>

                {/* Success rate with visual progress bar */}
                <div className="p-4 sm:p-5 space-y-1.5">
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Procenat uspešnosti
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-[#047857] dark:text-[#34D399]">
                    {formattedSuccessRate}
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Procenat uspešnosti vlasnika"
                    aria-valuenow={Math.round(successRate)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="w-full h-1.5 bg-[#E5E7EB] dark:bg-[#1E293B] rounded-full overflow-hidden"
                  >
                    <div
                      className="h-full bg-[#047857] dark:bg-[#34D399] rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(0, successRate))}%` }}
                    />
                  </div>
                </div>

                {/* Member since date */}
                <div className="p-4 sm:p-5 space-y-1">
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Na platformi od</div>
                  <div className="text-lg font-bold text-[#111827] dark:text-[#F9FAFB] leading-snug pt-0.5">
                    {owner.memberSince}
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    {owner.verifiedPhone ? 'Potvrđen broj i nalog' : 'Aktivan član'}
                  </div>
                </div>

                {/* Response speed */}
                <div className="p-4 sm:p-5 space-y-1">
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Brzina odgovora</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] leading-snug pt-0.5">
                    {owner.responseTime}
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    prosečno vreme potvrde
                  </div>
                </div>
              </div>

              {/* 3-criteria visual rating bars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 px-4 sm:px-5 py-4 border-t border-[#E5E7EB] dark:border-[#263244] bg-[#F7F8FA] dark:bg-[#161F2E]">
                {[
                  { label: 'Tačnost opisa', score: avgAccuracy },
                  { label: 'Komunikacija', score: avgCommunication },
                  { label: 'Stanje opreme', score: avgCondition },
                ].map((criterion) => (
                  <div key={criterion.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#4B5563] dark:text-[#D1D5DB] font-medium">
                        {criterion.label}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB]">
                        {criterion.score.toFixed(1)} / 5.0
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={criterion.label}
                      aria-valuenow={Number(criterion.score.toFixed(1))}
                      aria-valuemin={0}
                      aria-valuemax={5}
                      className="w-full h-1.5 bg-[#E5E7EB] dark:bg-[#1E293B] rounded-full overflow-hidden"
                    >
                      <div
                        className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(100, (criterion.score / 5) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Verified reviews list with synchronized Pozitivne / Negativne filter */}
            <div ref={reviewsSectionRef} className="space-y-4 scroll-mt-24">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    {reviewFilter === 'positive'
                      ? `Pozitivne ocene za ${owner.name} (${filteredOwnerReviews.length})`
                      : reviewFilter === 'negative'
                        ? `Negativne ocene za ${owner.name} (${filteredOwnerReviews.length})`
                        : `Verifikovane javne ocene za ${owner.name} (${ownerReviews.length})`}
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                    Kliknite na Pozitivne ili Negativne za filtriranje. Oglašivač i korisnik mogu
                    objaviti javni odgovor na svaku recenziju radi zaštite ugleda.
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Filter ocena vlasnika"
                  className="inline-flex items-center p-1 bg-[#ECEFF3] dark:bg-[#1E293B] rounded-lg self-start sm:self-auto shrink-0"
                >
                  {(
                    [
                      { id: 'all', label: `Sve (${ownerReviews.length})` },
                      { id: 'positive', label: `Pozitivne (${positiveOwnerReviewsCount})` },
                      { id: 'negative', label: `Negativne (${negativeOwnerReviewsCount})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={reviewFilter === tab.id}
                      onClick={() => handleSelectReviewFilter(tab.id)}
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        reviewFilter === tab.id
                          ? 'bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] shadow-xs'
                          : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOwnerReviews.length === 0 ? (
                <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-6 text-center space-y-2">
                  <p className="text-sm font-medium text-[#111827] dark:text-[#F9FAFB]">
                    {reviewFilter === 'negative'
                      ? `${owner.name} nema nijednu negativnu ocenu.`
                      : reviewFilter === 'positive'
                        ? `Još uvek nema tekstualnih pozitivnih komentara za korisnika ${owner.name}.`
                        : 'Još uvek nema tekstualnih komentara za ovog vlasnika.'}
                  </p>
                  {reviewFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setReviewFilter('all')}
                      className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                    >
                      Prikaži sve ocene ({ownerReviews.length})
                    </button>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-[#E5E7EB] dark:divide-[#263244] border-t border-[#E5E7EB] dark:border-[#263244]">
                  {filteredOwnerReviews.map((review) => {
                    const isVerifiedReviewer = review.authorVerified !== false;
                    return (
                      <article key={review.id} className="py-5 space-y-3">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div className="space-y-1.5">
                            <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-sm">
                              <span className="text-[#6B7280] dark:text-[#9CA3AF]">Dobijeno od:</span>
                              <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                                {review.authorName}
                              </span>
                              <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#6B7280]">
                                ·
                              </span>
                              <span className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                                {review.authorRole}
                                {review.authorCity ? `, ${review.authorCity}` : ''}
                              </span>
                              <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                                ·
                              </span>
                              {isVerifiedReviewer ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                                  <BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  Verifikovan profil
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
                                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  Neverifikovan profil
                                </span>
                              )}
                            </div>
                            <div className="flex items-center flex-wrap gap-2 text-xs">
                              <span
                                className={`font-semibold ${
                                  review.sentiment === 'positive'
                                    ? 'text-[#047857] dark:text-[#34D399]'
                                    : 'text-[#B91C1C] dark:text-[#F87171]'
                                }`}
                              >
                                {review.sentiment === 'positive'
                                  ? 'Pozitivna ocena'
                                  : 'Negativna ocena'}
                              </span>
                              <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                                ·
                              </span>
                              <span className="font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                                {review.overallRating}.0 / 5
                              </span>
                            </div>
                          </div>
                          <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                            {review.date}
                          </span>
                        </div>

                        <div className="text-xs text-[#4B5563] dark:text-[#9CA3AF] bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-lg px-3 py-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                            Za šta je dobijena ocena:
                          </span>
                          <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                            {review.equipmentTitle}
                          </span>
                          <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                            ·
                          </span>
                          <span className="font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                            #{review.orderId}
                          </span>
                        </div>

                        <div className="bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-lg p-3.5 space-y-2">
                          <div>
                            <div className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                              Obrazloženje ocene
                            </div>
                            <p className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] mt-0.5">
                              {review.justification ||
                                'Verifikovana ocena na osnovu realizovanog najma.'}
                            </p>
                          </div>
                          <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#263244]">
                            <div className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                              Javni komentar
                            </div>
                            <p className="text-sm text-[#374151] dark:text-[#D1D5DB] mt-0.5 leading-relaxed">
                              {review.comment}
                            </p>
                          </div>
                        </div>

                        <ReviewRepliesSection
                          review={review}
                          onSaveReply={onSaveReviewReply}
                        />
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right column: Sticky Informative Pricing & Direct Contact Module */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-6 space-y-6">
            <div className="space-y-3">
              {isFeatured && (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
                  <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Istaknuti oglas na naslovnoj strani
                  {item.featuredUntil ? ` · do ${formatFeaturedDate(item.featuredUntil)}` : ''}
                </div>
              )}
              <div className="flex items-center flex-wrap gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                <span>{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>{item.city}</span>
                <span aria-hidden="true">·</span>
                <span>{item.condition}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#111827] dark:text-[#F9FAFB] leading-snug">
                {item.title}
              </h1>
              {/* Public listing visibility stats: views & favorites */}
              <div className="flex items-center flex-wrap gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {formatViewsLabel(getItemViewsCount(item))}
                </span>
                <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                  ·
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    isFavorite ? 'text-[#DC2626] dark:text-[#F87171] font-semibold' : ''
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isFavorite
                        ? 'fill-[#DC2626] text-[#DC2626] dark:fill-[#F87171] dark:text-[#F87171]'
                        : ''
                    }`}
                    aria-hidden="true"
                  />
                  {formatFavoritesLabel(getItemFavoritesCount(item))}
                </span>
              </div>
              <div className="flex items-baseline gap-2 pt-1">
                <span className="text-2xl font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                  {formatRsd(effectiveUnitPrice)}
                </span>
                <span className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                  {isRental
                    ? getUnitPhrase(rentalUnit)
                    : isSale
                      ? 'fiksna cena'
                      : item.servicePricingLabel || 'po dolasku'}
                </span>
              </div>
            </div>

            {/* Rental period unit switcher: Na sat / Na dan / Na mesec / Na godinu */}
            {isRental && (
              <>
                <div className="space-y-2.5 pt-4 border-t border-[#E5E7EB] dark:border-[#263244]">
                  <span className="block text-xs font-medium text-[#4B5563] dark:text-[#D1D5DB]">
                    Izaberite period najma
                  </span>
                  <div
                    role="tablist"
                    aria-label="Period najma"
                    className="grid grid-cols-4 gap-1 p-1 bg-[#F3F4F6] dark:bg-[#1E293B] rounded-lg"
                  >
                    {RENTAL_UNITS.map((unit) => {
                      const isActive = rentalUnit === unit.id;
                      return (
                        <button
                          key={unit.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => handleUnitChange(unit.id)}
                          className={`py-2 px-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-white dark:bg-[#111827] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                              : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                          }`}
                        >
                          {unit.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick 4-tier rate overview */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                    {RENTAL_UNITS.map((unit) => (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={() => handleUnitChange(unit.id)}
                        className={`text-left px-2.5 py-1.5 rounded-lg border transition-colors ${
                          rentalUnit === unit.id
                            ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#EFF6FF]/60 dark:bg-[#1D4ED8]/20'
                            : 'border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                        }`}
                      >
                        <div className="text-[#6B7280] dark:text-[#9CA3AF]">{unit.shortLabel}</div>
                        <div className="font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB] mt-0.5">
                          {rates[unit.id].toLocaleString('sr-RS')}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive rental period picker */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div>
                    <label
                      htmlFor="start-date"
                      className="block text-xs font-medium text-[#4B5563] dark:text-[#D1D5DB] mb-1.5"
                    >
                      Datum preuzimanja
                    </label>
                    <input
                      id="start-date"
                      type="date"
                      value={startDate}
                      min="2026-11-24"
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#D1D5DB] dark:border-[#334155] rounded-lg bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA] focus:ring-2 focus:ring-[#1D4ED8]/15 dark:focus:ring-[#60A5FA]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="rental-qty"
                      className="block text-xs font-medium text-[#4B5563] dark:text-[#D1D5DB] mb-1.5"
                    >
                      Trajanje (min. {formatDuration(minQuantity, rentalUnit)})
                    </label>
                    <div className="flex items-center border border-[#D1D5DB] dark:border-[#334155] rounded-lg overflow-hidden bg-white dark:bg-[#161F2E]">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(minQuantity, q - 1))}
                        disabled={quantity <= minQuantity}
                        className="px-3 py-2 text-sm font-semibold text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] disabled:opacity-40 transition-colors"
                        aria-label="Smanji trajanje najma"
                      >
                        −
                      </button>
                      <div
                        id="rental-qty"
                        className="flex-1 text-center text-sm font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] whitespace-nowrap px-1"
                      >
                        {formatDuration(quantity, rentalUnit)}
                      </div>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                        disabled={quantity >= maxQuantity}
                        className="px-3 py-2 text-sm font-semibold text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] disabled:opacity-40 transition-colors"
                        aria-label="Povećaj trajanje najma"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {rentalUnit === 'hour' && (
                  <div>
                    <label
                      htmlFor="start-time"
                      className="block text-xs font-medium text-[#4B5563] dark:text-[#D1D5DB] mb-1.5"
                    >
                      Vreme preuzimanja (satnica)
                    </label>
                    <div className="relative">
                      <Clock
                        className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <select
                        id="start-time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm border border-[#D1D5DB] dark:border-[#334155] rounded-lg bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA] focus:ring-2 focus:ring-[#1D4ED8]/15 dark:focus:ring-[#60A5FA]/20"
                      >
                        {[
                          '08:00',
                          '09:00',
                          '10:00',
                          '11:00',
                          '12:00',
                          '13:00',
                          '14:00',
                          '15:00',
                          '16:00',
                          '17:00',
                          '18:00',
                          '19:00',
                        ].map((time) => (
                          <option key={time} value={time}>
                            {time} h
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                  <Calendar
                    className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]"
                    aria-hidden="true"
                  />
                  <span>
                    Vraćanje opreme:{' '}
                    <strong className="text-[#111827] dark:text-[#F9FAFB] font-mono">
                      {endLabel}
                    </strong>
                  </span>
                </div>
              </>
            )}

            {/* Service date & time picker */}
            {isService && (
              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#E5E7EB] dark:border-[#263244]">
                <div>
                  <label
                    htmlFor="service-date"
                    className="block text-xs font-medium text-[#4B5563] dark:text-[#D1D5DB] mb-1.5"
                  >
                    Željeni datum usluge
                  </label>
                  <input
                    id="service-date"
                    type="date"
                    value={startDate}
                    min="2026-11-24"
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D1D5DB] dark:border-[#334155] rounded-lg bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="service-time"
                    className="block text-xs font-medium text-[#4B5563] dark:text-[#D1D5DB] mb-1.5"
                  >
                    Termin dolaska
                  </label>
                  <select
                    id="service-time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D1D5DB] dark:border-[#334155] rounded-lg bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                  >
                    {['08:00', '09:00', '10:00', '12:00', '14:00', '16:00', '18:00'].map((t) => (
                      <option key={t} value={t}>
                        {t} h
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Informative price breakdown (0% goods transaction fees on platform) */}
            <div className="border-t border-[#E5E7EB] dark:border-[#263244] pt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-[#4B5563] dark:text-[#9CA3AF]">
                <span>
                  {isRental
                    ? `Orijentaciona najamnina (${formatDuration(quantity, rentalUnit)} × ${formatRsd(unitPrice)})`
                    : isSale
                      ? 'Oglašena prodajna cena'
                      : `Cena usluge (${item.servicePricingLabel || 'osnovni paket'})`}
                </span>
                <span className="font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                  {formatRsd(rentalSubtotal)}
                </span>
              </div>
              {isRental && depositAmount > 0 && (
                <div className="flex items-center justify-between text-[#4B5563] dark:text-[#9CA3AF]">
                  <span>Depozit vlasniku (po dogovoru)</span>
                  <span className="font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                    {formatRsd(depositAmount)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-[#4B5563] dark:text-[#9CA3AF]">
                <span>Provizija sajta na dogovor za robu</span>
                <span className="font-mono tabular-nums font-semibold text-[#047857] dark:text-[#34D399]">
                  0 RSD
                </span>
              </div>
              <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between">
                <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  {isSale
                    ? 'Oglašena cena'
                    : isService
                      ? 'Okvirna cena usluge'
                      : 'Orijentaciona cena najma'}
                </span>
                <span className="text-lg font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                  {formatRsd(rentalSubtotal)}
                </span>
              </div>
            </div>

            {!isSale && hasDateConflict && (
              <div
                role="alert"
                className="bg-[#FEF2F2] dark:bg-[#7F1D1D]/35 border border-[#FECACA] dark:border-[#991B1B]/60 rounded-lg p-3 space-y-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle
                    className="w-4 h-4 text-[#DC2626] dark:text-[#F87171] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Izabrani termin se preklapa sa već rezervisanim datumima u kalendaru zauzeća.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStartDate(nextAvailableForCurrentSpan)}
                  className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                >
                  Izaberi prvi slobodan termin ({formatSerbianShortDate(nextAvailableForCurrentSpan)})
                </button>
              </div>
            )}

            {/* Advertiser identity, phone verification & Svi oglasi right above contact action */}
            <div className="bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-lg p-3.5 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                  {owner.name}
                </div>
                {owner.verifiedPhone ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#047857] dark:text-[#34D399]">
                    <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Verifikovan putem telefona
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    <PhoneOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Nije verifikovan putem telefona
                  </div>
                )}
                <div>
                  <button
                    type="button"
                    onClick={() => onViewOwnerListings(owner.id)}
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded whitespace-nowrap"
                  >
                    Svi oglasi ({ownerListingsCount})
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="text-right text-xs shrink-0 space-y-1">
                <button
                  type="button"
                  onClick={() => onViewOwnerReviews(owner.id, 'all')}
                  title={`Pogledaj sve ocene za ${owner.name}`}
                  className="inline-flex flex-col items-end px-2 py-1 -mr-2 -mt-1 rounded-md hover:bg-white dark:hover:bg-[#111827] transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
                >
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    <Star
                      className="w-3.5 h-3.5 fill-[#111827] dark:fill-[#F9FAFB]"
                      aria-hidden="true"
                    />
                    {owner.averageRating.toFixed(1)}
                    <span className="text-[#047857] dark:text-[#34D399] font-semibold">
                      +{owner.positiveRatings}
                    </span>
                    <span className="text-[#9CA3AF] dark:text-[#6B7280]">/</span>
                    <span
                      className={
                        owner.negativeRatings > 0
                          ? 'text-[#B91C1C] dark:text-[#F87171] font-semibold'
                          : 'text-[#6B7280] dark:text-[#9CA3AF]'
                      }
                    >
                      −{owner.negativeRatings}
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline">
                    Sve ocene
                  </span>
                </button>
                <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                  Odgovara {owner.responseTime}
                </div>
              </div>
            </div>

            {/* Primary CTA: Kontaktiraj oglašivača */}
            <button
              type="button"
              onClick={handleContactClick}
              className="w-full py-3 px-4 bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-sm font-semibold rounded-lg transition-all inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              Kontaktiraj oglašivača
            </button>

            {/* Direct-contact notice (no goods transactions via site) */}
            <div className="pt-4 border-t border-[#F3F4F6] dark:border-[#1F2937] flex items-start gap-3 text-xs text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
              <ShieldCheck
                className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>
                Rentirajme.rs je oglasna platforma i ne posreduje u novčanim transakcijama za robu,
                najam niti usluge. Cenu, uslove preuzimanja
                {isRental && depositAmount > 0 ? (
                  <>
                    {' '}
                    i eventualni depozit od{' '}
                    <span className="font-mono font-medium text-[#111827] dark:text-[#F9FAFB]">
                      {formatRsd(depositAmount)}
                    </span>
                  </>
                ) : null}{' '}
                dogovarate direktno sa oglašivačem.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
