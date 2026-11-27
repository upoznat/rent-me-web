import { Heart, Trash2 } from 'lucide-react';
import { EquipmentItem, OwnerProfile, RentalUnit } from '../types/rental';
import { RENTAL_UNITS } from '../data/mockMarketplace';
import { EquipmentCard } from './EquipmentCard';

interface FavoritesViewProps {
  items: EquipmentItem[];
  ownerMap: Map<string, OwnerProfile>;
  fallbackOwner: OwnerProfile;
  displayUnit: RentalUnit;
  compareIdSet?: Set<string>;
  onChangeDisplayUnit: (unit: RentalUnit) => void;
  onToggleFavorite: (itemId: string) => void;
  onToggleCompare?: (itemId: string) => void;
  onClearAll: () => void;
  onSelectItem: (item: EquipmentItem) => void;
  onViewOwnerListings?: (ownerId: string) => void;
  onViewOwnerReviews?: (ownerId: string, sentiment?: 'all' | 'positive' | 'negative') => void;
  onBrowseCatalog: () => void;
}

export function FavoritesView({
  items,
  ownerMap,
  fallbackOwner,
  displayUnit,
  compareIdSet,
  onChangeDisplayUnit,
  onToggleFavorite,
  onToggleCompare,
  onClearAll,
  onSelectItem,
  onViewOwnerListings,
  onViewOwnerReviews,
  onBrowseCatalog,
}: FavoritesViewProps) {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight">
            Moji favoriti
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 max-w-2xl">
            Sačuvani oglasi za brzo poređenje cena po satu, danu, mesecu ili godini i direktan
            kontakt sa oglašivačima.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              role="group"
              aria-label="Prikaz cene po periodu najma"
              className="inline-flex items-center p-1 bg-[#ECEFF3] dark:bg-[#1E293B] rounded-lg"
            >
              {RENTAL_UNITS.map((unit) => {
                const isActive = displayUnit === unit.id;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => onChangeDisplayUnit(unit.id)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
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

            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/30 rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Ukloni sve
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-12 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#F3F4F6] dark:bg-[#1E293B] text-[#6B7280] dark:text-[#9CA3AF] flex items-center justify-center mx-auto">
            <Heart className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-base font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Nemate sačuvanih oglasa
          </p>
          <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] max-w-md mx-auto">
            Kliknite na ikonicu srca na bilo kom oglasu kako biste opremu sačuvali na ovoj listi i
            lakše je pronašli kasnije.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
            >
              Pregledaj oglase
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <EquipmentCard
              key={item.id}
              item={item}
              owner={ownerMap.get(item.ownerId) ?? fallbackOwner}
              displayUnit={displayUnit}
              isFavorite={true}
              isCompared={compareIdSet?.has(item.id) ?? false}
              onToggleFavorite={onToggleFavorite}
              onToggleCompare={onToggleCompare}
              onSelect={onSelectItem}
              onViewOwnerListings={onViewOwnerListings}
              onViewOwnerReviews={onViewOwnerReviews}
            />
          ))}
        </div>
      )}
    </div>
  );
}
