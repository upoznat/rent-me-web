export type ProfileSectionId =
  | 'profile_overview'
  | 'listing_plans'
  | 'availability_reminders'
  | 'analytics'
  | 'reviews'
  | 'listings';

export interface ProfileLayoutConfig {
  order: ProfileSectionId[];
  hidden: ProfileSectionId[];
}

export const ALL_PROFILE_SECTIONS: readonly ProfileSectionId[] = [
  'profile_overview',
  'listing_plans',
  'availability_reminders',
  'analytics',
  'reviews',
  'listings',
] as const;

export const DEFAULT_PROFILE_LAYOUT: ProfileLayoutConfig = {
  order: [
    'profile_overview',
    'listing_plans',
    'availability_reminders',
    'analytics',
    'reviews',
    'listings',
  ],
  hidden: [],
};

export const PROFILE_SECTION_META: Record<
  ProfileSectionId,
  { label: string; description: string }
> = {
  profile_overview: {
    label: 'Podaci i profilna slika',
    description: 'Osnovni podaci oglašivača, grad, verifikacija i opis delatnosti',
  },
  listing_plans: {
    label: 'Paketi i kvote oglasa (10 besplatno)',
    description: 'Praćenje kvote, skaliranje paketa (10–500 oglasa) i moderacija cena',
  },
  availability_reminders: {
    label: 'Automatski e-mail podsetnici (30 dana)',
    description: 'Praćenje zastarele dostupnosti opreme i automatski e-mail podsetnici',
  },
  analytics: {
    label: 'Analitika i uspešnost najmova',
    description: 'Grafikon uspešno realizovanih najmova u odnosu na sporove',
  },
  reviews: {
    label: 'Nedavne recenzije oglašivača',
    description: 'Ocene sa zvezdicama, komentari i verifikacija recenzenata',
  },
  listings: {
    label: 'Moji postavljeni oglasi',
    description: 'Lista aktivnih i pauziranih oglasa sa filterima i uređivanjem',
  },
};

export interface ProfileLayoutPreset {
  id: string;
  label: string;
  order: ProfileSectionId[];
}

export const PROFILE_LAYOUT_PRESETS: readonly ProfileLayoutPreset[] = [
  {
    id: 'default',
    label: 'Podrazumevani',
    order: [
      'profile_overview',
      'listing_plans',
      'availability_reminders',
      'analytics',
      'reviews',
      'listings',
    ],
  },
  {
    id: 'analytics_top',
    label: 'Analitika na vrhu',
    order: [
      'analytics',
      'profile_overview',
      'listing_plans',
      'availability_reminders',
      'reviews',
      'listings',
    ],
  },
  {
    id: 'analytics_bottom',
    label: 'Analitika na dnu',
    order: [
      'profile_overview',
      'listing_plans',
      'availability_reminders',
      'listings',
      'reviews',
      'analytics',
    ],
  },
  {
    id: 'listings_top',
    label: 'Oglasi na vrhu',
    order: [
      'listings',
      'listing_plans',
      'availability_reminders',
      'profile_overview',
      'reviews',
      'analytics',
    ],
  },
] as const;

const STORAGE_KEY = 'rentirajme_profile_layout_v1';

export function normalizeProfileLayout(
  raw: Partial<ProfileLayoutConfig> | null | undefined
): ProfileLayoutConfig {
  const validSet = new Set<ProfileSectionId>(ALL_PROFILE_SECTIONS);
  const rawOrder = Array.isArray(raw?.order) ? raw.order : [];
  const dedupedOrder: ProfileSectionId[] = [];

  for (const id of rawOrder) {
    if (validSet.has(id) && !dedupedOrder.includes(id)) {
      dedupedOrder.push(id);
    }
  }
  for (const id of ALL_PROFILE_SECTIONS) {
    if (!dedupedOrder.includes(id)) {
      dedupedOrder.push(id);
    }
  }

  const rawHidden = Array.isArray(raw?.hidden) ? raw.hidden : [];
  const hidden: ProfileSectionId[] = [];
  for (const id of rawHidden) {
    if (validSet.has(id) && !hidden.includes(id)) {
      hidden.push(id);
    }
  }

  // Ensure at least one section always remains visible
  if (hidden.length >= ALL_PROFILE_SECTIONS.length) {
    hidden.pop();
  }

  return { order: dedupedOrder, hidden };
}

export function loadProfileLayout(): ProfileLayoutConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE_LAYOUT;
    return normalizeProfileLayout(JSON.parse(raw) as Partial<ProfileLayoutConfig>);
  } catch {
    return DEFAULT_PROFILE_LAYOUT;
  }
}

export function saveProfileLayout(layout: ProfileLayoutConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeProfileLayout(layout)));
  } catch {
    // Ignore storage quota errors
  }
}

export function moveSectionByOffset(
  order: ProfileSectionId[],
  id: ProfileSectionId,
  delta: -1 | 1
): ProfileSectionId[] {
  const index = order.indexOf(id);
  if (index === -1) return order;
  const target = index + delta;
  if (target < 0 || target >= order.length) return order;
  const next = [...order];
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  return next;
}

export function moveSectionToEdge(
  order: ProfileSectionId[],
  id: ProfileSectionId,
  edge: 'top' | 'bottom'
): ProfileSectionId[] {
  const index = order.indexOf(id);
  if (index === -1) return order;
  const rest = order.filter((entry) => entry !== id);
  return edge === 'top' ? [id, ...rest] : [...rest, id];
}

export function reorderSectionByDrop(
  order: ProfileSectionId[],
  draggedId: ProfileSectionId,
  targetId: ProfileSectionId
): ProfileSectionId[] {
  if (draggedId === targetId) return order;
  const fromIdx = order.indexOf(draggedId);
  const toIdx = order.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1) return order;
  const next = [...order];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return next;
}
