import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  MapPin,
  Pencil,
  Phone,
  PhoneOff,
  Star,
  ThumbsDown,
  ThumbsUp,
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
  formatViewsLabel,
  getItemFavoritesCount,
  getItemViewsCount,
} from '../data/mockMarketplace';
import { DEFAULT_PROFILE_LAYOUT, ProfileLayoutConfig, ProfileSectionId } from '../services/profileLayout';
import { EquipmentCard } from './EquipmentCard';
import { OwnerRecentReviews } from './OwnerRecentReviews';
import { OwnerAvatar } from './OwnerAvatar';
import { ReviewReplyDraft } from './ReviewRepliesSection';

interface OwnerListingsViewProps {
  owner: OwnerProfile;
  items: EquipmentItem[];
  reviews?: Review[];
  displayUnit: RentalUnit;
  layout?: ProfileLayoutConfig;
  favoriteIdSet: Set<string>;
  compareIdSet?: Set<string>;
  onToggleFavorite: (itemId: string) => void;
  onToggleCompare?: (itemId: string) => void;
  onSelectItem: (item: EquipmentItem) => void;
  onSelectItemById?: (equipmentId: string) => void;
  onViewOwnerReviews?: (ownerId: string, sentiment?: 'all' | 'positive' | 'negative') => void;
  onSaveReviewReply?: (reviewId: string, draft: ReviewReplyDraft) => void;
  onEditProfile?: () => void;
  onBack: () => void;
}

export function OwnerListingsView({
  owner,
  items,
  reviews = [],
  displayUnit,
  layout = DEFAULT_PROFILE_LAYOUT,
  favoriteIdSet,
  compareIdSet,
  onToggleFavorite,
  onToggleCompare,
  onSelectItem,
  onSelectItemById,
  onViewOwnerReviews,
  onSaveReviewReply,
  onEditProfile,
  onBack,
}: OwnerListingsViewProps) {
  const [sectionFilter, setSectionFilter] = useState<'all' | MarketplaceSection>('all');

  const countsBySection = useMemo(() => {
    const counts: Record<MarketplaceSection, number> = {
      iznajmljivanje: 0,
      kupovina_prodaja: 0,
      usluge: 0,
    };
    for (const item of items) {
      counts[item.section ?? 'iznajmljivanje'] += 1;
    }
    return counts;
  }, [items]);

  const engagementTotals = useMemo(() => {
    let views = 0;
    let favorites = 0;
    for (const item of items) {
      views += getItemViewsCount(item);
      favorites += getItemFavoritesCount(item);
    }
    return { views, favorites };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (sectionFilter === 'all') return items;
    return items.filter((item) => (item.section ?? 'iznajmljivanje') === sectionFilter);
  }, [items, sectionFilter]);

  type PublicProfileSectionId = Exclude<
    ProfileSectionId,
    'analytics' | 'availability_reminders' | 'listing_plans'
  >;

  const publicOrder = useMemo<PublicProfileSectionId[]>(() => {
    const allowed: PublicProfileSectionId[] = [
      'profile_overview',
      'reviews',
      'listings',
    ];
    const hiddenSet = new Set(layout.hidden);
    const ordered = layout.order.filter(
      (id): id is PublicProfileSectionId =>
        id !== 'analytics' &&
        id !== 'availability_reminders' &&
        id !== 'listing_plans' &&
        allowed.includes(id) &&
        !hiddenSet.has(id)
    );
    return ordered.length > 0 ? ordered : allowed;
  }, [layout]);

  const renderSection = (sectionId: PublicProfileSectionId) => {
    if (sectionId === 'profile_overview') {
      return (
        <section
          key="profile_overview"
          className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="flex items-start gap-4 sm:gap-5 min-w-0">
            <OwnerAvatar name={owner.name} avatarUrl={owner.avatarUrl} size="lg" className="mt-0.5" />
            <div className="space-y-2 min-w-0">
              <div className="flex items-center flex-wrap gap-3">
                <span className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                  Profil i oglasi oglašivača
                </span>
                {onEditProfile && (
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    Uredi profil
                  </button>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight">
                {owner.name}
              </h1>

              {/* Phone verification status directly below advertiser name */}
              <div className="flex items-center flex-wrap gap-3 text-xs">
                {owner.verifiedPhone ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#047857] dark:text-[#34D399]">
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    Verifikovan putem telefona
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    <PhoneOff className="w-3.5 h-3.5" aria-hidden="true" />
                    Nije verifikovan putem telefona
                  </span>
                )}
                {owner.verifiedId && (
                  <>
                    <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#047857] dark:text-[#34D399]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Verifikovan identitet
                    </span>
                  </>
                )}
              </div>

              {owner.bio && (
                <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed max-w-2xl">
                  {owner.bio}
                </p>
              )}

              <div className="flex items-center flex-wrap gap-3 text-xs text-[#6B7280] dark:text-[#9CA3AF] pt-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {owner.city}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  Odgovara {owner.responseTime}
                </span>
                <span aria-hidden="true">·</span>
                <span>Član od {owner.memberSince}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  {formatViewsLabel(engagementTotals.views)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                  {formatFavoritesLabel(engagementTotals.favorites)}
                </span>
              </div>
            </div>
          </div>

          {/* Tabular trust metrics */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4 bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-2 sm:p-3 shrink-0">
            <div className="px-3 py-2">
              <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Aktivnih oglasa</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] mt-0.5">
                {items.length}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onViewOwnerReviews?.(owner.id, 'all')}
              title={`Pogledaj sve ocene za ${owner.name}`}
              className="text-left px-3 py-2 rounded-lg hover:bg-white dark:hover:bg-[#111827] hover:shadow-xs transition-all focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
            >
              <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Prosečna ocena</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] mt-0.5 inline-flex items-center gap-1">
                <Star
                  className="w-4 h-4 fill-[#111827] dark:fill-[#F9FAFB]"
                  aria-hidden="true"
                />
                {owner.averageRating.toFixed(1)}
              </div>
            </button>
            <button
              type="button"
              onClick={() => onViewOwnerReviews?.(owner.id, 'all')}
              title={`Pogledaj sve ocene za ${owner.name}`}
              className="text-left px-3 py-2 rounded-lg hover:bg-white dark:hover:bg-[#111827] hover:shadow-xs transition-all focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
            >
              <div className="text-[11px] text-[#1D4ED8] dark:text-[#60A5FA] font-medium">
                Sve ocene
              </div>
              <div className="text-sm font-bold font-mono tabular-nums mt-1.5 flex items-center gap-2">
                <span className="inline-flex items-center gap-0.5 text-[#047857] dark:text-[#34D399]">
                  <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                  {owner.positiveRatings}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[#6B7280] dark:text-[#9CA3AF]">
                  <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                  {owner.negativeRatings}
                </span>
              </div>
            </button>
          </div>
        </section>
      );
    }

    if (sectionId === 'reviews') {
      return (
        <OwnerRecentReviews
          key="reviews"
          owner={owner}
          reviews={reviews}
          onViewAllReviews={onViewOwnerReviews}
          onSelectItemById={onSelectItemById}
          onSaveReviewReply={onSaveReviewReply}
        />
      );
    }

    return (
      <div key="listings" className="space-y-6">
        {/* Section filter tabs across advertiser's listings */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter oglasa oglašivača po sekciji"
            className="inline-flex items-center flex-wrap gap-1.5"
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
              const count = countsBySection[sec.id];
              if (count === 0) return null;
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

          <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
            Prikazano {filteredItems.length}{' '}
            {filteredItems.length === 1 ? 'oglas' : 'oglasa'}
          </span>
        </div>

        {/* Listings grid */}
        {filteredItems.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-12 text-center space-y-2">
            <p className="text-base font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Ovaj oglašivač trenutno nema aktivnih oglasa u izabranoj sekciji.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <EquipmentCard
                key={item.id}
                item={item}
                owner={owner}
                displayUnit={displayUnit}
                isFavorite={favoriteIdSet.has(item.id)}
                isCompared={compareIdSet?.has(item.id) ?? false}
                onToggleFavorite={onToggleFavorite}
                onToggleCompare={onToggleCompare}
                onSelect={onSelectItem}
                onViewOwnerReviews={onViewOwnerReviews}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Back navigation */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA] rounded"
        >
          <ArrowLeft className="w-4 h-4" />
          Nazad na oglase
        </button>
      </div>

      {publicOrder.map((sectionId) => renderSection(sectionId))}
    </div>
  );
}
