export const SALE_GROUPS = [
  'Alati i oruđa',
  'Antikviteti',
  'Asesoari',
  'Audio',
  'Audio | Vinili, CD i kasete',
  'Auto delovi i alati',
  'Auto oprema',
  'Automobili',
  'Bela tehnika i kućni aparati',
  'Bicikli',
  'Bicikli | Delovi i oprema',
  'Časopisi i stripovi',
  'Dvorište i bašta',
  'Elektro i rasveta',
  'Elektronika i komponente',
  'Etno stvari',
  'Fitnes i vežbanje',
  'Foto-aparati i kamere',
  'Građevinarstvo',
  'Građevinske mašine',
  'Gume',
  'Igračke i igre',
  'Industrijska oprema',
  'Knjige',
  'Kolekcionarstvo',
  'Kompjuteri | Desktop',
  'Kompjuteri | Laptop i tablet',
  'Konzole i igrice',
  'Kućni ljubimci',
  'Kućni ljubimci | Oprema',
  'Kupatilo i oprema',
  'Lov i ribolov',
  'Mama i beba',
  'Medicinska oprema',
  'Mobilni tel. | Oprema i delovi',
  'Mobilni telefoni',
  'Motocikli',
  'Motocikli | Oprema i delovi',
  'Muzički instrumenti',
  'Nakit i dragocenosti',
  'Nameštaj',
  'Nega i lična higijena',
  'Nekretnine | Izdavanje',
  'Nekretnine | Prodaja',
  'Obuća | Dečja',
  'Obuća | Muška',
  'Obuća | Ženska',
  'Odeća | Dečja',
  'Odeća | Muška',
  'Odeća | Ženska',
  'Odmor u Srbiji',
  'Plovni objekti',
  'Poljoprivreda',
  'Poljoprivreda | Domaće životinje',
  'Poslovna oprema',
  'Ručni i džepni satovi',
  'Ručni radovi',
  'Sport i razonoda',
  'Sve za školu',
  'Transportna vozila',
  'Transportna vozila | Delovi i oprema',
  'TV i Video',
  'Ugostiteljska oprema',
  'Umetnička dela i materijali',
  'Uređenje kuće',
] as const;

export type SaleGroup = (typeof SALE_GROUPS)[number];

export const LEGACY_SALE_CATEGORY_MAP: Record<string, SaleGroup> = {
  'Alat i mašine': 'Alati i oruđa',
  'Elektronika i foto': 'Foto-aparati i kamere',
  'Audio i muzika': 'Audio',
  'Sport i rekreacija': 'Bicikli',
};

export function normalizeSerbianSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/č/g, 'c')
    .replace(/ć/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'dj');
}
