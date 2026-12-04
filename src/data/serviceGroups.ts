export const SERVICE_CATEGORY_GROUPS = [
  {
    label: 'Građevinske usluge',
    subcategories: [
      'Molersko-fasaderski radovi',
      'Keramičarske usluge',
      'Vodoinstalaterske usluge',
      'Adaptacija i renoviranje',
      'Krovopokrivački radovi',
    ],
  },
  {
    label: 'Servis i popravka',
    subcategories: [
      'Kućni aparati',
      'TV i video',
      'Računari',
      'Klima uređaji',
      'Medicinski uređaji',
    ],
  },
  {
    label: 'Zanatske usluge',
    subcategories: [
      'Stolarske usluge',
      'Kućne popravke',
      'Bravarske usluge',
      'Kamenorezačke usluge',
      'Izrada roletni i komarnika',
    ],
  },
  {
    label: 'Čišćenje i održavanje',
    subcategories: [
      'Čišćenje stambenog prostora',
      'Uređenje vrta',
      'Čišćenje podruma, tavana i dvorišta',
      'Čišćenje septičkih jama',
      'Dimničarske usluge',
    ],
  },
  {
    label: 'Podučavanje',
    subcategories: [
      'Matematika',
      'Strani jezici',
      'Izrada diplomskih i seminarskih',
      'Hemija',
      'Srpski jezik',
    ],
  },
  {
    label: 'Poslovne usluge',
    subcategories: [
      'Daktilografske usluge',
      'Knjigovodstvo i računovodstvo',
      'Grafički dizajn i priprema',
      'Prevodilačke usluge',
    ],
  },
  {
    label: 'IT usluge',
    subcategories: [
      'Izrada sajtova',
      'Instalacija i održavanje mreže',
    ],
  },
  {
    label: 'Proslava, organizacija, ketering',
    subcategories: [
      'Fotografske usluge',
      'Iznajmljivanje rasvete, razglasa i ozvučenja',
      'Muzičari | Kompozicije',
      'Organizacija proslava',
      'Iznajmljivanje stolica i stolova',
    ],
  },
  {
    label: 'Transport i selidbe',
    subcategories: [
      'Prevoz robe',
      'Selidbe',
      'Prevoz putnika',
      'Transport građevinskog materijala',
      'Ostali transport',
    ],
  },
  {
    label: 'Auto servisi i usluge',
    subcategories: [
      'Servis i održavanje',
      'Šlep službe',
    ],
  },
] as const;

export type ServiceGroupConfig = (typeof SERVICE_CATEGORY_GROUPS)[number];
export type ServiceGroupLabel = ServiceGroupConfig['label'];
export type ServiceSubcategory = ServiceGroupConfig['subcategories'][number];
export type ServiceCategory = ServiceGroupLabel | ServiceSubcategory;

export const ALL_SERVICE_CATEGORIES: readonly ServiceCategory[] = SERVICE_CATEGORY_GROUPS.flatMap(
  (group): ServiceCategory[] => [group.label, ...group.subcategories]
);

export const LEGACY_SERVICE_CATEGORY_NAMES = new Set<string>([
  'Majstorske usluge',
  'Foto i video produkcija',
  'Transport i selidbe',
  'Servis i održavanje',
]);

export const LEGACY_SERVICE_CATEGORY_MAP: Record<string, ServiceCategory> = {
  'Majstorske usluge': 'Kućne popravke',
  'Foto i video produkcija': 'Fotografske usluge',
};

const SUBCATEGORY_TO_GROUP = new Map<string, ServiceGroupLabel>();
const GROUP_TO_SUBCATEGORIES = new Map<string, readonly string[]>();

for (const group of SERVICE_CATEGORY_GROUPS) {
  GROUP_TO_SUBCATEGORIES.set(group.label, group.subcategories);
  for (const sub of group.subcategories) {
    SUBCATEGORY_TO_GROUP.set(sub, group.label);
  }
}

export function isServiceGroupLabel(category: string): category is ServiceGroupLabel {
  return GROUP_TO_SUBCATEGORIES.has(category);
}

export function getServiceParentGroup(category: string): ServiceGroupLabel | null {
  return SUBCATEGORY_TO_GROUP.get(category) ?? null;
}

export function matchesServiceCategory(itemCategory: string, selectedCategory: string): boolean {
  if (selectedCategory === 'Sve') return true;
  if (itemCategory === selectedCategory) return true;
  const subcategories = GROUP_TO_SUBCATEGORIES.get(selectedCategory);
  if (!subcategories) return false;
  return subcategories.includes(itemCategory);
}

export function getServiceGroupCount(
  groupLabel: ServiceGroupLabel,
  countsByCategory: Record<string, number>
): number {
  let total = countsByCategory[groupLabel] ?? 0;
  const subcategories = GROUP_TO_SUBCATEGORIES.get(groupLabel);
  if (subcategories) {
    for (const sub of subcategories) {
      total += countsByCategory[sub] ?? 0;
    }
  }
  return total;
}
