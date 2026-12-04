import {
  BellRing,
  CheckCircle2,
  ExternalLink,
  Heart,
  Mail,
  Pencil,
  Trash2,
} from 'lucide-react';
import { EquipmentItem, OwnerProfile, RentalUnit } from '../types/rental';
import { RENTAL_UNITS, formatRsd } from '../data/mockMarketplace';
import { getListingBasePrice } from '../services/categoryPriceTrends';
import { PriceAlertSubscription } from '../services/priceAlerts';
import { EquipmentCard } from './EquipmentCard';

interface FavoritesViewProps {
  items: EquipmentItem[];
  allItems?: EquipmentItem[];
  ownerMap: Map<string, OwnerProfile>;
  fallbackOwner: OwnerProfile;
  displayUnit: RentalUnit;
  compareIdSet?: Set<string>;
  priceAlerts?: PriceAlertSubscription[];
  onChangeDisplayUnit: (unit: RentalUnit) => void;
  onToggleFavorite: (itemId: string) => void;
  onToggleCompare?: (itemId: string) => void;
  onClearAll: () => void;
  onSelectItem: (item: EquipmentItem) => void;
  onViewOwnerListings?: (ownerId: string) => void;
  onViewOwnerReviews?: (ownerId: string, sentiment?: 'all' | 'positive' | 'negative') => void;
  onEditPriceAlert?: (item: EquipmentItem) => void;
  onRemovePriceAlert?: (equipmentId: string) => void;
  onTestPriceAlert?: (alert: PriceAlertSubscription) => void;
  onBrowseCatalog: () => void;
}

export function FavoritesView({
  items,
  allItems = [],
  ownerMap,
  fallbackOwner,
  displayUnit,
  compareIdSet,
  priceAlerts = [],
  onChangeDisplayUnit,
  onToggleFavorite,
  onToggleCompare,
  onClearAll,
  onSelectItem,
  onViewOwnerListings,
  onViewOwnerReviews,
  onEditPriceAlert,
  onRemovePriceAlert,
  onTestPriceAlert,
  onBrowseCatalog,
}: FavoritesViewProps) {
  const itemById = new Map(allItems.map((it) => [it.id, it]));

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight">
            Moji favoriti
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 max-w-2xl">
            Sačuvani oglasi i aktivna obaveštenja o padu cene (Price Alert) na jednom mestu za brzo
            poređenje i direktan kontakt sa oglašivačima.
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

      {/* Active Price Alerts Panel */}
      {priceAlerts.length > 0 && (
        <section
          aria-label="Aktivna obaveštenja o padu cene"
          className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#263244] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing
                className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                aria-hidden="true"
              />
              <h2 className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                Obaveštenja o padu cene ({priceAlerts.length})
              </h2>
            </div>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Automatsko e-mail obaveštenje čim oglašivač snizi cenu ispod vašeg praga
            </p>
          </div>

          <div className="divide-y divide-[#E5E7EB] dark:divide-[#263244]">
            {priceAlerts.map((alert) => {
              const liveItem = itemById.get(alert.equipmentId);
              const currentPrice = liveItem
                ? getListingBasePrice(liveItem)
                : alert.baselinePriceRsd;
              const isMet = currentPrice <= alert.targetPriceRsd;
              const remainingDrop = Math.max(0, currentPrice - alert.targetPriceRsd);
              const unitSuffix = alert.unitLabel ? ` ${alert.unitLabel}` : '';

              return (
                <div
                  key={alert.id}
                  className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
                      {liveItem ? (
                        <button
                          type="button"
                          onClick={() => onSelectItem(liveItem)}
                          className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] inline-flex items-center gap-1 text-left transition-colors"
                        >
                          <span className="truncate max-w-md">{liveItem.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
                          {alert.equipmentTitle}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs">
                      <span className="text-[#4B5563] dark:text-[#9CA3AF]">
                        Trenutna:{' '}
                        <strong className="font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                          {formatRsd(currentPrice)}
                          {unitSuffix}
                        </strong>
                      </span>
                      <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                        ·
                      </span>
                      <span className="text-[#4B5563] dark:text-[#9CA3AF]">
                        Cilj:{' '}
                        <strong className="font-mono tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                          ≤ {formatRsd(alert.targetPriceRsd)}
                          {unitSuffix}
                        </strong>
                      </span>
                      <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                        ·
                      </span>
                      {isMet ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#047857] dark:text-[#34D399]">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Cilj dostignut
                        </span>
                      ) : (
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums">
                          Još −{formatRsd(remainingDrop)} do praga
                        </span>
                      )}
                      <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                        ·
                      </span>
                      <span className="font-mono text-[#6B7280] dark:text-[#9CA3AF] truncate">
                        {alert.email}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center flex-wrap gap-2 shrink-0">
                    {onTestPriceAlert && liveItem && (
                      <button
                        type="button"
                        onClick={() => onTestPriceAlert(alert)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4B5563] dark:text-[#D1D5DB] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Probni e-mail
                      </button>
                    )}
                    {onEditPriceAlert && liveItem && (
                      <button
                        type="button"
                        onClick={() => onEditPriceAlert(liveItem)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] border border-[#E5E7EB] dark:border-[#263244] rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Izmeni
                      </button>
                    )}
                    {onRemovePriceAlert && (
                      <button
                        type="button"
                        onClick={() => onRemovePriceAlert(alert.equipmentId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/30 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Ukloni
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
