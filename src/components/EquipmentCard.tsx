import {
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  Eye,
  Heart,
  Navigation,
  Phone,
  PhoneOff,
  Scale,
  Star,
} from 'lucide-react';
import { EquipmentItem, MarketplaceSection, OwnerProfile, RentalUnit } from '../types/rental';
import {
  formatFavoritesLabel,
  formatRsd,
  formatViewsLabel,
  getItemDisplayPrice,
  getItemFavoritesCount,
  getItemViewsCount,
  getUnitSuffix,
} from '../data/mockMarketplace';
import { getWeeklyPriceChange } from '../services/categoryPriceTrends';
import { formatDistanceKm } from '../services/geolocation';
import { isListingCurrentlyFeatured } from '../services/listingPricing';
import { SafeImage } from './SafeImage';
import { OwnerAvatar } from './OwnerAvatar';

const SECTION_SHORT_LABELS: Record<MarketplaceSection, string> = {
  iznajmljivanje: 'Iznajmljivanje',
  kupovina_prodaja: 'Prodaja',
  usluge: 'Usluge',
};

interface EquipmentCardProps {
  item: EquipmentItem;
  owner: OwnerProfile;
  displayUnit: RentalUnit;
  distanceKm?: number | null;
  isFavorite: boolean;
  isCompared?: boolean;
  showSectionLabel?: boolean;
  onToggleFavorite: (itemId: string) => void;
  onToggleCompare?: (itemId: string) => void;
  onSelect: (item: EquipmentItem) => void;
  onViewOwnerListings?: (ownerId: string) => void;
  onViewOwnerReviews?: (ownerId: string, sentiment?: 'all' | 'positive' | 'negative') => void;
}

export function EquipmentCard({
  item,
  owner,
  displayUnit,
  distanceKm = null,
  isFavorite,
  isCompared = false,
  showSectionLabel = false,
  onToggleFavorite,
  onToggleCompare,
  onSelect,
  onViewOwnerListings,
  onViewOwnerReviews,
}: EquipmentCardProps) {
  const section = item.section ?? 'iznajmljivanje';
  const activePrice = getItemDisplayPrice(item, displayUnit);
  const weeklyPriceChange = getWeeklyPriceChange(item);
  const viewsCount = getItemViewsCount(item);
  const favoritesCount = getItemFavoritesCount(item);
  const isFeatured = isListingCurrentlyFeatured(item);

  return (
    <article
      className={`group relative bg-white dark:bg-[#111827] border rounded-xl overflow-hidden flex flex-col transition-all duration-200 ease-out will-change-transform hover:scale-[1.015] hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(17,24,39,0.10)] dark:hover:shadow-[0_16px_36px_rgba(0,0,0,0.52)] motion-reduce:transition-none motion-reduce:hover:transform-none ${
        isCompared
          ? 'border-[#1D4ED8] dark:border-[#3B82F6] ring-2 ring-[#1D4ED8]/20 dark:ring-[#3B82F6]/25'
          : isFeatured
            ? 'border-[#F59E0B]/55 dark:border-[#B45309]/70 hover:border-[#D97706] dark:hover:border-[#F59E0B]'
            : 'border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#3B4C66]'
      }`}
    >
      {/* Top-left multi-select Compare toggle */}
      {onToggleCompare && (
        <button
          type="button"
          onClick={() => onToggleCompare(item.id)}
          aria-pressed={isCompared}
          aria-label={
            isCompared
              ? `Ukloni "${item.title}" iz upoređivanja`
              : `Izaberi "${item.title}" za upoređivanje`
          }
          title={isCompared ? 'Ukloni iz poređenja' : 'Dodaj u uporednu tabelu'}
          className={`absolute top-3 left-3 z-10 h-9 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
            isCompared
              ? 'bg-[#1D4ED8] dark:bg-[#2563EB] border-[#1D4ED8] dark:border-[#2563EB] text-white shadow-xs'
              : 'bg-white/90 dark:bg-[#111827]/90 hover:bg-white dark:hover:bg-[#111827] border-[#E5E7EB] dark:border-[#334155] text-[#374151] dark:text-[#E5E7EB] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]'
          }`}
        >
          {isCompared ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Upoređuje se
            </>
          ) : (
            <>
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              Uporedi
            </>
          )}
        </button>
      )}
      {/* Favorite heart toggle */}
      <button
        type="button"
        onClick={() => onToggleFavorite(item.id)}
        aria-pressed={isFavorite}
        aria-label={
          isFavorite
            ? `Ukloni "${item.title}" iz omiljenih`
            : `Sačuvaj "${item.title}" u omiljene`
        }
        title={isFavorite ? 'Ukloni iz favorita' : 'Sačuvaj u favorite'}
        className={`absolute top-3 right-3 z-10 w-10 h-10 rounded-lg border flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
          isFavorite
            ? 'bg-white dark:bg-[#111827] border-[#FECACA] dark:border-[#991B1B] text-[#DC2626] dark:text-[#F87171] shadow-xs'
            : 'bg-white/90 dark:bg-[#111827]/90 hover:bg-white dark:hover:bg-[#111827] border-[#E5E7EB] dark:border-[#334155] text-[#4B5563] dark:text-[#D1D5DB] hover:text-[#DC2626] dark:hover:text-[#F87171]'
        }`}
      >
        <Heart
          className={`w-4 h-4 transition-transform duration-150 ${
            isFavorite
              ? 'fill-[#DC2626] text-[#DC2626] dark:fill-[#F87171] dark:text-[#F87171] scale-105'
              : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Uniform 4:3 clickable product image */}
      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-label={`Otvori oglas: ${item.title}`}
        className="aspect-[4/3] w-full bg-[#ECEFF3] dark:bg-[#1E293B] overflow-hidden relative block text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1D4ED8]"
      >
        <SafeImage
          src={item.imageUrl}
          alt={item.title}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </button>

      {/* Structured content */}
      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-2">
          {/* Quiet unboxed metadata with typographic separators */}
          <div className="flex items-center flex-wrap gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            {isFeatured && (
              <>
                <span className="inline-flex items-center gap-1 font-semibold text-[#B45309] dark:text-[#FBBF24]">
                  <Award className="w-3 h-3 shrink-0" aria-hidden="true" />
                  Istaknuto
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            {showSectionLabel && (
              <>
                <span className="font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                  {SECTION_SHORT_LABELS[section]}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span>{item.city}</span>
            {distanceKm !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                  <Navigation className="w-3 h-3 shrink-0" aria-hidden="true" />
                  {formatDistanceKm(distanceKm)}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{item.condition}</span>
          </div>

          {/* Clickable product title */}
          <button
            type="button"
            onClick={() => onSelect(item)}
            className="text-left block w-full focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded"
          >
            <h3 className="text-[16px] font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors line-clamp-2">
              {item.title}
            </h3>
          </button>

          {/* Owner, phone verification & Svi oglasi action */}
          <div className="space-y-1 pt-0.5">
            <div className="flex items-center flex-wrap gap-1.5 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
              <OwnerAvatar name={owner.name} avatarUrl={owner.avatarUrl} size="xs" />
              <span className="font-medium text-[#111827] dark:text-[#E5E7EB]">{owner.name}</span>
              <span aria-hidden="true">·</span>
              {onViewOwnerReviews ? (
                <button
                  type="button"
                  onClick={() => onViewOwnerReviews(owner.id, 'all')}
                  title={`Pogledaj sve ocene za ${owner.name}`}
                  className="inline-flex items-center gap-1.5 px-1.5 py-0.5 -mx-1 rounded-md hover:bg-[#EFF6FF] dark:hover:bg-[#1D4ED8]/20 transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                >
                  <span className="inline-flex items-center gap-1 tabular-nums font-medium text-[#111827] dark:text-[#F9FAFB]">
                    <Star
                      className="w-3.5 h-3.5 fill-[#111827] text-[#111827] dark:fill-[#F9FAFB] dark:text-[#F9FAFB]"
                      aria-hidden="true"
                    />
                    {owner.averageRating.toFixed(1)}
                  </span>
                  <span className="text-[#047857] dark:text-[#34D399] tabular-nums font-mono">
                    +{owner.positiveRatings}
                  </span>
                  <span className="text-[#9CA3AF] dark:text-[#6B7280]">/</span>
                  <span
                    className={`tabular-nums font-mono ${
                      owner.negativeRatings > 0
                        ? 'text-[#B91C1C] dark:text-[#F87171]'
                        : 'text-[#6B7280] dark:text-[#9CA3AF]'
                    }`}
                  >
                    −{owner.negativeRatings}
                  </span>
                </button>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1 tabular-nums font-medium text-[#111827] dark:text-[#F9FAFB]">
                    <Star
                      className="w-3.5 h-3.5 fill-[#111827] text-[#111827] dark:fill-[#F9FAFB] dark:text-[#F9FAFB]"
                      aria-hidden="true"
                    />
                    {owner.averageRating.toFixed(1)}
                  </span>
                  <span className="text-[#047857] dark:text-[#34D399] tabular-nums font-mono">
                    +{owner.positiveRatings}
                  </span>
                  <span className="text-[#9CA3AF] dark:text-[#6B7280]">/</span>
                  <span
                    className={`tabular-nums font-mono ${
                      owner.negativeRatings > 0
                        ? 'text-[#B91C1C] dark:text-[#F87171]'
                        : 'text-[#6B7280] dark:text-[#9CA3AF]'
                    }`}
                  >
                    −{owner.negativeRatings}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5">
              {owner.verifiedPhone ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#047857] dark:text-[#34D399]">
                  <Phone className="w-3 h-3 shrink-0" aria-hidden="true" />
                  Verifikovan putem telefona
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                  <PhoneOff className="w-3 h-3 shrink-0" aria-hidden="true" />
                  Nije verifikovan putem telefona
                </span>
              )}

              {onViewOwnerListings && (
                <>
                  <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569] text-[11px]">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewOwnerListings(owner.id)}
                    className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded whitespace-nowrap"
                  >
                    Svi oglasi
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Clickable aligned price baseline */}
        <button
          type="button"
          onClick={() => onSelect(item)}
          className="text-left pt-3.5 border-t border-[#F3F4F6] dark:border-[#1F2937] space-y-1 w-full focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded"
        >
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 min-w-0">
              <span className="text-[16px] font-bold text-[#111827] dark:text-[#F9FAFB] font-mono tabular-nums whitespace-nowrap">
                {formatRsd(activePrice)}
              </span>
              {section === 'iznajmljivanje' && (
                <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap">
                  {getUnitSuffix(displayUnit)}
                </span>
              )}
              {section === 'usluge' && (
                <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap">
                  {item.servicePricingLabel || 'po dolasku'}
                </span>
              )}
              {weeklyPriceChange && (
                <span
                  title={
                    weeklyPriceChange.direction === 'down'
                      ? `Cena pala za ${Math.abs(weeklyPriceChange.deltaPct)}% u odnosu na prošlu nedelju (bilo ${formatRsd(weeklyPriceChange.previousPrice)})`
                      : `Cena porasla za ${weeklyPriceChange.deltaPct}% u odnosu na prošlu nedelju (bilo ${formatRsd(weeklyPriceChange.previousPrice)})`
                  }
                  aria-label={
                    weeklyPriceChange.direction === 'down'
                      ? `Cena pala za ${Math.abs(weeklyPriceChange.deltaPct)}% u odnosu na prošlu nedelju`
                      : `Cena porasla za ${weeklyPriceChange.deltaPct}% u odnosu na prošlu nedelju`
                  }
                  className={`inline-flex items-center gap-0.5 text-[11px] font-mono tabular-nums font-semibold whitespace-nowrap ${
                    weeklyPriceChange.direction === 'down'
                      ? 'text-[#047857] dark:text-[#34D399]'
                      : 'text-[#B91C1C] dark:text-[#F87171]'
                  }`}
                >
                  {weeklyPriceChange.direction === 'down' ? (
                    <ArrowDown className="w-3 h-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <ArrowUp className="w-3 h-3 shrink-0" aria-hidden="true" />
                  )}
                  {weeklyPriceChange.deltaPct > 0
                    ? `+${weeklyPriceChange.deltaPct}%`
                    : `${weeklyPriceChange.deltaPct}%`}
                </span>
              )}
            </div>

            {section === 'iznajmljivanje' && (
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums shrink-0 whitespace-nowrap">
                Depozit {formatRsd(item.deposit)}
              </span>
            )}
            {section === 'kupovina_prodaja' && (
              <span className="text-xs text-[#047857] dark:text-[#34D399] font-medium shrink-0 whitespace-nowrap">
                Direktan kontakt
              </span>
            )}
            {section === 'usluge' && (
              <span className="text-xs text-[#1D4ED8] dark:text-[#60A5FA] font-medium shrink-0 whitespace-nowrap">
                Slobodni termini
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="truncate">
              {section === 'iznajmljivanje'
                ? 'Sat · Dan · Mesec · Godina'
                : section === 'kupovina_prodaja'
                  ? 'Fiksna cena · Dogovor sa prodavcem'
                  : 'Dogovor termina · Direktan kontakt'}
            </span>
            <span
              className="inline-flex items-center gap-2 font-mono tabular-nums shrink-0"
              aria-label={`${formatViewsLabel(viewsCount)}, ${formatFavoritesLabel(favoritesCount)}`}
            >
              <span
                className="inline-flex items-center gap-1"
                title={formatViewsLabel(viewsCount)}
              >
                <Eye className="w-3 h-3 shrink-0" aria-hidden="true" />
                {viewsCount.toLocaleString('sr-RS')}
              </span>
              <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                ·
              </span>
              <span
                className={`inline-flex items-center gap-1 ${
                  isFavorite ? 'text-[#DC2626] dark:text-[#F87171] font-semibold' : ''
                }`}
                title={formatFavoritesLabel(favoritesCount)}
              >
                <Heart
                  className={`w-3 h-3 shrink-0 ${
                    isFavorite
                      ? 'fill-[#DC2626] text-[#DC2626] dark:fill-[#F87171] dark:text-[#F87171]'
                      : ''
                  }`}
                  aria-hidden="true"
                />
                {favoritesCount.toLocaleString('sr-RS')}
              </span>
            </span>
          </div>
        </button>
      </div>
    </article>
  );
}
