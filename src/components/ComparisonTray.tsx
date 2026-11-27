import { Scale, Trash2, X } from 'lucide-react';
import { EquipmentItem, RentalUnit } from '../types/rental';
import { formatRsd, getItemDisplayPrice, getUnitSuffix } from '../data/mockMarketplace';
import { SafeImage } from './SafeImage';

interface ComparisonTrayProps {
  items: EquipmentItem[];
  maxItems: number;
  displayUnit: RentalUnit;
  onRemoveItem: (itemId: string) => void;
  onClearAll: () => void;
  onOpenComparison: () => void;
}

export function ComparisonTray({
  items,
  maxItems,
  displayUnit,
  onRemoveItem,
  onClearAll,
  onOpenComparison,
}: ComparisonTrayProps) {
  if (items.length === 0) return null;

  const canCompare = items.length >= 2;

  return (
    <div
      role="region"
      aria-label="Izabrani oglasi za upoređivanje"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[1040px]"
    >
      <div className="bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border border-[#CBD5E1] dark:border-[#334155] rounded-xl shadow-[0_14px_40px_rgba(15,23,42,0.18)] dark:shadow-[0_18px_44px_rgba(0,0,0,0.65)] px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Selected items strip */}
        <div className="flex items-center gap-3 min-w-0 flex-1 overflow-x-auto pb-1 md:pb-0">
          <div className="shrink-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111827] dark:text-[#F9FAFB] whitespace-nowrap">
              <Scale className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              Upoređivanje
              <span className="font-mono tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                ({items.length}/{maxItems})
              </span>
            </div>
            {!canCompare && (
              <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap">
                Izaberite još bar 1 oglas
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 min-w-0">
            {items.map((item) => {
              const price = getItemDisplayPrice(item, displayUnit);
              const isRental = (item.section ?? 'iznajmljivanje') === 'iznajmljivanje';
              return (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-lg max-w-[195px] shrink-0"
                >
                  <div className="w-8 h-8 rounded overflow-hidden bg-[#ECEFF3] dark:bg-[#1E293B] shrink-0">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                      {item.title}
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] truncate">
                      {formatRsd(price)}
                      {isRental ? ` ${getUnitSuffix(displayUnit)}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Ukloni "${item.title}" iz poređenja`}
                    className="p-0.5 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#DC2626] dark:hover:text-[#F87171] rounded transition-colors shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#B91C1C] dark:hover:text-[#F87171] rounded-lg transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Očisti
          </button>

          <button
            type="button"
            onClick={onOpenComparison}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
          >
            <Scale className="w-4 h-4" aria-hidden="true" />
            {canCompare ? `Uporedi u tabeli (${items.length})` : 'Uporedi sa drugim oglasima'}
          </button>
        </div>
      </div>
    </div>
  );
}
