export interface MunicipalityGroup {
  letter: string;
  municipalities: readonly string[];
}

export const ALL_CITIES_OPTION = 'Svi gradovi' as const;

export const SERBIA_MUNICIPALITY_GROUPS: readonly MunicipalityGroup[] = [
  {
    letter: 'A',
    municipalities: [
      'Ada',
      'Aleksandrovac',
      'Aleksinac',
      'Alibunar',
      'Apatin',
      'Aranđelovac',
      'Arilje',
    ],
  },
  {
    letter: 'B',
    municipalities: [
      'Babušnica',
      'Bajina Bašta',
      'Batočina',
      'Bač',
      'Bačka Palanka',
      'Bačka Topola',
      'Bački Petrovac',
      'Bela Palanka',
      'Bela Crkva',
      'Beograd',
      'Beograd-Barajevo',
      'Beograd-Voždovac',
      'Beograd-Vračar',
      'Beograd-Grocka',
      'Beograd-Zvezdara',
      'Beograd-Zemun',
      'Beograd-Lazarevac',
      'Beograd-Mladenovac',
      'Beograd-Novi Beograd',
      'Beograd-Obrenovac',
      'Beograd-Palilula',
      'Beograd-Rakovica',
      'Beograd-Savski venac',
      'Beograd-Sopot',
      'Beograd-Stari grad',
      'Beograd-Surčin',
      'Beograd-Čukarica',
      'Beočin',
      'Bečej',
      'Blace',
      'Bogatić',
      'Bojnik',
      'Boljevac',
      'Bor',
      'Bosilegrad',
      'Brus',
      'Bujanovac',
    ],
  },
  {
    letter: 'V',
    municipalities: [
      'Valjevo',
      'Varvarin',
      'Velika Plana',
      'Veliko Gradište',
      'Vitina',
      'Vladimirci',
      'Vladičin Han',
      'Vlasotince',
      'Vranje-Vranje',
      'Vranje-Vranjska Banja',
      'Vrbas',
      'Vrnjačka Banja',
      'Vršac',
      'Vučitrn',
    ],
  },
  {
    letter: 'G',
    municipalities: [
      'Gadžin Han',
      'Glogovac',
      'Gnjilane',
      'Golubac',
      'Gora',
      'Gornji Milanovac',
    ],
  },
  {
    letter: 'D',
    municipalities: ['Despotovac', 'Dečani', 'Dimitrovgrad', 'Doljevac'],
  },
  {
    letter: 'Đ',
    municipalities: ['Đakovica'],
  },
  {
    letter: 'Ž',
    municipalities: ['Žabalj', 'Žabari', 'Žagubica', 'Žitište', 'Žitorađa'],
  },
  {
    letter: 'Z',
    municipalities: ['Zaječar', 'Zvečan', 'Zrenjanin', 'Zubin Potok'],
  },
  {
    letter: 'I',
    municipalities: ['Ivanjica', 'Inđija', 'Irig', 'Istok'],
  },
  {
    letter: 'J',
    municipalities: ['Jagodina'],
  },
  {
    letter: 'K',
    municipalities: [
      'Kanjiža',
      'Kačanik',
      'Kikinda',
      'Kladovo',
      'Klina',
      'Knić',
      'Knjaževac',
      'Kovačica',
      'Kovin',
      'Kosjerić',
      'Kosovo Polje',
      'Kosovska Kamenica',
      'Kosovska Mitrovica',
      'Koceljeva',
      'Kragujevac',
      'Kraljevo',
      'Krupanj',
      'Kruševac',
      'Kula',
      'Kuršumlija',
      'Kučevo',
    ],
  },
  {
    letter: 'L',
    municipalities: [
      'Lajkovac',
      'Lapovo',
      'Lebane',
      'Leposavić',
      'Leskovac',
      'Lipljan',
      'Loznica',
      'Lučani',
    ],
  },
  {
    letter: 'Lj',
    municipalities: ['Ljig', 'Ljubovija'],
  },
  {
    letter: 'M',
    municipalities: [
      'Majdanpek',
      'Mali Zvornik',
      'Mali Iđoš',
      'Malo Crniće',
      'Medveđa',
      'Merošina',
      'Mionica',
    ],
  },
  {
    letter: 'N',
    municipalities: [
      'Negotin',
      'Niš',
      'Niš-Medijana',
      'Niš-Niška Banja',
      'Niš-Palilula',
      'Niš-Pantelej',
      'Niš-Crveni krst',
      'Nova Varoš',
      'Nova Crnja',
      'Novi Bečej',
      'Novi Kneževac',
      'Novi Pazar',
      'Novi Sad',
      'Novi Sad-Novi Sad',
      'Novi Sad-Petrovaradin',
      'Novo Brdo',
    ],
  },
  {
    letter: 'O',
    municipalities: ['Obilić', 'Odžaci', 'Opovo', 'Orahovac', 'Osečina'],
  },
  {
    letter: 'P',
    municipalities: [
      'Pančevo',
      'Paraćin',
      'Petrovac na Mlavi',
      'Peć',
      'Pećinci',
      'Pirot',
      'Plandište',
      'Podujevo',
      'Požarevac-Kostolac',
      'Požarevac-Požarevac',
      'Požega',
      'Preševo',
      'Priboj',
      'Prizren',
      'Prijepolje',
      'Priština',
      'Prokuplje',
    ],
  },
  {
    letter: 'R',
    municipalities: ['Ražanj', 'Rača', 'Raška', 'Rekovac', 'Ruma'],
  },
  {
    letter: 'S',
    municipalities: [
      'Svilajnac',
      'Svrljig',
      'Senta',
      'Sečanj',
      'Sjenica',
      'Smederevo',
      'Smederevska Palanka',
      'Sokobanja',
      'Sombor',
      'Srbica',
      'Srbobran',
      'Sremska Mitrovica',
      'Sremski Karlovci',
      'Stara Pazova',
      'Subotica',
      'Suva Reka',
      'Surdulica',
    ],
  },
  {
    letter: 'T',
    municipalities: ['Temerin', 'Titel', 'Topola', 'Trgovište', 'Trstenik', 'Tutin'],
  },
  {
    letter: 'Ć',
    municipalities: ['Ćićevac', 'Ćuprija'],
  },
  {
    letter: 'U',
    municipalities: ['Ub', 'Užice-Sevojno', 'Užice-Užice', 'Uroševac'],
  },
  {
    letter: 'C',
    municipalities: ['Crna Trava'],
  },
  {
    letter: 'Č',
    municipalities: ['Čajetina', 'Čačak', 'Čoka'],
  },
  {
    letter: 'Š',
    municipalities: ['Šabac', 'Šid', 'Štimlje', 'Štrpce'],
  },
] as const;

export const ALL_SERBIA_MUNICIPALITIES: readonly string[] = SERBIA_MUNICIPALITY_GROUPS.flatMap(
  (group) => group.municipalities
);

export const WHOLE_CITY_PARENTS = new Set<string>(['Beograd', 'Niš', 'Novi Sad']);

export function getMunicipalityOptionLabel(municipality: string): string {
  if (WHOLE_CITY_PARENTS.has(municipality)) {
    return `${municipality} (ceo grad)`;
  }
  return municipality;
}

/**
 * Matches an equipment item against a selected city or municipality.
 * Handles both exact municipality values (e.g. "Beograd-Vračar") and legacy
 * stored city+district pairs (e.g. city: "Beograd", district: "Vračar" / "Dorćol").
 */
export function matchesMunicipality(
  item: { city: string; district?: string },
  selectedCity: string
): boolean {
  if (!selectedCity || selectedCity === ALL_CITIES_OPTION) return true;
  if (item.city === selectedCity) return true;

  const districtLower = (item.district ?? '').toLowerCase();

  // If the filter is a compound municipality like "Beograd-Novi Beograd" or "Novi Sad-Novi Sad"
  const dashIndex = selectedCity.indexOf('-');
  if (dashIndex !== -1) {
    const baseCity = selectedCity.slice(0, dashIndex);
    const subArea = selectedCity.slice(dashIndex + 1);
    const subAreaLower = subArea.toLowerCase();

    if (item.city === baseCity) {
      if (subAreaLower === baseCity.toLowerCase()) {
        // e.g. "Novi Sad-Novi Sad" matches legacy city "Novi Sad" unless district names Petrovaradin
        return !districtLower.includes('petrovaradin');
      }
      if (districtLower.includes(subAreaLower)) return true;
      // Known neighborhood mapping for legacy Belgrade seed data
      if (selectedCity === 'Beograd-Stari grad' && districtLower.includes('dorćol')) {
        return true;
      }
    }
  }

  // If the stored item has a compound municipality and filter is a base city (e.g. from legacy recent search)
  if (item.city.startsWith(`${selectedCity}-`)) {
    return true;
  }

  return false;
}
