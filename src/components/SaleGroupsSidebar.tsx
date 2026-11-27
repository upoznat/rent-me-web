import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, LayoutGrid, Search, X } from 'lucide-react';
import { EquipmentCategory } from '../types/rental';
import { SALE_GROUPS, normalizeSerbianSearch } from '../data/saleGroups';

type SidebarCategory = Exclude<EquipmentCategory, 'Sve'>;

interface SaleGroupsSidebarProps {
  selectedCategory: EquipmentCategory;
  countsByGroup: Record<string, number>;
  totalCount: number;
  onSelectCategory: (category: EquipmentCategory) => void;
  groups?: readonly SidebarCategory[];
  title?: string;
  allLabel?: string;
  searchPlaceholder?: string;
  ariaLabel?: string;
}

export function SaleGroupsSidebar({
  selectedCategory,
  countsByGroup,
  totalCount,
  onSelectCategory,
  groups = SALE_GROUPS,
  title = 'Grupe',
  allLabel = 'Sve grupe',
  searchPlaceholder = 'Pronađi grupu...',
  ariaLabel = 'Grupe u sekciji Kupovina-prodaja',
}: SaleGroupsSidebarProps) {
  const [groupFilter, setGroupFilter] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const filteredGroups = useMemo(() => {
    const query = normalizeSerbianSearch(groupFilter.trim());
    if (!query) return groups;
    return groups.filter((group) => normalizeSerbianSearch(group).includes(query));
  }, [groupFilter, groups]);

  const handleSelect = (category: EquipmentCategory) => {
    onSelectCategory(category);
    setMobileOpen(false);
  };

  return (
    <aside aria-label={ariaLabel} className="w-full lg:w-[276px] shrink-0 lg:sticky lg:top-20">
      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl overflow-hidden">
        {/* Header / Mobile accordion trigger */}
        <div className="px-4 py-3.5 border-b border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            className="flex items-center justify-between gap-2 w-full text-left lg:pointer-events-none"
          >
            <div className="flex items-center gap-2 min-w-0">
              <LayoutGrid
                className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                aria-hidden="true"
              />
              <span className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB] truncate">
                {title}
              </span>
              <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                ({groups.length})
              </span>
            </div>
            <div className="flex items-center gap-1.5 lg:hidden shrink-0">
              <span className="text-xs text-[#1D4ED8] dark:text-[#60A5FA] font-medium max-w-[140px] truncate">
                {selectedCategory === 'Sve' ? allLabel : selectedCategory}
              </span>
              {mobileOpen ? (
                <ChevronUp className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]" />
              )}
            </div>
          </button>

          {selectedCategory !== 'Sve' && (
            <button
              type="button"
              onClick={() => handleSelect('Sve')}
              className="hidden lg:inline-flex text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0"
            >
              {allLabel}
            </button>
          )}
        </div>

        {/* Collapsible body on mobile, always visible on lg+ */}
        <div className={`${mobileOpen ? 'block' : 'hidden'} lg:block`}>
          {/* Quick filter input inside sidebar */}
          <div className="p-3 border-b border-[#E5E7EB] dark:border-[#263244] bg-[#F7F8FA]/70 dark:bg-[#161F2E]/70">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={`Filtriraj ${title.toLowerCase()}`}
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
              />
              {groupFilter && (
                <button
                  type="button"
                  onClick={() => setGroupFilter('')}
                  aria-label="Obriši pretragu"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable categories navigation */}
          <nav
            aria-label={ariaLabel}
            className="max-h-[420px] lg:max-h-[calc(100vh-13rem)] overflow-y-auto p-1.5 space-y-0.5"
          >
            {!groupFilter.trim() && (
              <button
                type="button"
                onClick={() => handleSelect('Sve')}
                aria-current={selectedCategory === 'Sve' ? 'page' : undefined}
                className={`w-full px-2.5 py-2 rounded-lg text-left text-[13px] flex items-center justify-between gap-2 transition-colors ${
                  selectedCategory === 'Sve'
                    ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                    : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F7F8FA] dark:hover:bg-[#161F2E] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                }`}
              >
                <span className="truncate">{allLabel}</span>
                <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
                  {totalCount}
                </span>
              </button>
            )}

            {filteredGroups.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Nema rezultata za „{groupFilter}”.
              </div>
            ) : (
              filteredGroups.map((group: SidebarCategory) => {
                const isActive = selectedCategory === group;
                const count = countsByGroup[group] ?? 0;
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => handleSelect(group)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[13px] leading-snug flex items-center justify-between gap-2 transition-colors ${
                      isActive
                        ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                        : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F7F8FA] dark:hover:bg-[#161F2E] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                    }`}
                  >
                    <span className="truncate">{group}</span>
                    {count > 0 && (
                      <span
                        className={`text-[11px] font-mono tabular-nums shrink-0 ${
                          isActive
                            ? 'text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                            : 'text-[#6B7280] dark:text-[#9CA3AF]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </nav>
        </div>
      </div>
    </aside>
  );
}
