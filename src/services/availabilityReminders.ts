import { EquipmentItem, OwnerProfile } from '../types/rental';
import {
  DEFAULT_EMAIL_SENDER,
  EmailNotification,
} from './emailNotifications';

export interface AvailabilityReminderSettings {
  enabled: boolean;
  thresholdDays: number;
  repeatIntervalDays: number;
  recipientEmail: string;
  includePausedListings: boolean;
}

export type ListingFreshnessStatus = 'overdue' | 'warning' | 'fresh';

export interface ListingFreshnessInfo {
  item: EquipmentItem;
  availabilityUpdatedAt: string;
  daysSinceUpdate: number;
  status: ListingFreshnessStatus;
  reminderDue: boolean;
  daysSinceLastReminder: number | null;
}

export interface AvailabilityReminderLogItem {
  id: string;
  title: string;
  daysSinceUpdate: number;
  availabilityUpdatedAt: string;
}

export interface AvailabilityReminderLogEntry {
  id: string;
  sentAt: string;
  sentAtIso: string;
  recipient: string;
  trigger: 'automatic' | 'manual';
  thresholdDays: number;
  items: AvailabilityReminderLogItem[];
  email: EmailNotification;
}

export const DEFAULT_REMINDER_THRESHOLD_DAYS = 30;
export const WARNING_WINDOW_DAYS = 7;

export const REMINDER_THRESHOLD_OPTIONS = [14, 30, 45, 60] as const;
export const REMINDER_REPEAT_OPTIONS = [3, 7, 14] as const;

export const DEFAULT_REMINDER_SETTINGS: AvailabilityReminderSettings = {
  enabled: true,
  thresholdDays: DEFAULT_REMINDER_THRESHOLD_DAYS,
  repeatIntervalDays: 7,
  recipientEmail: 'marko.jovanovic@rentirajme.rs',
  includePausedListings: false,
};

const SETTINGS_STORAGE_KEY = 'rentirajme_availability_reminder_settings_v1';
const LOGS_STORAGE_KEY = 'rentirajme_availability_reminder_logs_v1';
const MAX_STORED_LOGS = 20;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length <= 160 && EMAIL_PATTERN.test(trimmed);
}

export function getTodayIsoDate(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDateToUtcDay(isoDate?: string): number | null {
  if (!isoDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  return Date.UTC(year, month - 1, day);
}

export function diffCalendarDays(fromIso?: string, referenceDate: Date = new Date()): number {
  const fromUtc = parseIsoDateToUtcDay(fromIso);
  if (fromUtc === null) return 0;
  const refUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = refUtc - fromUtc;
  return Math.max(0, Math.floor(diffMs / 86_400_000));
}

export function formatSerbianDate(isoDate?: string): string {
  const match = isoDate ? /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim()) : null;
  if (!match) return isoDate || 'Nepoznato';
  return `${match[3]}.${match[2]}.${match[1]}.`;
}

export function formatDateTimeLabel(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}. u ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function formatTimeLabel(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function getEffectiveAvailabilityDate(item: EquipmentItem): string {
  return item.availabilityUpdatedAt || item.createdAt || getTodayIsoDate();
}

export function getDaysSinceAvailabilityUpdate(
  item: EquipmentItem,
  referenceDate: Date = new Date()
): number {
  return diffCalendarDays(getEffectiveAvailabilityDate(item), referenceDate);
}

export function classifyListingFreshness(
  daysSinceUpdate: number,
  thresholdDays: number
): ListingFreshnessStatus {
  if (daysSinceUpdate > thresholdDays) return 'overdue';
  if (daysSinceUpdate >= Math.max(1, thresholdDays - WARNING_WINDOW_DAYS)) return 'warning';
  return 'fresh';
}

export function analyzeOwnerListingsFreshness(
  items: EquipmentItem[],
  settings: AvailabilityReminderSettings,
  referenceDate: Date = new Date()
): ListingFreshnessInfo[] {
  return items
    .map((item) => {
      const availabilityUpdatedAt = getEffectiveAvailabilityDate(item);
      const daysSinceUpdate = diffCalendarDays(availabilityUpdatedAt, referenceDate);
      const status = classifyListingFreshness(daysSinceUpdate, settings.thresholdDays);
      const eligibleByAvailability = settings.includePausedListings || item.available !== false;
      const daysSinceLastReminder = item.lastReminderSentAt
        ? diffCalendarDays(item.lastReminderSentAt, referenceDate)
        : null;
      const cooldownElapsed =
        daysSinceLastReminder === null || daysSinceLastReminder >= settings.repeatIntervalDays;
      const reminderDue = eligibleByAvailability && status === 'overdue' && cooldownElapsed;

      return {
        item,
        availabilityUpdatedAt,
        daysSinceUpdate,
        status,
        reminderDue,
        daysSinceLastReminder,
      };
    })
    .sort((a, b) => b.daysSinceUpdate - a.daysSinceUpdate);
}

export function normalizeReminderSettings(
  raw: Partial<AvailabilityReminderSettings> | null | undefined,
  fallbackEmail?: string
): AvailabilityReminderSettings {
  const threshold = Number(raw?.thresholdDays);
  const repeat = Number(raw?.repeatIntervalDays);
  const candidateEmail = typeof raw?.recipientEmail === 'string' ? raw.recipientEmail.trim() : '';

  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : DEFAULT_REMINDER_SETTINGS.enabled,
    thresholdDays:
      Number.isFinite(threshold) && threshold >= 7 && threshold <= 180
        ? Math.round(threshold)
        : DEFAULT_REMINDER_SETTINGS.thresholdDays,
    repeatIntervalDays:
      Number.isFinite(repeat) && repeat >= 1 && repeat <= 60
        ? Math.round(repeat)
        : DEFAULT_REMINDER_SETTINGS.repeatIntervalDays,
    recipientEmail: isValidEmailAddress(candidateEmail)
      ? candidateEmail
      : fallbackEmail && isValidEmailAddress(fallbackEmail)
        ? fallbackEmail.trim()
        : DEFAULT_REMINDER_SETTINGS.recipientEmail,
    includePausedListings:
      typeof raw?.includePausedListings === 'boolean'
        ? raw.includePausedListings
        : DEFAULT_REMINDER_SETTINGS.includePausedListings,
  };
}

export function loadReminderSettings(fallbackEmail?: string): AvailabilityReminderSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return normalizeReminderSettings(null, fallbackEmail);
    }
    return normalizeReminderSettings(
      JSON.parse(raw) as Partial<AvailabilityReminderSettings>,
      fallbackEmail
    );
  } catch {
    return normalizeReminderSettings(null, fallbackEmail);
  }
}

export function saveReminderSettings(settings: AvailabilityReminderSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalizeReminderSettings(settings)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadReminderLogs(): AvailabilityReminderLogEntry[] {
  try {
    const raw = localStorage.getItem(LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_STORED_LOGS) as AvailabilityReminderLogEntry[];
  } catch {
    return [];
  }
}

export function saveReminderLogs(logs: AvailabilityReminderLogEntry[]): void {
  try {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, MAX_STORED_LOGS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildAvailabilityReminderEmail(
  owner: OwnerProfile,
  overdueItems: ListingFreshnessInfo[],
  settings: AvailabilityReminderSettings,
  trigger: 'automatic' | 'manual',
  now: Date = new Date()
): { email: EmailNotification; logEntry: AvailabilityReminderLogEntry } {
  const recipient = isValidEmailAddress(settings.recipientEmail)
    ? settings.recipientEmail.trim()
    : owner.email && isValidEmailAddress(owner.email)
      ? owner.email.trim()
      : DEFAULT_REMINDER_SETTINGS.recipientEmail;

  const count = overdueItems.length;
  const oldestDays = overdueItems.reduce((max, entry) => Math.max(max, entry.daysSinceUpdate), 0);
  const sentTime = formatTimeLabel(now);
  const sentDateTime = formatDateTimeLabel(now);
  const id = `reminder-email-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`;

  const itemNoun = count === 1 ? 'oglas' : count >= 2 && count <= 4 ? 'oglasa' : 'oglasa';
  const subject =
    count === 1
      ? `Podsetnik: Ažurirajte dostupnost za „${overdueItems[0].item.title}” (${overdueItems[0].daysSinceUpdate} dana bez izmene)`
      : `Podsetnik za dostupnost opreme: ${count} ${itemNoun} nije ažurirano duže od ${settings.thresholdDays} dana`;

  const previewBody =
    count === 1
      ? `Dostupnost opreme „${overdueItems[0].item.title}” poslednji put je potvrđena pre ${overdueItems[0].daysSinceUpdate} dana (${formatSerbianDate(overdueItems[0].availabilityUpdatedAt)}). Potvrdite status jednim klikom.`
      : `${count} vaših oglasa nije ažurirano duže od ${settings.thresholdDays} dana (najstariji pre ${oldestDays} dana). Potvrdite dostupnost opreme kako bi zakupci dobijali tačne termine.`;

  const itemizedLines = overdueItems.map(
    (entry, idx) =>
      `${idx + 1}. ${entry.item.title} — poslednje ažuriranje: ${formatSerbianDate(
        entry.availabilityUpdatedAt
      )} (pre ${entry.daysSinceUpdate} dana)`
  );

  const fullBody: string[] = [
    `Poštovani ${owner.name},`,
    `Primetili smo da dostupnost za ${
      count === 1 ? 'sledeći vaš oglas' : `sledećih ${count} vaših oglasa`
    } na platformi Rentirajme.rs nije ažurirana duže od ${settings.thresholdDays} dana:`,
    ...itemizedLines,
    'Redovno ažurirana dostupnost sprečava odbijene rezervacije, čuva vašu ocenu pouzdanosti i pomaže zakupcima da brže rezervišu slobodnu opremu.',
    'Otvorite sekciju „Moji oglasi” i jednim klikom na „Potvrdi dostupnost” potvrdite da je oprema i dalje slobodna, ili privremeno pauzirajte oglas ako trenutno nije na raspolaganju.',
  ];

  const email: EmailNotification = {
    id,
    orderId: `PODSETNIK-${settings.thresholdDays}D`,
    status: 'availability_reminder',
    sender: DEFAULT_EMAIL_SENDER,
    recipient,
    statusTitle: trigger === 'automatic' ? 'Automatski podsetnik (30+ dana)' : 'Podsetnik za dostupnost',
    subject,
    previewBody,
    fullBody,
    sentAt: sentTime,
    equipmentIds: overdueItems.map((entry) => entry.item.id),
    actionLabel: 'Otvori Moje oglase i potvrdi dostupnost',
  };

  const logEntry: AvailabilityReminderLogEntry = {
    id,
    sentAt: sentDateTime,
    sentAtIso: now.toISOString(),
    recipient,
    trigger,
    thresholdDays: settings.thresholdDays,
    items: overdueItems.map((entry) => ({
      id: entry.item.id,
      title: entry.item.title,
      daysSinceUpdate: entry.daysSinceUpdate,
      availabilityUpdatedAt: entry.availabilityUpdatedAt,
    })),
    email,
  };

  return { email, logEntry };
}
