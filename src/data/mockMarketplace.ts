import {
  Conversation,
  EquipmentCategory,
  EquipmentItem,
  MarketplaceSection,
  OwnerProfile,
  RentalRates,
  RentalUnit,
  Review,
} from '../types/rental';
import { SALE_GROUPS } from './saleGroups';
import { RENTAL_GROUPS } from './rentalGroups';

export const CURRENT_USER_OWNER_ID = 'owner-1';

export const IMAGE_ASSETS = {
  hero: '/src/assets/images/hero_equipment_workshop_1795510154915.jpg',
  heroRental: '/src/assets/images/hero_everything_rental_1795765708434.jpg',
  rentApartment: '/src/assets/images/rent_apartment_vracar_1795765710639.jpg',
  rentCar: '/src/assets/images/rent_car_golf_1795765711114.jpg',
  rentConsole: '/src/assets/images/rent_console_ps5_1795765711111.jpg',
  rentMotorcycle: '/src/assets/images/rent_motorcycle_naked_1795765714357.jpg',
  rentSup: '/src/assets/images/rent_sup_board_1795765713811.jpg',
  drill: '/src/assets/images/equip_drill_bosch_1795510153858.jpg',
  camera: '/src/assets/images/equip_camera_sony_1795510154327.jpg',
  audio: '/src/assets/images/equip_audio_dj_1795510153859.jpg',
  camping: '/src/assets/images/equip_camping_tent_1795510153914.jpg',
  washer: '/src/assets/images/equip_pressure_washer_1795510154561.jpg',
  saleTools: '/src/assets/images/sale_power_tools_set_1795594270907.jpg',
  saleCamera: '/src/assets/images/sale_mirrorless_lens_1795594271727.jpg',
  saleEbike: '/src/assets/images/sale_ebike_commuter_1795594273555.jpg',
  serviceElectrician: '/src/assets/images/service_electrician_work_1795594274780.jpg',
  serviceMoving: '/src/assets/images/service_moving_van_1795594274277.jpg',
  avatarCraftsman: '/src/assets/images/avatar_craftsman_portrait_1795639377022.jpg',
  avatarPhotographer: '/src/assets/images/avatar_photographer_portrait_1795639377372.jpg',
  avatarAudio: '/src/assets/images/avatar_audio_specialist_1795639378960.jpg',
  avatarOutdoor: '/src/assets/images/avatar_outdoor_specialist_1795639379036.jpg',
} as const;

export interface AvatarPresetOption {
  id: string;
  label: string;
  categoryHint: string;
  url: string;
}

export const GENERATED_AVATAR_PRESETS: readonly AvatarPresetOption[] = [
  {
    id: 'craftsman',
    label: 'Radionica i alat',
    categoryHint: 'Alat, mašine i majstorske usluge',
    url: IMAGE_ASSETS.avatarCraftsman,
  },
  {
    id: 'photographer',
    label: 'Foto i video studio',
    categoryHint: 'Kamere, objektivi i produkcija',
    url: IMAGE_ASSETS.avatarPhotographer,
  },
  {
    id: 'audio',
    label: 'Ozvučenje i eventi',
    categoryHint: 'Audio oprema, rasveta i događaji',
    url: IMAGE_ASSETS.avatarAudio,
  },
  {
    id: 'outdoor',
    label: 'Kamp i održavanje',
    categoryHint: 'Kamp oprema, bašta i sport',
    url: IMAGE_ASSETS.avatarOutdoor,
  },
] as const;

export interface MarketplaceSectionConfig {
  id: MarketplaceSection;
  label: string;
  shortDesc: string;
  eyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  searchPlaceholder: string;
  heroImage: string;
  heroImageAlt: string;
  categories: EquipmentCategory[];
  priceFilterLabel: string;
  metrics: { title: string; subtitle: string }[];
}

export const MARKETPLACE_SECTIONS: MarketplaceSectionConfig[] = [
  {
    id: 'iznajmljivanje',
    label: 'Iznajmljivanje',
    shortDesc: 'Nekretnine, vozila, alat, konzole, bicikli i sve za najam',
    eyebrow: 'Oglasnik za iznajmljivanje širom Srbije · Direktan kontakt i 0% provizije na robu',
    heroTitle: 'Iznajmite sve što vam treba direktnim dogovorom sa vlasnikom',
    heroSubtitle:
      'Od stanova, vikendica i automobila do alata, konzola, motocikala, bicikala i SUP dasaka — sve što može da se izdaje na jednom mestu. Pregledajte cene, uporedite oglase i kontaktirajte oglašivača direktno.',
    searchPlaceholder:
      'Pretražite oglase za najam (npr. stan, Golf 8, PS5, motocikl, SUP daska, alat...)',
    heroImage: IMAGE_ASSETS.heroRental,
    heroImageAlt:
      'Moderna nekretnina, automobil, gradski bicikl i SUP daska spremni za iznajmljivanje',
    categories: ['Sve', ...RENTAL_GROUPS],
    priceFilterLabel: 'Opseg cene najma',
    metrics: [
      { title: '0% provizije', subtitle: 'Bez posredovanja i naplate za robu' },
      { title: 'Direktan kontakt', subtitle: 'Poruka ili poziv oglašivaču bez posrednika' },
      { title: 'Sat · Dan · Mesec', subtitle: 'Fleksibilni periodi najma za sve kategorije' },
      { title: '10 besplatnih oglasa', subtitle: 'Za oglašivače, uz pakete za više oglasa' },
    ],
  },
  {
    id: 'kupovina_prodaja',
    label: 'Kupovina-prodaja',
    shortDesc: 'Nova i polovna roba uz direktan dogovor sa prodavcem',
    eyebrow: 'Oglasnik za kupovinu i prodaju · Direktan kontakt i javne ocene prodavaca',
    heroTitle: 'Kupujte i prodajte direktno bez provizije na robu',
    heroSubtitle:
      'Svaki oglas sadrži verifikaciju telefona i javne ocene oglašivača. Uporedite cene, pošaljite poruku ili pozovite prodavca i dogovorite preuzimanje direktno.',
    searchPlaceholder: 'Pretražite oglase za kupovinu (npr. Sony kamera, e-bicikl, alat...)',
    heroImage: IMAGE_ASSETS.saleCamera,
    heroImageAlt: 'Nova i polovna foto-video oprema i alati za kupovinu i prodaju',
    categories: ['Sve', ...SALE_GROUPS],
    priceFilterLabel: 'Opseg prodajne cene',
    metrics: [
      { title: '0% provizije', subtitle: 'Kupovina i dogovor direktno sa prodavcem' },
      { title: 'Uporedi oglase', subtitle: 'Brzo poređenje cena i specifikacija' },
      { title: 'Provereni telefoni', subtitle: 'Status verifikacije i istorija ocena' },
      { title: 'Javna statistika', subtitle: 'Vidljiv broj pregleda i favorita na svakom oglasu' },
    ],
  },
  {
    id: 'usluge',
    label: 'Usluge',
    shortDesc: 'Majstori, produkcija, transport i servisi sa ocenama',
    eyebrow: 'Oglasi majstora i izvođača · Direktan dogovor termina bez posrednika',
    heroTitle: 'Pronađite pouzdane majstore i stručnjake u svom gradu',
    heroSubtitle:
      'Uporedite cene, slobodne termine i javne ocene prethodnih klijenata. Kontaktirajte izvođača porukom ili telefonom i dogovorite uslove rada direktno.',
    searchPlaceholder: 'Pretražite usluge (npr. električar, selidbe, snimanje, pranje...)',
    heroImage: IMAGE_ASSETS.serviceElectrician,
    heroImageAlt: 'Majstori i stručne usluge sa pregledom cena i ocenama klijenata',
    categories: [
      'Sve',
      'Majstorske usluge',
      'Foto i video produkcija',
      'Transport i selidbe',
      'Servis i održavanje',
    ],
    priceFilterLabel: 'Opseg cene usluge',
    metrics: [
      { title: 'Direktan dogovor', subtitle: 'Bez online naplate i posredovanja za usluge' },
      { title: 'Slobodni termini', subtitle: 'Brz uvid u okvirnu dostupnost izvođača' },
      { title: 'Javne recenzije', subtitle: 'Ocene i iskustva prethodnih klijenata' },
      { title: 'Transparentan cenovnik', subtitle: 'Jasna orijentaciona cena pre kontakta' },
    ],
  },
];

export function getSectionConfig(section: MarketplaceSection): MarketplaceSectionConfig {
  return MARKETPLACE_SECTIONS.find((s) => s.id === section) ?? MARKETPLACE_SECTIONS[0];
}

export const INITIAL_OWNERS: OwnerProfile[] = [
  {
    id: 'owner-1',
    name: 'Marko Jovanović',
    city: 'Beograd',
    phone: '+381 64 218 4410',
    email: 'marko.jovanovic@rentirajme.rs',
    avatarUrl: IMAGE_ASSETS.avatarCraftsman,
    bio: 'Izdavanje moderno opremljenih stanova, profesionalnog alata i licencirane elektro usluge u Beogradu.',
    memberSince: 'Mart 2024',
    verifiedId: true,
    verifiedPhone: true,
    positiveRatings: 42,
    negativeRatings: 0,
    averageRating: 4.9,
    completedRentals: 44,
    disputesCount: 0,
    responseTime: 'do 20 min',
  },
  {
    id: 'owner-2',
    name: 'Jelena Petrović',
    city: 'Novi Sad',
    phone: '+381 63 812 9045',
    email: 'jelena.petrovic@rentirajme.rs',
    avatarUrl: IMAGE_ASSETS.avatarPhotographer,
    bio: 'Izdavanje PlayStation 5 konzola, VR opreme i foto-video produkcije u Novom Sadu.',
    memberSince: 'Avgust 2023',
    verifiedId: true,
    verifiedPhone: true,
    positiveRatings: 68,
    negativeRatings: 1,
    averageRating: 4.9,
    completedRentals: 71,
    disputesCount: 1,
    responseTime: 'do 15 min',
  },
  {
    id: 'owner-3',
    name: 'Nemanja Kostić',
    city: 'Beograd',
    phone: '+381 65 409 3318',
    email: 'nemanja.kostic@rentirajme.rs',
    avatarUrl: IMAGE_ASSETS.avatarAudio,
    bio: 'Izdavanje automobila, motocikala, kombi prevoza i opreme za događaje u Beogradu.',
    memberSince: 'Januar 2025',
    verifiedId: true,
    verifiedPhone: true,
    positiveRatings: 29,
    negativeRatings: 0,
    averageRating: 5.0,
    completedRentals: 30,
    disputesCount: 0,
    responseTime: 'do 30 min',
  },
  {
    id: 'owner-4',
    name: 'Milica Đorđević',
    city: 'Niš',
    phone: '+381 62 774 1280',
    email: 'milica.djordjevic@rentirajme.rs',
    avatarUrl: IMAGE_ASSETS.avatarOutdoor,
    bio: 'SUP daske, električni bicikli i kamp oprema za aktivni odmor širom Srbije.',
    memberSince: 'Maj 2024',
    verifiedId: true,
    verifiedPhone: true,
    positiveRatings: 19,
    negativeRatings: 0,
    averageRating: 4.8,
    completedRentals: 21,
    disputesCount: 0,
    responseTime: 'do 45 min',
  },
  {
    id: 'owner-5',
    name: 'Stefan Nikolić',
    city: 'Kragujevac',
    phone: '+381 60 512 6640',
    email: 'stefan.nikolic@rentirajme.rs',
    bio: 'Industrijski perači pod pritiskom i usluge dubinskog pranja dvorišta i fasada.',
    memberSince: 'Novembar 2023',
    verifiedId: true,
    verifiedPhone: false,
    positiveRatings: 35,
    negativeRatings: 1,
    averageRating: 4.7,
    completedRentals: 38,
    disputesCount: 1,
    responseTime: 'do 25 min',
  },
];

export const INITIAL_EQUIPMENT: EquipmentItem[] = [
  {
    id: 'eq-7',
    section: 'iznajmljivanje',
    title: 'Dvosoban moderan stan sa terasom i garažnim mestom (56 m²)',
    category: 'Nekretnine | Stan na dan i vikendice',
    city: 'Beograd-Vračar',
    district: 'Hram Svetog Save',
    pricePerDay: 7200,
    rates: {
      hour: 1800,
      day: 7200,
      month: 98000,
      year: 1080000,
    },
    deposit: 25000,
    condition: 'Kao novo',
    description:
      'Svetao, kompletno namešten dvosoban stan na Vračaru sa prostranom terasom okrenutom ka dvorištu, optičkim internetom (600 Mbps), klimom, potpuno opremljenom kuhinjom i obezbeđenim garažnim mestom u zgradi. Pogodno za dnevni ili dugoročni mesečni najam.',
    imageUrl: IMAGE_ASSETS.rentApartment,
    ownerId: 'owner-1',
    specs: [
      { label: 'Površina i struktura', value: '56 m² · 2.0 (dnevna + spavaća soba)' },
      { label: 'Parking', value: 'Obezbeđeno garažno mesto u zgradi' },
      { label: 'Opremljenost', value: 'Klima, optički Wi-Fi, mašina za sudove i veš' },
      { label: 'Fleksibilnost', value: 'Stan na dan, nedeljni ili mesečni najam' },
    ],
    pickupNote:
      'Samostalan ulazak putem pametne brave ili lična primopredaja ključeva od 14:00h.',
    minDays: 1,
    createdAt: '2026-11-26',
    availabilityUpdatedAt: '2026-11-26',
    available: true,
    viewsCount: 412,
    favoritesCount: 38,
    isFeatured: true,
    featuredPlanId: 'featured-30',
    featuredUntil: '2026-12-26',
    featuredActivatedAt: '2026-11-26T09:15:00.000Z',
    featuredPricePaidRsd: 1990,
    priceHistory: [
      { date: '2026-09-10', price: 8200, note: 'Letnja sezona' },
      { date: '2026-10-04', price: 7900, note: 'Jesenja korekcija' },
      { date: '2026-11-01', price: 7600, note: 'Sniženje za novembar' },
      { date: '2026-11-26', price: 7200, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'eq-8',
    section: 'iznajmljivanje',
    title: 'Volkswagen Golf 8 2.0 TDI DSG automatik · Kasko osiguranje',
    category: 'Automobili',
    city: 'Beograd-Novi Beograd',
    district: 'West 65',
    pricePerDay: 5400,
    rates: {
      hour: 1200,
      day: 5400,
      month: 82000,
      year: 860000,
    },
    deposit: 30000,
    condition: 'Kao novo',
    description:
      'Redovno servisiran VW Golf 8 sa automatskim DSG menjačem, digitalnim kokpitom, adaptivnim tempomatom, Apple CarPlay / Android Auto navigacijom i punim kasko osiguranjem. Izdaje se pun za pun sa zelenim kartonom za putovanja u inostranstvo.',
    imageUrl: IMAGE_ASSETS.rentCar,
    ownerId: 'owner-3',
    specs: [
      { label: 'Motor i menjač', value: '2.0 TDI 150 KS · 7-stepeni DSG automatik' },
      { label: 'Osiguranje', value: 'Kasko + pomoć na putu 24/7 + zeleni karton' },
      { label: 'Kilometraža', value: 'Neograničena kilometraža za 3+ dana' },
      { label: 'Oprema', value: 'Kamera za rikverc, senzori, dvozonska klima' },
    ],
    pickupNote:
      'Preuzimanje na Novom Beogradu ili dostava na Aerodrom Nikola Tesla po dogovoru.',
    minDays: 1,
    createdAt: '2026-11-26',
    availabilityUpdatedAt: '2026-11-26',
    available: true,
    viewsCount: 368,
    favoritesCount: 31,
    isFeatured: true,
    featuredPlanId: 'featured-14',
    featuredUntil: '2026-12-10',
    featuredActivatedAt: '2026-11-26T08:40:00.000Z',
    featuredPricePaidRsd: 1190,
    priceHistory: [
      { date: '2026-09-12', price: 6200, note: 'Početna cena' },
      { date: '2026-10-08', price: 5900, note: 'Van-sezonski popust' },
      { date: '2026-11-05', price: 5600, note: 'Korekcija cene' },
      { date: '2026-11-26', price: 5400, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'eq-9',
    section: 'iznajmljivanje',
    title: 'PlayStation 5 Slim + 2 DualSense džojstika i 8 hit igara',
    category: 'Konzole, igrice i VR oprema',
    city: 'Novi Sad-Novi Sad',
    district: 'Centar',
    pricePerDay: 2100,
    rates: {
      hour: 500,
      day: 2100,
      month: 29000,
      year: 260000,
    },
    deposit: 15000,
    condition: 'Kao novo',
    description:
      'PlayStation 5 Slim 1TB spreman za vikend druženje, rođendane ili kućne turnire. Dolazi u čvrstoj torbi sa dva originalna DualSense bežična kontrolera, HDMI 2.1 kablom i instaliranim igrama (EA FC, NBA 2K, Tekken 8, Mortal Kombat 1, Gran Turismo 7 i Spider-Man 2).',
    imageUrl: IMAGE_ASSETS.rentConsole,
    ownerId: 'owner-2',
    specs: [
      { label: 'Konzola', value: 'PS5 Slim 1TB SSD (4K 120Hz podrška)' },
      { label: 'Kontroleri', value: '2 × originalni DualSense + USB-C punjač' },
      { label: 'Igre uključene', value: '8 instaliranih naslova + PS Plus Extra' },
      { label: 'Pakovanje', value: 'Zaštitna torba i HDMI 2.1 kabl' },
    ],
    pickupNote:
      'Lično preuzimanje u centru Novog Sada ili brza dostava na adresu istog dana.',
    minDays: 1,
    createdAt: '2026-11-25',
    availabilityUpdatedAt: '2026-11-25',
    available: true,
    viewsCount: 294,
    favoritesCount: 27,
    isFeatured: true,
    featuredPlanId: 'featured-7',
    featuredUntil: '2026-12-03',
    featuredActivatedAt: '2026-11-26T07:50:00.000Z',
    featuredPricePaidRsd: 690,
    priceHistory: [
      { date: '2026-09-20', price: 2200, note: 'Početna cena' },
      { date: '2026-10-15', price: 2100, note: 'Standardna tarifa' },
      { date: '2026-11-08', price: 2150, note: 'Dodate nove igre' },
      { date: '2026-11-25', price: 2100, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'eq-10',
    section: 'iznajmljivanje',
    title: 'Naked motocikl 848cc · ABS + 2 integralne kacige i tank torba',
    category: 'Motocikli i skuteri',
    city: 'Beograd-Zemun',
    district: 'Zemunski kej',
    pricePerDay: 6800,
    rates: {
      hour: 1600,
      day: 6800,
      month: 105000,
      year: 950000,
    },
    deposit: 40000,
    condition: 'Odlično stanje',
    description:
      'Atrakivan, garažiran i redovno servisiran naked motocikl idealan za gradske vožnje i vikend ture po Fruškoj gori ili Avali. Uz motocikl dobijate dve dezinfikovane kacige (M/L), nosač za telefon sa USB punjačem i vodootpornu tank torbu. Potrebna A kategorija.',
    imageUrl: IMAGE_ASSETS.rentMotorcycle,
    ownerId: 'owner-3',
    specs: [
      { label: 'Kategorija', value: 'A kategorija · 848 ccm · ABS / TCS' },
      { label: 'Gume i servis', value: 'Nove Pirelli gume, urađen mali i veliki servis' },
      { label: 'Oprema u ceni', value: '2 kacige, lanac sa alarmom, nosač za telefon' },
      { label: 'Osiguranje', value: 'Registrovan + asistencija na putu' },
    ],
    pickupNote:
      'Preuzimanje na Zemunskom keju uz uvid u važeću vozačku dozvolu A kategorije.',
    minDays: 1,
    createdAt: '2026-11-25',
    availabilityUpdatedAt: '2026-11-25',
    available: true,
    viewsCount: 256,
    favoritesCount: 24,
    isFeatured: true,
    featuredPlanId: 'featured-14',
    featuredUntil: '2026-12-09',
    featuredActivatedAt: '2026-11-25T16:10:00.000Z',
    featuredPricePaidRsd: 1190,
    priceHistory: [
      { date: '2026-09-15', price: 6100, note: 'Početna cena' },
      { date: '2026-10-10', price: 6300, note: 'Uključena dodatna oprema' },
      { date: '2026-11-02', price: 6500, note: 'Nove gume i servis' },
      { date: '2026-11-25', price: 6800, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'eq-12',
    section: 'iznajmljivanje',
    title: 'SUP daska na naduvavanje 11\'6" + karbonsko veslo, pumpa i prsluk',
    category: 'SUP daske, kajaci i oprema za vodu',
    city: 'Beograd-Čukarica',
    district: 'Ada Ciganlija',
    pricePerDay: 1800,
    rates: {
      hour: 500,
      day: 1800,
      month: 24000,
      year: 190000,
    },
    deposit: 8000,
    condition: 'Kao novo',
    description:
      'Stabilna touring SUP daska dužine 350 cm (nosivost do 150 kg) odlična za Savsko jezero, Dunav, Drinu ili odlazak na more. Spakovana u ranac staje u svaki gepek; komplet uključuje lagano karbonsko veslo, double-action pumpu, sigurnosnu vezicu, peraje i vodootpornu dry-bag torbu.',
    imageUrl: IMAGE_ASSETS.rentSup,
    ownerId: 'owner-4',
    specs: [
      { label: 'Dimenzije i nosivost', value: '11\'6" × 32" × 6" · nosivost do 150 kg' },
      { label: 'Veslo i pumpa', value: 'Podesivo karbonsko veslo + brza pumpa sa manometrom' },
      { label: 'Sigurnost', value: 'Sigurnosni leash, prsluk za vodu i dry-bag 10L' },
      { label: 'Transport', value: 'Ranac sa točkićima (težina seta 10.5 kg)' },
    ],
    pickupNote:
      'Preuzimanje kod Ade Ciganlije (makiška strana) ili dogovor za višednevni vikend najam.',
    minDays: 1,
    createdAt: '2026-11-25',
    availabilityUpdatedAt: '2026-11-25',
    available: true,
    viewsCount: 189,
    favoritesCount: 19,
    priceHistory: [
      { date: '2026-09-05', price: 2100, note: 'Letnja tarifa' },
      { date: '2026-10-01', price: 1950, note: 'Sniženje na kraju sezone' },
      { date: '2026-11-03', price: 1850, note: 'Vikend akcija' },
      { date: '2026-11-25', price: 1800, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'eq-11',
    section: 'iznajmljivanje',
    title: 'Električni trekking bicikl 28" Bosch + U-lock brava i kaciga',
    category: 'Bicikli i električni trotineti',
    city: 'Novi Sad-Novi Sad',
    district: 'Liman 2',
    pricePerDay: 1900,
    rates: {
      hour: 450,
      day: 1900,
      month: 26000,
      year: 220000,
    },
    deposit: 10000,
    condition: 'Odlično stanje',
    description:
      'Udoban električni bicikl sa centralnim Bosch motorom i baterijom dometa do 100 km — savršen za obilazak grada, vožnju kejom ili celodnevni izlet na Frušku goru bez umora. U cenu ulaze punjač, čelična U-lock brava, LED svetla i kaciga.',
    imageUrl: IMAGE_ASSETS.saleEbike,
    ownerId: 'owner-4',
    specs: [
      { label: 'Domet baterije', value: 'Do 100 km (500Wh Li-Ion, 4 moda asistencije)' },
      { label: 'Kočnice i prenos', value: 'Hidraulični diskovi + kaišni pogon bez ulja' },
      { label: 'Dodaci', value: 'Abus U-lock brava, kaciga, punjač, nosač telefona' },
      { label: 'Veličina rama', value: 'Univerzalni M/L (za visinu 165–190 cm)' },
    ],
    pickupNote:
      'Preuzimanje na Limanu pored keja sa punom baterijom i brzim podešavanjem sedišta.',
    minDays: 1,
    createdAt: '2026-11-24',
    availabilityUpdatedAt: '2026-11-24',
    available: true,
    viewsCount: 221,
    favoritesCount: 16,
  },
  {
    id: 'eq-1',
    section: 'iznajmljivanje',
    title: 'Aku elektro-pneumatski čekić SDS-Plus 18V + set burgija',
    category: 'Alat i građevina',
    city: 'Beograd-Novi Beograd',
    district: 'Blok 30',
    pricePerDay: 2200,
    rates: {
      hour: 550,
      day: 2200,
      month: 34000,
      year: 290000,
    },
    deposit: 12000,
    condition: 'Odlično stanje',
    description:
      'Profesionalna baterijska bušilica-čekić za beton, ciglu i štemovanje. Dolazi u koferu sa 2 napunjene 5.0Ah baterije, brzim punjačem i kompletom od 7 SDS-Plus burgija (6mm do 16mm). Idealno za renoviranje stana bez kupovine skupog alata.',
    imageUrl: IMAGE_ASSETS.drill,
    ownerId: 'owner-1',
    specs: [
      { label: 'Jačina udarca', value: '2.6 J (SDS-Plus)' },
      { label: 'Napajanje', value: '2 × 18V 5.0Ah Li-Ion' },
      { label: 'Dodatna oprema', value: 'Kofer, punjač, 7 burgija' },
      { label: 'Težina sa baterijom', value: '3.2 kg' },
    ],
    pickupNote:
      'Lično preuzimanje kod Starog Merkatora radnim danima 08–20h ili kurirska dostava istog dana.',
    minDays: 1,
    createdAt: '2026-10-08',
    availabilityUpdatedAt: '2026-10-14',
    available: true,
    viewsCount: 318,
    favoritesCount: 22,
    priceHistory: [
      { date: '2026-09-18', price: 2600, note: 'Početna cena' },
      { date: '2026-10-08', price: 2450, note: 'Sniženje cene' },
      { date: '2026-10-28', price: 2300, note: 'Korekcija tarife' },
      { date: '2026-11-20', price: 2200, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'eq-2',
    section: 'iznajmljivanje',
    title: 'Canon EOS R5 C Cinema kamera + 35mm T1.5 objektiv',
    category: 'Foto i video',
    city: 'Novi Sad-Novi Sad',
    district: 'Grbavica',
    pricePerDay: 8500,
    rates: {
      hour: 2200,
      day: 8500,
      month: 135000,
      year: 1180000,
    },
    deposit: 45000,
    condition: 'Kao novo',
    description:
      'Full-frame 8K RAW cinema kamera spremna za komercijalna snimanja, muzičke spotove i dokumentarne projekte. U kompletu su top handle kavez, 35mm T1.5 prime cinema objektiv, dve CFexpress kartice od 256GB i tri baterije.',
    imageUrl: IMAGE_ASSETS.camera,
    ownerId: 'owner-2',
    specs: [
      { label: 'Senzor i video', value: 'Full-Frame 8K 60p RAW / 4K 120p' },
      { label: 'Objektiv u paketu', value: '35mm T1.5 Cinema Prime' },
      { label: 'Memorija', value: '2 × 256GB CFexpress Type B' },
      { label: 'Autonomija', value: '3 baterije + V-mount adapter' },
    ],
    pickupNote:
      'Obavezno testiranje opreme pri primopredaji uz digitalni foto zapisnik stanja u aplikaciji.',
    minDays: 1,
    createdAt: '2026-11-23',
    available: true,
    viewsCount: 274,
    favoritesCount: 25,
    priceHistory: [
      { date: '2026-09-14', price: 7800, note: 'Osnovni komplet' },
      { date: '2026-10-06', price: 8000, note: 'Dodat 35mm T1.5 objektiv' },
      { date: '2026-11-02', price: 8200, note: 'Dodate CFexpress kartice' },
      { date: '2026-11-23', price: 8500, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'eq-3',
    section: 'iznajmljivanje',
    title: 'Aktivni PA zvučnik 1000W + 8-kanalna mikseta za događaje',
    category: 'Ozvučenje i eventi',
    city: 'Beograd-Vračar',
    district: 'Vračar',
    pricePerDay: 4800,
    rates: {
      hour: 1200,
      day: 4800,
      month: 72000,
      year: 620000,
    },
    deposit: 20000,
    condition: 'Odlično stanje',
    description:
      'Kompaktan i izuzetno snažan sistem ozvučenja za proslave do 120 ljudi, prezentacije, žive akustične svirke ili DJ nastupe. U cenu ulaze aktivna zvučna kutija, 8-kanalna mikseta sa efektima, stativ i svi XLR/napojni kablovi.',
    imageUrl: IMAGE_ASSETS.audio,
    ownerId: 'owner-3',
    specs: [
      { label: 'Snaga', value: '1000W Peak (Class-D)' },
      { label: 'Mikseta', value: '8 kanala, USB interfejs, DSP efekti' },
      { label: 'Povezivanje', value: 'XLR, 6.3mm, Bluetooth prijemnik' },
      { label: 'Kablovi i oprema', value: 'Stativ + 2 × 10m XLR kabla' },
    ],
    pickupNote: 'Moguća kratka obuka povezivanja prilikom preuzimanja (5 minuta).',
    minDays: 1,
    createdAt: '2026-11-21',
    available: true,
    viewsCount: 196,
    favoritesCount: 14,
    priceHistory: [
      { date: '2026-09-19', price: 4700, note: 'Početna cena' },
      { date: '2026-10-12', price: 4800, note: 'Standardna tarifa' },
      { date: '2026-11-04', price: 4900, note: 'Povećana potražnja' },
      { date: '2026-11-21', price: 4800, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'eq-4',
    section: 'iznajmljivanje',
    title: 'Ekspedicioni šator za 3 osobe + gorionik, štapovi i lampa',
    category: 'Kamp, planinarenje i sport',
    city: 'Niš-Medijana',
    district: 'Medijana',
    pricePerDay: 2600,
    rates: {
      hour: 650,
      day: 2600,
      month: 38000,
      year: 310000,
    },
    deposit: 10000,
    condition: 'Kao novo',
    description:
      'Ultralaki četvorosezonski kamp paket za vikend na Staroj planini, Durmitoru ili Tari. Sadrži vodootporni šator za 3 osobe (3000mm), par karbonskih štapova za planinarenje, titanijumsku šolju sa plinskim gorionikom i čeonu lampu.',
    imageUrl: IMAGE_ASSETS.camping,
    ownerId: 'owner-4',
    specs: [
      { label: 'Kapacitet šatora', value: '3 osobe (težina 2.4 kg)' },
      { label: 'Vodootpornost', value: '3000 mm / aluminijumske šipke' },
      { label: 'Dodaci', value: 'Karbonski štapovi, gorionik, lampa' },
      { label: 'Higijena', value: 'Očišćeno i provetreno posle svakog najma' },
    ],
    pickupNote: 'Preuzimanje u centru Niša ili slanje PostExpress-om uz osiguranu vrednost.',
    minDays: 2,
    createdAt: '2026-11-20',
    available: true,
    viewsCount: 142,
    favoritesCount: 11,
  },
  {
    id: 'eq-5',
    section: 'iznajmljivanje',
    title: 'Industrijski perač pod pritiskom 180 bar sa crevom 10m',
    category: 'Bašta i održavanje',
    city: 'Kragujevac',
    district: 'Aerodrom',
    pricePerDay: 2400,
    rates: {
      hour: 600,
      day: 2400,
      month: 36000,
      year: 300000,
    },
    deposit: 14000,
    condition: 'Odlično stanje',
    description:
      'Snažan visokopritisni perač sa mesinganom pumpom za dubinsko pranje behatona, terasa, fasada, dvorišnih staza i automobila. Dolazi sa 10m armiranog creva, roto diznom i nastavkom za aktivnu penu.',
    imageUrl: IMAGE_ASSETS.washer,
    ownerId: 'owner-5',
    specs: [
      { label: 'Radni pritisak', value: '180 bar / protok 600 l/h' },
      { label: 'Snaga motora', value: '2.8 kW indukcijski (monofazni)' },
      { label: 'Dužina creva', value: '10 metara sa motalicom' },
      { label: 'Nastavci', value: 'Vario mlaznica + roto turbo dizna' },
    ],
    pickupNote: 'Staje bez problema u gepek standardnog automobila. Pokazujem rad pre predaje.',
    minDays: 1,
    createdAt: '2026-11-19',
    available: true,
    viewsCount: 164,
    favoritesCount: 13,
  },
  {
    id: 'eq-6',
    section: 'iznajmljivanje',
    title: 'Komplet za produkciju i montažu: kamera, audio monitor i alat',
    category: 'Foto i video',
    city: 'Beograd-Stari grad',
    district: 'Dorćol',
    pricePerDay: 9800,
    rates: {
      hour: 2500,
      day: 9800,
      month: 155000,
      year: 1350000,
    },
    deposit: 50000,
    condition: 'Kao novo',
    description:
      'Terenski paket za manje produkcijske ekipe i radionice: cinema kamera sa matte-boxom, referentni studijski monitor za kontrolu zvuka na setu i baterijski alat za brzu montažu scenografije i nosača.',
    imageUrl: IMAGE_ASSETS.hero,
    ownerId: 'owner-1',
    specs: [
      { label: 'Video jedinica', value: 'Cinema rig + 24mm prime + matte box' },
      { label: 'Audio kontrola', value: 'Aktivni studijski referentni monitor' },
      { label: 'Scenski alat', value: '18V baterijski čekić za montažu' },
      { label: 'Transport', value: '2 vodootporna Pelican kofera' },
    ],
    pickupNote:
      'Dostupno za preuzimanje na Dorćolu od 07:00 ujutru uz prethodni dogovor sa vlasnikom.',
    minDays: 1,
    createdAt: '2026-10-12',
    availabilityUpdatedAt: '2026-10-19',
    available: true,
    viewsCount: 184,
    favoritesCount: 15,
  },

  // --- KUPOVINA-PRODAJA ---
  {
    id: 'sale-1',
    section: 'kupovina_prodaja',
    title: 'Brushless aku set: udarni odvijač + kružna testera 165mm u koferu',
    category: 'Alati i oruđa',
    city: 'Beograd-Novi Beograd',
    district: 'Fontana',
    pricePerDay: 42500,
    salePrice: 42500,
    deposit: 0,
    condition: 'Novo',
    description:
      'Nekorišćen profesionalni komplet bez četkica (brushless) u tvrdom transportnom koferu sa penastom ispunom. U setu dolaze udarni odvijač, kompaktna kružna testera 165mm sa listom 24T i dve 4.0Ah Li-Ion baterije.',
    imageUrl: IMAGE_ASSETS.saleTools,
    ownerId: 'owner-1',
    specs: [
      { label: 'Stanje artikla', value: 'Novo, fabričko pakovanje + fiskalni račun' },
      { label: 'Baterije', value: '2 × 18V 4.0Ah Li-Ion sa indikatorom' },
      { label: 'List testere', value: '165mm, 24 zuba za drvo i pločaste materijale' },
      { label: 'Garancija', value: '24 meseca + fiskalni račun' },
    ],
    pickupNote:
      'Lično preuzimanje i provera na Novom Beogradu ili osigurana kurirska dostava širom Srbije.',
    minDays: 1,
    createdAt: '2026-10-28',
    availabilityUpdatedAt: '2026-10-30',
    available: true,
    viewsCount: 237,
    favoritesCount: 18,
    priceHistory: [
      { date: '2026-09-25', price: 46900, note: 'Početna cena' },
      { date: '2026-10-16', price: 44900, note: 'Sniženje cene' },
      { date: '2026-11-06', price: 43500, note: 'Novembarski popust' },
      { date: '2026-11-24', price: 42500, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'sale-2',
    section: 'kupovina_prodaja',
    title: 'Sony Alpha A7R IV + FE 24-70mm f/2.8 GM objektiv i kožni kaiš',
    category: 'Foto-aparati i kamere',
    city: 'Novi Sad-Novi Sad',
    district: 'Liman 3',
    pricePerDay: 248000,
    salePrice: 248000,
    deposit: 0,
    condition: 'Kao novo',
    description:
      'Vrhunski full-frame fotoaparat sa 61MP senzorom i G Master 24-70mm f/2.8 objektivom. Samo 11.400 okidanja, korišćen isključivo u studiju. Bez ogrebotina na telu i staklu, uz originalnu kutiju, punjač i ručno rađeni kožni kaiš.',
    imageUrl: IMAGE_ASSETS.saleCamera,
    ownerId: 'owner-2',
    specs: [
      { label: 'Broj okidanja', value: '11.400 (proverljivo pri primopredaji)' },
      { label: 'Objektiv', value: 'Sony FE 24-70mm f/2.8 GM sa zonericom' },
      { label: 'Dodaci', value: 'Originalna kutija, 2 baterije, kožni kaiš' },
      { label: 'Preuzimanje', value: 'Lična provera u Novom Sadu ili kurirska dostava' },
    ],
    pickupNote:
      'Mogućnost detaljnog testiranja u Novom Sadu ili slanje osiguranom kurirskom službom.',
    minDays: 1,
    createdAt: '2026-11-24',
    available: true,
    viewsCount: 345,
    favoritesCount: 29,
    isFeatured: true,
    featuredPlanId: 'featured-30',
    featuredUntil: '2026-12-24',
    featuredActivatedAt: '2026-11-24T14:20:00.000Z',
    featuredPricePaidRsd: 1990,
    priceHistory: [
      { date: '2026-09-22', price: 279000, note: 'Početna cena' },
      { date: '2026-10-14', price: 269000, note: 'Sniženje za komplet' },
      { date: '2026-11-04', price: 259000, note: 'Brža prodaja' },
      { date: '2026-11-24', price: 248000, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'sale-3',
    section: 'kupovina_prodaja',
    title: 'Električni trekking bicikl 28" sa kaišnim pogonom i Bosch motorom',
    category: 'Bicikli',
    city: 'Beograd-Zemun',
    district: 'Zemunski kej',
    pricePerDay: 169000,
    salePrice: 169000,
    deposit: 0,
    condition: 'Odlično stanje',
    description:
      'Moderan gradski i trekking e-bicikl sa tihim Gates kaišnim prenosom, hidrauličnim disk kočnicama i baterijom 500Wh (autonomija do 110 km). Prešao svega 680 km, urađen kompletan servis, dolaze punjač i dva ključa za bateriju.',
    imageUrl: IMAGE_ASSETS.saleEbike,
    ownerId: 'owner-3',
    specs: [
      { label: 'Motor i baterija', value: 'Centralni pogon 250W / 500Wh Li-Ion' },
      { label: 'Prenos', value: 'Gates Carbon Belt Drive + unutrašnja menjačka glava' },
      { label: 'Kilometraža', value: '680 km, garažiran' },
      { label: 'Veličina rama', value: 'L (za visinu 175–190 cm)' },
    ],
    pickupNote: 'Probna vožnja na Zemunskom keju i lično preuzimanje po dogovoru.',
    minDays: 1,
    createdAt: '2026-11-23',
    available: true,
    viewsCount: 288,
    favoritesCount: 26,
    priceHistory: [
      { date: '2026-10-05', price: 175000, note: 'Početna cena' },
      { date: '2026-11-01', price: 172000, note: 'Korekcija cene' },
      { date: '2026-11-23', price: 169000, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'sale-4',
    section: 'kupovina_prodaja',
    title: 'Aktivni PA sistem 1000W + 8-kanalna USB mikseta (komplet na prodaju)',
    category: 'Audio',
    city: 'Niš-Medijana',
    district: 'Bulevar Nemanjića',
    pricePerDay: 68500,
    salePrice: 68500,
    deposit: 0,
    condition: 'Odlično stanje',
    description:
      'Kompletno ozvučenje za bendove, DJ-eve ili konferencijske sale. Korišćeno jednu sezonu u zatvorenom prostoru, potpuno očuvano bez tehničkih mana. Uz sistem idu stalak, zaštitna navlaka i set XLR kablova.',
    imageUrl: IMAGE_ASSETS.audio,
    ownerId: 'owner-4',
    specs: [
      { label: 'Snaga', value: '1000W Peak Class-D pojačalo' },
      { label: 'Mikseta', value: '8 kanala sa DSP efektima i USB snimanjem' },
      { label: 'Oprema u ceni', value: 'Stativ, navlaka i 2 × 10m XLR kabla' },
      { label: 'Stanje', value: 'Prvi vlasnik, moguća proba pre kupovine' },
    ],
    pickupNote: 'Proba zvuka u Nišu ili bezbedno slanje kurirskom službom u originalnim kutijama.',
    minDays: 1,
    createdAt: '2026-11-22',
    available: true,
    viewsCount: 153,
    favoritesCount: 12,
  },

  // --- USLUGE ---
  {
    id: 'srv-1',
    section: 'usluge',
    title: 'Licencirani električar: zamena razvodnih tabli, osigurača i pametna rasveta',
    category: 'Majstorske usluge',
    city: 'Beograd-Vračar',
    district: 'Ceo Beograd',
    pricePerDay: 4500,
    serviceRate: 4500,
    servicePricingLabel: 'po dolasku',
    deposit: 0,
    condition: 'Verifikovan izvođač',
    description:
      'Brze i bezbedne elektroinstalacione usluge u stanovima, lokalima i kancelarijama: zamena starih topljivih osigurača automatskim, merenje uzemljenja, ugradnja FID sklopki, šporeta, bojlera i LED rasvete. Pisana garancija na izvedene radove.',
    imageUrl: IMAGE_ASSETS.serviceElectrician,
    ownerId: 'owner-1',
    specs: [
      { label: 'Osnovna cena', value: '4.500 RSD (dolazak, dijagnostika i 1. sat rada)' },
      { label: 'Iskustvo', value: '12 godina iskustva, atestiran alat' },
      { label: 'Radno vreme', value: 'Pon–Sub 08:00–20:00 (hitne intervencije po dogovoru)' },
      { label: 'Garancija', value: '12 meseci pisana garancija na izvedene radove' },
    ],
    pickupNote:
      'Dolazak na adresu na teritoriji svih beogradskih opština. Dogovor termina i plaćanje direktno sa majstorom.',
    minDays: 1,
    createdAt: '2026-11-24',
    availabilityUpdatedAt: '2026-11-24',
    available: true,
    viewsCount: 312,
    favoritesCount: 21,
    isFeatured: true,
    featuredPlanId: 'featured-14',
    featuredUntil: '2026-12-08',
    featuredActivatedAt: '2026-11-24T11:05:00.000Z',
    featuredPricePaidRsd: 1190,
    priceHistory: [
      { date: '2026-09-18', price: 5200, note: 'Početna tarifa' },
      { date: '2026-10-11', price: 4900, note: 'Jesenja akcija' },
      { date: '2026-11-03', price: 4700, note: 'Sniženje dolaska' },
      { date: '2026-11-24', price: 4500, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'srv-2',
    section: 'usluge',
    title: 'Kombi prevoz i kompletne selidbe stanova i kancelarija sa radnicima',
    category: 'Transport i selidbe',
    city: 'Beograd-Novi Beograd',
    district: 'Beograd i cela Srbija',
    pricePerDay: 6500,
    serviceRate: 6500,
    servicePricingLabel: 'po turi',
    deposit: 0,
    condition: 'Verifikovan izvođač',
    description:
      'Pouzdan kombi prevoz nameštaja, bele tehnike i opreme sa obezbeđenom zaštitom streč folijom, ćebadima i španerima. U osnovnu cenu ulazi vozilo sa vozačem i 2 iskusna radnika za utovar i istovar u gradu.',
    imageUrl: IMAGE_ASSETS.serviceMoving,
    ownerId: 'owner-3',
    specs: [
      { label: 'Vozilo', value: 'Povišeni i produženi kombi (15 m³, nosivost 1.4 t)' },
      { label: 'Tim', value: 'Vozač + 2 radnika i transportna kolica' },
      { label: 'Zaštita stvari', value: 'Zaštitna ćebad, španeri i streč folija uključeni' },
      { label: 'Teritorija', value: 'Gradski prevoz i međugradske selidbe po Srbiji' },
    ],
    pickupNote:
      'Tačan dolazak u zakazan termin. Mogućnost demontaže i montaže plakara po dogovoru.',
    minDays: 1,
    createdAt: '2026-11-24',
    available: true,
    viewsCount: 265,
    favoritesCount: 17,
  },
  {
    id: 'srv-3',
    section: 'usluge',
    title: 'Profesionalno 4K video snimanje i fotografisanje događaja i proizvoda',
    category: 'Foto i video produkcija',
    city: 'Novi Sad-Novi Sad',
    district: 'Novi Sad i okolina',
    pricePerDay: 18000,
    serviceRate: 18000,
    servicePricingLabel: 'po projektu',
    deposit: 0,
    condition: 'Verifikovan izvođač',
    description:
      'Kompletna foto i video produkcija za konferencije, korporativne promocije, nekretnine i brend kampanje. U cenu ulaze 4 sata snimanja sa cinema kamerom, rasvetom, bežičnim mikrofonima i finalna montaža u roku od 72 sata.',
    imageUrl: IMAGE_ASSETS.camera,
    ownerId: 'owner-2',
    specs: [
      { label: 'Isporuka', value: '1 montiran promo video (60–90s) + 40 obrađenih fotki' },
      { label: 'Oprema', value: 'Full-Frame 4K/8K cinema kamera, gimbal, LED rasveta' },
      { label: 'Rok isporuke', value: 'Do 72 sata putem sigurnog cloud linka' },
      { label: 'Dogovor', value: 'Direktan dogovor sa produkcijskim timom pre snimanja' },
    ],
    pickupNote:
      'Dolazak na lokaciju u Novom Sadu uključen u cenu; za ostale gradove trošak puta po dogovoru.',
    minDays: 1,
    createdAt: '2026-11-23',
    available: true,
    viewsCount: 198,
    favoritesCount: 14,
    priceHistory: [
      { date: '2026-09-16', price: 16000, note: 'Osnovni paket' },
      { date: '2026-10-10', price: 16800, note: 'Dodata rasveta' },
      { date: '2026-11-02', price: 17500, note: 'Brža montaža (72h)' },
      { date: '2026-11-23', price: 18000, note: 'Aktuelna cena' },
    ],
  },
  {
    id: 'srv-4',
    section: 'usluge',
    title: 'Dubinsko mašinsko pranje behatona, terasa, dvorišta i fasada (180 bar)',
    category: 'Servis i održavanje',
    city: 'Kragujevac',
    district: 'Kragujevac i Šumadija',
    pricePerDay: 5500,
    serviceRate: 5500,
    servicePricingLabel: 'do 50 m²',
    deposit: 0,
    condition: 'Verifikovan izvođač',
    description:
      'Profesionalno uklanjanje mahovine, ulja, čađi i tvrdokornih fleka sa behaton ploča, betonskih staza, garaža i fasada industrijskim peračima pod visokim pritiskom sa roto nastavkom. Ekološka sredstva bez oštećenja fuga.',
    imageUrl: IMAGE_ASSETS.washer,
    ownerId: 'owner-5',
    specs: [
      { label: 'Paket uključuje', value: 'Pranje površine do 50 m² + odmašćivač' },
      { label: 'Oprema', value: 'Industrijski perač 180 bar + površinski čistač' },
      { label: 'Trajanje rada', value: 'Prosečno 2–3 sata po dvorištu' },
      { label: 'Potrebno na adresi', value: 'Samo standardni priključak za vodu i struju' },
    ],
    pickupNote:
      'Dolazak na adresu u Kragujevcu i okolnim mestima. Dogovor termina i plaćanje po završetku rada.',
    minDays: 1,
    createdAt: '2026-11-22',
    available: true,
    viewsCount: 176,
    favoritesCount: 12,
  },
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    orderId: 'PZ-2026-4102',
    equipmentId: 'eq-1',
    equipmentTitle: 'Aku elektro-pneumatski čekić SDS-Plus 18V + set burgija',
    ownerId: 'owner-1',
    ownerName: 'Marko Jovanović',
    authorName: 'Aleksandar Simić',
    authorRole: 'Zakupac',
    authorCity: 'Beograd',
    authorVerified: true,
    sentiment: 'positive',
    overallRating: 5,
    accuracyRating: 5,
    communicationRating: 5,
    conditionRating: 5,
    justification: 'Oprema potpuno odgovara opisu, tačna primopredaja i brz povraćaj depozita.',
    comment:
      'Bušilica je bila potpuno napunjena sa svim burgijama iz opisa. Primopredaja je protekla brzo i korektno, a depozit mi je vraćen odmah po povraćaju alata.',
    date: '18. novembar 2026.',
    verifiedTransaction: true,
    replies: [
      {
        id: 'rep-rev1-owner',
        authorRole: 'oglasivac',
        authorName: 'Marko Jovanović',
        text: 'Hvala Aleksandre na poverenju i uredno vraćenom alatu. Drago mi je da je renoviranje prošlo bez zastoja — uvek ste dobrodošli za buduću saradnju.',
        date: '19. novembar 2026.',
      },
    ],
  },
  {
    id: 'rev-2',
    orderId: 'PZ-2026-4088',
    equipmentId: 'eq-2',
    equipmentTitle: 'Canon EOS R5 C Cinema kamera + 35mm T1.5 objektiv',
    ownerId: 'owner-2',
    ownerName: 'Jelena Petrović',
    authorName: 'Dušan Milić',
    authorRole: 'Zakupac',
    authorCity: 'Novi Sad',
    authorVerified: true,
    sentiment: 'positive',
    overallRating: 5,
    accuracyRating: 5,
    communicationRating: 5,
    conditionRating: 5,
    justification: 'Profesionalno održavana oprema u fabričkom stanju i pouzdan dogovor.',
    comment:
      'Besprekorno održavana kamera i staklo bez ijedne ogrebotine. Brz i korektan dogovor sa vlasnicom oko preuzimanja i povraćaja.',
    date: '15. novembar 2026.',
    verifiedTransaction: true,
  },
  {
    id: 'rev-3',
    orderId: 'PZ-2026-3995',
    equipmentId: 'eq-3',
    equipmentTitle: 'Aktivni PA zvučnik 1000W + 8-kanalna mikseta za događaje',
    ownerId: 'owner-3',
    ownerName: 'Nemanja Kostić',
    authorName: 'Ivana Pavlović',
    authorRole: 'Zakupac',
    authorCity: 'Beograd',
    authorVerified: true,
    sentiment: 'positive',
    overallRating: 5,
    accuracyRating: 5,
    communicationRating: 5,
    conditionRating: 5,
    justification: 'Izuzetna pomoć pri povezivanju opreme i besprekoran zvuk na događaju.',
    comment:
      'Nemanja nam je na licu mesta objasnio kako da podesimo miksetu za dva mikrofona i laptop. Zvuk je bio čist tokom cele proslave. Svaka preporuka!',
    date: '11. novembar 2026.',
    verifiedTransaction: true,
  },
  {
    id: 'rev-4',
    orderId: 'PZ-2026-3910',
    equipmentId: 'eq-5',
    equipmentTitle: 'Industrijski perač pod pritiskom 180 bar sa crevom 10m',
    ownerId: 'owner-5',
    ownerName: 'Stefan Nikolić',
    authorName: 'Bojan Ilić',
    authorRole: 'Zakupac',
    authorCity: 'Kragujevac',
    authorVerified: true,
    sentiment: 'positive',
    overallRating: 5,
    accuracyRating: 5,
    communicationRating: 4,
    conditionRating: 5,
    justification: 'Uređaj potpuno ispravan, dogovorena cena i brza predaja bez zastoja.',
    comment:
      'Oprali smo 80 kvadrata behatona za jedno popodne. Mašina radi kao sat, sve korektno i bez ikakvih skrivenih troškova.',
    date: '07. novembar 2026.',
    verifiedTransaction: true,
  },
  {
    id: 'rev-5',
    orderId: 'PZ-2026-3842',
    equipmentId: 'eq-4',
    equipmentTitle: 'Ekspedicioni šator za 3 osobe + gorionik, štapovi i lampa',
    ownerId: 'owner-4',
    ownerName: 'Milica Đorđević',
    authorName: 'Tijana Ristić',
    authorRole: 'Zakupac',
    authorCity: 'Niš',
    authorVerified: true,
    sentiment: 'positive',
    overallRating: 5,
    accuracyRating: 5,
    communicationRating: 5,
    conditionRating: 5,
    justification: 'Čista, suva i kompletna kamp oprema spremna za teren.',
    comment:
      'Šator je bio suv, čist i složen po redu. Izdržao je jak vetar i kišu na Staroj planini bez problema. Odličan dogovor sa Milicom.',
    date: '02. novembar 2026.',
    verifiedTransaction: true,
  },
  {
    id: 'rev-6',
    orderId: 'PZ-2026-3711',
    equipmentId: 'eq-5',
    equipmentTitle: 'Industrijski perač pod pritiskom 180 bar sa crevom 10m',
    ownerId: 'owner-5',
    ownerName: 'Stefan Nikolić',
    authorName: 'Goran Vasić',
    authorRole: 'Zakupac',
    authorCity: 'Kragujevac',
    authorVerified: true,
    sentiment: 'negative',
    overallRating: 2,
    accuracyRating: 3,
    communicationRating: 2,
    conditionRating: 3,
    justification: 'Kašnjenje pri primopredaji 90 min i nepotpun komplet (nedostajao nastavak za penu).',
    comment:
      'Perač radi dobro, ali je kasnila predaja za sat i po bez prethodne najave, a nedostajao je nastavak za penu koji je stajao u oglasu. Na kraju smo se dogovorili za umanjenje cene.',
    date: '25. oktobar 2026.',
    verifiedTransaction: true,
    replies: [
      {
        id: 'rep-rev6-owner',
        authorRole: 'oglasivac',
        authorName: 'Stefan Nikolić',
        text: 'Još jednom se izvinjavam za kašnjenje usled zastoja na putu i propust sa nastavkom za penu. Odmah smo korigovali cenu na licu mesta, a od tada pred svaku predaju koristim kontrolnu listu svih delova kako se ovo ne bi ponovilo.',
        date: '26. oktobar 2026.',
      },
      {
        id: 'rep-rev6-user',
        authorRole: 'korisnik',
        authorName: 'Goran Vasić',
        text: 'Potvrđujem da je Stefan korektno umanjio cenu odmah pri predaji i ostao ljubazan tokom dogovora. Ostavljam ovu dopunu kako bi budući korisnici imali potpunu sliku.',
        date: '27. oktobar 2026.',
      },
    ],
  },
  {
    id: 'rev-7',
    orderId: 'PZ-2026-3640',
    equipmentId: 'eq-2',
    equipmentTitle: 'Canon EOS R5 C Cinema kamera + 35mm T1.5 objektiv',
    ownerId: 'owner-2',
    ownerName: 'Jelena Petrović',
    authorName: 'Nikola Stojanović',
    authorRole: 'Zakupac',
    authorCity: 'Novi Sad',
    authorVerified: true,
    sentiment: 'negative',
    overallRating: 2,
    accuracyRating: 3,
    communicationRating: 2,
    conditionRating: 3,
    justification: 'Baterije su bile ispražnjene na preuzimanju i nedostajao je čitač kartica.',
    comment:
      'Kamera i objektiv su vrhunski, ali sve tri baterije su bile ispod 15% napunjenosti pa smo izgubili skoro sat vremena na setu dok nismo napunili opremu. Vlasnica se izvinila, ali nam je to poremetilo raspored snimanja.',
    date: '14. oktobar 2026.',
    verifiedTransaction: true,
    replies: [
      {
        id: 'rep-rev7-owner',
        authorRole: 'oglasivac',
        authorName: 'Jelena Petrović',
        text: 'Potpuno razumem primedbu i izvinjavam se zbog izgubljenog vremena na setu. Oprema se vratila kasno prethodne večeri i napravljen je propust pri punjenju. Uveli smo obaveznu proveru svih baterija na 100% i čitača kartica pre svake primopredaje.',
        date: '15. oktobar 2026.',
      },
    ],
  },
  {
    id: 'rev-8',
    orderId: 'PZ-2026-4215',
    equipmentId: 'sale-1',
    equipmentTitle: 'Brushless aku set: udarni odvijač + kružna testera 165mm u koferu',
    ownerId: 'owner-1',
    ownerName: 'Marko Jovanović',
    authorName: 'Dejan Krstić',
    authorRole: 'Zakupac',
    authorCity: 'Beograd',
    authorVerified: true,
    sentiment: 'positive',
    overallRating: 5,
    accuracyRating: 5,
    communicationRating: 5,
    conditionRating: 5,
    justification: 'Nov alat u fabričkom koferu sa fiskalnim računom, brza i sigurna kupovina.',
    comment:
      'Preuzeo sam komplet lično po dogovoru, proverio sve na licu mesta i alat je bio potpuno nov i neotpakovan kao na slikama.',
    date: '20. novembar 2026.',
    verifiedTransaction: true,
  },
  {
    id: 'rev-9',
    orderId: 'PZ-2026-4190',
    equipmentId: 'srv-1',
    equipmentTitle: 'Licencirani električar: zamena razvodnih tabli, osigurača i pametna rasveta',
    ownerId: 'owner-1',
    ownerName: 'Marko Jovanović',
    authorName: 'Vladimir Savić',
    authorRole: 'Zakupac',
    authorCity: 'Beograd',
    authorVerified: false,
    sentiment: 'positive',
    overallRating: 5,
    accuracyRating: 5,
    communicationRating: 5,
    conditionRating: 5,
    justification: 'Tačan dolazak, čista ugradnja nove table sa automatskim osiguračima i FID sklopkom.',
    comment:
      'Završeno za manje od tri sata, sve uredno obeleženo na tabli i cena tačno po dogovoru pre početka radova.',
    date: '16. novembar 2026.',
    verifiedTransaction: true,
  },
  {
    id: 'rev-10',
    orderId: 'PZ-2026-4152',
    equipmentId: 'sale-3',
    equipmentTitle: 'Električni trekking bicikl 28" sa kaišnim pogonom i Bosch motorom',
    ownerId: 'owner-3',
    ownerName: 'Nemanja Kostić',
    authorName: 'Petar Lukić',
    authorRole: 'Zakupac',
    authorCity: 'Pančevo',
    authorVerified: false,
    sentiment: 'positive',
    overallRating: 5,
    accuracyRating: 5,
    communicationRating: 5,
    conditionRating: 5,
    justification: 'Bicikl u besprekornom stanju, proba na Zemunskom keju i kompletna dokumentacija.',
    comment:
      'Sve je prošlo glatko, bicikl je stvarno garažiran i baterija drži pun kapacitet. Odlična komunikacija sa Nemanjom.',
    date: '12. novembar 2026.',
    verifiedTransaction: true,
  },
];

export const INITIAL_BOOKED_PERIODS: Record<
  string,
  { id: string; startDate: string; endDate: string; label: string }[]
> = {
  'eq-7': [
    {
      id: 'sched-eq7-1',
      startDate: '2026-12-01',
      endDate: '2026-12-04',
      label: 'Zauzet termin (boravak)',
    },
    {
      id: 'sched-eq7-2',
      startDate: '2026-12-18',
      endDate: '2026-12-21',
      label: 'Vikend najam stana',
    },
  ],
  'eq-8': [
    {
      id: 'sched-eq8-1',
      startDate: '2026-11-28',
      endDate: '2026-11-30',
      label: 'Zauzet termin vozila',
    },
    {
      id: 'sched-eq8-2',
      startDate: '2026-12-10',
      endDate: '2026-12-14',
      label: 'Poslovno putovanje (zauzeto)',
    },
  ],
  'eq-9': [
    {
      id: 'sched-eq9-1',
      startDate: '2026-12-05',
      endDate: '2026-12-07',
      label: 'Vikend turnir (zauzeto)',
    },
  ],
  'eq-10': [
    {
      id: 'sched-eq10-1',
      startDate: '2026-12-06',
      endDate: '2026-12-07',
      label: 'Vikend vožnja (zauzeto)',
    },
  ],
  'eq-11': [
    {
      id: 'sched-eq11-1',
      startDate: '2026-11-29',
      endDate: '2026-11-30',
      label: 'Tura po Fruškoj gori',
    },
  ],
  'eq-12': [
    {
      id: 'sched-eq12-1',
      startDate: '2026-12-05',
      endDate: '2026-12-06',
      label: 'Vikend najam na Adi Ciganliji',
    },
  ],
  'eq-1': [
    {
      id: 'sched-eq1-1',
      startDate: '2026-12-04',
      endDate: '2026-12-06',
      label: 'Dogovoren termin najma',
    },
    {
      id: 'sched-eq1-2',
      startDate: '2026-12-14',
      endDate: '2026-12-16',
      label: 'Zakazan najam (građevinski radovi)',
    },
  ],
  'eq-2': [
    {
      id: 'sched-eq2-1',
      startDate: '2026-11-27',
      endDate: '2026-11-29',
      label: 'Dogovoren termin (snimanje)',
    },
    {
      id: 'sched-eq2-2',
      startDate: '2026-12-05',
      endDate: '2026-12-08',
      label: 'Komercijalna produkcija',
    },
    {
      id: 'sched-eq2-3',
      startDate: '2026-12-18',
      endDate: '2026-12-20',
      label: 'Zakazan vikend najam',
    },
  ],
  'eq-3': [
    {
      id: 'sched-eq3-1',
      startDate: '2026-11-28',
      endDate: '2026-11-29',
      label: 'Vikend proslava (zauzeto)',
    },
    {
      id: 'sched-eq3-2',
      startDate: '2026-12-11',
      endDate: '2026-12-13',
      label: 'Korporativni događaj',
    },
    {
      id: 'sched-eq3-3',
      startDate: '2026-12-30',
      endDate: '2027-01-01',
      label: 'Novogodišnji termin',
    },
  ],
  'eq-4': [
    {
      id: 'sched-eq4-1',
      startDate: '2026-12-03',
      endDate: '2026-12-06',
      label: 'Planinarska tura (zauzeto)',
    },
    {
      id: 'sched-eq4-2',
      startDate: '2026-12-19',
      endDate: '2026-12-22',
      label: 'Zimsko kampovanje',
    },
  ],
  'eq-5': [
    {
      id: 'sched-eq5-1',
      startDate: '2026-11-26',
      endDate: '2026-11-27',
      label: 'Dogovoren termin najma',
    },
    {
      id: 'sched-eq5-2',
      startDate: '2026-12-09',
      endDate: '2026-12-10',
      label: 'Pranje dvorišta i prilaza',
    },
    {
      id: 'sched-eq5-3',
      startDate: '2026-12-16',
      endDate: '2026-12-18',
      label: 'Zakazan najam opreme',
    },
  ],
  'eq-6': [
    {
      id: 'sched-eq6-1',
      startDate: '2026-11-29',
      endDate: '2026-12-02',
      label: 'Terenska video produkcija',
    },
    {
      id: 'sched-eq6-2',
      startDate: '2026-12-12',
      endDate: '2026-12-15',
      label: 'Dogovoren termin najma',
    },
  ],
};

export const RENTAL_UNITS: {
  id: RentalUnit;
  label: string;
  shortLabel: string;
  perSuffix: string;
  perPhrase: string;
}[] = [
  { id: 'hour', label: 'Na sat', shortLabel: 'Sat', perSuffix: '/ sat', perPhrase: 'po satu' },
  { id: 'day', label: 'Na dan', shortLabel: 'Dan', perSuffix: '/ dan', perPhrase: 'po danu' },
  {
    id: 'month',
    label: 'Na mesec',
    shortLabel: 'Mesec',
    perSuffix: '/ mesec',
    perPhrase: 'mesečno',
  },
  {
    id: 'year',
    label: 'Na godinu',
    shortLabel: 'Godina',
    perSuffix: '/ god.',
    perPhrase: 'godišnje',
  },
];

export function deriveRatesFromDaily(pricePerDay: number): RentalRates {
  const hour = Math.max(100, Math.round((pricePerDay * 0.25) / 50) * 50);
  const month = Math.round((pricePerDay * 16) / 500) * 500;
  const year = Math.round((month * 9) / 1000) * 1000;
  return {
    hour,
    day: pricePerDay,
    month,
    year,
  };
}

export function getItemRates(item: EquipmentItem): RentalRates {
  if (item.rates) return item.rates;
  return deriveRatesFromDaily(item.pricePerDay);
}

export function getItemDisplayPrice(item: EquipmentItem, rentalUnit: RentalUnit): number {
  const section = item.section ?? 'iznajmljivanje';
  if (section === 'kupovina_prodaja') {
    return item.salePrice ?? item.pricePerDay;
  }
  if (section === 'usluge') {
    return item.serviceRate ?? item.pricePerDay;
  }
  return getItemRates(item)[rentalUnit];
}

export function getUnitSuffix(unit: RentalUnit): string {
  return RENTAL_UNITS.find((u) => u.id === unit)?.perSuffix ?? '/ dan';
}

export function getUnitPhrase(unit: RentalUnit): string {
  return RENTAL_UNITS.find((u) => u.id === unit)?.perPhrase ?? 'po danu';
}

export function formatDuration(quantity: number, unit: RentalUnit): string {
  const mod10 = quantity % 10;
  const mod100 = quantity % 100;

  if (unit === 'hour') {
    if (mod10 === 1 && mod100 !== 11) return `${quantity} sat`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${quantity} sata`;
    return `${quantity} sati`;
  }

  if (unit === 'day') {
    if (mod10 === 1 && mod100 !== 11) return `${quantity} dan`;
    return `${quantity} dana`;
  }

  if (unit === 'month') {
    if (mod10 === 1 && mod100 !== 11) return `${quantity} mesec`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${quantity} meseca`;
    return `${quantity} meseci`;
  }

  if (mod10 === 1 && mod100 !== 11) return `${quantity} godina`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${quantity} godine`;
  return `${quantity} godina`;
}

export function formatRsd(amount: number): string {
  return `${amount.toLocaleString('sr-RS')} RSD`;
}

export function getItemViewsCount(item: EquipmentItem): number {
  return Math.max(0, Math.floor(item.viewsCount ?? 0));
}

export function getItemFavoritesCount(item: EquipmentItem): number {
  return Math.max(0, Math.floor(item.favoritesCount ?? 0));
}

export function formatViewsLabel(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  const formatted = safe.toLocaleString('sr-RS');
  const mod10 = safe % 10;
  const mod100 = safe % 100;
  if (mod10 === 1 && mod100 !== 11) return `${formatted} pregled`;
  return `${formatted} pregleda`;
}

export function formatFavoritesLabel(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  const formatted = safe.toLocaleString('sr-RS');
  const mod10 = safe % 10;
  const mod100 = safe % 100;
  if (mod10 === 1 && mod100 !== 11) return `${formatted} favorit`;
  return `${formatted} favorita`;
}

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-1',
    equipmentId: 'eq-1',
    equipmentTitle: 'Aku elektro-pneumatski čekić SDS-Plus 18V + set burgija',
    equipmentImage: IMAGE_ASSETS.drill,
    priceLabel: '2.200 RSD / dan',
    participantId: 'user-nemanja',
    participantName: 'Nemanja Kostić',
    participantCity: 'Beograd-Zemun',
    participantPhone: '+381 64 811 2309',
    participantVerifiedPhone: true,
    role: 'moj_oglas',
    unreadCount: 1,
    updatedAt: 'Danas, 10:15',
    messages: [
      {
        id: 'm-1',
        sender: 'other',
        text: 'Zdravo, da li je SDS-Plus čekić slobodan sutra od 09:00? Treba mi na 2 dana za renoviranje kupatila na Zemunu.',
        timestamp: 'Danas, 09:58',
      },
      {
        id: 'm-2',
        sender: 'me',
        text: 'Zdravo Nemanja! Jeste slobodan, obe baterije su pune i dolazi ceo set od 7 burgija u koferu.',
        timestamp: 'Danas, 10:06',
      },
      {
        id: 'm-3',
        sender: 'other',
        text: 'Odlično! Da li možemo preuzimanje kod Starog Merkatora sutra u 09:30?',
        timestamp: 'Danas, 10:15',
      },
    ],
  },
  {
    id: 'conv-2',
    equipmentId: 'eq-2',
    equipmentTitle: 'Canon EOS R5 C Cinema kamera + 35mm T1.5 objektiv',
    equipmentImage: IMAGE_ASSETS.camera,
    priceLabel: '8.500 RSD / dan',
    participantId: 'owner-2',
    participantName: 'Jelena Petrović',
    participantCity: 'Novi Sad',
    participantPhone: '+381 63 482 1190',
    participantVerifiedPhone: true,
    role: 'moj_upit',
    unreadCount: 1,
    updatedAt: 'Juče, 19:42',
    messages: [
      {
        id: 'm-4',
        sender: 'me',
        text: 'Zdravo Jelena, zanima me Canon R5 C za vikend snimanje. Da li uz paket ide i V-mount adapter?',
        timestamp: 'Juče, 19:10',
      },
      {
        id: 'm-5',
        sender: 'other',
        text: 'Zdravo! Da, u kompletu idu tri baterije, V-mount adapter i dve CFexpress kartice od 256GB. Slobodna je za vikend.',
        timestamp: 'Juče, 19:42',
      },
    ],
  },
  {
    id: 'conv-3',
    equipmentId: 'sale-1',
    equipmentTitle: 'Makita 18V LXT akumulatorski set (bušilica + brusilica + 2 baterije)',
    equipmentImage: IMAGE_ASSETS.saleTools,
    priceLabel: '38.500 RSD',
    participantId: 'user-milos',
    participantName: 'Miloš Radovanović',
    participantCity: 'Pančevo',
    participantPhone: '+381 65 309 4418',
    participantVerifiedPhone: false,
    role: 'moj_oglas',
    unreadCount: 0,
    updatedAt: '23. nov',
    messages: [
      {
        id: 'm-6',
        sender: 'other',
        text: 'Pozdrav, da li je Makita set još uvek dostupan i da li postoji fiskalni račun?',
        timestamp: '23. nov, 14:20',
      },
      {
        id: 'm-7',
        sender: 'me',
        text: 'Pozdrav Miloše, dostupan je. Imam originalni račun i garanciju koja važi još 14 meseci.',
        timestamp: '23. nov, 14:38',
      },
    ],
  },
];
