import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { AppView } from '../types/rental';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenCreateListing: () => void;
  myListingsCount: number;
  favoritesCount: number;
  unreadMessagesCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Header({
  activeView,
  onNavigate,
  onOpenCreateListing,
  myListingsCount,
  favoritesCount,
  unreadMessagesCount,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: AppView; label: string; badge?: number }[] = [
    { id: 'catalog', label: 'Oglasi' },
    {
      id: 'my_listings',
      label: myListingsCount > 0 ? `Moji oglasi (${myListingsCount})` : 'Moji oglasi',
    },
    {
      id: 'favorites',
      label: favoritesCount > 0 ? `Favoriti (${favoritesCount})` : 'Favoriti',
    },
    { id: 'trust', label: 'Pravila i cenovnik' },
    {
      id: 'messages',
      label: 'Poruke',
      badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
    },
    { id: 'reviews', label: 'Ocene' },
  ];

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-sm border-b border-[#E5E7EB] dark:border-[#1F2937]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('catalog')}
          className="text-lg font-bold tracking-tight text-[#111827] dark:text-[#F9FAFB] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] rounded"
        >
          Rentirajme.rs
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Glavna navigacija"
          className="hidden lg:flex items-center gap-5 xl:gap-6 text-[13px] xl:text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] ${
                  isActive
                    ? 'border-[#1D4ED8] dark:border-[#60A5FA] text-[#111827] dark:text-[#F9FAFB]'
                    : 'border-transparent text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:border-[#D1D5DB] dark:hover:border-[#374151]'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[11px] font-bold font-mono tabular-nums rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] text-white leading-none">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary action + top-right theme toggle icon */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCreateListing}
            className="px-3.5 sm:px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] active:scale-[0.99] rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            Postavi oglas
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Prebaci na svetlu temu' : 'Prebaci na tamnu temu'}
            title={theme === 'dark' ? 'Svetla tema' : 'Tamna tema'}
            className="p-2 rounded-lg border border-[#E5E7EB] dark:border-[#263244] bg-[#F7F8FA] dark:bg-[#161F2E] text-[#374151] dark:text-[#FBBF24] hover:border-[#CBD5E1] dark:hover:border-[#334155] hover:text-[#111827] dark:hover:text-[#FDE68A] active:scale-[0.97] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Zatvori meni' : 'Otvori meni'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobilna navigacija"
          className="lg:hidden border-t border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between gap-2 ${
                  isActive
                    ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 text-[#1D4ED8] dark:text-[#60A5FA]'
                    : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937]'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 text-xs font-bold font-mono tabular-nums rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] text-white leading-none">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
