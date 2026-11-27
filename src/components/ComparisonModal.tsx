import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  PhoneOff,
  Plus,
  Scale,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { EquipmentItem, MarketplaceSection, OwnerProfile, RentalUnit } from '../types/rental';
import {
  RENTAL_UNITS,
  formatDuration,
  formatFavoritesLabel,
  formatRsd,
  formatViewsLabel,
  getItemDisplayPrice,
  getItemFavoritesCount,
  getItemRates,
  getItemViewsCount,
  getUnitPhrase,
  getUnitSuffix,
} from '../data/mockMarketplace';
import { SafeImage } from './SafeImage';
import { ContactContext } from './ContactAdvertiserModal';

interface ComparisonModalProps {
  items: EquipmentItem[];
  allItems?: EquipmentItem[];
  maxItems?: number;
  ownerMap: Map<string, OwnerProfile>;
  fallbackOwner: OwnerProfile;
  displayUnit: RentalUnit;
  onChangeDisplayUnit: (unit: RentalUnit) => void;
  onAddItem?: (itemId: string) => void;
  onRemoveItem: (itemId: string) => void;
  onClearAll: () => void;
  onSelectItem: (item: EquipmentItem) => void;
  onContactAdvertiser: (context: ContactContext) => void;
  onViewOwnerReviews?: (ownerId: string, sentiment?: 'all' | 'positive' | 'negative') => void;
  onClose: () => void;
}

const SECTION_LABELS: Record<MarketplaceSection, string> = {
  iznajmljivanje: 'Iznajmljivanje',
  kupovina_prodaja: 'Kupovina-prodaja',
  usluge: 'Usluge',
};

export function ComparisonModal({
  items,
  allItems = [],
  maxItems = 4,
  ownerMap,
  fallbackOwner,
  displayUnit,
  onChangeDisplayUnit,
  onAddItem,
  onRemoveItem,
  onClearAll,
  onSelectItem,
  onContactAdvertiser,
  onViewOwnerReviews,
  onClose,
}: ComparisonModalProps) {
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(() => items.length < 2);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerSection, setPickerSection] = useState<'recommended' | 'all' | MarketplaceSection>(
    'recommended'
  );

  const canAddMore = Boolean(onAddItem) && items.length < maxItems;
  const showPicker = canAddMore && (pickerOpen || items.length < 2);
  const effectiveOnlyDifferences = onlyDifferences && items.length >= 2;

  const selectedIdSet = useMemo(() => new Set(items.map((item) => item.id)), [items]);

  const primarySection = items[0]?.section ?? 'iznajmljivanje';
  const primaryCategory = items[0]?.category ?? '';

  const candidateItems = useMemo(() => {
    const query = pickerQuery.trim().toLowerCase();
    const available = allItems.filter((candidate) => !selectedIdSet.has(candidate.id));

    const filtered = available.filter((candidate) => {
      const candSection = candidate.section ?? 'iznajmljivanje';
      if (
        pickerSection !== 'recommended' &&
        pickerSection !== 'all' &&
        candSection !== pickerSection
      ) {
        return false;
      }
      if (query) {
        const haystack =
          `${candidate.title} ${candidate.category} ${candidate.city} ${candidate.district}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    if (pickerSection === 'recommended') {
      return [...filtered].sort((a, b) => {
        const aSameCat = a.category === primaryCategory ? 2 : 0;
        const bSameCat = b.category === primaryCategory ? 2 : 0;
        const aSameSec = (a.section ?? 'iznajmljivanje') === primarySection ? 1 : 0;
        const bSameSec = (b.section ?? 'iznajmljivanje') === primarySection ? 1 : 0;
        const scoreDiff = bSameCat + bSameSec - (aSameCat + aSameSec);
        if (scoreDiff !== 0) return scoreDiff;
        return getItemViewsCount(b) - getItemViewsCount(a);
      });
    }

    return filtered;
  }, [allItems, selectedIdSet, pickerQuery, pickerSection, primaryCategory, primarySection]);

  const hasAnyRental = useMemo(
    () => items.some((item) => (item.section ?? 'iznajmljivanje') === 'iznajmljivanje'),
    [items]
  );

  const metrics = useMemo(() => {
    const prices = items.map((item) => getItemDisplayPrice(item, displayUnit));
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;

    const rentalDeposits = items
      .filter((item) => (item.section ?? 'iznajmljivanje') === 'iznajmljivanje')
      .map((item) => item.deposit);
    const minDeposit = rentalDeposits.length > 0 ? Math.min(...rentalDeposits) : 0;

    const ratings = items.map((item) => (ownerMap.get(item.ownerId) ?? fallbackOwner).averageRating);
    const maxRating = ratings.length > 0 ? Math.max(...ratings) : 0;

    const uniquePriceCount = new Set(prices).size;
    const uniqueDepositCount = new Set(items.map((item) => item.deposit)).size;
    const uniqueConditionCount = new Set(items.map((item) => item.condition)).size;
    const uniqueCategoryCount = new Set(items.map((item) => item.category)).size;
    const uniqueCityCount = new Set(items.map((item) => `${item.city}, ${item.district}`)).size;
    const uniqueRatingCount = new Set(ratings).size;

    const viewsList = items.map((item) => getItemViewsCount(item));
    const favoritesList = items.map((item) => getItemFavoritesCount(item));
    const maxViews = viewsList.length > 0 ? Math.max(...viewsList) : 0;
    const maxFavorites = favoritesList.length > 0 ? Math.max(...favoritesList) : 0;
    const engagementDiffers =
      new Set(viewsList).size > 1 || new Set(favoritesList).size > 1;

    return {
      minPrice,
      minDeposit,
      maxRating,
      maxViews,
      maxFavorites,
      priceDiffers: uniquePriceCount > 1,
      depositDiffers: uniqueDepositCount > 1,
      conditionDiffers: uniqueConditionCount > 1,
      categoryDiffers: uniqueCategoryCount > 1,
      cityDiffers: uniqueCityCount > 1,
      ratingDiffers: uniqueRatingCount > 1,
      engagementDiffers,
    };
  }, [items, displayUnit, ownerMap, fallbackOwner]);

  const handleOpenContact = (item: EquipmentItem) => {
    const owner = ownerMap.get(item.ownerId) ?? fallbackOwner;
    const section = item.section ?? 'iznajmljivanje';
    const price = getItemDisplayPrice(item, displayUnit);
    const priceLabel =
      section === 'iznajmljivanje'
        ? `${formatRsd(price)} ${getUnitPhrase(displayUnit)}`
        : section === 'kupovina_prodaja'
          ? formatRsd(price)
          : `${formatRsd(price)} (${item.servicePricingLabel || 'po dolasku'})`;

    onClose();
    onContactAdvertiser({
      item,
      owner,
      priceLabel,
    });
  };

  if (items.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111827]/60 dark:bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="comparison-modal-title"
    >
      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl w-full max-w-[1220px] max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Sticky modal header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#E5E7EB] dark:border-[#263244] flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                <Scale className="w-4 h-4" aria-hidden="true" />
                Uporedna tabela oglasa ({items.length})
              </div>
              <h2
                id="comparison-modal-title"
                className="text-lg font-bold text-[#111827] dark:text-[#F9FAFB]"
              >
                Uporedite cene, uslove najma i reputaciju oglašivača
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Zatvori uporedni prikaz"
              className="lg:hidden p-1.5 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasAnyRental && (
              <div
                role="group"
                aria-label="Period obračuna cene u poređenju"
                className="inline-flex items-center p-1 bg-[#ECEFF3] dark:bg-[#1E293B] rounded-lg"
              >
                {RENTAL_UNITS.map((unit) => {
                  const isActive = displayUnit === unit.id;
                  return (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => onChangeDisplayUnit(unit.id)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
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
            )}

            {canAddMore && (
              <button
                type="button"
                aria-expanded={showPicker}
                onClick={() => setPickerOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  showPicker
                    ? 'bg-[#1D4ED8] dark:bg-[#2563EB] border-[#1D4ED8] dark:border-[#2563EB] text-white'
                    : 'bg-white dark:bg-[#161F2E] border-[#1D4ED8]/50 dark:border-[#60A5FA]/50 text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1D4ED8]/20'
                }`}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Dodaj oglas ({items.length}/{maxItems})
              </button>
            )}

            <button
              type="button"
              aria-pressed={effectiveOnlyDifferences}
              disabled={items.length < 2}
              onClick={() => setOnlyDifferences((prev) => !prev)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                effectiveOnlyDifferences
                  ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/25 border-[#1D4ED8] dark:border-[#60A5FA] text-[#1D4ED8] dark:text-[#93C5FD]'
                  : 'bg-white dark:bg-[#161F2E] border-[#E5E7EB] dark:border-[#263244] text-[#4B5563] dark:text-[#D1D5DB] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
              }`}
            >
              Samo razlike
            </button>

            <button
              type="button"
              onClick={() => {
                onClearAll();
                onClose();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/30 rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Očisti sve
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Zatvori uporedni prikaz"
              className="hidden lg:inline-flex p-1.5 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Inline Picker: Add other listings directly for side-by-side comparison */}
        {showPicker && onAddItem && (
          <div className="px-5 sm:px-6 py-4 bg-[#F7F8FA] dark:bg-[#161F2E] border-b border-[#E5E7EB] dark:border-[#263244] space-y-3 shrink-0">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <div>
                <div className="text-xs font-bold text-[#111827] dark:text-[#F9FAFB]">
                  {items.length < 2
                    ? 'Izaberite još bar 1 oglas sa kojim želite da uporedite'
                    : `Dodajte još oglasa za uporedni prikaz (slobodno mesta: ${maxItems - items.length})`}
                </div>
                <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                  Prikazani su slični oglasi iz iste kategorije i sekcije, a možete pretražiti bilo koji oglas.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-initial">
                  <Search
                    className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="Pretraži oglase za poređenje..."
                    aria-label="Pretraži oglase za dodavanje u poređenje"
                    className="w-full sm:w-60 pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                  />
                </div>

                <div
                  role="group"
                  aria-label="Filter sekcije oglasa za poređenje"
                  className="inline-flex items-center p-0.5 bg-[#ECEFF3] dark:bg-[#0B0F17] rounded-lg"
                >
                  {(
                    [
                      { id: 'recommended', label: 'Slični' },
                      { id: 'iznajmljivanje', label: 'Iznajmljivanje' },
                      { id: 'kupovina_prodaja', label: 'Prodaja' },
                      { id: 'usluge', label: 'Usluge' },
                      { id: 'all', label: 'Svi' },
                    ] as const
                  ).map((tab) => {
                    const active = pickerSection === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPickerSection(tab.id)}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white dark:bg-[#1E293B] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                            : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {candidateItems.length === 0 ? (
              <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] py-3 text-center">
                {pickerQuery.trim()
                  ? `Nema dodatnih oglasa koji odgovaraju pretrazi „${pickerQuery.trim()}”.`
                  : 'Nema dodatnih oglasa u izabranoj sekciji.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-44 overflow-y-auto pr-1">
                {candidateItems.slice(0, 12).map((candidate) => {
                  const candSection = candidate.section ?? 'iznajmljivanje';
                  const candPrice = getItemDisplayPrice(candidate, displayUnit);
                  return (
                    <div
                      key={candidate.id}
                      className="flex items-center gap-2.5 p-2 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-lg"
                    >
                      <div className="w-12 h-10 rounded overflow-hidden bg-[#ECEFF3] dark:bg-[#1E293B] shrink-0">
                        <SafeImage
                          src={candidate.imageUrl}
                          alt={candidate.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                          {candidate.title}
                        </div>
                        <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                          {candidate.category} · {candidate.city}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums font-bold text-[#111827] dark:text-[#F9FAFB]">
                          {formatRsd(candPrice)}
                          {candSection === 'iznajmljivanje' ? ` ${getUnitSuffix(displayUnit)}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onAddItem(candidate.id);
                          if (items.length + 1 >= maxItems) {
                            setPickerOpen(false);
                          }
                        }}
                        aria-label={`Dodaj "${candidate.title}" u poređenje`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Uporedi
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Scrollable Comparison Table */}
        <div className="overflow-auto flex-1">
          <table
            className={`w-full border-collapse text-left ${
              items.length >= 2 ? 'min-w-[760px]' : 'min-w-[460px]'
            }`}
          >
            <thead className="bg-[#F7F8FA] dark:bg-[#161F2E] sticky top-0 z-10 border-b border-[#E5E7EB] dark:border-[#263244]">
              <tr>
                <th
                  scope="col"
                  className="w-48 sm:w-52 p-4 align-bottom text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] bg-[#F7F8FA] dark:bg-[#161F2E] sticky left-0 z-20 border-r border-[#E5E7EB] dark:border-[#263244]"
                >
                  Kriterijum poređenja
                </th>

                {items.map((item) => {
                  const section = item.section ?? 'iznajmljivanje';
                  return (
                    <th
                      key={item.id}
                      scope="col"
                      className="p-4 align-top min-w-[230px] border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244]"
                    >
                      <div className="space-y-2.5">
                        <div className="relative aspect-[16/10] w-full rounded-lg overflow-hidden bg-[#ECEFF3] dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#263244]">
                          <SafeImage
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            aria-label={`Ukloni "${item.title}" iz tabele`}
                            title="Ukloni iz poređenja"
                            className="absolute top-2 right-2 p-1 rounded-md bg-[#111827]/75 hover:bg-[#DC2626] text-white transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[#111827]/75 text-white text-[10px] font-semibold">
                            {SECTION_LABELS[section]}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectItem(item);
                          }}
                          className="text-left text-sm font-bold text-[#111827] dark:text-[#F9FAFB] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors line-clamp-2 leading-snug"
                        >
                          {item.title}
                        </button>

                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleOpenContact(item)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-md transition-colors whitespace-nowrap"
                          >
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            Kontaktiraj
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectItem(item);
                            }}
                            title="Otvori detalje oglasa"
                            className="inline-flex items-center justify-center p-1.5 text-[#374151] dark:text-[#D1D5DB] bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#334155] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] rounded-md transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#263244] text-sm">
              {/* Row: Active display price */}
              {(!effectiveOnlyDifferences || metrics.priceDiffers) && (
                <tr>
                  <th
                    scope="row"
                    className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                  >
                    Cena ({hasAnyRental ? getUnitPhrase(displayUnit) : 'osnovna'})
                  </th>
                  {items.map((item) => {
                    const section = item.section ?? 'iznajmljivanje';
                    const price = getItemDisplayPrice(item, displayUnit);
                    const isBest = metrics.priceDiffers && price === metrics.minPrice;
                    return (
                      <td
                        key={item.id}
                        className={`p-4 border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244] ${
                          isBest ? 'bg-[#ECFDF5]/60 dark:bg-[#064E3B]/20' : ''
                        }`}
                      >
                        <div className="font-mono tabular-nums font-bold text-base text-[#111827] dark:text-[#F9FAFB]">
                          {formatRsd(price)}{' '}
                          <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF]">
                            {section === 'iznajmljivanje'
                              ? getUnitSuffix(displayUnit)
                              : section === 'kupovina_prodaja'
                                ? 'fiksna'
                                : item.servicePricingLabel || 'po dolasku'}
                          </span>
                        </div>
                        {isBest && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857] dark:text-[#34D399] mt-0.5">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            Najpovoljnija cena
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Row: 4-tier rental rate breakdown (when comparing rentals) */}
              {hasAnyRental && (
                <tr>
                  <th
                    scope="row"
                    className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                  >
                    Cenovnik po periodima
                  </th>
                  {items.map((item) => {
                    const isRental = (item.section ?? 'iznajmljivanje') === 'iznajmljivanje';
                    if (!isRental) {
                      return (
                        <td
                          key={item.id}
                          className="p-4 text-xs text-[#6B7280] dark:text-[#9CA3AF] border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244]"
                        >
                          Nije primenljivo
                        </td>
                      );
                    }
                    const rates = getItemRates(item);
                    return (
                      <td
                        key={item.id}
                        className="p-4 border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244]"
                      >
                        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs font-mono tabular-nums">
                          <div className="flex justify-between gap-1">
                            <dt className="text-[#6B7280] dark:text-[#9CA3AF]">Sat:</dt>
                            <dd className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                              {rates.hour.toLocaleString('sr-RS')}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-1">
                            <dt className="text-[#6B7280] dark:text-[#9CA3AF]">Dan:</dt>
                            <dd className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                              {rates.day.toLocaleString('sr-RS')}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-1">
                            <dt className="text-[#6B7280] dark:text-[#9CA3AF]">Mes:</dt>
                            <dd className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                              {rates.month.toLocaleString('sr-RS')}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-1">
                            <dt className="text-[#6B7280] dark:text-[#9CA3AF]">God:</dt>
                            <dd className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                              {rates.year.toLocaleString('sr-RS')}
                            </dd>
                          </div>
                        </dl>
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Row: Refundable Deposit */}
              {hasAnyRental && (!effectiveOnlyDifferences || metrics.depositDiffers) && (
                <tr>
                  <th
                    scope="row"
                    className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                  >
                    Povratni depozit
                  </th>
                  {items.map((item) => {
                    const isRental = (item.section ?? 'iznajmljivanje') === 'iznajmljivanje';
                    const isLowestDeposit =
                      isRental && metrics.depositDiffers && item.deposit === metrics.minDeposit;
                    return (
                      <td
                        key={item.id}
                        className={`p-4 font-mono tabular-nums border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244] ${
                          isLowestDeposit ? 'bg-[#ECFDF5]/60 dark:bg-[#064E3B]/20' : ''
                        }`}
                      >
                        {isRental ? (
                          <div>
                            <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                              {formatRsd(item.deposit)}
                            </span>
                            {isLowestDeposit && (
                              <div className="text-[11px] font-sans font-semibold text-[#047857] dark:text-[#34D399] mt-0.5">
                                Najniži depozit
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs font-sans text-[#6B7280] dark:text-[#9CA3AF]">
                            Bez depozita
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Row: Minimum rental duration */}
              {hasAnyRental && (
                <tr>
                  <th
                    scope="row"
                    className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                  >
                    Minimalni najam
                  </th>
                  {items.map((item) => {
                    const isRental = (item.section ?? 'iznajmljivanje') === 'iznajmljivanje';
                    return (
                      <td
                        key={item.id}
                        className="p-4 text-xs font-medium text-[#111827] dark:text-[#F9FAFB] border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244]"
                      >
                        {isRental ? formatDuration(item.minDays, 'day') : '—'}
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Row: Category */}
              {(!effectiveOnlyDifferences || metrics.categoryDiffers) && (
                <tr>
                  <th
                    scope="row"
                    className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                  >
                    Kategorija
                  </th>
                  {items.map((item) => (
                    <td
                      key={item.id}
                      className="p-4 text-xs font-medium text-[#111827] dark:text-[#F9FAFB] border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244]"
                    >
                      {item.category}
                    </td>
                  ))}
                </tr>
              )}

              {/* Row: Condition */}
              {(!effectiveOnlyDifferences || metrics.conditionDiffers) && (
                <tr>
                  <th
                    scope="row"
                    className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                  >
                    Stanje
                  </th>
                  {items.map((item) => (
                    <td
                      key={item.id}
                      className="p-4 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244]"
                    >
                      {item.condition}
                    </td>
                  ))}
                </tr>
              )}

              {/* Row: Public Views & Favorites */}
              {(!effectiveOnlyDifferences || metrics.engagementDiffers) && (
                <tr>
                  <th
                    scope="row"
                    className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                  >
                    Pregledi i favoriti
                  </th>
                  {items.map((item) => {
                    const views = getItemViewsCount(item);
                    const favs = getItemFavoritesCount(item);
                    const isMostPopular =
                      metrics.engagementDiffers &&
                      (views === metrics.maxViews || favs === metrics.maxFavorites);
                    return (
                      <td
                        key={item.id}
                        className={`p-4 text-xs font-mono tabular-nums text-[#374151] dark:text-[#D1D5DB] border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244] ${
                          isMostPopular ? 'bg-[#EFF6FF]/50 dark:bg-[#1D4ED8]/10' : ''
                        }`}
                      >
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="inline-flex items-center gap-1 font-medium text-[#111827] dark:text-[#F9FAFB]">
                            <Eye className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF]" aria-hidden="true" />
                            {formatViewsLabel(views)}
                          </span>
                          <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium text-[#111827] dark:text-[#F9FAFB]">
                            <Heart className="w-3.5 h-3.5 text-[#DC2626] dark:text-[#F87171]" aria-hidden="true" />
                            {formatFavoritesLabel(favs)}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Row: Location */}
              {(!effectiveOnlyDifferences || metrics.cityDiffers) && (
                <tr>
                  <th
                    scope="row"
                    className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                  >
                    Lokacija
                  </th>
                  {items.map((item) => (
                    <td
                      key={item.id}
                      className="p-4 text-xs text-[#374151] dark:text-[#D1D5DB] border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin
                          className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF] shrink-0"
                          aria-hidden="true"
                        />
                        {item.city}, {item.district}
                      </span>
                    </td>
                  ))}
                </tr>
              )}

              {/* Row: Advertiser & Phone Verification */}
              <tr>
                <th
                  scope="row"
                  className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                >
                  Oglašivač
                </th>
                {items.map((item) => {
                  const owner = ownerMap.get(item.ownerId) ?? fallbackOwner;
                  return (
                    <td
                      key={item.id}
                      className="p-4 border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244] space-y-1"
                    >
                      <div className="text-xs font-bold text-[#111827] dark:text-[#F9FAFB]">
                        {owner.name}
                      </div>
                      {owner.verifiedPhone ? (
                        <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#047857] dark:text-[#34D399]">
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          Verifikovan putem telefona
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                          <PhoneOff className="w-3 h-3" aria-hidden="true" />
                          Nije verifikovan putem telefona
                        </div>
                      )}
                      <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                        Odgovara {owner.responseTime}
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row: Owner Rating */}
              {(!effectiveOnlyDifferences || metrics.ratingDiffers) && (
                <tr>
                  <th
                    scope="row"
                    className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                  >
                    Ocene i reputacija
                  </th>
                  {items.map((item) => {
                    const owner = ownerMap.get(item.ownerId) ?? fallbackOwner;
                    const isTopRating =
                      metrics.ratingDiffers && owner.averageRating === metrics.maxRating;
                    return (
                      <td
                        key={item.id}
                        className={`p-4 border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244] ${
                          isTopRating ? 'bg-[#ECFDF5]/60 dark:bg-[#064E3B]/20' : ''
                        }`}
                      >
                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onViewOwnerReviews?.(owner.id, 'all');
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums hover:underline"
                          >
                            <Star
                              className="w-3.5 h-3.5 fill-[#111827] dark:fill-[#F9FAFB] text-[#111827] dark:text-[#F9FAFB]"
                              aria-hidden="true"
                            />
                            <span className="font-bold text-[#111827] dark:text-[#F9FAFB]">
                              {owner.averageRating.toFixed(1)}
                            </span>
                            <span className="text-[#047857] dark:text-[#34D399] font-semibold">
                              +{owner.positiveRatings}
                            </span>
                            <span className="text-[#9CA3AF]">/</span>
                            <span
                              className={
                                owner.negativeRatings > 0
                                  ? 'text-[#B91C1C] dark:text-[#F87171] font-semibold'
                                  : 'text-[#6B7280] dark:text-[#9CA3AF]'
                              }
                            >
                              −{owner.negativeRatings}
                            </span>
                          </button>
                          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums">
                            {owner.completedRentals} uspešnih najmova
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Row: Pickup conditions */}
              <tr>
                <th
                  scope="row"
                  className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244]"
                >
                  Primopredaja
                </th>
                {items.map((item) => (
                  <td
                    key={item.id}
                    className="p-4 text-xs text-[#374151] dark:text-[#D1D5DB] leading-relaxed border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244]"
                  >
                    {item.pickupNote}
                  </td>
                ))}
              </tr>

              {/* Row: Technical specs summary */}
              <tr>
                <th
                  scope="row"
                  className="p-4 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] bg-white dark:bg-[#111827] sticky left-0 border-r border-[#E5E7EB] dark:border-[#263244] align-top"
                >
                  Specifikacije
                </th>
                {items.map((item) => (
                  <td
                    key={item.id}
                    className="p-4 align-top border-r last:border-r-0 border-[#E5E7EB] dark:border-[#263244]"
                  >
                    <dl className="space-y-1.5 text-xs">
                      {item.specs.map((spec) => (
                        <div key={spec.label}>
                          <dt className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                            {spec.label}
                          </dt>
                          <dd className="font-medium text-[#111827] dark:text-[#F9FAFB]">
                            {spec.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
