import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Clock,
  Eye,
  Mail,
  Pencil,
  RefreshCw,
  Send,
  Settings2,
} from 'lucide-react';
import { EquipmentItem, OwnerProfile } from '../types/rental';
import { EmailNotification } from '../services/emailNotifications';
import {
  AvailabilityReminderLogEntry,
  AvailabilityReminderSettings,
  REMINDER_REPEAT_OPTIONS,
  REMINDER_THRESHOLD_OPTIONS,
  analyzeOwnerListingsFreshness,
  formatSerbianDate,
  isValidEmailAddress,
} from '../services/availabilityReminders';

interface AvailabilityRemindersPanelProps {
  owner: OwnerProfile;
  items: EquipmentItem[];
  settings: AvailabilityReminderSettings;
  logs: AvailabilityReminderLogEntry[];
  onUpdateSettings: (next: AvailabilityReminderSettings) => void;
  onConfirmAvailability: (itemId: string) => void;
  onConfirmAllOverdue: (itemIds: string[]) => void;
  onEditItem: (item: EquipmentItem) => void;
  onRunManualReminder: () => void;
  onPreviewEmail: (email: EmailNotification) => void;
}

export function AvailabilityRemindersPanel({
  owner,
  items,
  settings,
  logs,
  onUpdateSettings,
  onConfirmAvailability,
  onConfirmAllOverdue,
  onEditItem,
  onRunManualReminder,
  onPreviewEmail,
}: AvailabilityRemindersPanelProps) {
  const [emailInput, setEmailInput] = useState(
    settings.recipientEmail || owner.email || 'marko.jovanovic@rentirajme.rs'
  );
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSavedHint, setEmailSavedHint] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    setEmailInput(settings.recipientEmail);
  }, [settings.recipientEmail]);

  const freshnessList = useMemo(
    () => analyzeOwnerListingsFreshness(items, settings),
    [items, settings]
  );

  const overdueItems = useMemo(
    () =>
      freshnessList.filter(
        (entry) =>
          entry.status === 'overdue' &&
          (settings.includePausedListings || entry.item.available !== false)
      ),
    [freshnessList, settings.includePausedListings]
  );

  const warningItems = useMemo(
    () =>
      freshnessList.filter(
        (entry) =>
          entry.status === 'warning' &&
          (settings.includePausedListings || entry.item.available !== false)
      ),
    [freshnessList, settings.includePausedListings]
  );

  const freshCount = useMemo(
    () =>
      freshnessList.filter(
        (entry) =>
          entry.status === 'fresh' &&
          (settings.includePausedListings || entry.item.available !== false)
      ).length,
    [freshnessList, settings.includePausedListings]
  );

  const handleToggleEnabled = () => {
    onUpdateSettings({ ...settings, enabled: !settings.enabled });
  };

  const handleSaveEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim();
    if (!isValidEmailAddress(cleaned)) {
      setEmailError('Unesite ispravnu e-mail adresu (npr. ime@domen.rs).');
      return;
    }
    setEmailError(null);
    onUpdateSettings({ ...settings, recipientEmail: cleaned });
    setEmailSavedHint(true);
    window.setTimeout(() => setEmailSavedHint(false), 2500);
  };

  return (
    <section
      aria-label="Automatski e-mail podsetnici za dostupnost opreme"
      className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl overflow-hidden"
    >
      {/* Top header bar */}
      <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F2937]">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1">
            <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight">
              Automatski e-mail podsetnici za dostupnost
            </h2>
            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
              ·
            </span>
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                settings.enabled
                  ? 'text-[#047857] dark:text-[#34D399]'
                  : 'text-[#6B7280] dark:text-[#9CA3AF]'
              }`}
            >
              {settings.enabled ? (
                <>
                  <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                  Aktivno (prag {settings.thresholdDays} dana)
                </>
              ) : (
                <>
                  <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                  Pauzirano
                </>
              )}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed max-w-2xl">
            Sistem automatski šalje e-mail podsetnik na{' '}
            <span className="font-mono text-[#111827] dark:text-[#E5E7EB]">
              {settings.recipientEmail}
            </span>{' '}
            kada dostupnost opreme nije potvrđena ili izmenjena duže od{' '}
            <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB]">
              {settings.thresholdDays}
            </span>{' '}
            dana.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2 shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={settings.enabled}
            onClick={handleToggleEnabled}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              settings.enabled
                ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/35 border-[#A7F3D0] dark:border-[#047857] text-[#047857] dark:text-[#34D399] hover:bg-[#D1FAE5] dark:hover:bg-[#064E3B]/55'
                : 'bg-[#F7F8FA] dark:bg-[#161F2E] border-[#E5E7EB] dark:border-[#263244] text-[#4B5563] dark:text-[#D1D5DB] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
            }`}
          >
            {settings.enabled ? (
              <>
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                Automatski uključeno
              </>
            ) : (
              <>
                <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                Uključi podsetnike
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            aria-expanded={showSettings}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              showSettings
                ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 border-[#BFDBFE] dark:border-[#1E3A8A] text-[#1D4ED8] dark:text-[#93C5FD]'
                : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#374151] dark:text-[#D1D5DB] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
            Podešavanja
          </button>

          <button
            type="button"
            onClick={onRunManualReminder}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            Pošalji podsetnik sada
          </button>
        </div>
      </div>

      {/* 4-column freshness metrics strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#E5E7EB] dark:divide-[#1F2937] bg-[#F7F8FA]/70 dark:bg-[#0F172A]/60 border-b border-[#E5E7EB] dark:border-[#1F2937]">
        <div className="px-5 py-4 space-y-1">
          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Zahteva ažuriranje (&gt;{settings.thresholdDays} d)
          </div>
          <div
            className={`text-xl font-bold font-mono tabular-nums ${
              overdueItems.length > 0
                ? 'text-[#B45309] dark:text-[#FBBF24]'
                : 'text-[#047857] dark:text-[#34D399]'
            }`}
          >
            {overdueItems.length}
          </div>
        </div>

        <div className="px-5 py-4 space-y-1">
          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Uskoro ističe ({Math.max(1, settings.thresholdDays - 7)}–{settings.thresholdDays} d)
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
            {warningItems.length}
          </div>
        </div>

        <div className="px-5 py-4 space-y-1">
          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Ažurna dostupnost</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#047857] dark:text-[#34D399]">
            {freshCount}
          </div>
        </div>

        <div className="px-5 py-4 space-y-1">
          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Poslatih e-mailova</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
            {logs.length}
          </div>
        </div>
      </div>

      {/* Collapsible Settings Drawer */}
      {showSettings && (
        <div className="p-5 sm:p-6 bg-[#F7F8FA] dark:bg-[#161F2E]/70 border-b border-[#E5E7EB] dark:border-[#1F2937] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <form onSubmit={handleSaveEmail} className="md:col-span-6 space-y-1.5">
              <label
                htmlFor="reminder-recipient-email"
                className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]"
              >
                E-mail adresa za prijem podsetnika
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="reminder-recipient-email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    if (emailError) setEmailError(null);
                  }}
                  placeholder="vasa.adresa@primer.rs"
                  className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm font-mono bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#111827] hover:bg-[#1F2937] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Sačuvaj
                </button>
              </div>
              {emailError && (
                <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#F87171]">
                  {emailError}
                </p>
              )}
              {emailSavedHint && !emailError && (
                <p
                  role="status"
                  className="text-xs text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  E-mail adresa za podsetnike je sačuvana.
                </p>
              )}
            </form>

            <div className="md:col-span-3 space-y-1.5">
              <label
                htmlFor="reminder-threshold-days"
                className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]"
              >
                Prag neaktivnosti
              </label>
              <select
                id="reminder-threshold-days"
                value={settings.thresholdDays}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    thresholdDays: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
              >
                {REMINDER_THRESHOLD_OPTIONS.map((days) => (
                  <option key={days} value={days}>
                    {days} dana{days === 30 ? ' (preporučeno)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label
                htmlFor="reminder-repeat-days"
                className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]"
              >
                Ponavljanje podsetnika
              </label>
              <select
                id="reminder-repeat-days"
                value={settings.repeatIntervalDays}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    repeatIntervalDays: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
              >
                {REMINDER_REPEAT_OPTIONS.map((days) => (
                  <option key={days} value={days}>
                    Svakih {days} dana
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#4B5563] dark:text-[#D1D5DB] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={settings.includePausedListings}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  includePausedListings: e.target.checked,
                })
              }
              className="w-4 h-4 rounded border-[#CBD5E1] dark:border-[#475569] text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            Uključi i privremeno pauzirane oglase u automatske podsetnike
          </label>
        </div>
      )}

      {/* Main Body: Overdue items + Sent Reminder History */}
      <div className="p-5 sm:p-6 space-y-6">
        {/* Overdue Listings Requiring Confirmation */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {overdueItems.length > 0 ? (
                <AlertTriangle
                  className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Check
                  className="w-4 h-4 text-[#047857] dark:text-[#34D399] shrink-0"
                  aria-hidden="true"
                />
              )}
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                {overdueItems.length > 0
                  ? `Oglasi bez ažuriranja dostupnosti duže od ${settings.thresholdDays} dana (${overdueItems.length})`
                  : 'Sva aktivna oprema ima ažuriranu dostupnost'}
              </h3>
            </div>

            {overdueItems.length > 1 && (
              <button
                type="button"
                onClick={() => onConfirmAllOverdue(overdueItems.map((entry) => entry.item.id))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399] bg-[#ECFDF5] dark:bg-[#064E3B]/35 hover:bg-[#D1FAE5] dark:hover:bg-[#064E3B]/55 border border-[#A7F3D0] dark:border-[#047857] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Potvrdi dostupnost za sve ({overdueItems.length})
              </button>
            )}
          </div>

          {overdueItems.length === 0 ? (
            <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
              Svi vaši aktivni oglasi su potvrđeni u poslednjih{' '}
              <span className="font-mono tabular-nums">{settings.thresholdDays}</span> dana. Čim
              neki oglas pređe prag neaktivnosti, automatski ćete dobiti e-mail podsetnik.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7EB] dark:divide-[#1F2937] border-t border-b border-[#E5E7EB] dark:border-[#1F2937]">
              {overdueItems.map((entry) => (
                <div
                  key={entry.item.id}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                      {entry.item.title}
                    </div>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#B45309] dark:text-[#FBBF24]">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        Pre {entry.daysSinceUpdate} dana
                      </span>
                      <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                        ·
                      </span>
                      <span className="text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums">
                        Poslednja izmena: {formatSerbianDate(entry.availabilityUpdatedAt)}
                      </span>
                      {entry.item.lastReminderSentAt && (
                        <>
                          <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#60A5FA] font-mono tabular-nums">
                            <Mail className="w-3 h-3" aria-hidden="true" />
                            E-mail poslat: {formatSerbianDate(entry.item.lastReminderSentAt)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onConfirmAvailability(entry.item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#047857] hover:bg-[#065F46] dark:bg-[#059669] dark:hover:bg-[#047857] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Potvrdi dostupnost
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditItem(entry.item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Uredi
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sent Reminder Email History */}
        <div className="space-y-3 pt-2 border-t border-[#F3F4F6] dark:border-[#1F2937]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
              Istorija poslatih e-mail podsetnika
            </h3>
            <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
              Ukupno: {logs.length}
            </span>
          </div>

          {logs.length === 0 ? (
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Još uvek nije poslat nijedan e-mail podsetnik. Kada neki oglas premaši{' '}
              {settings.thresholdDays} dana bez ažuriranja dostupnosti, poslati e-mail će se
              pojaviti ovde.
            </p>
          ) : (
            <div className="divide-y divide-[#F3F4F6] dark:divide-[#1F2937]">
              {logs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs sm:text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                      {log.email.subject}
                    </div>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      <span className="font-mono tabular-nums">{log.sentAt}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono truncate">{log.recipient}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {log.trigger === 'automatic' ? 'Automatska provera' : 'Ručno slanje'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {log.items.length} {log.items.length === 1 ? 'oglas' : 'oglasa'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPreviewEmail(log.email)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1D4ED8]/15 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    Pregledaj e-mail
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
