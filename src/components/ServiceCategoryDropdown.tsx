import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, LayoutGrid, Search, X } from 'lucide-react';
import { EquipmentCategory } from '../types/rental';
import {
  SERVICE_CATEGORY_GROUPS,
  getServiceGroupCount,
  getServiceParentGroup,
  isServiceGroupLabel,
} from '../data/serviceGroups';
import { normalizeSerbianSearch } from '../data/saleGroups';

interface ServiceCategoryDropdownProps {
  selectedCategory: EquipmentCategory;
  countsByCategory: Record<string, number>;
  totalCount: number;
  onSelectCategory: (category: EquipmentCategory) => void;
  variant?: 'default' | 'searchbar';
}

export function ServiceCategoryDropdown({
  selectedCategory,
  countsByCategory,
  totalCount,
  onSelectCategory,
  variant = 'default',
}: ServiceCategoryDropdownProps) {
  const [open, setOpen] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const filteredGroups = useMemo(() => {
    const query = normalizeSerbianSearch(filterQuery.trim());
    if (!query) {
      return SERVICE_CATEGORY_GROUPS.map((group) => ({
        label: group.label,
        subcategories: [...group.subcategories],
      }));
    }

    return SERVICE_CATEGORY_GROUPS.reduce<
      { label: (typeof SERVICE_CATEGORY_GROUPS)[number]['label']; subcategories: string[] }[]
    >((acc, group) => {
      const groupMatches = normalizeSerbianSearch(group.label).includes(query);
      const matchingSubs = group.subcategories.filter((sub) =>
        normalizeSerbianSearch(sub).includes(query)
      );

      if (groupMatches) {
        acc.push({ label: group.label, subcategories: [...group.subcategories] });
      } else if (matchingSubs.length > 0) {
        acc.push({ label: group.label, subcategories: [...matchingSubs] });
      }
      return acc;
    }, []);
  }, [filterQuery]);

  const selectedParentGroup =
    selectedCategory !== 'Sve' ? getServiceParentGroup(selectedCategory) : null;

  const selectedCount = useMemo(() => {
    if (selectedCategory === 'Sve') return totalCount;
    if (isServiceGroupLabel(selectedCategory)) {
      return getServiceGroupCount(selectedCategory, countsByCategory);
    }
    return countsByCategory[selectedCategory] ?? 0;
  }, [selectedCategory, totalCount, countsByCategory]);

  const handleSelect = (category: EquipmentCategory) => {
    onSelectCategory(category);
    setOpen(false);
    setFilterQuery('');
  };

  const isSearchbar = variant === 'searchbar';

  return (
    <div
      ref={containerRef}
      className={
        isSearchbar
          ? 'relative w-full lg:w-[270px] xl:w-[300px] shrink-0'
          : 'relative flex flex-wrap items-center gap-3 min-w-0'
      }
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="service-categories-dropdown-panel"
        aria-label="Kategorije usluge"
        className={
          isSearchbar
            ? `w-full h-[42px] inline-flex items-center justify-between gap-2 px-3 py-2.5 text-sm rounded-lg border text-left transition-colors bg-white dark:bg-[#0B0F17] ${
                open || selectedCategory !== 'Sve'
                  ? 'border-[#1D4ED8] dark:border-[#60A5FA] text-[#111827] dark:text-[#F9FAFB]'
                  : 'border-[#E5E7EB] dark:border-[#334155] text-[#111827] dark:text-[#F9FAFB] hover:border-[#CBD5E1] dark:hover:border-[#475569]'
              }`
            : `inline-flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg border text-left transition-colors min-h-[40px] max-w-full ${
                open || selectedCategory !== 'Sve'
                  ? 'bg-white dark:bg-[#111827] border-[#1D4ED8] dark:border-[#3B82F6] text-[#111827] dark:text-[#F9FAFB]'
                  : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#111827] dark:text-[#F9FAFB] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
              }`
        }
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <LayoutGrid
            className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
            aria-hidden="true"
          />
          {!isSearchbar && (
            <span className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap shrink-0">
              Kategorija usluge:
            </span>
          )}
          <span
            className={
              isSearchbar
                ? `text-sm truncate ${
                    selectedCategory === 'Sve'
                      ? 'text-[#374151] dark:text-[#E5E7EB] font-normal'
                      : 'text-[#111827] dark:text-[#F9FAFB] font-medium'
                  }`
                : 'text-xs sm:text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] truncate max-w-[180px] sm:max-w-[320px]'
            }
          >
            {selectedCategory === 'Sve'
              ? isSearchbar
                ? 'Kategorije usluge'
                : 'Sve usluge'
              : !isSearchbar && selectedParentGroup
                ? `${selectedParentGroup} / ${selectedCategory}`
                : selectedCategory}
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
            ({selectedCount})
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      {!isSearchbar && selectedCategory !== 'Sve' && (
        <button
          type="button"
          onClick={() => handleSelect('Sve')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
          Prikaži sve usluge
        </button>
      )}

      {open && (
        <div
          id="service-categories-dropdown-panel"
          role="dialog"
          aria-label="Izbor kategorije usluge"
          className={`absolute top-full mt-2 z-40 w-[min(calc(100vw-2rem),740px)] bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl shadow-xl overflow-hidden ${
            isSearchbar ? 'left-0 lg:left-1/2 lg:-translate-x-1/2' : 'left-0'
          }`}
        >
          {/* Search input bar */}
          <div className="p-3 border-b border-[#E5E7EB] dark:border-[#263244] bg-[#F7F8FA]/80 dark:bg-[#161F2E]/80 flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Pronađi uslugu ili grupu (npr. keramičar, selidbe, IT, klima...)"
                aria-label="Pretraži kategorije usluga"
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
              />
              {filterQuery && (
                <button
                  type="button"
                  onClick={() => setFilterQuery('')}
                  aria-label="Obriši pretragu kategorija"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Zatvori padajući meni"
              className="p-2 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable grouped list */}
          <div className="max-h-[min(65vh,500px)] overflow-y-auto p-3 sm:p-4 space-y-4">
            {!filterQuery.trim() && (
              <div className="pb-3 border-b border-[#E5E7EB] dark:border-[#1F2937]">
                <button
                  type="button"
                  onClick={() => handleSelect('Sve')}
                  className={`w-full px-3 py-2 rounded-lg text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                    selectedCategory === 'Sve'
                      ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                      : 'text-[#111827] dark:text-[#F9FAFB] font-medium hover:bg-[#F7F8FA] dark:hover:bg-[#161F2E]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {selectedCategory === 'Sve' && (
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    Sve usluge (svih {SERVICE_CATEGORY_GROUPS.length} grupa)
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
                    {totalCount}
                  </span>
                </button>
              </div>
            )}

            {filteredGroups.length === 0 ? (
              <div className="py-8 text-center text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                Nema kategorija usluga za „{filterQuery}”.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                {filteredGroups.map((group) => {
                  const isGroupSelected = selectedCategory === group.label;
                  const groupTotal = getServiceGroupCount(group.label, countsByCategory);
                  return (
                    <div key={group.label} className="space-y-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleSelect(group.label)}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[13px] font-semibold flex items-center justify-between gap-2 transition-colors ${
                          isGroupSelected
                            ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 text-[#1D4ED8] dark:text-[#93C5FD]'
                            : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F7F8FA] dark:hover:bg-[#161F2E] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          {isGroupSelected && (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate">{group.label}</span>
                        </span>
                        {groupTotal > 0 && (
                          <span
                            className={`text-[11px] font-mono tabular-nums shrink-0 ${
                              isGroupSelected
                                ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                                : 'text-[#6B7280] dark:text-[#9CA3AF]'
                            }`}
                          >
                            {groupTotal}
                          </span>
                        )}
                      </button>

                      <div className="pl-3 space-y-0.5">
                        {group.subcategories.map((sub) => {
                          const isSubSelected = selectedCategory === sub;
                          const subCount = countsByCategory[sub] ?? 0;
                          return (
                            <button
                              key={sub}
                              type="button"
                              onClick={() => handleSelect(sub as EquipmentCategory)}
                              className={`w-full px-2.5 py-1.5 rounded-md text-left text-[13px] leading-snug flex items-center justify-between gap-2 transition-colors ${
                                isSubSelected
                                  ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                                  : 'text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F7F8FA] dark:hover:bg-[#161F2E] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                {isSubSelected && (
                                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                )}
                                <span className="truncate">{sub}</span>
                              </span>
                              {subCount > 0 && (
                                <span
                                  className={`text-[11px] font-mono tabular-nums shrink-0 ${
                                    isSubSelected
                                      ? 'text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                                      : 'text-[#6B7280] dark:text-[#9CA3AF]'
                                  }`}
                                >
                                  {subCount}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
