export type ReportReasonId =
  | 'prevara'
  | 'krsenje_prava'
  | 'netacni_podaci'
  | 'zabranjen_sadrzaj'
  | 'spam_duplikat'
  | 'neprimeren_sadrzaj'
  | 'drugo';

export type ListingReportStatus = 'pending' | 'hidden' | 'dismissed' | 'restored';

export interface ListingReport {
  id: string;
  equipmentId: string;
  equipmentTitle: string;
  ownerId: string;
  ownerName: string;
  city: string;
  category: string;
  reason: ReportReasonId;
  description: string;
  reporterEmail?: string;
  status: ListingReportStatus;
  createdAt: string;
  reviewedAt?: string;
  moderatorNote?: string;
}

export interface ReportReasonOption {
  id: ReportReasonId;
  label: string;
  hint: string;
}

export const REPORT_REASON_OPTIONS: ReportReasonOption[] = [
  {
    id: 'prevara',
    label: 'Sumnja na prevaru ili lažan oglas',
    hint: 'Traženje avansa bez garancije, lažni podaci ili pokušaj obmane korisnika.',
  },
  {
    id: 'krsenje_prava',
    label: 'Kršenje korisničkih prava ili pravila platforme',
    hint: 'Zloupotreba ličnih podataka, autorskih prava ili kršenje uslova korišćenja.',
  },
  {
    id: 'netacni_podaci',
    label: 'Netačna cena, opis ili tuđe fotografije',
    hint: 'Skriveni troškovi, pogrešno stanje predmeta ili preuzete slike sa interneta.',
  },
  {
    id: 'zabranjen_sadrzaj',
    label: 'Zabranjen predmet ili nelegalna ponuda',
    hint: 'Predmet ili usluga čije oglašavanje nije dozvoljeno zakonom ili pravilima.',
  },
  {
    id: 'spam_duplikat',
    label: 'Spam, duplikat ili pogrešna kategorija',
    hint: 'Višestruko ponavljanje istog oglasa ili oglašavanje u pogrešnoj rubrici.',
  },
  {
    id: 'neprimeren_sadrzaj',
    label: 'Uznemiravanje ili neprimeren sadržaj',
    hint: 'Uvredljiv jezik, pretnje ili neprimerene fotografije u oglasu.',
  },
  {
    id: 'drugo',
    label: 'Drugi razlog',
    hint: 'Opišite detaljno problem koji ste primetili u ovom oglasu.',
  },
];

export function getReportReasonLabel(reasonId: ReportReasonId): string {
  return REPORT_REASON_OPTIONS.find((option) => option.id === reasonId)?.label ?? 'Prijava oglasa';
}

export function formatReportTimestamp(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export interface SubmitListingReportPayload {
  equipmentId: string;
  equipmentTitle: string;
  ownerId: string;
  ownerName: string;
  city: string;
  category: string;
  reason: ReportReasonId;
  description: string;
  reporterEmail?: string;
}

export interface SubmitListingReportResponse {
  id: string;
  equipmentId: string;
  status: ListingReportStatus;
  createdAt: string;
}

export interface AdminReportsResponse {
  reports: ListingReport[];
  hiddenListingIds: string[];
  pendingCount: number;
}

export async function fetchHiddenListingIds(): Promise<string[]> {
  const res = await fetch('/api/moderation/hidden', {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Nije moguće učitati status moderacije oglasa.');
  }
  const data = (await res.json()) as { hiddenListingIds?: unknown };
  if (!Array.isArray(data.hiddenListingIds)) return [];
  return data.hiddenListingIds.filter((id): id is string => typeof id === 'string');
}

export async function submitListingReport(
  payload: SubmitListingReportPayload
): Promise<SubmitListingReportResponse> {
  const res = await fetch('/api/reports', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
  } & Partial<SubmitListingReportResponse>;

  if (!res.ok || !data.id) {
    throw new Error(data.error || 'Slanje prijave nije uspelo. Pokušajte ponovo.');
  }

  return {
    id: data.id,
    equipmentId: data.equipmentId ?? payload.equipmentId,
    status: data.status ?? 'pending',
    createdAt: data.createdAt ?? new Date().toISOString(),
  };
}

export async function fetchAdminReports(token: string): Promise<AdminReportsResponse> {
  const res = await fetch('/api/admin/reports', {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
  } & Partial<AdminReportsResponse>;

  if (!res.ok) {
    throw new Error(data.error || 'Učitavanje prijava nije uspelo.');
  }

  return {
    reports: Array.isArray(data.reports) ? data.reports : [],
    hiddenListingIds: Array.isArray(data.hiddenListingIds) ? data.hiddenListingIds : [],
    pendingCount: typeof data.pendingCount === 'number' ? data.pendingCount : 0,
  };
}

export async function moderateListingReport(
  token: string,
  reportId: string,
  action: 'hide' | 'dismiss' | 'restore',
  moderatorNote?: string
): Promise<AdminReportsResponse & { report: ListingReport }> {
  const res = await fetch(`/api/admin/reports/${encodeURIComponent(reportId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      action,
      moderatorNote: moderatorNote?.trim() || undefined,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    report?: ListingReport;
  } & Partial<AdminReportsResponse>;

  if (!res.ok || !data.report) {
    throw new Error(data.error || 'Ažuriranje prijave nije uspelo.');
  }

  return {
    report: data.report,
    reports: Array.isArray(data.reports) ? data.reports : [],
    hiddenListingIds: Array.isArray(data.hiddenListingIds) ? data.hiddenListingIds : [],
    pendingCount: typeof data.pendingCount === 'number' ? data.pendingCount : 0,
  };
}
