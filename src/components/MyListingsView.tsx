import { ReactNode, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Award,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GripVertical,
  Heart,
  LayoutList,
  Mail,
  MapPin,
  PauseCircle,
  Pencil,
  Phone,
  PlayCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Trash2,
  UserCog,
} from 'lucide-react';
import {
  EquipmentItem,
  MarketplaceSection,
  OwnerProfile,
  RentalUnit,
  Review,
} from '../types/rental';
import {
  MARKETPLACE_SECTIONS,
  formatFavoritesLabel,
  formatRsd,
  formatViewsLabel,
  getItemDisplayPrice,
  getItemFavoritesCount,
  getItemRates,
  getItemViewsCount,
  getUnitSuffix,
} from '../data/mockMarketplace';
import {
  DEFAULT_PROFILE_LAYOUT,
  PROFILE_LAYOUT_PRESETS,
  PROFILE_SECTION_META,
  ProfileLayoutConfig,
  ProfileSectionId,
  moveSectionByOffset,
  moveSectionToEdge,
  reorderSectionByDrop,
} from '../services/profileLayout';
import { SafeImage } from './SafeImage';
import { OwnerSuccessChart } from './OwnerSuccessChart';
import { OwnerRecentReviews } from './OwnerRecentReviews';
import { OwnerAvatar } from './OwnerAvatar';
import { AvailabilityRemindersPanel } from './AvailabilityRemindersPanel';
import { ListingPlansPanel } from './ListingPlansPanel';
import { ReviewReplyDraft } from './ReviewRepliesSection';
import { EmailNotification } from '../services/emailNotifications';
import {
  AvailabilityReminderLogEntry,
  AvailabilityReminderSettings,
  DEFAULT_REMINDER_SETTINGS,
  classifyListingFreshness,
  formatSerbianDate,
  getDaysSinceAvailabilityUpdate,
  getEffectiveAvailabilityDate,
} from '../services/availabilityReminders';
import {
  AdvertiserSubscriptionState,
  DEFAULT_ADVERTISER_SUBSCRIPTION,
  DEFAULT_LISTING_PRICING_CONFIG,
  ListingPricingConfig,
  ListingTierId,
  formatFeaturedDate,
  getEffectiveQuotaLimit,
  isListingCurrentlyFeatured,
} from '../services/listingPricing';

interface MyListingsViewProps {
  owner: OwnerProfile;
  items: EquipmentItem[];
  reviews?: Review[];
  displayUnit: RentalUnit;
  layout?: ProfileLayoutConfig;
  onChangeLayout?: (next: ProfileLayoutConfig) => void;
  reminderSettings?: AvailabilityReminderSettings;
  reminderLogs?: AvailabilityReminderLogEntry[];
  onUpdateReminderSettings?: (next: AvailabilityReminderSettings) => void;
  onConfirmAvailability?: (itemId: string) => void;
  onConfirmAllOverdue?: (itemIds: string[]) => void;
  onRunManualReminder?: () => void;
  onPreviewEmail?: (email: EmailNotification) => void;
  pricingConfig?: ListingPricingConfig;
  subscription?: AdvertiserSubscriptionState;
  onSelectTier?: (tierId: ListingTierId) => void;
  onAddExtraListingCredit?: () => void;
  onOpenAdminModeration?: () => void;
  onCreateNew: () => void;
  onEditProfile: () => void;
  onEditItem: (item: EquipmentItem) => void;
  onToggleAvailability: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
  onViewItem: (item: EquipmentItem) => void;
  onPromoteItem?: (itemId: string) => void;
  onOpenPromoteModal?: () => void;
  compareIdSet?: Set<string>;
  onCompareWithOthers?: (itemId: string) => void;
  onViewOwnerReviews?: (ownerId: string, sentiment?: 'all' | 'positive' | 'negative') => void;
  onSelectItemById?: (equipmentId: string) => void;
  onSaveReviewReply?: (reviewId: string, draft: ReviewReplyDraft) => void;
}

const SECTION_LABELS: Record<MarketplaceSection, string> = {
  iznajmljivanje: 'Iznajmljivanje',
  kupovina_prodaja: 'Kupovina-prodaja',
  usluge: 'Usluge',
};

export function MyListingsView({
  owner,
  items,
  reviews = [],
  displayUnit,
  layout = DEFAULT_PROFILE_LAYOUT,
  onChangeLayout,
  reminderSettings = DEFAULT_REMINDER_SETTINGS,
  reminderLogs = [],
  onUpdateReminderSettings,
  onConfirmAvailability,
  onConfirmAllOverdue,
  onRunManualReminder,
  onPreviewEmail,
  pricingConfig = DEFAULT_LISTING_PRICING_CONFIG,
  subscription = DEFAULT_ADVERTISER_SUBSCRIPTION,
  onSelectTier,
  onAddExtraListingCredit,
  onOpenAdminModeration,
  onCreateNew,
  onEditProfile,
  onEditItem,
  onToggleAvailability,
  onDeleteItem,
  onViewItem,
  onPromoteItem,
  onOpenPromoteModal,
  compareIdSet,
  onCompareWithOthers,
  onViewOwnerReviews,
  onSelectItemById,
  onSaveReviewReply,
}: MyListingsViewProps) {
  const effectiveQuotaLimit = getEffectiveQuotaLimit(subscription, pricingConfig);
  const [sectionFilter, setSectionFilter] = useState<'all' | MarketplaceSection>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isEditingLayout, setIsEditingLayout] = useState(false);
  const [draggedSectionId, setDraggedSectionId] = useState<ProfileSectionId | null>(null);
  const [dragOverSectionId, setDragOverSectionId] = useState<ProfileSectionId | null>(null);

  const counts = useMemo(() => {
    const bySection: Record<MarketplaceSection, number> = {
      iznajmljivanje: 0,
      kupovina_prodaja: 0,
      usluge: 0,
    };
    let active = 0;
    let paused = 0;
    let featured = 0;
    let totalViews = 0;
    let totalFavorites = 0;
    for (const item of items) {
      bySection[item.section ?? 'iznajmljivanje'] += 1;
      if (item.available) active += 1;
      else paused += 1;
      if (isListingCurrentlyFeatured(item)) featured += 1;
      totalViews += getItemViewsCount(item);
      totalFavorites += getItemFavoritesCount(item);
    }
    return { bySection, active, paused, featured, totalViews, totalFavorites };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (sectionFilter !== 'all' && (item.section ?? 'iznajmljivanje') !== sectionFilter) {
        return false;
      }
      if (q) {
        const haystack = `${item.title} ${item.category} ${item.city} ${item.district}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [items, sectionFilter, searchQuery]);

  const hiddenSet = useMemo(() => new Set(layout.hidden), [layout.hidden]);

  const visibleCount = useMemo(
    () => layout.order.filter((id) => !hiddenSet.has(id)).length,
    [layout.order, hiddenSet]
  );

  const isCustomLayout =
    layout.hidden.length > 0 ||
    layout.order.some((id, idx) => id !== DEFAULT_PROFILE_LAYOUT.order[idx]);

  const updateOrder = (nextOrder: ProfileSectionId[]) => {
    onChangeLayout?.({ ...layout, order: nextOrder });
  };

  const handleToggleSectionVisibility = (id: ProfileSectionId) => {
    if (!onChangeLayout) return;
    if (hiddenSet.has(id)) {
      onChangeLayout({
        ...layout,
        hidden: layout.hidden.filter((entry) => entry !== id),
      });
    } else {
      if (visibleCount <= 1) return;
      onChangeLayout({
        ...layout,
        hidden: [...layout.hidden, id],
      });
    }
  };

  const handleResetLayout = () => {
    onChangeLayout?.({
      order: [...DEFAULT_PROFILE_LAYOUT.order],
      hidden: [],
    });
  };

  const renderProfileOverviewSection = () => (
    <section className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start sm:items-center gap-4 min-w-0">
        <OwnerAvatar name={owner.name} avatarUrl={owner.avatarUrl} size="lg" />
        <div className="min-w-0 space-y-1">
          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
            <h2 className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
              {owner.name}
            </h2>
            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
              ·
            </span>
            <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">{owner.city}</span>
            {owner.verifiedPhone && (
              <>
                <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#047857] dark:text-[#34D399]">
                  <Phone className="w-3 h-3" aria-hidden="true" />
                  Verifikovan telefon
                </span>
              </>
            )}
            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              {formatViewsLabel(counts.totalViews)}
            </span>
            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
              <Heart className="w-3.5 h-3.5" aria-hidden="true" />
              {formatFavoritesLabel(counts.totalFavorites)}
            </span>
            {owner.email && (
              <>
                <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                  <Mail className="w-3 h-3" aria-hidden="true" />
                  {owner.email}
                </span>
              </>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed line-clamp-2 max-w-2xl">
            {owner.bio ||
              'Dodajte opis svoje delatnosti i generišite profilnu sliku kako bi kupci i zakupci imali još veće poverenje.'}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onEditProfile}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 hover:bg-[#DBEAFE] dark:hover:bg-[#1D4ED8]/30 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
      >
        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
        Promeni profil i sliku
      </button>
    </section>
  );

  const renderListingsSection = (): ReactNode => (
    <section aria-label="Moji postavljeni oglasi" className="space-y-5">
      {items.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Još uvek niste postavili nijedan oglas
          </p>
          <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] max-w-md mx-auto">
            Objavite opremu za iznajmljivanje, artikal za prodaju ili svoju uslugu i pratite sve na
            jednom mestu.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Postavi prvi oglas
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Filter tabs & quick search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Filter mojih oglasa po sekciji"
              className="flex items-center flex-wrap gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sectionFilter === 'all'}
                onClick={() => setSectionFilter('all')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  sectionFilter === 'all'
                    ? 'bg-[#111827] dark:bg-[#2563EB] text-white'
                    : 'bg-white dark:bg-[#111827] text-[#4B5563] dark:text-[#D1D5DB] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                }`}
              >
                Svi oglasi ({items.length})
              </button>

              {MARKETPLACE_SECTIONS.map((sec) => {
                const count = counts.bySection[sec.id];
                const isActive = sectionFilter === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSectionFilter(sec.id)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#111827] dark:bg-[#2563EB] text-white'
                        : 'bg-white dark:bg-[#111827] text-[#4B5563] dark:text-[#D1D5DB] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                    }`}
                  >
                    {sec.label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72">
              <Search
                className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pretraži moje oglase..."
                aria-label="Pretraži moje oglase"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
              />
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
                Nema oglasa za izabrani filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSectionFilter('all');
                  setSearchQuery('');
                }}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
              >
                Prikaži sve moje oglase
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map((item) => {
                const section = item.section ?? 'iznajmljivanje';
                const isRental = section === 'iznajmljivanje';
                const isSale = section === 'kupovina_prodaja';
                const displayPrice = getItemDisplayPrice(item, displayUnit);
                const rates = isRental ? getItemRates(item) : null;
                const photoCount = item.images?.length ?? 1;
                const isConfirmingDelete = confirmDeleteId === item.id;
                const availabilityDate = getEffectiveAvailabilityDate(item);
                const daysSinceAvailability = getDaysSinceAvailabilityUpdate(item);
                const freshnessStatus = classifyListingFreshness(
                  daysSinceAvailability,
                  reminderSettings.thresholdDays
                );
                const isAvailabilityOverdue = freshnessStatus === 'overdue';
                const isFeatured = isListingCurrentlyFeatured(item);

                return (
                  <article
                    key={item.id}
                    className={`bg-white dark:bg-[#111827] border rounded-xl p-4 sm:p-5 flex flex-col md:flex-row gap-5 transition-colors ${
                      !item.available
                        ? 'border-[#FDE68A] dark:border-[#78350F]/70 opacity-90'
                        : isFeatured
                          ? 'border-[#F59E0B]/70 dark:border-[#B45309]'
                          : isAvailabilityOverdue
                            ? 'border-[#F59E0B]/70 dark:border-[#B45309]'
                            : 'border-[#E5E7EB] dark:border-[#263244]'
                    }`}
                  >
                    {/* Thumbnail */}
                    <button
                      type="button"
                      onClick={() => onViewItem(item)}
                      className="w-full md:w-52 aspect-[4/3] rounded-lg overflow-hidden bg-[#ECEFF3] dark:bg-[#1E293B] relative shrink-0 group focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                    >
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      {photoCount > 1 && (
                        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#111827]/75 text-white text-[11px] font-mono tabular-nums">
                          <Camera className="w-3 h-3" aria-hidden="true" />
                          {photoCount}
                        </span>
                      )}
                    </button>

                    {/* Listing Details & Controls */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center flex-wrap gap-2 text-xs">
                            <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                              {SECTION_LABELS[section]}
                            </span>
                            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                              ·
                            </span>
                            <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                              {item.category}
                            </span>
                            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                              ·
                            </span>
                            {item.available ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#047857] dark:text-[#34D399]">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Aktivan
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#B45309] dark:text-[#FBBF24]">
                                <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                Pauziran
                              </span>
                            )}
                            {isFeatured && (
                              <>
                                <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                                  ·
                                </span>
                                <span className="inline-flex items-center gap-1 font-semibold text-[#B45309] dark:text-[#FBBF24]">
                                  <Award className="w-3.5 h-3.5" aria-hidden="true" />
                                  Istaknuto na naslovnoj
                                  {item.featuredUntil
                                    ? ` (do ${formatFeaturedDate(item.featuredUntil)})`
                                    : ''}
                                </span>
                              </>
                            )}
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-mono tabular-nums ${
                              isAvailabilityOverdue
                                ? 'font-semibold text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[#6B7280] dark:text-[#9CA3AF]'
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            Dostupnost: {formatSerbianDate(availabilityDate)} (
                            {daysSinceAvailability === 0
                              ? 'danas'
                              : `pre ${daysSinceAvailability} d`}
                            )
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onViewItem(item)}
                          className="text-left text-base sm:text-lg font-bold text-[#111827] dark:text-[#F9FAFB] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors leading-snug"
                        >
                          {item.title}
                        </button>

                        <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>

                        <div className="flex items-center flex-wrap gap-x-4 gap-y-1.5 pt-1 text-xs">
                          <span className="inline-flex items-center gap-1 text-[#4B5563] dark:text-[#9CA3AF]">
                            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                            {item.city}, {item.district}
                          </span>
                          <span className="inline-flex items-center gap-2 font-mono tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
                            <span className="inline-flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              {formatViewsLabel(getItemViewsCount(item))}
                            </span>
                            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                              {formatFavoritesLabel(getItemFavoritesCount(item))}
                            </span>
                          </span>
                          <span className="font-mono tabular-nums font-bold text-sm text-[#111827] dark:text-[#F9FAFB]">
                            {formatRsd(displayPrice)}{' '}
                            <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF]">
                              {isRental
                                ? getUnitSuffix(displayUnit)
                                : isSale
                                  ? 'prodajna cena'
                                  : item.servicePricingLabel || 'po dolasku'}
                            </span>
                          </span>
                          {isRental && rates && (
                            <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                              Sat: {rates.hour.toLocaleString('sr-RS')} · Dan:{' '}
                              {rates.day.toLocaleString('sr-RS')} · Mes:{' '}
                              {rates.month.toLocaleString('sr-RS')} · Depozit:{' '}
                              {item.deposit.toLocaleString('sr-RS')} RSD
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action bar */}
                      <div className="pt-3 border-t border-[#F3F4F6] dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onEditItem(item)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            Uredi oglas
                          </button>

                          {onPromoteItem && (
                            <button
                              type="button"
                              onClick={() => onPromoteItem(item.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                                isFeatured
                                  ? 'text-[#B45309] dark:text-[#FBBF24] bg-[#FFFBEB] dark:bg-[#78350F]/30 border-[#FCD34D] dark:border-[#B45309] hover:bg-[#FEF3C7] dark:hover:bg-[#78350F]/45'
                                  : 'text-[#B45309] dark:text-[#FBBF24] bg-white dark:bg-[#111827] border-[#F59E0B]/60 dark:border-[#B45309]/80 hover:bg-[#FFFBEB] dark:hover:bg-[#78350F]/25'
                              }`}
                            >
                              <Award className="w-3.5 h-3.5" aria-hidden="true" />
                              {isFeatured ? 'Produži isticanje' : 'Istakni na naslovnoj'}
                            </button>
                          )}

                          {onConfirmAvailability && (
                            <button
                              type="button"
                              onClick={() => onConfirmAvailability(item.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                                isAvailabilityOverdue
                                  ? 'text-white bg-[#047857] hover:bg-[#065F46] dark:bg-[#059669] dark:hover:bg-[#047857]'
                                  : 'text-[#047857] dark:text-[#34D399] bg-[#ECFDF5] dark:bg-[#064E3B]/35 border border-[#A7F3D0] dark:border-[#047857] hover:bg-[#D1FAE5] dark:hover:bg-[#064E3B]/55'
                              }`}
                            >
                              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                              Potvrdi dostupnost
                            </button>
                          )}

                          {onCompareWithOthers && (
                            <button
                              type="button"
                              onClick={() => onCompareWithOthers(item.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                                compareIdSet?.has(item.id)
                                  ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 border-[#1D4ED8] dark:border-[#60A5FA] text-[#1D4ED8] dark:text-[#93C5FD]'
                                  : 'text-[#374151] dark:text-[#D1D5DB] bg-[#F7F8FA] dark:bg-[#161F2E] border-[#E5E7EB] dark:border-[#263244] hover:border-[#1D4ED8]/60 dark:hover:border-[#60A5FA]/60 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]'
                              }`}
                            >
                              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                              {compareIdSet?.has(item.id) ? 'U poređenju' : 'Uporedi sa drugima'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onToggleAvailability(item.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155] rounded-lg transition-colors whitespace-nowrap"
                          >
                            {item.available ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                Pauziraj
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                                Aktiviraj
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onViewItem(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155] rounded-lg transition-colors whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            Pregledaj
                          </button>
                        </div>

                        <div>
                          {isConfirmingDelete ? (
                            <div className="inline-flex items-center gap-2">
                              <span className="text-xs text-[#B91C1C] dark:text-[#F87171] font-medium">
                                Obrisati oglas?
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteItem(item.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-md transition-colors"
                              >
                                Potvrdi
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1.5 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]"
                              >
                                Otkaži
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/30 rounded-lg transition-colors whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Obriši
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );

  const renderSectionBody = (sectionId: ProfileSectionId): ReactNode => {
    switch (sectionId) {
      case 'profile_overview':
        return renderProfileOverviewSection();
      case 'listing_plans':
        return (
          <ListingPlansPanel
            currentListingsCount={items.length}
            pricingConfig={pricingConfig}
            subscription={subscription}
            onSelectTier={(tierId) => onSelectTier?.(tierId)}
            onAddExtraListingCredit={() => onAddExtraListingCredit?.()}
            onOpenAdminModeration={() => onOpenAdminModeration?.()}
          />
        );
      case 'availability_reminders':
        return (
          <AvailabilityRemindersPanel
            owner={owner}
            items={items}
            settings={reminderSettings}
            logs={reminderLogs}
            onUpdateSettings={(next) => onUpdateReminderSettings?.(next)}
            onConfirmAvailability={(id) => onConfirmAvailability?.(id)}
            onConfirmAllOverdue={(ids) => onConfirmAllOverdue?.(ids)}
            onEditItem={onEditItem}
            onRunManualReminder={() => onRunManualReminder?.()}
            onPreviewEmail={(email) => onPreviewEmail?.(email)}
          />
        );
      case 'analytics':
        return <OwnerSuccessChart owner={owner} />;
      case 'reviews':
        return (
          <OwnerRecentReviews
            owner={owner}
            reviews={reviews}
            onViewAllReviews={onViewOwnerReviews}
            onSelectItemById={onSelectItemById}
            onSaveReviewReply={onSaveReviewReply}
          />
        );
      case 'listings':
        return renderListingsSection();
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header & Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight">
            Moji oglasi i profil
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 max-w-2xl">
            Upravljajte oglasima, analitikom i podacima profila — pomerajte sekcije po želji da
            prilagodite svoj prikaz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-3.5 px-3.5 py-2 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-lg text-xs font-mono tabular-nums">
            <span className="text-[#6B7280] dark:text-[#9CA3AF]">
              Kvota:{' '}
              <strong
                className={
                  items.length >= effectiveQuotaLimit
                    ? 'text-[#B45309] dark:text-[#FBBF24]'
                    : 'text-[#111827] dark:text-[#F9FAFB]'
                }
              >
                {items.length}/{effectiveQuotaLimit}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
              ·
            </span>
            <span className="text-[#047857] dark:text-[#34D399]">
              Aktivnih: <strong>{counts.active}</strong>
            </span>
            {counts.featured > 0 && (
              <>
                <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                  ·
                </span>
                <span className="text-[#B45309] dark:text-[#FBBF24]">
                  Istaknutih: <strong>{counts.featured}</strong>
                </span>
              </>
            )}
            {counts.paused > 0 && (
              <>
                <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                  ·
                </span>
                <span className="text-[#B45309] dark:text-[#FBBF24]">
                  Pauziranih: <strong>{counts.paused}</strong>
                </span>
              </>
            )}
          </div>

          {onChangeLayout && (
            <button
              type="button"
              aria-pressed={isEditingLayout}
              onClick={() => setIsEditingLayout((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                isEditingLayout
                  ? 'bg-[#111827] dark:bg-[#2563EB] border-[#111827] dark:border-[#2563EB] text-white'
                  : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#111827] dark:text-[#F9FAFB] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
              }`}
            >
              {isEditingLayout ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Završi raspored
                </>
              ) : (
                <>
                  <LayoutList
                    className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]"
                    aria-hidden="true"
                  />
                  Prilagodi raspored
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onEditProfile}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155] rounded-lg transition-colors whitespace-nowrap"
          >
            <UserCog className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
            Uredi profil
          </button>

          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Postavi novi oglas
          </button>
        </div>
      </div>

      {/* Layout customization toolbar when editing mode is active */}
      {isEditingLayout && onChangeLayout && (
        <section
          aria-label="Podešavanje rasporeda profila"
          className="bg-[#EFF6FF]/75 dark:bg-[#1D4ED8]/15 border border-[#BFDBFE] dark:border-[#1E3A8A] rounded-xl p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                Prilagodite poziciju sekcija na svom profilu
              </h2>
              <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                Prevucite sekcije mišem ili koristite dugmad za pomeranje na vrh, gore, dole ili na
                dno. Raspored se automatski čuva.
              </p>
            </div>

            {isCustomLayout && (
              <button
                type="button"
                onClick={handleResetLayout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] bg-white dark:bg-[#111827] border border-[#BFDBFE] dark:border-[#263244] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Vrati podrazumevano
              </button>
            )}
          </div>

          {/* One-click quick layout presets */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#DBEAFE] dark:border-[#1E3A8A]/70">
            <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mr-1">
              Brzi rasporedi:
            </span>
            {PROFILE_LAYOUT_PRESETS.map((preset) => {
              const isCurrentPreset =
                layout.hidden.length === 0 &&
                preset.order.every((id, idx) => layout.order[idx] === id);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onChangeLayout({
                      order: [...preset.order],
                      hidden: [],
                    })
                  }
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    isCurrentPreset
                      ? 'bg-[#1D4ED8] dark:bg-[#2563EB] border-[#1D4ED8] dark:border-[#2563EB] text-white'
                      : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#374151] dark:text-[#D1D5DB] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Reorderable profile sections */}
      <div className="space-y-6">
        {layout.order.map((sectionId, idx) => {
          const isHidden = hiddenSet.has(sectionId);
          if (isHidden && !isEditingLayout) return null;

          const meta = PROFILE_SECTION_META[sectionId];
          const isFirst = idx === 0;
          const isLast = idx === layout.order.length - 1;
          const isDragging = draggedSectionId === sectionId;
          const isDragOver = dragOverSectionId === sectionId && draggedSectionId !== sectionId;

          if (!isEditingLayout) {
            return <div key={sectionId}>{renderSectionBody(sectionId)}</div>;
          }

          return (
            <div
              key={sectionId}
              draggable
              onDragStart={(e) => {
                setDraggedSectionId(sectionId);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', sectionId);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverSectionId !== sectionId) {
                  setDragOverSectionId(sectionId);
                }
              }}
              onDragLeave={() => {
                if (dragOverSectionId === sectionId) {
                  setDragOverSectionId(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                const droppedId =
                  draggedSectionId || (e.dataTransfer.getData('text/plain') as ProfileSectionId);
                if (droppedId && droppedId !== sectionId) {
                  updateOrder(reorderSectionByDrop(layout.order, droppedId, sectionId));
                }
                setDraggedSectionId(null);
                setDragOverSectionId(null);
              }}
              onDragEnd={() => {
                setDraggedSectionId(null);
                setDragOverSectionId(null);
              }}
              className={`rounded-xl border transition-all ${
                isDragOver
                  ? 'border-[#1D4ED8] dark:border-[#60A5FA] ring-2 ring-[#1D4ED8]/25 dark:ring-[#60A5FA]/30'
                  : 'border-dashed border-[#CBD5E1] dark:border-[#334155]'
              } ${isDragging ? 'opacity-50' : ''} bg-[#F7F8FA]/70 dark:bg-[#0F172A]/60 p-3 space-y-3`}
            >
              {/* Per-section reorder & visibility bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-1">
                <div className="flex items-center gap-2.5 min-w-0 cursor-grab active:cursor-grabbing">
                  <GripVertical
                    className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-mono tabular-nums font-bold text-[#1D4ED8] dark:text-[#60A5FA] shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                      {meta.label}
                    </span>
                    {isHidden && (
                      <span className="ml-2 text-xs font-medium text-[#B45309] dark:text-[#FBBF24]">
                        · Sakriveno
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center flex-wrap gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isFirst}
                    onClick={() => updateOrder(moveSectionToEdge(layout.order, sectionId, 'top'))}
                    aria-label={`Pomeri „${meta.label}” na vrh`}
                    title="Pomeri na vrh"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] text-[#374151] dark:text-[#D1D5DB] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors whitespace-nowrap"
                  >
                    <ArrowUpToLine className="w-3.5 h-3.5" aria-hidden="true" />
                    Na vrh
                  </button>

                  <button
                    type="button"
                    disabled={isFirst}
                    onClick={() => updateOrder(moveSectionByOffset(layout.order, sectionId, -1))}
                    aria-label={`Pomeri „${meta.label}” gore`}
                    title="Pomeri gore"
                    className="inline-flex items-center justify-center p-1.5 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] text-[#374151] dark:text-[#D1D5DB] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    disabled={isLast}
                    onClick={() => updateOrder(moveSectionByOffset(layout.order, sectionId, 1))}
                    aria-label={`Pomeri „${meta.label}” dole`}
                    title="Pomeri dole"
                    className="inline-flex items-center justify-center p-1.5 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] text-[#374151] dark:text-[#D1D5DB] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    disabled={isLast}
                    onClick={() =>
                      updateOrder(moveSectionToEdge(layout.order, sectionId, 'bottom'))
                    }
                    aria-label={`Pomeri „${meta.label}” na dno`}
                    title="Pomeri na dno"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] text-[#374151] dark:text-[#D1D5DB] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors whitespace-nowrap"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
                    Na dno
                  </button>

                  <button
                    type="button"
                    disabled={!isHidden && visibleCount <= 1}
                    onClick={() => handleToggleSectionVisibility(sectionId)}
                    aria-label={
                      isHidden ? `Prikaži „${meta.label}”` : `Sakrij „${meta.label}”`
                    }
                    title={
                      !isHidden && visibleCount <= 1
                        ? 'Bar jedna sekcija mora ostati vidljiva'
                        : isHidden
                          ? 'Prikaži sekciju na profilu'
                          : 'Privremeno sakrij sekciju'
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none ${
                      isHidden
                        ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/40 border-[#A7F3D0] dark:border-[#047857] text-[#047857] dark:text-[#34D399]'
                        : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                    }`}
                  >
                    {isHidden ? (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        Prikaži
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        Sakrij
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Section preview or compact hidden placeholder */}
              {isHidden ? (
                <div className="bg-white/70 dark:bg-[#111827]/70 border border-[#E5E7EB] dark:border-[#263244] rounded-lg px-4 py-3 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Sekcija „{meta.label}” je trenutno sakrivena na profilu ({meta.description}).
                </div>
              ) : (
                renderSectionBody(sectionId)
              )}
            </div>
          );
        })}
      </div>

      {/* Floating bottom-right quick-action button for promoting a listing */}
      {(onOpenPromoteModal || onPromoteItem) && (
        <button
          type="button"
          onClick={() => {
            if (onOpenPromoteModal) {
              onOpenPromoteModal();
            } else if (onPromoteItem) {
              const firstNonFeatured = items.find((i) => !isListingCurrentlyFeatured(i));
              onPromoteItem(firstNonFeatured?.id ?? items[0]?.id ?? '');
            }
          }}
          aria-label="Brza promocija: Istakni oglas na naslovnoj strani"
          title="Istakni oglas na naslovnoj strani"
          className={`fixed right-5 sm:right-6 z-40 inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] dark:bg-[#D97706] dark:hover:bg-[#B45309] text-white text-sm font-semibold shadow-lg hover:shadow-xl transition-[transform,background-color,box-shadow] duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B45309] dark:focus-visible:outline-[#FBBF24] ${
            compareIdSet && compareIdSet.size > 0 ? 'bottom-24' : 'bottom-5 sm:bottom-6'
          }`}
        >
          <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
          Istakni oglas
        </button>
      )}
    </div>
  );
}
