import { useRef, useState } from 'react';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  RotateCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  EquipmentCategory,
  EquipmentItem,
  FeaturedPlanId,
  MarketplaceSection,
} from '../types/rental';
import {
  CURRENT_USER_OWNER_ID,
  IMAGE_ASSETS,
  MARKETPLACE_SECTIONS,
  deriveRatesFromDaily,
  getItemRates,
} from '../data/mockMarketplace';
import { SALE_GROUPS } from '../data/saleGroups';
import { RENTAL_GROUPS } from '../data/rentalGroups';
import {
  ALL_SERVICE_CATEGORIES,
  SERVICE_CATEGORY_GROUPS,
  ServiceGroupLabel,
  getServiceParentGroup,
  isServiceGroupLabel,
} from '../data/serviceGroups';
import { getTodayIsoDate } from '../services/availabilityReminders';
import {
  AdvertiserSubscriptionState,
  DEFAULT_ADVERTISER_SUBSCRIPTION,
  DEFAULT_FEATURED_PLANS,
  DEFAULT_LISTING_PRICING_CONFIG,
  ListingPricingConfig,
  ListingTierId,
  computeFeaturedUntilDate,
  getEffectiveQuotaLimit,
  getNextUpgradeTier,
  getTierById,
} from '../services/listingPricing';
import {
  SERBIA_MUNICIPALITY_GROUPS,
  getMunicipalityOptionLabel,
} from '../data/serbiaMunicipalities';

const MAX_IMAGES = 10;

async function compressImageFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Neuspelo čitanje fajla'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/svg+xml') {
    return dataUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDimension = 960;
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const scale = Math.min(maxDimension / width, maxDimension / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      try {
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function rotateImageDataUrl(dataUrl: string): Promise<string> {
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.height;
      canvas.height = img.width;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      try {
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

interface CreateListingModalProps {
  initialSection?: MarketplaceSection;
  initialCategory?: Exclude<EquipmentCategory, 'Sve'>;
  editingItem?: EquipmentItem | null;
  currentListingsCount?: number;
  pricingConfig?: ListingPricingConfig;
  subscription?: AdvertiserSubscriptionState;
  onUpgradeTier?: (tierId: ListingTierId) => void;
  onBuyExtraSlot?: () => void;
  onClose: () => void;
  onCreate: (item: EquipmentItem) => void;
  onSaveEdit?: (item: EquipmentItem) => void;
}

const SECTION_CATEGORIES: Record<MarketplaceSection, Exclude<EquipmentCategory, 'Sve'>[]> = {
  iznajmljivanje: [...RENTAL_GROUPS],
  kupovina_prodaja: [...SALE_GROUPS],
  usluge: [...ALL_SERVICE_CATEGORIES],
};

function getDefaultCategoryImage(
  section: MarketplaceSection,
  category: Exclude<EquipmentCategory, 'Sve'>
): string {
  const exactMap: Partial<Record<Exclude<EquipmentCategory, 'Sve'>, string>> = {
    'Nekretnine | Stan na dan i vikendice': IMAGE_ASSETS.rentApartment,
    'Nekretnine | Stanovi i kuće': IMAGE_ASSETS.rentApartment,
    'Nekretnine | Poslovni prostor i hale': IMAGE_ASSETS.rentApartment,
    'Nekretnine | Garaže i parking mesta': IMAGE_ASSETS.rentApartment,
    'Automobili': IMAGE_ASSETS.rentCar,
    'Kombi i transportna vozila': IMAGE_ASSETS.serviceMoving,
    'Motocikli i skuteri': IMAGE_ASSETS.rentMotorcycle,
    'Bicikli i električni trotineti': IMAGE_ASSETS.saleEbike,
    'SUP daske, kajaci i oprema za vodu': IMAGE_ASSETS.rentSup,
    'Plovni objekti i čamci': IMAGE_ASSETS.rentSup,
    'Konzole, igrice i VR oprema': IMAGE_ASSETS.rentConsole,
    'Alat i građevina': IMAGE_ASSETS.drill,
    'Građevinske mašine i skele': IMAGE_ASSETS.drill,
    'Foto i video': IMAGE_ASSETS.camera,
    'Dronovi i stabilizatori': IMAGE_ASSETS.camera,
    'Ozvučenje i eventi': IMAGE_ASSETS.audio,
    'Kamp, planinarenje i sport': IMAGE_ASSETS.camping,
    'Bašta i održavanje': IMAGE_ASSETS.washer,
    'Čišćenje i pranje pod pritiskom': IMAGE_ASSETS.washer,
    'Alati i oruđa': IMAGE_ASSETS.saleTools,
    'Građevinarstvo': IMAGE_ASSETS.saleTools,
    'Građevinske mašine': IMAGE_ASSETS.saleTools,
    'Industrijska oprema': IMAGE_ASSETS.saleTools,
    'Foto-aparati i kamere': IMAGE_ASSETS.saleCamera,
    'Audio': IMAGE_ASSETS.audio,
    'Audio | Vinili, CD i kasete': IMAGE_ASSETS.audio,
    'Muzički instrumenti': IMAGE_ASSETS.audio,
    'Bicikli': IMAGE_ASSETS.saleEbike,
    'Bicikli | Delovi i oprema': IMAGE_ASSETS.saleEbike,
    'Motocikli': IMAGE_ASSETS.rentMotorcycle,
    'Konzole i igrice': IMAGE_ASSETS.rentConsole,
    'Nekretnine | Izdavanje': IMAGE_ASSETS.rentApartment,
    'Nekretnine | Prodaja': IMAGE_ASSETS.rentApartment,
    'Sport i razonoda': IMAGE_ASSETS.camping,
    'Dvorište i bašta': IMAGE_ASSETS.washer,
    'Fotografske usluge': IMAGE_ASSETS.camera,
    'Iznajmljivanje rasvete, razglasa i ozvučenja': IMAGE_ASSETS.audio,
    'Muzičari | Kompozicije': IMAGE_ASSETS.audio,
    'Transport i selidbe': IMAGE_ASSETS.serviceMoving,
    'Selidbe': IMAGE_ASSETS.serviceMoving,
    'Prevoz robe': IMAGE_ASSETS.serviceMoving,
  };
  if (exactMap[category]) return exactMap[category];

  if (section === 'usluge') {
    const groupKey: ServiceGroupLabel | null = isServiceGroupLabel(category)
      ? category
      : getServiceParentGroup(category);
    if (groupKey === 'Transport i selidbe') return IMAGE_ASSETS.serviceMoving;
    if (groupKey === 'Proslava, organizacija, ketering') return IMAGE_ASSETS.camera;
    if (groupKey === 'Čišćenje i održavanje') return IMAGE_ASSETS.washer;
    if (groupKey === 'Auto servisi i usluge') return IMAGE_ASSETS.rentCar;
    if (groupKey === 'Građevinske usluge') return IMAGE_ASSETS.drill;
    return IMAGE_ASSETS.serviceElectrician;
  }

  if (section === 'kupovina_prodaja') return IMAGE_ASSETS.saleTools;
  return IMAGE_ASSETS.heroRental;
}

export function CreateListingModal({
  initialSection = 'iznajmljivanje',
  initialCategory,
  editingItem = null,
  currentListingsCount = 0,
  pricingConfig = DEFAULT_LISTING_PRICING_CONFIG,
  subscription = DEFAULT_ADVERTISER_SUBSCRIPTION,
  onUpgradeTier,
  onBuyExtraSlot,
  onClose,
  onCreate,
  onSaveEdit,
}: CreateListingModalProps) {
  const isEditing = Boolean(editingItem);
  const activeTier = getTierById(pricingConfig, subscription.activeTierId);
  const effectiveQuotaLimit = getEffectiveQuotaLimit(subscription, pricingConfig);
  const isQuotaReached = !isEditing && currentListingsCount >= effectiveQuotaLimit;
  const nextUpgradeTier = getNextUpgradeTier(effectiveQuotaLimit, pricingConfig);
  const remainingSlots = Math.max(0, effectiveQuotaLimit - currentListingsCount);
  const resolvedInitialSection: MarketplaceSection = editingItem?.section ?? initialSection;
  const initialRates = editingItem ? getItemRates(editingItem) : null;

  const [section, setSection] = useState<MarketplaceSection>(resolvedInitialSection);
  const [title, setTitle] = useState(editingItem?.title ?? '');
  const [category, setCategory] = useState<Exclude<EquipmentCategory, 'Sve'>>(() => {
    if (editingItem && SECTION_CATEGORIES[resolvedInitialSection].includes(editingItem.category)) {
      return editingItem.category;
    }
    if (initialCategory && SECTION_CATEGORIES[resolvedInitialSection].includes(initialCategory)) {
      return initialCategory;
    }
    return SECTION_CATEGORIES[resolvedInitialSection][0];
  });
  const [city, setCity] = useState<string>(editingItem?.city ?? 'Beograd-Novi Beograd');
  const [district, setDistrict] = useState(editingItem?.district ?? '');
  const [pricePerHour, setPricePerHour] = useState(
    initialRates ? String(initialRates.hour) : '650'
  );
  const [pricePerDay, setPricePerDay] = useState(
    initialRates ? String(initialRates.day) : '2500'
  );
  const [pricePerMonth, setPricePerMonth] = useState(
    initialRates ? String(initialRates.month) : '40000'
  );
  const [pricePerYear, setPricePerYear] = useState(
    initialRates ? String(initialRates.year) : '360000'
  );
  const [salePrice, setSalePrice] = useState(
    editingItem?.salePrice
      ? String(editingItem.salePrice)
      : editingItem?.section === 'kupovina_prodaja'
        ? String(editingItem.pricePerDay)
        : '35000'
  );
  const [serviceRate, setServiceRate] = useState(
    editingItem?.serviceRate
      ? String(editingItem.serviceRate)
      : editingItem?.section === 'usluge'
        ? String(editingItem.pricePerDay)
        : '4500'
  );
  const [servicePricingLabel, setServicePricingLabel] = useState(
    editingItem?.servicePricingLabel ?? 'po dolasku'
  );
  const [deposit, setDeposit] = useState(
    editingItem ? String(editingItem.deposit) : '12000'
  );
  const [condition, setCondition] = useState<EquipmentItem['condition']>(
    editingItem?.condition ??
      (resolvedInitialSection === 'usluge' ? 'Verifikovan izvođač' : 'Odlično stanje')
  );
  const [description, setDescription] = useState(editingItem?.description ?? '');
  const [pickupNote, setPickupNote] = useState(
    editingItem?.pickupNote ??
      'Lično preuzimanje po dogovoru sa oglašivačem ili slanje kurirskom službom.'
  );
  const [featuredSelection, setFeaturedSelection] = useState<'none' | FeaturedPlanId>('none');
  const featuredPlans = pricingConfig.featuredPlans?.length
    ? pricingConfig.featuredPlans
    : DEFAULT_FEATURED_PLANS;
  const chosenFeaturedPlan =
    featuredSelection === 'none'
      ? null
      : (featuredPlans.find((plan) => plan.id === featuredSelection) ?? null);
  const [uploadedImages, setUploadedImages] = useState<string[]>(() => {
    if (!editingItem) return [];
    if (editingItem.images && editingItem.images.length > 0) return editingItem.images;
    return editingItem.imageUrl ? [editingItem.imageUrl] : [];
  });
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [imageNote, setImageNote] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSectionChange = (nextSection: MarketplaceSection) => {
    setSection(nextSection);
    setCategory(SECTION_CATEGORIES[nextSection][0]);
    setCondition(nextSection === 'usluge' ? 'Verifikovan izvođač' : 'Odlično stanje');
    setError('');
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const remainingSlots = MAX_IMAGES - uploadedImages.length;
    if (remainingSlots <= 0) {
      setImageNote(`Dostigli ste maksimum od ${MAX_IMAGES} fotografija po oglasu.`);
      return;
    }

    const validImageFiles = Array.from(fileList).filter((file) =>
      file.type.startsWith('image/')
    );

    if (validImageFiles.length === 0) {
      setImageNote('Podržani su samo fajlovi slika (JPG, PNG, WebP).');
      return;
    }

    const filesToProcess = validImageFiles.slice(0, remainingSlots);
    setIsProcessingImages(true);
    setImageNote(
      validImageFiles.length > remainingSlots
        ? `Dodato je prvih ${remainingSlots} slika (maksimum je ${MAX_IMAGES}).`
        : ''
    );

    try {
      const compressed = await Promise.all(filesToProcess.map(compressImageFile));
      setUploadedImages((prev) => [...prev, ...compressed.filter(Boolean)]);
    } catch {
      setImageNote('Došlo je do greške pri učitavanju jedne ili više slika.');
    } finally {
      setIsProcessingImages(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = (index: number) => {
    setUploadedImages((prev) => prev.filter((_, idx) => idx !== index));
    setImageNote('');
  };

  const handleClearAllImages = () => {
    setUploadedImages([]);
    setImageNote('');
  };

  const handleMoveImage = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= uploadedImages.length || fromIndex === toIndex) return;
    setUploadedImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleRotateImage = async (index: number) => {
    const target = uploadedImages[index];
    if (!target) return;
    const rotated = await rotateImageDataUrl(target);
    setUploadedImages((prev) => prev.map((img, idx) => (idx === index ? rotated : img)));
  };

  const handleDailyChange = (value: string) => {
    setPricePerDay(value);
    const num = Number(value);
    if (Number.isFinite(num) && num >= 200) {
      const suggested = deriveRatesFromDaily(num);
      setPricePerHour(String(suggested.hour));
      setPricePerMonth(String(suggested.month));
      setPricePerYear(String(suggested.year));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isQuotaReached) {
      setError(
        `Dostigli ste limit od ${effectiveQuotaLimit} oglasa u paketu „${activeTier.name}”. Nadogradite paket ili dodajte pojedinačni oglas da biste objavili novi oglas.`
      );
      return;
    }
    const numericHour = Number(pricePerHour);
    const numericDay = Number(pricePerDay);
    const numericMonth = Number(pricePerMonth);
    const numericYear = Number(pricePerYear);
    const numericSale = Number(salePrice);
    const numericService = Number(serviceRate);
    const numericDeposit = Number(deposit);

    if (title.trim().length < 5) {
      setError('Unesite jasan naziv oglasa (najmanje 5 karaktera).');
      return;
    }

    if (section === 'iznajmljivanje') {
      if (
        !Number.isFinite(numericHour) ||
        numericHour < 100 ||
        !Number.isFinite(numericDay) ||
        numericDay < 200 ||
        !Number.isFinite(numericMonth) ||
        numericMonth < 1000 ||
        !Number.isFinite(numericYear) ||
        numericYear < 5000
      ) {
        setError('Unesite ispravne cene za sve periode najma (sat, dan, mesec, godina).');
        return;
      }
      if (!Number.isFinite(numericDeposit) || numericDeposit < 0) {
        setError('Unesite ispravan iznos depozita (0 ili više RSD).');
        return;
      }
    } else if (section === 'kupovina_prodaja') {
      if (!Number.isFinite(numericSale) || numericSale < 500) {
        setError('Unesite ispravnu prodajnu cenu (najmanje 500 RSD).');
        return;
      }
    } else {
      if (!Number.isFinite(numericService) || numericService < 500) {
        setError('Unesite ispravnu cenu usluge (najmanje 500 RSD).');
        return;
      }
    }

    if (description.trim().length < 15) {
      setError('Dodajte kratak opis (najmanje 15 karaktera).');
      return;
    }

    const resolvedImages =
      uploadedImages.length > 0 ? uploadedImages : [getDefaultCategoryImage(section, category)];

    const builtItem: EquipmentItem = {
      id:
        editingItem?.id ??
        `${section === 'iznajmljivanje' ? 'eq' : section === 'kupovina_prodaja' ? 'sale' : 'srv'}-${Date.now()}`,
      section,
      title: title.trim(),
      category,
      city,
      district: district.trim() || 'Centar',
      pricePerDay:
        section === 'iznajmljivanje'
          ? numericDay
          : section === 'kupovina_prodaja'
            ? numericSale
            : numericService,
      rates:
        section === 'iznajmljivanje'
          ? {
              hour: numericHour,
              day: numericDay,
              month: numericMonth,
              year: numericYear,
            }
          : undefined,
      salePrice: section === 'kupovina_prodaja' ? numericSale : undefined,
      serviceRate: section === 'usluge' ? numericService : undefined,
      servicePricingLabel: section === 'usluge' ? servicePricingLabel : undefined,
      deposit: section === 'iznajmljivanje' ? numericDeposit : 0,
      condition,
      description: description.trim(),
      imageUrl: resolvedImages[0],
      images: resolvedImages,
      ownerId: editingItem?.ownerId ?? CURRENT_USER_OWNER_ID,
      specs: editingItem?.specs?.length
        ? editingItem.specs
        : [
            { label: 'Kategorija', value: category },
            { label: section === 'usluge' ? 'Status' : 'Stanje', value: condition },
            { label: 'Lokacija', value: `${city}, ${district.trim() || 'Centar'}` },
            { label: 'Dogovor', value: 'Direktan kontakt sa oglašivačem' },
          ],
      pickupNote: pickupNote.trim(),
      minDays: editingItem?.minDays ?? 1,
      createdAt: editingItem?.createdAt ?? getTodayIsoDate(),
      availabilityUpdatedAt: getTodayIsoDate(),
      lastReminderSentAt: undefined,
      available: editingItem?.available ?? true,
      viewsCount: editingItem?.viewsCount ?? 0,
      favoritesCount: editingItem?.favoritesCount ?? 0,
      isFeatured: isEditing
        ? editingItem?.isFeatured
        : Boolean(chosenFeaturedPlan),
      featuredPlanId: isEditing
        ? editingItem?.featuredPlanId
        : chosenFeaturedPlan?.id,
      featuredUntil: isEditing
        ? editingItem?.featuredUntil
        : chosenFeaturedPlan
          ? computeFeaturedUntilDate(chosenFeaturedPlan.durationDays)
          : undefined,
      featuredActivatedAt: isEditing
        ? editingItem?.featuredActivatedAt
        : chosenFeaturedPlan
          ? new Date().toISOString()
          : undefined,
      featuredPricePaidRsd: isEditing
        ? editingItem?.featuredPricePaidRsd
        : chosenFeaturedPlan?.priceRsd,
      priceHistory: editingItem?.priceHistory,
    };

    if (isEditing && onSaveEdit) {
      onSaveEdit(builtItem);
    } else {
      onCreate(builtItem);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111827]/55 dark:bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-listing-title"
    >
      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Sticky modal header */}
        <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between shrink-0">
          <div>
            <h2
              id="create-listing-title"
              className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]"
            >
              {isEditing ? 'Uredi oglas' : 'Postavi novi oglas'}
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              {isEditing
                ? 'Izmenite fotografije, cenu, opis ili lokaciju i sačuvajte promene.'
                : `Izaberite deo sajta, dodajte do ${MAX_IMAGES} fotografija i uslove saradnje.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori"
            className="p-1.5 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable form body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-6 space-y-5 overflow-y-auto flex-1">
            {/* Advertiser listing quota status / upgrade prompt */}
            {!isEditing && (
              <div
                className={`rounded-xl border p-4 space-y-2.5 ${
                  isQuotaReached
                    ? 'bg-[#FFFBEB] dark:bg-[#78350F]/25 border-[#FCD34D] dark:border-[#B45309]'
                    : 'bg-[#F7F8FA] dark:bg-[#161F2E] border-[#E5E7EB] dark:border-[#263244]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                  <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    {isQuotaReached
                      ? `Dostignut limit paketa (${currentListingsCount} / ${effectiveQuotaLimit} oglasa)`
                      : `Kvota oglasa: ${activeTier.name}`}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                    {currentListingsCount} / {effectiveQuotaLimit} iskorišćeno
                  </span>
                </div>

                {isQuotaReached ? (
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
                      Prvih {pricingConfig.freeListingsLimit} oglasa po oglašivaču je besplatno, a
                      za objavu dodatnih oglasa izaberite veći paket ili pojedinačni dodatni oglas
                      (orijentacione cene).
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {nextUpgradeTier && onUpgradeTier && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpgradeTier(nextUpgradeTier.id);
                            setError('');
                          }}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
                        >
                          Aktiviraj {nextUpgradeTier.name} (do {nextUpgradeTier.maxListings} oglasa ·{' '}
                          {nextUpgradeTier.monthlyPriceRsd.toLocaleString('sr-RS')} RSD/mes)
                        </button>
                      )}
                      {onBuyExtraSlot && (
                        <button
                          type="button"
                          onClick={() => {
                            onBuyExtraSlot();
                            setError('');
                          }}
                          className="px-3 py-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#334155] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] rounded-lg transition-colors whitespace-nowrap"
                        >
                          +1 dodatni oglas (
                          {pricingConfig.singleExtraListingPriceRsd.toLocaleString('sr-RS')} RSD)
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                    {activeTier.isFreeTier
                      ? `Objava ovog oglasa je besplatna — preostalo vam je još ${remainingSlots} od ${pricingConfig.freeListingsLimit} besplatnih oglasa.`
                      : `Objava ulazi u vaš aktivni paket „${activeTier.name}” — preostalo još ${remainingSlots} slobodnih mesta.`}
                  </p>
                )}
              </div>
            )}

            {/* 3-section switcher */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                Deo platforme
              </span>
              <div
                role="tablist"
                aria-label="Izbor sekcije oglasa"
                className="grid grid-cols-3 gap-1.5 p-1 bg-[#ECEFF3] dark:bg-[#1E293B] rounded-lg"
              >
                {MARKETPLACE_SECTIONS.map((sec) => {
                  const isActive = section === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSectionChange(sec.id)}
                      className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-white dark:bg-[#111827] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                          : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                      }`}
                    >
                      {sec.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* KupujemProdajem-style Multi-Photo Slot Uploader (up to 10 slots) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label
                    htmlFor="listing-images-input"
                    className="block text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]"
                  >
                    Fotografije oglasa ({uploadedImages.length} / {MAX_IMAGES})
                  </label>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                    Prva slika je naslovna · Prevucite slike da promenite redosled ili ih rotirajte
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {uploadedImages.length > 1 && (
                    <button
                      type="button"
                      onClick={handleClearAllImages}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/30 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Obriši sve
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessingImages || uploadedImages.length >= MAX_IMAGES}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] bg-[#EFF6FF] dark:bg-[#1D4ED8]/25 hover:bg-[#DBEAFE] dark:hover:bg-[#1D4ED8]/35 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    {isProcessingImages ? 'Učitavanje...' : 'Dodaj fotografije'}
                  </button>
                </div>
              </div>

              <input
                ref={fileInputRef}
                id="listing-images-input"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="sr-only"
              />

              {/* 10-slot visual grid (5 columns on desktop, 2-3 on mobile) with drag-and-drop file support */}
              <div
                onDragOver={(e) => {
                  if (draggedIndex === null) {
                    e.preventDefault();
                    setIsDraggingFiles(true);
                  }
                }}
                onDragLeave={() => setIsDraggingFiles(false)}
                onDrop={(e) => {
                  if (draggedIndex === null) {
                    e.preventDefault();
                    setIsDraggingFiles(false);
                    void handleFilesSelected(e.dataTransfer.files);
                  }
                }}
                className={`p-3 rounded-xl border transition-colors ${
                  isDraggingFiles
                    ? 'border-[#1D4ED8] dark:border-[#60A5FA] bg-[#EFF6FF]/60 dark:bg-[#1D4ED8]/20 border-dashed'
                    : 'border-[#E5E7EB] dark:border-[#263244] bg-[#F7F8FA] dark:bg-[#161F2E]'
                }`}
              >
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {Array.from({ length: MAX_IMAGES }).map((_, slotIdx) => {
                    const src = uploadedImages[slotIdx];

                    if (src) {
                      const isDragTarget =
                        dragOverIndex === slotIdx &&
                        draggedIndex !== null &&
                        draggedIndex !== slotIdx;

                      return (
                        <div
                          key={`${slotIdx}-${src.slice(0, 20)}`}
                          draggable
                          onDragStart={() => setDraggedIndex(slotIdx)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (draggedIndex !== null) {
                              setDragOverIndex(slotIdx);
                            }
                          }}
                          onDragEnd={() => {
                            setDraggedIndex(null);
                            setDragOverIndex(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (draggedIndex !== null) {
                              handleMoveImage(draggedIndex, slotIdx);
                              setDraggedIndex(null);
                              setDragOverIndex(null);
                            } else if (e.dataTransfer.files?.length) {
                              setIsDraggingFiles(false);
                              void handleFilesSelected(e.dataTransfer.files);
                            }
                          }}
                          className={`group relative rounded-lg overflow-hidden border bg-white dark:bg-[#111827] cursor-grab active:cursor-grabbing transition-all ${
                            isDragTarget
                              ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/40 scale-[1.02]'
                              : slotIdx === 0
                                ? 'border-[#1D4ED8] dark:border-[#60A5FA] ring-1 ring-[#1D4ED8] dark:ring-[#60A5FA]'
                                : 'border-[#D1D5DB] dark:border-[#334155]'
                          }`}
                        >
                          <div className="aspect-[4/3] w-full bg-[#ECEFF3] dark:bg-[#1E293B] relative">
                            <img
                              src={src}
                              alt={`Fotografija opreme ${slotIdx + 1}`}
                              className="w-full h-full object-cover"
                            />

                            {/* Top-left slot number / Cover indicator */}
                            <div
                              className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-semibold font-mono ${
                                slotIdx === 0
                                  ? 'bg-[#1D4ED8] text-white'
                                  : 'bg-[#111827]/75 text-white'
                              }`}
                            >
                              {slotIdx === 0 ? '1 · Naslovna' : `${slotIdx + 1}`}
                            </div>

                            {/* Top-right remove button */}
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(slotIdx)}
                              aria-label={`Ukloni sliku ${slotIdx + 1}`}
                              className="absolute top-1 right-1 p-1 rounded bg-[#111827]/75 text-white hover:bg-[#B91C1C] transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>

                          {/* KP-style photo toolbar: Left, Right, Rotate, Make Cover */}
                          <div className="px-1 py-1 bg-white dark:bg-[#111827] border-t border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between gap-0.5">
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => handleMoveImage(slotIdx, slotIdx - 1)}
                                disabled={slotIdx === 0}
                                aria-label="Pomeri sliku levo"
                                title="Pomeri levo"
                                className="p-1 text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] disabled:opacity-30 rounded transition-colors"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveImage(slotIdx, slotIdx + 1)}
                                disabled={slotIdx === uploadedImages.length - 1}
                                aria-label="Pomeri sliku desno"
                                title="Pomeri desno"
                                className="p-1 text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] disabled:opacity-30 rounded transition-colors"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => void handleRotateImage(slotIdx)}
                                aria-label="Rotiraj sliku za 90 stepeni"
                                title="Rotiraj 90°"
                                className="p-1 text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] rounded transition-colors"
                              >
                                <RotateCw className="w-3.5 h-3.5" />
                              </button>
                              {slotIdx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleMoveImage(slotIdx, 0)}
                                  aria-label="Postavi kao naslovnu sliku"
                                  title="Postavi kao naslovnu"
                                  className="p-1 text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1D4ED8]/20 rounded transition-colors"
                                >
                                  <Star className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    // Empty numbered slot (clickable to add one or multiple photos)
                    const isFirstEmpty = slotIdx === uploadedImages.length;
                    return (
                      <button
                        key={`empty-${slotIdx}`}
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isProcessingImages}
                        className={`aspect-[4/3] rounded-lg border border-dashed flex flex-col items-center justify-center gap-1 p-2 text-center transition-colors ${
                          isFirstEmpty
                            ? 'border-[#1D4ED8] dark:border-[#60A5FA] bg-white dark:bg-[#111827] text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#EFF6FF]/60 dark:hover:bg-[#1D4ED8]/20'
                            : 'border-[#CBD5E1] dark:border-[#334155] bg-white/70 dark:bg-[#111827]/60 text-[#6B7280] dark:text-[#9CA3AF] hover:border-[#94A3B8] dark:hover:border-[#475569] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                        }`}
                      >
                        <ImagePlus className="w-4 h-4" aria-hidden="true" />
                        <span className="text-[11px] font-medium leading-tight">
                          {slotIdx === 0 ? 'Naslovna' : `Slika ${slotIdx + 1}`}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-2.5 text-center">
                  Možete odabrati više slika odjednom ili ih prevući direktno sa računara. Ako ne
                  dodate slike, koristiće se podrazumevana slika kategorije.
                </p>
              </div>

              {imageNote && (
                <p className="text-xs text-[#B45309] dark:text-[#FBBF24]" role="status">
                  {imageNote}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="listing-title"
                className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
              >
                {section === 'iznajmljivanje'
                  ? 'Naziv oglasa za iznajmljivanje'
                  : section === 'kupovina_prodaja'
                    ? 'Naziv artikla'
                    : 'Naziv usluge'}
              </label>
              <input
                id="listing-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  section === 'iznajmljivanje'
                    ? 'Npr. Dvosoban stan na Vračaru, VW Golf 8, PS5 + 2 džojstika, SUP daska ili aku bušilica'
                    : section === 'kupovina_prodaja'
                      ? 'Npr. Električni bicikl 28", PlayStation 5, Sony kamera ili set alata'
                      : 'Npr. Licencirani električar, kombi prevoz ili dubinsko pranje'
                }
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] border border-[#D1D5DB] dark:border-[#334155] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="listing-category"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Kategorija
                </label>
                <select
                  id="listing-category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as Exclude<EquipmentCategory, 'Sve'>)
                  }
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] dark:border-[#334155] rounded-lg bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                >
                  {section === 'usluge'
                    ? SERVICE_CATEGORY_GROUPS.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                          <option value={group.label}>{group.label} (opšte)</option>
                          {group.subcategories.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </optgroup>
                      ))
                    : SECTION_CATEGORIES[section].map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="listing-condition"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  {section === 'usluge' ? 'Status izvođača' : 'Stanje artikla'}
                </label>
                <select
                  id="listing-condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as EquipmentItem['condition'])}
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] dark:border-[#334155] rounded-lg bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                >
                  {section === 'usluge' ? (
                    <option value="Verifikovan izvođač">Verifikovan izvođač</option>
                  ) : (
                    <>
                      <option value="Novo">Novo</option>
                      <option value="Kao novo">Kao novo</option>
                      <option value="Odlično stanje">Odlično stanje</option>
                      <option value="Korišćeno, potpuno ispravno">
                        Korišćeno, potpuno ispravno
                      </option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="listing-city"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Grad / opština
                </label>
                <select
                  id="listing-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] dark:border-[#334155] rounded-lg bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                >
                  {SERBIA_MUNICIPALITY_GROUPS.map((group) => (
                    <optgroup key={group.letter} label={group.letter}>
                      {group.municipalities.map((municipality) => (
                        <option key={municipality} value={municipality}>
                          {getMunicipalityOptionLabel(municipality)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="listing-district"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Deo grada / naselje
                </label>
                <input
                  id="listing-district"
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Npr. Vračar, Liman 2..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] border border-[#D1D5DB] dark:border-[#334155] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
              </div>
            </div>

            {section === 'iznajmljivanje' && (
              <>
                <div className="space-y-3 pt-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                      Cenovnik najma (RSD)
                    </span>
                    <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                      Izmenom dnevne cene ostali periodi se automatski predlažu
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label
                        htmlFor="listing-price-hour"
                        className="block text-[11px] font-medium text-[#4B5563] dark:text-[#9CA3AF] mb-1"
                      >
                        Na sat
                      </label>
                      <input
                        id="listing-price-hour"
                        type="number"
                        min={100}
                        step={50}
                        value={pricePerHour}
                        onChange={(e) => setPricePerHour(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] rounded-lg font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="listing-price-day"
                        className="block text-[11px] font-medium text-[#4B5563] dark:text-[#9CA3AF] mb-1"
                      >
                        Na dan
                      </label>
                      <input
                        id="listing-price-day"
                        type="number"
                        min={200}
                        step={100}
                        value={pricePerDay}
                        onChange={(e) => handleDailyChange(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] rounded-lg font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="listing-price-month"
                        className="block text-[11px] font-medium text-[#4B5563] dark:text-[#9CA3AF] mb-1"
                      >
                        Na mesec
                      </label>
                      <input
                        id="listing-price-month"
                        type="number"
                        min={1000}
                        step={500}
                        value={pricePerMonth}
                        onChange={(e) => setPricePerMonth(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] rounded-lg font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="listing-price-year"
                        className="block text-[11px] font-medium text-[#4B5563] dark:text-[#9CA3AF] mb-1"
                      >
                        Na godinu
                      </label>
                      <input
                        id="listing-price-year"
                        type="number"
                        min={5000}
                        step={1000}
                        value={pricePerYear}
                        onChange={(e) => setPricePerYear(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] rounded-lg font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="listing-deposit"
                    className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                  >
                    Povratni depozit (RSD)
                  </label>
                  <input
                    id="listing-deposit"
                    type="number"
                    min={0}
                    step={500}
                    value={deposit}
                    onChange={(e) => setDeposit(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] rounded-lg font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                  />
                </div>
              </>
            )}

            {section === 'kupovina_prodaja' && (
              <div>
                <label
                  htmlFor="listing-sale-price"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Prodajna cena (RSD)
                </label>
                <input
                  id="listing-sale-price"
                  type="number"
                  min={500}
                  step={500}
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] rounded-lg font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
              </div>
            )}

            {section === 'usluge' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="listing-service-rate"
                    className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                  >
                    Cena usluge (RSD)
                  </label>
                  <input
                    id="listing-service-rate"
                    type="number"
                    min={500}
                    step={500}
                    value={serviceRate}
                    onChange={(e) => setServiceRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] rounded-lg font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="listing-service-unit"
                    className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                  >
                    Obračun cene
                  </label>
                  <select
                    id="listing-service-unit"
                    value={servicePricingLabel}
                    onChange={(e) => setServicePricingLabel(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D1D5DB] dark:border-[#334155] rounded-lg bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                  >
                    <option value="po dolasku">po dolasku</option>
                    <option value="po satu">po satu</option>
                    <option value="po projektu">po projektu</option>
                    <option value="po turi">po turi</option>
                    <option value="po m²">po m²</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="listing-desc"
                className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
              >
                {section === 'iznajmljivanje'
                  ? 'Opis oglasa, sadržaj paketa i uslovi najma'
                  : 'Opis i važne napomene'}
              </label>
              <textarea
                id="listing-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  section === 'iznajmljivanje'
                    ? 'Navedite glavne karakteristike (npr. kvadratura, parking, kasko, broj džojstika, dodatna oprema) i važne napomene za korišćenje...'
                    : 'Navedite model, stanje, dodatke koji dolaze uz oglas i važne napomene...'
                }
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] border border-[#D1D5DB] dark:border-[#334155] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
              />
            </div>

            <div>
              <label
                htmlFor="listing-pickup"
                className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
              >
                Uslovi primopredaje
              </label>
              <input
                id="listing-pickup"
                type="text"
                value={pickupNote}
                onChange={(e) => setPickupNote(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
              />
            </div>

            {!isEditing && (
              <div className="rounded-xl border border-[#E5E7EB] dark:border-[#263244] bg-[#F7F8FA] dark:bg-[#161F2E] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111827] dark:text-[#F9FAFB]">
                      <Award className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
                      Isticanje na naslovnoj strani (opciono · plaćeno)
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                      Prikažite ovaj oglas odmah u sekciji „Istaknuti oglasi” na naslovnoj strani.
                    </p>
                  </div>
                  {chosenFeaturedPlan && (
                    <span className="text-xs font-mono tabular-nums font-bold text-[#B45309] dark:text-[#FBBF24]">
                      +{chosenFeaturedPlan.priceRsd.toLocaleString('sr-RS')} RSD
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setFeaturedSelection('none')}
                    className={`text-left p-2.5 rounded-lg border transition-colors ${
                      featuredSelection === 'none'
                        ? 'bg-white dark:bg-[#111827] border-[#1D4ED8] dark:border-[#60A5FA]'
                        : 'bg-white/70 dark:bg-[#0B0F17]/60 border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      <span>Standardni</span>
                      {featuredSelection === 'none' && (
                        <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                      0 RSD
                    </div>
                  </button>

                  {featuredPlans.map((plan) => {
                    const active = featuredSelection === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setFeaturedSelection(plan.id)}
                        className={`text-left p-2.5 rounded-lg border transition-colors ${
                          active
                            ? 'bg-[#FFFBEB] dark:bg-[#78350F]/30 border-[#D97706] dark:border-[#F59E0B]'
                            : 'bg-white/70 dark:bg-[#0B0F17]/60 border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                          <span>{plan.durationDays} dana</span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
                          )}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums font-semibold text-[#B45309] dark:text-[#FBBF24] mt-0.5">
                          {plan.priceRsd.toLocaleString('sr-RS')} RSD
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171]" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* Sticky modal footer */}
          <div className="px-6 py-4 border-t border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]"
            >
              Odustani
            </button>
            <button
              type="submit"
              disabled={isQuotaReached}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] disabled:opacity-45 disabled:pointer-events-none rounded-lg transition-colors whitespace-nowrap"
            >
              {isEditing
                ? 'Sačuvaj izmene'
                : chosenFeaturedPlan
                  ? `Objavi i istakni (${chosenFeaturedPlan.priceRsd.toLocaleString('sr-RS')} RSD)`
                  : 'Objavi oglas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
