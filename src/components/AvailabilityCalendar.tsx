import { useMemo, useState } from 'react';
import { AlertCircle, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

export interface BookedPeriod {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  label: string;
  source: 'order' | 'scheduled';
}

interface AvailabilityCalendarProps {
  todayDate: string; // YYYY-MM-DD
  bookedPeriods: BookedPeriod[];
  selectedStartDate: string; // YYYY-MM-DD
  selectedEndDate: string; // YYYY-MM-DD
  hasConflict: boolean;
  nextAvailableDate: string;
  onSelectStartDate: (dateKey: string) => void;
}

const SERBIAN_MONTHS = [
  'Januar',
  'Februar',
  'Mart',
  'April',
  'Maj',
  'Jun',
  'Jul',
  'Avgust',
  'Septembar',
  'Oktobar',
  'Novembar',
  'Decembar',
] as const;

const SERBIAN_MONTHS_SHORT = [
  'jan',
  'feb',
  'mar',
  'apr',
  'maj',
  'jun',
  'jul',
  'avg',
  'sep',
  'okt',
  'nov',
  'dec',
] as const;

const WEEKDAYS_MONDAY_FIRST = ['Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub', 'Ned'] as const;

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.slice(0, 10).split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function formatDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDaysToKey(dateKey: string, deltaDays: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return formatDateKey(d);
}

export function formatSerbianShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${d.getDate()}. ${SERBIAN_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}.`;
}

export function formatSerbianDayMonth(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${d.getDate()}. ${SERBIAN_MONTHS_SHORT[d.getMonth()]}`;
}

export function expandDateRangeKeys(startKey: string, endKey: string, maxDays = 400): string[] {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  if (end < start) return [formatDateKey(start)];

  const result: string[] = [];
  const cursor = new Date(start.getTime());
  let count = 0;
  while (cursor <= end && count < maxDays) {
    result.push(formatDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
    count += 1;
  }
  return result;
}

export function AvailabilityCalendar({
  todayDate,
  bookedPeriods,
  selectedStartDate,
  selectedEndDate,
  hasConflict,
  nextAvailableDate,
  onSelectStartDate,
}: AvailabilityCalendarProps) {
  const initialDate = parseDateKey(selectedStartDate || todayDate);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const bookedByDay = useMemo(() => {
    const map = new Map<string, BookedPeriod>();
    for (const period of bookedPeriods) {
      const days = expandDateRangeKeys(period.startDate, period.endDate);
      for (const dayKey of days) {
        if (!map.has(dayKey)) {
          map.set(dayKey, period);
        }
      }
    }
    return map;
  }, [bookedPeriods]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1, 12, 0, 0);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0, 12, 0, 0).getDate();
    // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    const cells: (null | { dateKey: string; dayNumber: number })[] = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateKey = formatDateKey(new Date(viewYear, viewMonth, day, 12, 0, 0));
      cells.push({ dateKey, dayNumber: day });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthStats = useMemo(() => {
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0, 12, 0, 0).getDate();
    let upcomingTotal = 0;
    let upcomingBooked = 0;

    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = formatDateKey(new Date(viewYear, viewMonth, day, 12, 0, 0));
      if (key >= todayDate) {
        upcomingTotal += 1;
        if (bookedByDay.has(key)) {
          upcomingBooked += 1;
        }
      }
    }

    return {
      upcomingTotal,
      upcomingFree: Math.max(0, upcomingTotal - upcomingBooked),
      upcomingBooked,
    };
  }, [viewYear, viewMonth, todayDate, bookedByDay]);

  const upcomingBookedPeriods = useMemo(() => {
    return [...bookedPeriods]
      .filter((period) => period.endDate >= todayDate)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [bookedPeriods, todayDate]);

  const todayParsed = parseDateKey(todayDate);
  const canGoPrev =
    viewYear > todayParsed.getFullYear() ||
    (viewYear === todayParsed.getFullYear() && viewMonth > todayParsed.getMonth());

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const d = parseDateKey(todayDate);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  return (
    <section
      aria-label="Kalendar zauzeća i dostupnosti opreme"
      className="border-t border-[#E5E7EB] dark:border-[#1F2937] pt-8 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#111827] dark:text-[#F9FAFB] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
            Kalendar zauzeća i dostupnosti
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-1">
            Kliknite na bilo koji slobodan datum da izaberete početak najma. Prvi slobodan termin:{' '}
            <button
              type="button"
              onClick={() => {
                onSelectStartDate(nextAvailableDate);
                const d = parseDateKey(nextAvailableDate);
                setViewYear(d.getFullYear());
                setViewMonth(d.getMonth());
              }}
              className="font-mono font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
            >
              {formatSerbianShortDate(nextAvailableDate)}
            </button>
          </p>
        </div>

        <div className="text-xs font-mono tabular-nums text-[#4B5563] dark:text-[#9CA3AF] shrink-0">
          {monthStats.upcomingTotal > 0 ? (
            <>
              <span className="font-semibold text-[#047857] dark:text-[#34D399]">
                {monthStats.upcomingFree}
              </span>{' '}
              slobodnih ·{' '}
              <span className="font-semibold text-[#B91C1C] dark:text-[#F87171]">
                {monthStats.upcomingBooked}
              </span>{' '}
              zauzetih dana
            </>
          ) : (
            <span>Prošli mesec</span>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl overflow-hidden">
        {/* Month navigation bar */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between gap-3">
          <div className="text-sm sm:text-base font-semibold text-[#111827] dark:text-[#F9FAFB]">
            {SERBIAN_MONTHS[viewMonth]} {viewYear}.
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-2.5 py-1.5 text-xs font-medium text-[#4B5563] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] rounded-lg transition-colors"
            >
              Danas
            </button>
            <button
              type="button"
              onClick={handlePrevMonth}
              disabled={!canGoPrev}
              aria-label="Prethodni mesec"
              className="p-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#334155] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Sledeći mesec"
              className="p-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#334155] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Calendar grid */}
        <div className="p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS_MONDAY_FIRST.map((day) => (
              <div
                key={day}
                className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF] py-1"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5" role="grid" aria-label="Dani u mesecu">
            {calendarCells.map((cell, index) => {
              if (!cell) {
                return <div key={`empty-${index}`} className="h-11 sm:h-12" aria-hidden="true" />;
              }

              const { dateKey, dayNumber } = cell;
              const isPast = dateKey < todayDate;
              const isToday = dateKey === todayDate;
              const bookedInfo = bookedByDay.get(dateKey);
              const isBooked = Boolean(bookedInfo);
              const isSelectedStart = dateKey === selectedStartDate;
              const isSelectedEnd = dateKey === selectedEndDate;
              const isInSelectedRange =
                dateKey >= selectedStartDate && dateKey <= selectedEndDate;
              const isConflictDay = isBooked && isInSelectedRange;

              let cellClasses =
                'relative h-11 sm:h-12 rounded-lg flex flex-col items-center justify-center text-xs sm:text-sm font-mono tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] ';

              if (isPast) {
                cellClasses +=
                  'bg-[#F9FAFB] dark:bg-[#0F172A]/60 text-[#D1D5DB] dark:text-[#475569] cursor-not-allowed';
              } else if (isConflictDay) {
                cellClasses +=
                  'bg-[#FEE2E2] dark:bg-[#7F1D1D]/55 text-[#991B1B] dark:text-[#FCA5A5] border-2 border-[#DC2626] dark:border-[#F87171] font-bold cursor-not-allowed';
              } else if (isBooked) {
                cellClasses +=
                  'bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 text-[#B91C1C] dark:text-[#FCA5A5] border border-[#FECACA] dark:border-[#991B1B]/60 cursor-not-allowed';
              } else if (isSelectedStart || isSelectedEnd) {
                cellClasses += 'bg-[#1D4ED8] dark:bg-[#2563EB] text-white font-bold shadow-xs';
              } else if (isInSelectedRange) {
                cellClasses +=
                  'bg-[#EFF6FF] dark:bg-[#1D4ED8]/25 text-[#1D4ED8] dark:text-[#93C5FD] border border-[#BFDBFE] dark:border-[#1D4ED8]/60 font-semibold hover:bg-[#DBEAFE] dark:hover:bg-[#1D4ED8]/35';
              } else {
                cellClasses +=
                  'bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F3F4F6] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] hover:bg-[#EFF6FF]/60 dark:hover:bg-[#1D4ED8]/20';
              }

              const titleText = isPast
                ? 'Prošli datum'
                : isBooked
                  ? `Zauzeto: ${bookedInfo?.label ?? 'Rezervisan termin'}`
                  : isSelectedStart
                    ? 'Izabran početak najma'
                    : isInSelectedRange
                      ? 'U izabranom periodu najma'
                      : `Slobodno — kliknite za početak najma (${formatSerbianShortDate(dateKey)})`;

              return (
                <button
                  key={dateKey}
                  type="button"
                  disabled={isPast || isBooked}
                  onClick={() => onSelectStartDate(dateKey)}
                  title={titleText}
                  aria-label={`${formatSerbianShortDate(dateKey)} — ${
                    isPast ? 'prošli datum' : isBooked ? 'zauzeto' : 'slobodno'
                  }`}
                  aria-pressed={isInSelectedRange && !isBooked}
                  className={cellClasses}
                >
                  <span
                    className={
                      isBooked && !isPast
                        ? 'line-through decoration-[#DC2626]/60 dark:decoration-[#F87171]/70'
                        : ''
                    }
                  >
                    {dayNumber}
                  </span>

                  {isBooked && !isPast && (
                    <span className="text-[9px] font-sans font-semibold leading-none mt-0.5 text-[#B91C1C] dark:text-[#FCA5A5]">
                      Zauz.
                    </span>
                  )}

                  {!isBooked && !isPast && isSelectedStart && (
                    <span className="text-[9px] font-sans font-medium leading-none mt-0.5 text-white/90">
                      Poč.
                    </span>
                  )}

                  {!isBooked && !isPast && isToday && !isSelectedStart && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA] absolute bottom-1.5"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {hasConflict && (
            <div
              role="alert"
              className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border border-[#FECACA] dark:border-[#991B1B]/60 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
            >
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626] dark:text-[#F87171]"
                aria-hidden="true"
              />
              <div className="flex-1">
                Izabrani period ({formatSerbianDayMonth(selectedStartDate)} –{' '}
                {formatSerbianDayMonth(selectedEndDate)}) preklapa se sa postojećim zauzećem.
                Izaberite drugi početni datum ili skratite trajanje najma.
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="pt-3 border-t border-[#F3F4F6] dark:border-[#1F2937] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
            <div className="inline-flex items-center gap-2">
              <span
                className="w-3.5 h-3.5 rounded bg-white dark:bg-[#161F2E] border border-[#D1D5DB] dark:border-[#334155]"
                aria-hidden="true"
              />
              <span>Slobodno</span>
            </div>
            <div className="inline-flex items-center gap-2">
              <span
                className="w-3.5 h-3.5 rounded bg-[#FEF2F2] dark:bg-[#7F1D1D]/35 border border-[#FECACA] dark:border-[#991B1B]/60"
                aria-hidden="true"
              />
              <span>Zauzeto</span>
            </div>
            <div className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-[#1D4ED8] dark:bg-[#2563EB]" aria-hidden="true" />
              <span>Vaš izabrani period</span>
            </div>
            <div className="inline-flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA]"
                aria-hidden="true"
              />
              <span>Danas ({formatSerbianDayMonth(todayDate)})</span>
            </div>
          </div>
        </div>

        {/* Upcoming booked periods breakdown */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-[#E5E7EB] dark:border-[#263244] bg-[#F7F8FA] dark:bg-[#161F2E] space-y-2">
          <div className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
            Predstojeći zauzeti termini ({upcomingBookedPeriods.length})
          </div>
          {upcomingBookedPeriods.length === 0 ? (
            <p className="text-xs text-[#047857] dark:text-[#34D399] font-medium">
              Trenutno nema označenih zauzeća — slobodno za dogovor sa oglašivačem.
            </p>
          ) : (
            <ul className="divide-y divide-[#E5E7EB] dark:divide-[#263244]">
              {upcomingBookedPeriods.slice(0, 4).map((period) => (
                <li
                  key={period.id}
                  className="py-1.5 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="font-mono tabular-nums font-medium text-[#111827] dark:text-[#F9FAFB]">
                    {period.startDate === period.endDate
                      ? formatSerbianShortDate(period.startDate)
                      : `${formatSerbianDayMonth(period.startDate)} – ${formatSerbianShortDate(period.endDate)}`}
                  </span>
                  <span className="text-[#6B7280] dark:text-[#9CA3AF] text-right truncate">
                    {period.label}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
