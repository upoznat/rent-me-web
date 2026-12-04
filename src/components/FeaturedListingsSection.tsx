import { useMemo, useState } from 'react';
import { Award, ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { EquipmentItem, MarketplaceSection, OwnerProfile, RentalUnit } from '../types/rental';
import { EquipmentCard } from './EquipmentCard';

interface FeaturedListingsSectionProps {
  items: EquipmentItem[];
  activeMarketplaceSection?: MarketplaceSection | null;
  ownerMap: Map<string, OwnerProfile>;
  fallbackOwner: OwnerProfile;
  displayUnit: RentalUnit;
  distanceById?: Map<string, number>;
  favoriteIdSet: Set<string>;
  compareIdSet: Set<string>;
  startingPriceRsd: number;
  onToggleFavorite: (itemId: string) => void;
  onToggleCompare: (itemId: string) => void;
  onSelectItem: (item: EquipmentItem) => void;
  onViewOwnerListings: (ownerId: string) => void;
  onViewOwnerReviews: (ownerId: string, sentiment?: 'all' | 'positive' | 'negative') => void;
  onOpenPromoteModal: () => void;
}

const FILTER_TABS: { id: 'all' | MarketplaceSection; label: string }[] = [
  { id: 'all', label: 'Svi istaknuti' },
  { id: 'iznajmljivanje', label: 'Iznajmljivanje' },
  { id: 'kupovina_prodaja', label: 'Prodaja' },
  { id: 'usluge', label: 'Usluge' },
];

export function FeaturedListingsSection({
  items,
  activeMarketplaceSection = null,
  ownerMap,
  fallbackOwner,
  displayUnit,
  distanceById,
  favoriteIdSet,
  compareIdSet,
  startingPriceRsd,
  onToggleFavorite,
  onToggleCompare,
  onSelectItem,
  onViewOwnerListings,
  onViewOwnerReviews,
  onOpenPromoteModal,
}: FeaturedListingsSectionProps) {
  const [sectionTab, setSectionTab] = useState<'all' | MarketplaceSection>('all');
  const [expanded, setExpanded] = useState(false);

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

  const sortedFeaturedItems = useMemo(() => {
    const filtered =
      sectionTab === 'all'
        ? items
        : items.filter((item) => (item.section ?? 'iznajmljivanje') === sectionTab);

    return [...filtered].sort((a, b) => {
      if (sectionTab === 'all' && activeMarketplaceSection) {
        const aMatchesCurrent = (a.section ?? 'iznajmljivanje') === activeMarketplaceSection ? 1 : 0;
        const bMatchesCurrent = (b.section ?? 'iznajmljivanje') === activeMarketplaceSection ? 1 : 0;
        if (bMatchesCurrent !== aMatchesCurrent) return bMatchesCurrent - aMatchesCurrent;
      }
      const aTime = a.featuredActivatedAt ?? a.createdAt;
      const bTime = b.featuredActivatedAt ?? b.createdAt;
      return bTime.localeCompare(aTime);
    });
  }, [items, sectionTab, activeMarketplaceSection]);

  const visibleLimit = expanded ? sortedFeaturedItems.length : 6;
  const visibleItems = sortedFeaturedItems.slice(0, visibleLimit);
  const hasMore = sortedFeaturedItems.length > 6;

  return (
    <section
      aria-labelledby="featured-listings-heading"
      className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-5 sm:p-6 lg:p-8 space-y-6">
        {/* Section header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E5E7EB] dark:border-[#1F2937]">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
              <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Plaćena promocija na naslovnoj strani
            </div>
            <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
              <h2
                id="featured-listings-heading"
                className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827] dark:text-[#F9FAFB]"
              >
                Istaknuti oglasi
              </h2>
              <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                {sortedFeaturedItems.length}{' '}
                {sortedFeaturedItems.length === 1 ? 'istaknut oglas' : 'istaknutih oglasa'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] max-w-2xl">
              Izdvojeni plaćeni oglasi sa prioritetnom vidljivošću na naslovnoj strani za brži najam,
              prodaju ili zakazivanje usluge.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              role="tablist"
              aria-label="Filter istaknutih oglasa po sekciji"
              className="inline-flex items-center p-1 bg-[#ECEFF3] dark:bg-[#1E293B] rounded-lg"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = sectionTab === tab.id;
                const tabCount = tab.id === 'all' ? items.length : countsBySection[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setSectionTab(tab.id);
                      setExpanded(false);
                    }}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-white dark:bg-[#111827] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                        : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                    }`}
                  >
                    {tab.label} ({tabCount})
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenPromoteModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Istakni svoj oglas · od {startingPriceRsd.toLocaleString('sr-RS')} RSD
            </button>
          </div>
        </div>

        {/* Featured items grid */}
        {visibleItems.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Trenutno nema istaknutih oglasa u ovoj sekciji.
            </p>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] max-w-md mx-auto">
              Budite prvi oglašivač čiji će se oglas pojaviti na vrhu naslovne strane.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenPromoteModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
              >
                <Award className="w-4 h-4" aria-hidden="true" />
                Istakni svoj oglas na naslovnoj
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleItems.map((item) => (
                <EquipmentCard
                  key={`featured-${item.id}`}
                  item={item}
                  owner={ownerMap.get(item.ownerId) ?? fallbackOwner}
                  displayUnit={displayUnit}
                  distanceKm={distanceById?.get(item.id) ?? null}
                  isFavorite={favoriteIdSet.has(item.id)}
                  isCompared={compareIdSet.has(item.id)}
                  showSectionLabel={sectionTab === 'all'}
                  onToggleFavorite={onToggleFavorite}
                  onToggleCompare={onToggleCompare}
                  onSelect={onSelectItem}
                  onViewOwnerListings={onViewOwnerListings}
                  onViewOwnerReviews={onViewOwnerReviews}
                />
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1D4ED8]/15 hover:bg-[#DBEAFE] dark:hover:bg-[#1D4ED8]/25 rounded-lg transition-colors whitespace-nowrap"
                >
                  {expanded ? (
                    <>
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      Prikaži manje istaknutih oglasa
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      Prikaži sve istaknute oglase ({sortedFeaturedItems.length})
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
