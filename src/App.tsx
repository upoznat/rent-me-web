import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  KeyRound,
  Search,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  AppView,
  City,
  Conversation,
  EquipmentCategory,
  EquipmentItem,
  MarketplaceSection,
  OwnerProfile,
  PaymentMethod,
  RentalUnit,
  Review,
} from './types/rental';
import {
  CURRENT_USER_OWNER_ID,
  IMAGE_ASSETS,
  INITIAL_CONVERSATIONS,
  INITIAL_EQUIPMENT,
  INITIAL_OWNERS,
  INITIAL_REVIEWS,
  MARKETPLACE_SECTIONS,
  RENTAL_UNITS,
  getItemDisplayPrice,
  getItemFavoritesCount,
  getItemViewsCount,
  getSectionConfig,
} from './data/mockMarketplace';
import {
  ALL_CITIES_OPTION,
  SERBIA_MUNICIPALITY_GROUPS,
  getMunicipalityOptionLabel,
  matchesMunicipality,
} from './data/serbiaMunicipalities';
import { LEGACY_SALE_CATEGORY_MAP, SALE_GROUPS } from './data/saleGroups';
import { LEGACY_RENTAL_CATEGORY_MAP, RENTAL_GROUPS } from './data/rentalGroups';
import {
  LEGACY_SERVICE_CATEGORY_MAP,
  LEGACY_SERVICE_CATEGORY_NAMES,
  matchesServiceCategory,
} from './data/serviceGroups';
import { Header } from './components/Header';
import { EquipmentCard } from './components/EquipmentCard';
import { EquipmentDetail } from './components/EquipmentDetail';
import { ContactAdvertiserModal, ContactContext } from './components/ContactAdvertiserModal';
import { OwnerListingsView } from './components/OwnerListingsView';
import { TrustProposalView } from './components/TrustProposalView';
import { ReviewsView } from './components/ReviewsView';
import { ReviewReplyDraft } from './components/ReviewRepliesSection';
import { CreateListingModal } from './components/CreateListingModal';
import { FavoritesView } from './components/FavoritesView';
import { MessagesView } from './components/MessagesView';
import { MyListingsView } from './components/MyListingsView';
import { AdvertiserProfileModal } from './components/AdvertiserProfileModal';
import { ComparisonTray } from './components/ComparisonTray';
import { ComparisonModal } from './components/ComparisonModal';
import { PriceRangeSlider } from './components/PriceRangeSlider';
import { DistanceRadiusFilter } from './components/DistanceRadiusFilter';
import { SaleGroupsSidebar } from './components/SaleGroupsSidebar';
import { ServiceCategoryDropdown } from './components/ServiceCategoryDropdown';
import { EmailNotificationToast } from './components/EmailNotificationToast';
import { PriceAlertModal } from './components/PriceAlertModal';
import { SafeImage } from './components/SafeImage';
import {
  DEFAULT_EMAIL_RECIPIENT,
  EmailNotification,
} from './services/emailNotifications';
import {
  PriceAlertSubscription,
  buildPriceAlertEmailNotification,
  getPriceAlertUnitLabel,
  loadPriceAlerts,
  savePriceAlerts,
} from './services/priceAlerts';
import { getListingBasePrice } from './services/categoryPriceTrends';
import {
  GeoCoords,
  GeolocationStatus,
  calculateDistanceKm,
  requestCurrentUserPosition,
  resolveItemCoordinates,
} from './services/geolocation';
import {
  DEFAULT_PROFILE_LAYOUT,
  ProfileLayoutConfig,
  loadProfileLayout,
  saveProfileLayout,
} from './services/profileLayout';
import {
  AvailabilityReminderLogEntry,
  AvailabilityReminderSettings,
  analyzeOwnerListingsFreshness,
  buildAvailabilityReminderEmail,
  getTodayIsoDate,
  isValidEmailAddress,
  loadReminderLogs,
  loadReminderSettings,
  saveReminderLogs,
  saveReminderSettings,
} from './services/availabilityReminders';
import {
  AdvertiserSubscriptionState,
  DEFAULT_FEATURED_PLANS,
  FeaturedPromoPlan,
  ListingPricingConfig,
  ListingTierId,
  computeFeaturedUntilDate,
  fetchPricingConfig,
  formatFeaturedDate,
  getTierById,
  isListingCurrentlyFeatured,
  loadAdvertiserSubscription,
  loadCachedPricingConfig,
  saveAdvertiserSubscription,
} from './services/listingPricing';
import { AdminPricingModal } from './components/AdminPricingModal';
import { FeaturedListingsSection } from './components/FeaturedListingsSection';
import { PromoteListingModal } from './components/PromoteListingModal';
import { ReportListingModal } from './components/ReportListingModal';
import {
  SubmitListingReportResponse,
  fetchHiddenListingIds,
} from './services/listingReports';

const STORAGE_KEYS = {
  equipment: 'pozajmi_equipment_v1',
  owners: 'pozajmi_owners_v1',
  reviews: 'pozajmi_reviews_v1',
  favorites: 'pozajmi_favorites_v1',
  recentSearches: 'rentirajme_recent_searches_v1',
  theme: 'rentirajme_theme_v1',
  conversations: 'rentirajme_conversations_v1',
  compare: 'rentirajme_compare_v1',
} as const;

const MAX_COMPARE_ITEMS = 4;

type ThemeMode = 'light' | 'dark';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

interface RecentSearch {
  query: string;
  city: City;
}

const MAX_RECENT_SEARCHES = 6;

const SECTION_ICONS: Record<MarketplaceSection, typeof KeyRound> = {
  iznajmljivanje: KeyRound,
  kupovina_prodaja: ShoppingBag,
  usluge: Briefcase,
};

type SortOption =
  | 'newest'
  | 'views_desc'
  | 'favorites_desc'
  | 'price_asc'
  | 'price_desc'
  | 'rating_desc'
  | 'distance_asc';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const HOME_HERO_CONFIG = {
  eyebrow: 'Rentirajme.rs · Iznajmljivanje, kupovina-prodaja i usluge širom Srbije',
  heroTitle: 'Sve za iznajmljivanje, kupovinu i usluge na jednom mestu',
  heroSubtitle:
    'Izaberite jednu od tri glavne sekcije iznad za pregled kompletnog kataloga ili pretražite sve oglase odjednom. Na naslovnoj strani izdvojeni su aktivni istaknuti oglasi.',
  searchPlaceholder: 'Pretražite opremu za najam, prodaju ili usluge...',
  heroImage: IMAGE_ASSETS.heroRental,
  heroImageAlt: 'Nekretnine, vozila, oprema i usluge na platformi Rentirajme.rs',
  metrics: [
    { title: '3 glavne sekcije', subtitle: 'Iznajmljivanje, kupovina-prodaja i usluge' },
    { title: '0% provizije', subtitle: 'Direktan dogovor bez posredovanja za robu' },
    { title: 'Direktan kontakt', subtitle: 'Poruka ili poziv oglašivaču bez posrednika' },
    { title: 'Istaknuti oglasi', subtitle: 'Ekskluzivan prikaz samo na naslovnoj strani' },
  ],
};

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('catalog');
  const [activeSection, setActiveSection] = useState<MarketplaceSection | null>(null);
  const [equipment, setEquipment] = useState<EquipmentItem[]>(() => {
    const stored = loadStored(STORAGE_KEYS.equipment, INITIAL_EQUIPMENT);
    const seedById = new Map(INITIAL_EQUIPMENT.map((item) => [item.id, item]));
    const storedIds = new Set(stored.map((item) => item.id));
    const normalized = stored.map((item) => {
      const seed = seedById.get(item.id);
      const section = item.section ?? seed?.section ?? 'iznajmljivanje';
      const migratedCategory =
        section === 'kupovina_prodaja' && LEGACY_SALE_CATEGORY_MAP[item.category]
          ? LEGACY_SALE_CATEGORY_MAP[item.category]
          : section === 'iznajmljivanje' && LEGACY_RENTAL_CATEGORY_MAP[item.category]
            ? LEGACY_RENTAL_CATEGORY_MAP[item.category]
            : section === 'usluge' && seed && LEGACY_SERVICE_CATEGORY_NAMES.has(item.category)
              ? seed.category
              : section === 'usluge' && LEGACY_SERVICE_CATEGORY_MAP[item.category]
                ? LEGACY_SERVICE_CATEGORY_MAP[item.category]
                : item.category;
      return {
        ...item,
        section,
        category: migratedCategory,
        availabilityUpdatedAt: item.availabilityUpdatedAt ?? seed?.availabilityUpdatedAt ?? item.createdAt,
        viewsCount:
          typeof item.viewsCount === 'number' ? item.viewsCount : (seed?.viewsCount ?? 0),
        favoritesCount:
          typeof item.favoritesCount === 'number'
            ? item.favoritesCount
            : (seed?.favoritesCount ?? 0),
        isFeatured:
          typeof item.isFeatured === 'boolean' ? item.isFeatured : seed?.isFeatured,
        featuredPlanId: item.featuredPlanId ?? seed?.featuredPlanId,
        featuredUntil: item.featuredUntil ?? seed?.featuredUntil,
        featuredActivatedAt: item.featuredActivatedAt ?? seed?.featuredActivatedAt,
        featuredPricePaidRsd:
          typeof item.featuredPricePaidRsd === 'number'
            ? item.featuredPricePaidRsd
            : seed?.featuredPricePaidRsd,
        priceHistory: item.priceHistory ?? seed?.priceHistory,
      };
    });
    const missingSeeds = INITIAL_EQUIPMENT.filter((seed) => !storedIds.has(seed.id));
    return [...missingSeeds, ...normalized];
  });
  const [owners, setOwners] = useState<OwnerProfile[]>(() => {
    const stored = loadStored(STORAGE_KEYS.owners, INITIAL_OWNERS);
    const seedById = new Map(INITIAL_OWNERS.map((o) => [o.id, o]));
    return stored.map((owner) => {
      const seed = seedById.get(owner.id);
      return {
        ...owner,
        phone: owner.phone ?? seed?.phone,
        email: owner.email ?? seed?.email,
        avatarUrl: owner.avatarUrl ?? seed?.avatarUrl,
        bio: owner.bio ?? seed?.bio,
        disputesCount: owner.disputesCount ?? seed?.disputesCount ?? owner.negativeRatings,
      };
    });
  });
  const [reviews, setReviews] = useState<Review[]>(() => {
    const stored = loadStored(STORAGE_KEYS.reviews, INITIAL_REVIEWS);
    const seedById = new Map(INITIAL_REVIEWS.map((r) => [r.id, r]));
    const storedIds = new Set(stored.map((r) => r.id));
    const hydrated = stored.map((review) => {
      const seed = seedById.get(review.id);
      return {
        ...review,
        authorCity: review.authorCity ?? seed?.authorCity,
        authorVerified: review.authorVerified ?? seed?.authorVerified ?? true,
        justification:
          review.justification ||
          seed?.justification ||
          'Verifikovana ocena na osnovu realizovanog najma.',
        replies: review.replies ?? seed?.replies,
      };
    });
    const missingSeeds = INITIAL_REVIEWS.filter((seed) => !storedIds.has(seed.id));
    return [...hydrated, ...missingSeeds];
  });
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadStored(STORAGE_KEYS.favorites, [])
  );
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    loadStored(STORAGE_KEYS.compare, [])
  );
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>(() =>
    loadStored(STORAGE_KEYS.recentSearches, [])
  );
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadStored(STORAGE_KEYS.conversations, INITIAL_CONVERSATIONS)
  );
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  // Catalog filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [hasSubmittedSearch, setHasSubmittedSearch] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<EquipmentCategory>('Sve');
  const [selectedCity, setSelectedCity] = useState<City>('Svi gradovi');
  const [selectedRentalUnit, setSelectedRentalUnit] = useState<RentalUnit>('day');
  const [priceRange, setPriceRange] = useState<[number, number] | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [geoStatus, setGeoStatus] = useState<GeolocationStatus>('idle');
  const [userCoords, setUserCoords] = useState<GeoCoords | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(25);

  // Active modals & detail view (supports shared ?oglas=<id> deep-link)
  const [selectedItemId, setSelectedItemId] = useState<string | null>(() => {
    try {
      const paramId = new URLSearchParams(window.location.search).get('oglas');
      if (paramId && equipment.some((it) => it.id === paramId)) {
        return paramId;
      }
    } catch {
      // Ignore URL parsing errors
    }
    return null;
  });
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [reviewsOwnerFilter, setReviewsOwnerFilter] = useState<string>('all');
  const [reviewsSentimentFilter, setReviewsSentimentFilter] = useState<
    'all' | 'positive' | 'negative'
  >('all');
  const [contactContext, setContactContext] = useState<ContactContext | null>(null);
  const [createListingOpen, setCreateListingOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EquipmentItem | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileLayout, setProfileLayout] = useState<ProfileLayoutConfig>(() =>
    loadProfileLayout()
  );
  const [reminderSettings, setReminderSettings] = useState<AvailabilityReminderSettings>(() => {
    const initialOwner = INITIAL_OWNERS.find((o) => o.id === CURRENT_USER_OWNER_ID);
    return loadReminderSettings(initialOwner?.email);
  });
  const [reminderLogs, setReminderLogs] = useState<AvailabilityReminderLogEntry[]>(() =>
    loadReminderLogs()
  );
  const [pricingConfig, setPricingConfig] = useState<ListingPricingConfig>(() =>
    loadCachedPricingConfig()
  );
  const [advertiserSubscription, setAdvertiserSubscription] =
    useState<AdvertiserSubscriptionState>(() => loadAdvertiserSubscription());
  // Admin Bearer token is kept strictly in React memory (never persisted to localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminPricingModalOpen, setAdminPricingModalOpen] = useState(false);
  const [adminModalInitialTab, setAdminModalInitialTab] = useState<'reports' | 'pricing'>('reports');
  const [hiddenListingIds, setHiddenListingIds] = useState<string[]>([]);
  const [reportedListingIds, setReportedListingIds] = useState<string[]>([]);
  const [reportModalItem, setReportModalItem] = useState<EquipmentItem | null>(null);
  const [promoteModalOpen, setPromoteModalOpen] = useState(false);
  const [promoteInitialListingId, setPromoteInitialListingId] = useState<string | null>(null);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlertSubscription[]>(() =>
    loadPriceAlerts()
  );
  const [priceAlertModalItem, setPriceAlertModalItem] = useState<EquipmentItem | null>(null);
  const [externalPreviewEmail, setExternalPreviewEmail] = useState<EmailNotification | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [emailNotifications, setEmailNotifications] = useState<EmailNotification[]>([]);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    let active = true;
    fetchPricingConfig()
      .then((serverPricing) => {
        if (active) setPricingConfig(serverPricing);
      })
      .catch(() => {
        // Keep cached/default indicative pricing if server is temporarily unavailable
      });
    fetchHiddenListingIds()
      .then((hiddenIds) => {
        if (active) setHiddenListingIds(hiddenIds);
      })
      .catch(() => {
        // Ignore transient moderation status fetch errors
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (selectedItemId) {
        if (url.searchParams.get('oglas') !== selectedItemId) {
          url.searchParams.set('oglas', selectedItemId);
          window.history.replaceState(null, '', url.toString());
        }
      } else if (url.searchParams.has('oglas')) {
        url.searchParams.delete('oglas');
        window.history.replaceState(null, '', url.toString());
      }
    } catch {
      // Ignore history API restrictions in embedded preview contexts
    }
  }, [selectedItemId]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = (event: MediaQueryListEvent) => {
      try {
        const saved = localStorage.getItem(STORAGE_KEYS.theme);
        if (saved === 'light' || saved === 'dark') return;
      } catch {
        // Ignore storage errors
      }
      setTheme(event.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', handleSystemChange);
    return () => media.removeEventListener('change', handleSystemChange);
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(STORAGE_KEYS.theme, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.equipment, JSON.stringify(equipment));
      localStorage.setItem(STORAGE_KEYS.owners, JSON.stringify(owners));
      localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(reviews));
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
      localStorage.setItem(STORAGE_KEYS.compare, JSON.stringify(compareIds));
      localStorage.setItem(STORAGE_KEYS.recentSearches, JSON.stringify(recentSearches));
      localStorage.setItem(STORAGE_KEYS.conversations, JSON.stringify(conversations));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [equipment, owners, reviews, favoriteIds, compareIds, recentSearches, conversations]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 4000);
  };

  const dismissEmailNotification = (id: string) => {
    setEmailNotifications((prev) => prev.filter((item) => item.id !== id));
  };

  const pushEmailNotificationToast = useCallback((email: EmailNotification, durationMs = 7000) => {
    setEmailNotifications((prev) => [email, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setEmailNotifications((prev) => prev.filter((item) => item.id !== email.id));
    }, durationMs);
  }, []);

  const ownerMap = useMemo(() => {
    const map = new Map<string, OwnerProfile>();
    for (const owner of owners) {
      map.set(owner.id, owner);
    }
    return map;
  }, [owners]);

  const activeSectionConfig = useMemo(
    () => (activeSection ? getSectionConfig(activeSection) : null),
    [activeSection]
  );

  const heroConfig = activeSectionConfig ?? HOME_HERO_CONFIG;

  const hiddenListingIdSet = useMemo(() => new Set(hiddenListingIds), [hiddenListingIds]);
  const reportedListingIdSet = useMemo(() => new Set(reportedListingIds), [reportedListingIds]);

  const publicEquipment = useMemo(
    () => equipment.filter((item) => !hiddenListingIdSet.has(item.id)),
    [equipment, hiddenListingIdSet]
  );

  const sectionCounts = useMemo(() => {
    const counts: Record<MarketplaceSection, number> = {
      iznajmljivanje: 0,
      kupovina_prodaja: 0,
      usluge: 0,
    };
    for (const item of publicEquipment) {
      if (item.available === false) continue;
      const sec = item.section ?? 'iznajmljivanje';
      counts[sec] += 1;
    }
    return counts;
  }, [publicEquipment]);

  const sectionEquipment = useMemo(
    () =>
      activeSection === null
        ? []
        : publicEquipment.filter(
            (item) =>
              item.available !== false && (item.section ?? 'iznajmljivanje') === activeSection
          ),
    [publicEquipment, activeSection]
  );

  const isHomeSearchActive =
    activeSection === null &&
    (searchQuery.trim().length > 0 || selectedCity !== 'Svi gradovi');

  const myListings = useMemo(
    () => equipment.filter((item) => item.ownerId === CURRENT_USER_OWNER_ID),
    [equipment]
  );

  const featuredEquipment = useMemo(
    () => publicEquipment.filter((item) => isListingCurrentlyFeatured(item)),
    [publicEquipment]
  );

  const startingFeaturedPriceRsd = useMemo(() => {
    const plans = pricingConfig.featuredPlans?.length
      ? pricingConfig.featuredPlans
      : DEFAULT_FEATURED_PLANS;
    return Math.min(...plans.map((p) => p.priceRsd));
  }, [pricingConfig]);

  const currentUserOwner = useMemo(
    () => ownerMap.get(CURRENT_USER_OWNER_ID) ?? owners[0],
    [ownerMap, owners]
  );

  const dispatchAvailabilityReminder = useCallback(
    (trigger: 'automatic' | 'manual') => {
      const freshness = analyzeOwnerListingsFreshness(myListings, reminderSettings);
      const targets =
        trigger === 'automatic'
          ? freshness.filter((entry) => entry.reminderDue)
          : freshness.filter(
              (entry) =>
                entry.status === 'overdue' &&
                (reminderSettings.includePausedListings || entry.item.available !== false)
            );

      if (targets.length === 0) {
        if (trigger === 'manual') {
          showToast(
            `Nema oglasa bez ažuriranja dostupnosti duže od ${reminderSettings.thresholdDays} dana.`
          );
        }
        return false;
      }

      const todayIso = getTodayIsoDate();
      const { email, logEntry } = buildAvailabilityReminderEmail(
        currentUserOwner,
        targets,
        reminderSettings,
        trigger
      );

      const targetIds = new Set(targets.map((entry) => entry.item.id));
      setEquipment((prev) =>
        prev.map((item) =>
          targetIds.has(item.id) ? { ...item, lastReminderSentAt: todayIso } : item
        )
      );

      setReminderLogs((prev) => {
        const next = [logEntry, ...prev].slice(0, 20);
        saveReminderLogs(next);
        return next;
      });

      pushEmailNotificationToast(email, 9500);
      return true;
    },
    [currentUserOwner, myListings, pushEmailNotificationToast, reminderSettings]
  );

  // Automatic 30-day availability reminder scheduler (runs shortly after mount and every 60s)
  useEffect(() => {
    if (!reminderSettings.enabled) return;

    const initialTimer = window.setTimeout(() => {
      dispatchAvailabilityReminder('automatic');
    }, 1200);

    const intervalId = window.setInterval(() => {
      dispatchAvailabilityReminder('automatic');
    }, 60_000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, [reminderSettings.enabled, dispatchAvailabilityReminder]);

  const unreadMessagesCount = useMemo(
    () => conversations.reduce((sum, conv) => sum + conv.unreadCount, 0),
    [conversations]
  );

  const sectionCategoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of sectionEquipment) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [sectionEquipment]);

  const hasLeftCategorySidebar =
    activeSection === 'iznajmljivanje' || activeSection === 'kupovina_prodaja';

  const priceBounds = useMemo(() => {
    const stepByUnit: Record<RentalUnit, number> = {
      hour: 50,
      day: 100,
      month: 1000,
      year: 10000,
    };
    const step =
      activeSection === 'kupovina_prodaja'
        ? 1000
        : activeSection === 'usluge'
          ? 500
          : stepByUnit[selectedRentalUnit];

    if (sectionEquipment.length === 0) {
      return { min: 0, max: step * 10, step };
    }

    const prices = sectionEquipment.map((item) => getItemDisplayPrice(item, selectedRentalUnit));
    const rawMin = Math.min(...prices);
    const rawMax = Math.max(...prices);
    const min = Math.floor(rawMin / step) * step;
    const max = Math.ceil(rawMax / step) * step;
    return { min, max: Math.max(max, min), step };
  }, [sectionEquipment, activeSection, selectedRentalUnit]);

  const activePriceRange = useMemo<[number, number]>(() => {
    if (!priceRange) return [priceBounds.min, priceBounds.max];
    const clampedMin = Math.max(priceBounds.min, Math.min(priceRange[0], priceBounds.max));
    const clampedMax = Math.min(priceBounds.max, Math.max(priceRange[1], clampedMin));
    return [clampedMin, clampedMax];
  }, [priceRange, priceBounds]);

  const handleSelectSection = (nextSection: MarketplaceSection) => {
    setActiveSection(nextSection);
    setSelectedCategory('Sve');
    setPriceRange(null);
    setSelectedItemId(null);
    setHasSubmittedSearch(false);
  };

  const handleReturnToHome = () => {
    setActiveSection(null);
    setSearchQuery('');
    setSelectedCity('Svi gradovi');
    setSelectedCategory('Sve');
    setPriceRange(null);
    setSelectedItemId(null);
    setSelectedOwnerId(null);
    setHasSubmittedSearch(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectRentalUnit = (unit: RentalUnit) => {
    setSelectedRentalUnit(unit);
    setPriceRange(null);
  };

  const isDistanceFilterActive = geoStatus === 'active' && userCoords !== null;

  const handleRequestUserLocation = async () => {
    setGeoStatus('loading');
    setGeoError(null);
    try {
      const coords = await requestCurrentUserPosition();
      setUserCoords(coords);
      setGeoStatus('active');
      setSelectedCity('Svi gradovi');
      setSortBy('distance_asc');
      showToast(`Lokacija je određena — prikazuju se oglasi u krugu od ${radiusKm} km.`);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Nije moguće odrediti trenutnu lokaciju uređaja.';
      setGeoStatus('error');
      setUserCoords(null);
      setGeoError(message);
    }
  };

  const handleDisableDistanceFilter = () => {
    setGeoStatus('idle');
    setUserCoords(null);
    setGeoError(null);
    if (sortBy === 'distance_asc') {
      setSortBy('newest');
    }
  };

  const itemDistanceById = useMemo(() => {
    const map = new Map<string, number>();
    if (!userCoords) return map;
    for (const item of equipment) {
      const coords = resolveItemCoordinates(item);
      map.set(item.id, calculateDistanceKm(userCoords, coords));
    }
    return map;
  }, [equipment, userCoords]);

  const nearestSectionListingKm = useMemo(() => {
    if (!isDistanceFilterActive || sectionEquipment.length === 0) return null;
    let nearest = Infinity;
    for (const item of sectionEquipment) {
      const dist = itemDistanceById.get(item.id);
      if (dist !== undefined && dist < nearest) {
        nearest = dist;
      }
    }
    return Number.isFinite(nearest) ? nearest : null;
  }, [isDistanceFilterActive, sectionEquipment, itemDistanceById]);

  const homeSearchResults = useMemo(() => {
    if (!isHomeSearchActive) return [];
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const matches = publicEquipment.filter((item) => {
      if (item.available === false) return false;
      if (!matchesMunicipality(item, selectedCity)) return false;
      if (normalizedQuery) {
        const haystack =
          `${item.title} ${item.description} ${item.city} ${item.category}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'price_asc') {
        return (
          getItemDisplayPrice(a, selectedRentalUnit) - getItemDisplayPrice(b, selectedRentalUnit)
        );
      }
      if (sortBy === 'price_desc') {
        return (
          getItemDisplayPrice(b, selectedRentalUnit) - getItemDisplayPrice(a, selectedRentalUnit)
        );
      }
      if (sortBy === 'views_desc') {
        return getItemViewsCount(b) - getItemViewsCount(a);
      }
      if (sortBy === 'favorites_desc') {
        return getItemFavoritesCount(b) - getItemFavoritesCount(a);
      }
      if (sortBy === 'rating_desc') {
        const ratingA = ownerMap.get(a.ownerId)?.averageRating ?? 0;
        const ratingB = ownerMap.get(b.ownerId)?.averageRating ?? 0;
        return ratingB - ratingA;
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [
    isHomeSearchActive,
    publicEquipment,
    selectedCity,
    searchQuery,
    sortBy,
    selectedRentalUnit,
    ownerMap,
  ]);

  const filteredEquipment = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const [minPrice, maxPrice] = activePriceRange;

    const matches = sectionEquipment.filter((item) => {
      if (selectedCategory !== 'Sve') {
        if (activeSection === 'usluge') {
          if (!matchesServiceCategory(item.category, selectedCategory)) return false;
        } else if (item.category !== selectedCategory) {
          return false;
        }
      }
      if (!matchesMunicipality(item, selectedCity)) return false;
      if (isDistanceFilterActive) {
        const dist = itemDistanceById.get(item.id);
        if (dist === undefined || dist > radiusKm) return false;
      }
      const itemPrice = getItemDisplayPrice(item, selectedRentalUnit);
      if (itemPrice < minPrice || itemPrice > maxPrice) return false;
      if (normalizedQuery) {
        const haystack =
          `${item.title} ${item.description} ${item.city} ${item.category}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'distance_asc' && isDistanceFilterActive) {
        const distA = itemDistanceById.get(a.id) ?? Number.MAX_SAFE_INTEGER;
        const distB = itemDistanceById.get(b.id) ?? Number.MAX_SAFE_INTEGER;
        return distA - distB;
      }
      if (sortBy === 'price_asc') {
        return (
          getItemDisplayPrice(a, selectedRentalUnit) - getItemDisplayPrice(b, selectedRentalUnit)
        );
      }
      if (sortBy === 'price_desc') {
        return (
          getItemDisplayPrice(b, selectedRentalUnit) - getItemDisplayPrice(a, selectedRentalUnit)
        );
      }
      if (sortBy === 'views_desc') {
        return getItemViewsCount(b) - getItemViewsCount(a);
      }
      if (sortBy === 'favorites_desc') {
        return getItemFavoritesCount(b) - getItemFavoritesCount(a);
      }
      if (sortBy === 'rating_desc') {
        const ratingA = ownerMap.get(a.ownerId)?.averageRating ?? 0;
        const ratingB = ownerMap.get(b.ownerId)?.averageRating ?? 0;
        return ratingB - ratingA;
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [
    activeSection,
    sectionEquipment,
    selectedCategory,
    selectedCity,
    isDistanceFilterActive,
    itemDistanceById,
    radiusKm,
    searchQuery,
    sortBy,
    selectedRentalUnit,
    activePriceRange,
    ownerMap,
  ]);

  const selectedItem = useMemo(
    () => equipment.find((item) => item.id === selectedItemId) ?? null,
    [equipment, selectedItemId]
  );

  const isSelectedItemHidden = Boolean(selectedItem && hiddenListingIdSet.has(selectedItem.id));

  const selectedOwner = useMemo(
    () => (selectedOwnerId ? ownerMap.get(selectedOwnerId) ?? null : null),
    [selectedOwnerId, ownerMap]
  );

  const selectedOwnerItems = useMemo(
    () => (selectedOwnerId ? publicEquipment.filter((item) => item.ownerId === selectedOwnerId) : []),
    [publicEquipment, selectedOwnerId]
  );

  const listingsCountByOwner = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of publicEquipment) {
      counts.set(item.ownerId, (counts.get(item.ownerId) ?? 0) + 1);
    }
    return counts;
  }, [publicEquipment]);

  const favoriteIdSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const favoriteItems = useMemo(
    () => publicEquipment.filter((item) => favoriteIdSet.has(item.id)),
    [publicEquipment, favoriteIdSet]
  );

  const compareIdSet = useMemo(() => new Set(compareIds), [compareIds]);

  const comparedItems = useMemo(() => {
    const itemById = new Map(publicEquipment.map((item) => [item.id, item]));
    return compareIds
      .map((id) => itemById.get(id))
      .filter((item): item is EquipmentItem => Boolean(item));
  }, [publicEquipment, compareIds]);

  const handleToggleCompare = (itemId: string) => {
    if (compareIdSet.has(itemId)) {
      setCompareIds((prev) => {
        const next = prev.filter((id) => id !== itemId);
        if (next.length === 0) {
          setComparisonOpen(false);
        }
        return next;
      });
      return;
    }

    if (compareIds.length >= MAX_COMPARE_ITEMS) {
      showToast(
        `Možete uporediti najviše ${MAX_COMPARE_ITEMS} oglasa istovremeno. Uklonite jedan da biste dodali novi.`
      );
      return;
    }

    setCompareIds((prev) => [...prev, itemId]);
    if (compareIds.length === 0) {
      showToast('Oglas je dodat za upoređivanje. Kliknite „Uporedi sa drugim oglasima” ili izaberite još oglasa.');
    }
  };

  const handleAddToCompare = (itemId: string) => {
    if (compareIdSet.has(itemId)) return;
    if (compareIds.length >= MAX_COMPARE_ITEMS) {
      showToast(
        `Možete uporediti najviše ${MAX_COMPARE_ITEMS} oglasa istovremeno. Uklonite jedan da biste dodali novi.`
      );
      return;
    }
    setCompareIds((prev) => [...prev, itemId]);
  };

  const handleCompareWithOthers = (itemId: string) => {
    if (!compareIdSet.has(itemId)) {
      setCompareIds((prev) => {
        if (prev.includes(itemId)) return prev;
        if (prev.length >= MAX_COMPARE_ITEMS) {
          return [itemId, ...prev.slice(0, MAX_COMPARE_ITEMS - 1)];
        }
        return [itemId, ...prev];
      });
    }
    setComparisonOpen(true);
  };

  const handleClearCompare = () => {
    setCompareIds([]);
    setComparisonOpen(false);
  };

  const incrementListingView = useCallback((itemId: string) => {
    setEquipment((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, viewsCount: getItemViewsCount(item) + 1 }
          : item
      )
    );
  }, []);

  const handleOpenListing = useCallback(
    (itemId: string) => {
      incrementListingView(itemId);
      setSelectedItemId(itemId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [incrementListingView]
  );

  const handleToggleFavorite = (itemId: string) => {
    const isCurrentlyFavorite = favoriteIdSet.has(itemId);
    setFavoriteIds((prev) =>
      isCurrentlyFavorite ? prev.filter((id) => id !== itemId) : [itemId, ...prev]
    );
    setEquipment((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              favoritesCount: Math.max(
                0,
                getItemFavoritesCount(item) + (isCurrentlyFavorite ? -1 : 1)
              ),
            }
          : item
      )
    );
    showToast(
      isCurrentlyFavorite ? 'Oglas je uklonjen iz favorita.' : 'Oglas je sačuvan u „Moji favoriti”.'
    );
  };

  const handleClearFavorites = () => {
    if (favoriteIds.length > 0) {
      const removedSet = new Set(favoriteIds);
      setEquipment((prev) =>
        prev.map((item) =>
          removedSet.has(item.id)
            ? { ...item, favoritesCount: Math.max(0, getItemFavoritesCount(item) - 1) }
            : item
        )
      );
    }
    setFavoriteIds([]);
    showToast('Svi omiljeni oglasi su uklonjeni.');
  };

  const saveRecentSearch = (rawQuery: string, city: City) => {
    const cleaned = rawQuery.trim();
    if (cleaned.length < 2 && city === 'Svi gradovi') return;

    const normalizedKey = `${cleaned.toLowerCase()}::${city}`;
    setRecentSearches((prev) => {
      const deduped = prev.filter(
        (entry) => `${entry.query.toLowerCase()}::${entry.city}` !== normalizedKey
      );
      return [{ query: cleaned, city }, ...deduped].slice(0, MAX_RECENT_SEARCHES);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmittedSearch(true);
    saveRecentSearch(searchQuery, selectedCity);
    window.requestAnimationFrame(() => {
      const listEl = document.getElementById('oglasi-lista');
      listEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleApplyRecentSearch = (entry: RecentSearch) => {
    setSearchQuery(entry.query);
    setSelectedCity(entry.city);
    setHasSubmittedSearch(true);
    saveRecentSearch(entry.query, entry.city);
    window.requestAnimationFrame(() => {
      const listEl = document.getElementById('oglasi-lista');
      listEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleResetAllSearchFilters = () => {
    setSearchQuery('');
    setSelectedCategory('Sve');
    setSelectedCity('Svi gradovi');
    setPriceRange(null);
    handleDisableDistanceFilter();
    setHasSubmittedSearch(false);
  };

  const handleRemoveRecentSearch = (index: number) => {
    setRecentSearches((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleClearRecentSearches = () => {
    setRecentSearches([]);
  };

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    setSelectedItemId(null);
    setSelectedOwnerId(null);
    if (view === 'catalog') {
      setActiveSection(null);
      setSearchQuery('');
      setSelectedCity('Svi gradovi');
      setSelectedCategory('Sve');
      setPriceRange(null);
      setHasSubmittedSearch(false);
    }
    if (view === 'reviews') {
      setReviewsOwnerFilter('all');
      setReviewsSentimentFilter('all');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewOwnerListings = (ownerId: string) => {
    setActiveView('catalog');
    setSelectedItemId(null);
    setContactContext(null);
    setSelectedOwnerId(ownerId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewOwnerReviews = (
    ownerId: string,
    sentiment: 'all' | 'positive' | 'negative' = 'all'
  ) => {
    setReviewsOwnerFilter(ownerId);
    setReviewsSentimentFilter(sentiment);
    setSelectedItemId(null);
    setSelectedOwnerId(null);
    setContactContext(null);
    setActiveView('reviews');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveReviewReply = (reviewId: string, draft: ReviewReplyDraft) => {
    const months = [
      'januar',
      'februar',
      'mart',
      'april',
      'maj',
      'jun',
      'jul',
      'avgust',
      'septembar',
      'oktobar',
      'novembar',
      'decembar',
    ];
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}. ${months[now.getMonth()]} ${now.getFullYear()}.`;

    const targetReview = reviews.find((r) => r.id === reviewId);
    const wasEdit = Boolean(
      targetReview?.replies?.some((r) => r.authorRole === draft.authorRole)
    );

    setReviews((prev) =>
      prev.map((review) => {
        if (review.id !== reviewId) return review;
        const existingReplies = review.replies ?? [];
        const existingIndex = existingReplies.findIndex(
          (r) => r.authorRole === draft.authorRole
        );

        if (existingIndex >= 0) {
          const updatedReplies = existingReplies.map((r, idx) =>
            idx === existingIndex
              ? {
                  ...r,
                  authorName: draft.authorName,
                  text: draft.text,
                  editedAt: formattedDate,
                }
              : r
          );
          return { ...review, replies: updatedReplies };
        }

        return {
          ...review,
          replies: [
            ...existingReplies,
            {
              id: `rep-${Date.now()}-${draft.authorRole}`,
              authorRole: draft.authorRole,
              authorName: draft.authorName,
              text: draft.text,
              date: formattedDate,
            },
          ],
        };
      })
    );

    showToast(
      wasEdit
        ? 'Javni odgovor na recenziju je ažuriran.'
        : draft.authorRole === 'oglasivac'
          ? 'Odgovor oglašivača na recenziju je javno objavljen.'
          : 'Odgovor korisnika na recenziju je javno objavljen.'
    );
  };

  const handleSelectItemById = (equipmentId: string) => {
    const found = equipment.find((item) => item.id === equipmentId);
    if (!found) {
      showToast('Oglas više nije aktivan u katalogu.');
      return;
    }
    setActiveView('catalog');
    setSelectedOwnerId(null);
    handleOpenListing(found.id);
  };

  const handleCreateListing = (newItem: EquipmentItem) => {
    const activeTier = getTierById(pricingConfig, advertiserSubscription.activeTierId);
    const effectiveLimit =
      activeTier.maxListings + Math.max(0, advertiserSubscription.extraListingCredits);
    if (myListings.length >= effectiveLimit) {
      showToast(
        `Dostigli ste limit od ${effectiveLimit} oglasa (${activeTier.name}). Nadogradite paket u „Moji oglasi”.`
      );
      return;
    }
    const todayIso = getTodayIsoDate();
    setEquipment((prev) => [
      {
        ...newItem,
        availabilityUpdatedAt: todayIso,
        lastReminderSentAt: undefined,
        viewsCount: 0,
        favoritesCount: 0,
      },
      ...prev,
    ]);
    setCreateListingOpen(false);
    if (newItem.isFeatured) {
      setActiveView('catalog');
      setActiveSection(null);
      setSearchQuery('');
      setSelectedCity('Svi gradovi');
    } else {
      setActiveView('my_listings');
    }
    setSelectedItemId(null);
    showToast(
      newItem.isFeatured
        ? `Oglas je objavljen i istaknut na naslovnoj strani (${newItem.featuredPricePaidRsd?.toLocaleString('sr-RS') ?? ''} RSD).`
        : 'Oglas je objavljen i dodat u „Moji oglasi”.'
    );
  };

  const handleOpenPromoteModal = (listingId: string | null = null) => {
    setPromoteInitialListingId(listingId);
    setPromoteModalOpen(true);
  };

  const handleConfirmPromoteListing = (
    itemId: string,
    plan: FeaturedPromoPlan,
    _paymentMethod: PaymentMethod
  ) => {
    const target = equipment.find((item) => item.id === itemId);
    const baseIso =
      target && isListingCurrentlyFeatured(target) ? target.featuredUntil : undefined;
    const nextUntil = computeFeaturedUntilDate(plan.durationDays, baseIso);
    const todayIso = getTodayIsoDate();

    setEquipment((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              available: true,
              availabilityUpdatedAt: todayIso,
              isFeatured: true,
              featuredPlanId: plan.id,
              featuredUntil: nextUntil,
              featuredActivatedAt: new Date().toISOString(),
              featuredPricePaidRsd: plan.priceRsd,
            }
          : item
      )
    );
    setPromoteModalOpen(false);
    setPromoteInitialListingId(null);
    showToast(
      target
        ? `Oglas „${target.title}” je istaknut na naslovnoj strani do ${formatFeaturedDate(nextUntil)} (${plan.priceRsd.toLocaleString('sr-RS')} RSD).`
        : `Oglas je istaknut na naslovnoj strani do ${formatFeaturedDate(nextUntil)}.`
    );
  };

  const handleRemoveFeaturedListing = (itemId: string) => {
    const target = equipment.find((item) => item.id === itemId);
    setEquipment((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              isFeatured: false,
              featuredPlanId: undefined,
              featuredUntil: undefined,
              featuredActivatedAt: undefined,
            }
          : item
      )
    );
    if (target) {
      showToast(`Isticanje na naslovnoj strani za „${target.title}” je uklonjeno.`);
    }
  };

  const handleSavePriceAlert = (payload: {
    equipmentId: string;
    targetPriceRsd: number;
    email: string;
  }) => {
    const targetItem = equipment.find((it) => it.id === payload.equipmentId);
    if (!targetItem) return;

    const currentPrice = getListingBasePrice(targetItem);
    const unitLabel = getPriceAlertUnitLabel(targetItem);
    const unitSuffix = unitLabel ? ` ${unitLabel}` : '';
    const existing = priceAlerts.find((a) => a.equipmentId === payload.equipmentId);

    const nextSubscription: PriceAlertSubscription = {
      id: existing?.id ?? `pa-${Date.now()}`,
      equipmentId: targetItem.id,
      equipmentTitle: targetItem.title,
      targetPriceRsd: payload.targetPriceRsd,
      baselinePriceRsd: currentPrice,
      unitLabel,
      email: payload.email,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      triggeredAt: undefined,
      triggeredPriceRsd: undefined,
    };

    const nextAlerts = existing
      ? priceAlerts.map((a) =>
          a.equipmentId === payload.equipmentId ? nextSubscription : a
        )
      : [nextSubscription, ...priceAlerts];

    setPriceAlerts(nextAlerts);
    savePriceAlerts(nextAlerts);
    showToast(
      existing
        ? `Obaveštenje o padu cene je ažurirano (≤ ${payload.targetPriceRsd.toLocaleString('sr-RS')} RSD${unitSuffix}).`
        : `Aktiviran Price Alert: obavestićemo vas čim cena padne na ili ispod ${payload.targetPriceRsd.toLocaleString('sr-RS')} RSD${unitSuffix}.`
    );
  };

  const handleRemovePriceAlert = (equipmentId: string) => {
    const nextAlerts = priceAlerts.filter((a) => a.equipmentId !== equipmentId);
    setPriceAlerts(nextAlerts);
    savePriceAlerts(nextAlerts);
    showToast('Praćenje pada cene za ovaj oglas je uklonjeno.');
  };

  const handleTestPriceAlert = (alert: PriceAlertSubscription) => {
    const targetItem = equipment.find((it) => it.id === alert.equipmentId);
    if (!targetItem) return;
    const simulatedPrice = alert.targetPriceRsd;
    const email = buildPriceAlertEmailNotification(alert, targetItem, simulatedPrice, true);
    pushEmailNotificationToast(email, 10000);
  };

  const handleUpdateListing = (updatedItem: EquipmentItem) => {
    const todayIso = getTodayIsoDate();
    const existingItem = equipment.find((item) => item.id === updatedItem.id);
    const prevPrice = existingItem ? getListingBasePrice(existingItem) : getListingBasePrice(updatedItem);
    const nextPrice = getListingBasePrice(updatedItem);

    setEquipment((prev) =>
      prev.map((item) => {
        if (item.id !== updatedItem.id) return item;
        const oldPrice = getListingBasePrice(item);
        let nextHistory = updatedItem.priceHistory ?? item.priceHistory;

        if (nextPrice !== oldPrice) {
          const baseHistory =
            nextHistory && nextHistory.length > 0
              ? [...nextHistory]
              : [
                  {
                    date: item.createdAt,
                    price: oldPrice,
                    note: 'Početna cena',
                  },
                ];
          const note = nextPrice < oldPrice ? 'Sniženje cene' : 'Izmena cene';
          const lastPoint = baseHistory[baseHistory.length - 1];
          if (lastPoint && lastPoint.date === todayIso) {
            baseHistory[baseHistory.length - 1] = {
              date: todayIso,
              price: nextPrice,
              note,
            };
          } else {
            baseHistory.push({
              date: todayIso,
              price: nextPrice,
              note,
            });
          }
          nextHistory = baseHistory;
        }

        return {
          ...updatedItem,
          priceHistory: nextHistory,
          availabilityUpdatedAt: todayIso,
          lastReminderSentAt: undefined,
        };
      })
    );

    // Trigger matching Price Alert email notification when price drops to or below target
    if (nextPrice < prevPrice) {
      const matchingAlert = priceAlerts.find(
        (a) => a.equipmentId === updatedItem.id && nextPrice <= a.targetPriceRsd
      );
      if (matchingAlert) {
        const triggeredNowIso = new Date().toISOString();
        const updatedAlerts = priceAlerts.map((a) =>
          a.id === matchingAlert.id
            ? {
                ...a,
                equipmentTitle: updatedItem.title,
                triggeredAt: triggeredNowIso,
                triggeredPriceRsd: nextPrice,
              }
            : a
        );
        setPriceAlerts(updatedAlerts);
        savePriceAlerts(updatedAlerts);
        const alertEmail = buildPriceAlertEmailNotification(
          matchingAlert,
          updatedItem,
          nextPrice,
          false
        );
        pushEmailNotificationToast(alertEmail, 10000);
      }
    }

    setEditingItem(null);
    showToast('Izmene oglasa i datum dostupnosti su uspešno sačuvani.');
  };

  const handleSaveOwnerProfile = (updatedOwner: OwnerProfile) => {
    setOwners((prev) =>
      prev.map((owner) => (owner.id === updatedOwner.id ? updatedOwner : owner))
    );
    if (
      updatedOwner.id === CURRENT_USER_OWNER_ID &&
      updatedOwner.email &&
      isValidEmailAddress(updatedOwner.email)
    ) {
      setReminderSettings((prev) => {
        const next = { ...prev, recipientEmail: updatedOwner.email!.trim() };
        saveReminderSettings(next);
        return next;
      });
    }
    setReviews((prev) =>
      prev.map((review) =>
        review.ownerId === updatedOwner.id
          ? { ...review, ownerName: updatedOwner.name }
          : review
      )
    );
    setProfileModalOpen(false);
    showToast('Profil oglašivača i profilna slika su uspešno sačuvani.');
  };

  const handleChangeProfileLayout = (nextLayout: ProfileLayoutConfig) => {
    setProfileLayout(nextLayout);
    saveProfileLayout(nextLayout);
  };

  const handleSelectListingTier = (tierId: ListingTierId) => {
    const chosenTier = getTierById(pricingConfig, tierId);
    if (myListings.length > chosenTier.maxListings) {
      showToast(
        `Imate ${myListings.length} oglasa — izaberite paket koji pokriva bar toliko oglasa.`
      );
      return;
    }
    const next: AdvertiserSubscriptionState = {
      activeTierId: tierId,
      extraListingCredits: 0,
      activatedAt: new Date().toISOString(),
    };
    setAdvertiserSubscription(next);
    saveAdvertiserSubscription(next);
    showToast(
      chosenTier.isFreeTier
        ? `Aktiviran je besplatni paket „${chosenTier.name}” (do ${chosenTier.maxListings} oglasa).`
        : `Aktiviran je paket „${chosenTier.name}” (do ${chosenTier.maxListings} oglasa · ${chosenTier.monthlyPriceRsd.toLocaleString('sr-RS')} RSD/mes orijentaciono).`
    );
  };

  const handleAddExtraListingCredit = () => {
    const next: AdvertiserSubscriptionState = {
      ...advertiserSubscription,
      extraListingCredits: advertiserSubscription.extraListingCredits + 1,
      activatedAt: new Date().toISOString(),
    };
    setAdvertiserSubscription(next);
    saveAdvertiserSubscription(next);
    showToast(
      `Dodat je +1 pojedinačni slot za oglas (${pricingConfig.singleExtraListingPriceRsd.toLocaleString('sr-RS')} RSD orijentaciono).`
    );
  };

  const handleUpdateReminderSettings = (next: AvailabilityReminderSettings) => {
    setReminderSettings(next);
    saveReminderSettings(next);
    if (isValidEmailAddress(next.recipientEmail)) {
      setOwners((prev) =>
        prev.map((owner) =>
          owner.id === CURRENT_USER_OWNER_ID
            ? { ...owner, email: next.recipientEmail.trim() }
            : owner
        )
      );
    }
  };

  const handleConfirmListingAvailability = (itemId: string) => {
    const todayIso = getTodayIsoDate();
    const target = equipment.find((item) => item.id === itemId);
    setEquipment((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, availabilityUpdatedAt: todayIso, lastReminderSentAt: undefined }
          : item
      )
    );
    if (target) {
      showToast(`Dostupnost za „${target.title}” je potvrđena za danas.`);
    }
  };

  const handleConfirmAllOverdueAvailability = (itemIds: string[]) => {
    if (itemIds.length === 0) return;
    const todayIso = getTodayIsoDate();
    const idSet = new Set(itemIds);
    setEquipment((prev) =>
      prev.map((item) =>
        idSet.has(item.id)
          ? { ...item, availabilityUpdatedAt: todayIso, lastReminderSentAt: undefined }
          : item
      )
    );
    showToast(`Potvrđena je dostupnost za ${itemIds.length} oglasa.`);
  };

  const handleToggleListingAvailability = (itemId: string) => {
    const todayIso = getTodayIsoDate();
    const target = equipment.find((item) => item.id === itemId);
    setEquipment((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              available: !item.available,
              availabilityUpdatedAt: todayIso,
              lastReminderSentAt: undefined,
            }
          : item
      )
    );
    if (target) {
      showToast(
        target.available
          ? 'Oglas je privremeno pauziran i dostupnost je ažurirana.'
          : 'Oglas je ponovo aktivan i dostupnost je potvrđena.'
      );
    }
  };

  const handleDeleteListing = (itemId: string) => {
    setEquipment((prev) => prev.filter((item) => item.id !== itemId));
    setFavoriteIds((prev) => prev.filter((id) => id !== itemId));
    setCompareIds((prev) => prev.filter((id) => id !== itemId));
    setPriceAlerts((prev) => {
      const next = prev.filter((alert) => alert.equipmentId !== itemId);
      savePriceAlerts(next);
      return next;
    });
    if (selectedItemId === itemId) {
      setSelectedItemId(null);
    }
    showToast('Oglas je trajno obrisan.');
  };

  const formatCurrentTimestamp = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `Danas, ${hh}:${mm}`;
  };

  const handleMarkConversationRead = useCallback((conversationId: string) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId && conv.unreadCount > 0
          ? { ...conv, unreadCount: 0 }
          : conv
      )
    );
  }, []);

  const handleSendChatMessage = (conversationId: string, text: string) => {
    const timestamp = formatCurrentTimestamp();
    const newMsg = {
      id: `m-${Date.now()}`,
      sender: 'me' as const,
      text,
      timestamp,
    };
    setConversations((prev) => {
      const updated = prev.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              updatedAt: timestamp,
              unreadCount: 0,
              messages: [...conv.messages, newMsg],
            }
          : conv
      );
      const target = updated.find((c) => c.id === conversationId);
      if (!target) return updated;
      return [target, ...updated.filter((c) => c.id !== conversationId)];
    });
  };

  const handleContactMessageSent = (ownerName: string, messageText: string) => {
    if (contactContext) {
      const { item, owner, priceLabel } = contactContext;
      const timestamp = formatCurrentTimestamp();
      const newMsg = {
        id: `m-${Date.now()}`,
        sender: 'me' as const,
        text: messageText,
        timestamp,
      };
      const existing = conversations.find(
        (c) => c.equipmentId === item.id && c.participantId === owner.id
      );
      if (existing) {
        setConversations((prev) => [
          {
            ...existing,
            updatedAt: timestamp,
            unreadCount: 0,
            messages: [...existing.messages, newMsg],
          },
          ...prev.filter((c) => c.id !== existing.id),
        ]);
        setActiveConversationId(existing.id);
      } else {
        const created: Conversation = {
          id: `conv-${Date.now()}`,
          equipmentId: item.id,
          equipmentTitle: item.title,
          equipmentImage: item.imageUrl,
          priceLabel,
          participantId: owner.id,
          participantName: owner.name,
          participantCity: owner.city,
          participantPhone: owner.phone,
          participantVerifiedPhone: owner.verifiedPhone,
          role: 'moj_upit',
          unreadCount: 0,
          updatedAt: timestamp,
          messages: [newMsg],
        };
        setConversations((prev) => [created, ...prev]);
        setActiveConversationId(created.id);
      }
    }
    showToast(`Poruka je poslata oglašivaču ${ownerName} i sačuvana u „Poruke”.`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0B0F17] text-[#111827] dark:text-[#F9FAFB] transition-colors">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenCreateListing={() => {
          setEditingItem(null);
          setCreateListingOpen(true);
        }}
        myListingsCount={myListings.length}
        favoritesCount={favoriteItems.length}
        unreadMessagesCount={unreadMessagesCount}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Non-intrusive action feedback toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-5 z-50 max-w-sm bg-[#111827] dark:bg-[#1E293B] border border-transparent dark:border-[#334155] text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2.5 text-sm transition-all ${
            !comparisonOpen && comparedItems.length > 0
              ? emailNotifications.length > 0
                ? 'bottom-24 left-5 right-auto'
                : 'bottom-24'
              : emailNotifications.length > 0
                ? 'bottom-5 left-5 right-auto'
                : 'bottom-5'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Email notifications toast stack & preview modal */}
      <EmailNotificationToast
        notifications={emailNotifications}
        onDismiss={dismissEmailNotification}
        externalPreviewEmail={externalPreviewEmail}
        onCloseExternalPreview={() => setExternalPreviewEmail(null)}
        onActionClick={(email) => {
          if (email.status === 'availability_reminder') {
            handleNavigate('my_listings');
          } else if (email.status === 'price_alert' && email.equipmentIds?.[0]) {
            handleSelectItemById(email.equipmentIds[0]);
          }
        }}
      />

      <main className="flex-1">
        {/* Equipment Detail View (PDP) — reachable from Catalog, My Listings, Owner Listings, or Favorites */}
        {(activeView === 'catalog' ||
          activeView === 'favorites' ||
          activeView === 'my_listings') &&
          selectedItem &&
          (isSelectedItemHidden ? (
            <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
              <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-8 text-center space-y-4">
                <h1 className="text-xl font-bold text-[#111827] dark:text-[#F9FAFB]">
                  Oglas je privremeno uklonjen od strane moderacije
                </h1>
                <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                  Ovaj oglas trenutno nije javno dostupan zbog pristigle prijave i provere
                  usklađenosti sa pravilima platforme Rentirajme.rs.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedItemId(null)}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
                  >
                    Nazad na oglase
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <EquipmentDetail
              item={selectedItem}
              allItems={publicEquipment}
              owner={ownerMap.get(selectedItem.ownerId) ?? owners[0]}
              ownerListingsCount={listingsCountByOwner.get(selectedItem.ownerId) ?? 1}
              reviews={reviews}
              initialUnit={selectedRentalUnit}
              isFavorite={favoriteIdSet.has(selectedItem.id)}
              isCompared={compareIdSet.has(selectedItem.id)}
              backLabel={
                selectedOwner
                  ? `Nazad na sve oglase (${selectedOwner.name})`
                  : activeView === 'my_listings'
                    ? 'Nazad na Moje oglase'
                    : activeView === 'favorites'
                      ? 'Nazad na Moje favorite'
                      : activeSection === null
                        ? 'Nazad na naslovnu'
                        : 'Nazad na oglase'
              }
              onToggleFavorite={handleToggleFavorite}
              onToggleCompare={handleToggleCompare}
              onCompareWithOthers={handleCompareWithOthers}
              onPromoteItem={(id) => handleOpenPromoteModal(id)}
              onBack={() => setSelectedItemId(null)}
              onContactAdvertiser={(context) => setContactContext(context)}
              onViewOwnerListings={handleViewOwnerListings}
              onViewOwnerReviews={handleViewOwnerReviews}
              onSelectItemById={handleSelectItemById}
              onSaveReviewReply={handleSaveReviewReply}
              activePriceAlert={
                priceAlerts.find((a) => a.equipmentId === selectedItem.id) ?? null
              }
              onOpenPriceAlert={(chosen) => setPriceAlertModalItem(chosen)}
              onShareFeedback={showToast}
              isReportedByMe={reportedListingIdSet.has(selectedItem.id)}
              onOpenReportListing={(chosen) => setReportModalItem(chosen)}
            />
          ))}

        {/* All Listings by a Specific Advertiser */}
        {activeView === 'catalog' && !selectedItem && selectedOwner && (
          <OwnerListingsView
            owner={selectedOwner}
            items={selectedOwnerItems}
            reviews={reviews}
            displayUnit={selectedRentalUnit}
            layout={
              selectedOwner.id === CURRENT_USER_OWNER_ID
                ? profileLayout
                : DEFAULT_PROFILE_LAYOUT
            }
            favoriteIdSet={favoriteIdSet}
            compareIdSet={compareIdSet}
            onToggleFavorite={handleToggleFavorite}
            onToggleCompare={handleToggleCompare}
            onSelectItem={(chosen) => handleOpenListing(chosen.id)}
            onSelectItemById={handleSelectItemById}
            onViewOwnerReviews={handleViewOwnerReviews}
            onSaveReviewReply={handleSaveReviewReply}
            onEditProfile={
              selectedOwner.id === CURRENT_USER_OWNER_ID
                ? () => setProfileModalOpen(true)
                : undefined
            }
            onBack={() => setSelectedOwnerId(null)}
          />
        )}

        {/* Storefront / Marketplace Catalog View */}
        {activeView === 'catalog' && !selectedItem && !selectedOwner && (
          <div className="space-y-14 pb-16">
            {/* Section 1: Storefront 3-Part Switcher & Split Hero */}
            <section className="bg-white dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-[#1F2937]">
              <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
                {/* Primary 3-part homepage division: Iznajmljivanje | Kupovina-prodaja | Usluge */}
                <div
                  role="tablist"
                  aria-label="Delovi platforme"
                  className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8 lg:mb-10"
                >
                  {MARKETPLACE_SECTIONS.map((section) => {
                    const Icon = SECTION_ICONS[section.id];
                    const isActive = activeSection === section.id;
                    const count = sectionCounts[section.id];
                    return (
                      <button
                        key={section.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => handleSelectSection(section.id)}
                        className={`group text-left p-4 rounded-xl border transition-colors flex items-start gap-3.5 ${
                          isActive
                            ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#EFF6FF]/70 dark:bg-[#1D4ED8]/15'
                            : 'border-[#E5E7EB] dark:border-[#263244] bg-[#F7F8FA] dark:bg-[#161F2E] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                        }`}
                      >
                        <span
                          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            isActive
                              ? 'bg-[#1D4ED8] dark:bg-[#2563EB] text-white'
                              : 'bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] text-[#4B5563] dark:text-[#9CA3AF] group-hover:text-[#111827] dark:group-hover:text-[#F9FAFB]'
                          }`}
                        >
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[15px] font-bold tracking-tight whitespace-nowrap ${
                                isActive
                                  ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                                  : 'text-[#111827] dark:text-[#F9FAFB]'
                              }`}
                            >
                              {section.label}
                            </span>
                            <span
                              className={`text-xs font-mono tabular-nums whitespace-nowrap shrink-0 ${
                                isActive
                                  ? 'text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                                  : 'text-[#6B7280] dark:text-[#9CA3AF]'
                              }`}
                            >
                              {count} {count === 1 ? 'oglas' : 'oglasa'}
                            </span>
                          </div>
                          <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-1 leading-snug line-clamp-2">
                            {section.shortDesc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                  <div
                    className={`lg:col-span-6 flex flex-col gap-6 py-1 ${
                      activeSection === 'usluge' ? 'justify-center' : 'justify-between'
                    }`}
                  >
                    <div className="space-y-4">
                      <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                        {heroConfig.eyebrow}
                      </p>
                      <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#111827] dark:text-[#F9FAFB] leading-[1.15]">
                        {heroConfig.heroTitle}
                      </h1>
                      <p className="text-[15px] sm:text-base text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed max-w-[54ch]">
                        {heroConfig.heroSubtitle}
                      </p>
                    </div>

                    {/* Direct search bar & recent searches inside hero (for Homepage, Iznajmljivanje & Kupovina-prodaja) */}
                    {activeSection !== 'usluge' && (
                      <div className="space-y-3">
                        <form
                          onSubmit={handleSearchSubmit}
                          className="bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-2 flex flex-col sm:flex-row gap-2"
                        >
                          <div className="relative flex-1 min-w-0">
                            <Search
                              className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                              aria-hidden="true"
                            />
                            <input
                              type="search"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder={heroConfig.searchPlaceholder}
                              aria-label="Pretraga oglasa"
                              className="w-full h-[42px] pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                            />
                          </div>

                          <select
                            value={selectedCity}
                            onChange={(e) => setSelectedCity(e.target.value as City)}
                            aria-label="Izaberite grad ili opštinu"
                            className="h-[42px] px-3 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA] sm:w-52"
                          >
                            <option value={ALL_CITIES_OPTION}>{ALL_CITIES_OPTION}</option>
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

                          <button
                            type="submit"
                            className="h-[42px] inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
                          >
                            Pretraži
                          </button>

                          {hasSubmittedSearch && (
                            <button
                              type="button"
                              onClick={handleResetAllSearchFilters}
                              className="h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#374151] dark:text-[#E5E7EB] bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#334155] hover:border-[#9CA3AF] dark:hover:border-[#475569] hover:text-[#111827] dark:hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                            >
                              <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                              Poništi
                            </button>
                          )}
                        </form>

                        {recentSearches.length > 0 && (
                          <div className="space-y-2" aria-label="Nedavne pretrage">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="inline-flex items-center gap-1.5 font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                Nedavne pretrage
                              </span>
                              <button
                                type="button"
                                onClick={handleClearRecentSearches}
                                className="text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors"
                              >
                                Obriši sve
                              </button>
                            </div>

                            <div className="flex items-center flex-wrap gap-1.5">
                              {recentSearches.map((entry, idx) => {
                                const label =
                                  entry.query && entry.city !== 'Svi gradovi'
                                    ? `${entry.query} · ${entry.city}`
                                    : entry.query || entry.city;
                                return (
                                  <div
                                    key={`${entry.query}-${entry.city}-${idx}`}
                                    className="inline-flex items-center bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-md overflow-hidden"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => handleApplyRecentSearch(entry)}
                                      className="px-2.5 py-1.5 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:bg-[#EFF6FF]/60 dark:hover:bg-[#1D4ED8]/20 transition-colors whitespace-nowrap max-w-[200px] truncate"
                                    >
                                      {label}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveRecentSearch(idx)}
                                      aria-label={`Ukloni pretragu ${label}`}
                                      className="px-1.5 py-1.5 text-[#9CA3AF] dark:text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#ECEFF3] dark:hover:bg-[#1E293B] transition-colors"
                                    >
                                      <X className="w-3 h-3" aria-hidden="true" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Balanced 16:9 / full-height hero showcase */}
                  <div className="lg:col-span-6 rounded-xl overflow-hidden bg-[#ECEFF3] dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#263244] min-h-[260px] max-h-[380px]">
                    <SafeImage
                      src={heroConfig.heroImage}
                      alt={heroConfig.heroImageAlt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Full-width aligned search bar for Usluge (Pretražite usluge | Kategorije usluge | Svi gradovi | Pretraži | Poništi) */}
                {activeSection === 'usluge' && (
                  <div className="mt-6 space-y-3">
                    <form
                      onSubmit={handleSearchSubmit}
                      className="bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-2 flex flex-col lg:flex-row lg:items-center gap-2"
                    >
                      <div className="relative flex-1 min-w-0">
                        <Search
                          className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={heroConfig.searchPlaceholder}
                          aria-label="Pretražite usluge"
                          className="w-full h-[42px] pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                        />
                      </div>

                      <ServiceCategoryDropdown
                        variant="searchbar"
                        selectedCategory={selectedCategory}
                        countsByCategory={sectionCategoryCounts}
                        totalCount={sectionEquipment.length}
                        onSelectCategory={setSelectedCategory}
                      />

                      <select
                        value={selectedCity}
                        onChange={(e) => setSelectedCity(e.target.value as City)}
                        aria-label="Izaberite grad ili opštinu"
                        className="h-[42px] px-3 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA] w-full lg:w-52 shrink-0"
                      >
                        <option value={ALL_CITIES_OPTION}>{ALL_CITIES_OPTION}</option>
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

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="submit"
                          className="flex-1 lg:flex-none h-[42px] inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          Pretraži
                        </button>

                        {hasSubmittedSearch && (
                          <button
                            type="button"
                            onClick={handleResetAllSearchFilters}
                            className="flex-1 lg:flex-none h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#374151] dark:text-[#E5E7EB] bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#334155] hover:border-[#9CA3AF] dark:hover:border-[#475569] hover:text-[#111827] dark:hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                          >
                            <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                            Poništi
                          </button>
                        )}
                      </div>
                    </form>

                    {recentSearches.length > 0 && (
                      <div className="space-y-2" aria-label="Nedavne pretrage">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            Nedavne pretrage
                          </span>
                          <button
                            type="button"
                            onClick={handleClearRecentSearches}
                            className="text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors"
                          >
                            Obriši sve
                          </button>
                        </div>

                        <div className="flex items-center flex-wrap gap-1.5">
                          {recentSearches.map((entry, idx) => {
                            const label =
                              entry.query && entry.city !== 'Svi gradovi'
                                ? `${entry.query} · ${entry.city}`
                                : entry.query || entry.city;
                            return (
                              <div
                                key={`${entry.query}-${entry.city}-${idx}`}
                                className="inline-flex items-center bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-md overflow-hidden"
                              >
                                <button
                                  type="button"
                                  onClick={() => handleApplyRecentSearch(entry)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:bg-[#EFF6FF]/60 dark:hover:bg-[#1D4ED8]/20 transition-colors whitespace-nowrap max-w-[200px] truncate"
                                >
                                  {label}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRecentSearch(idx)}
                                  aria-label={`Ukloni pretragu ${label}`}
                                  className="px-1.5 py-1.5 text-[#9CA3AF] dark:text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#ECEFF3] dark:hover:bg-[#1E293B] transition-colors"
                                >
                                  <X className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Full-width trust metrics strip below the 2-column split */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-10 pt-8 border-t border-[#E5E7EB] dark:border-[#1F2937]">
                  {heroConfig.metrics.map((metric) => (
                    <div key={metric.title}>
                      <div className="text-lg font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                        {metric.title}
                      </div>
                      <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                        {metric.subtitle}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Case A: Homepage (activeSection === null & no active search) — ONLY Featured Listings */}
            {activeSection === null && !isHomeSearchActive && (
              <FeaturedListingsSection
                items={featuredEquipment}
                activeMarketplaceSection={null}
                ownerMap={ownerMap}
                fallbackOwner={owners[0]}
                displayUnit={selectedRentalUnit}
                distanceById={isDistanceFilterActive ? itemDistanceById : undefined}
                favoriteIdSet={favoriteIdSet}
                compareIdSet={compareIdSet}
                startingPriceRsd={startingFeaturedPriceRsd}
                onToggleFavorite={handleToggleFavorite}
                onToggleCompare={handleToggleCompare}
                onSelectItem={(chosen) => handleOpenListing(chosen.id)}
                onViewOwnerListings={handleViewOwnerListings}
                onViewOwnerReviews={handleViewOwnerReviews}
                onOpenPromoteModal={() => handleOpenPromoteModal(null)}
              />
            )}

            {/* Case B: Homepage Cross-Section Search Results (all 3 sections, Featured Listings hidden) */}
            {activeSection === null && isHomeSearchActive && (
              <section
                id="oglasi-lista"
                aria-labelledby="home-search-results-heading"
                className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E5E7EB] dark:border-[#1F2937]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
                      <h2
                        id="home-search-results-heading"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827] dark:text-[#F9FAFB]"
                      >
                        Rezultati pretrage (sve 3 sekcije)
                      </h2>
                      <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap">
                        {homeSearchResults.length}{' '}
                        {homeSearchResults.length === 1 ? 'oglas' : 'oglasa'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                      {searchQuery.trim() && selectedCity !== 'Svi gradovi'
                        ? `Upit „${searchQuery.trim()}” · lokacija: ${selectedCity}`
                        : searchQuery.trim()
                          ? `Upit „${searchQuery.trim()}” kroz Iznajmljivanje, Kupovinu-prodaju i Usluge`
                          : `Lokacija: ${selectedCity} kroz Iznajmljivanje, Kupovinu-prodaju i Usluge`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <select
                      value={sortBy === 'distance_asc' ? 'newest' : sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Sortiranje rezultata pretrage"
                      className="px-3 py-2 text-xs sm:text-sm bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                    >
                      <option value="newest">Najnoviji oglasi</option>
                      <option value="views_desc">Najgledaniji oglasi</option>
                      <option value="favorites_desc">Najviše u favoritima</option>
                      <option value="price_asc">Cena: najniža prvo</option>
                      <option value="price_desc">Cena: najviša prvo</option>
                      <option value="rating_desc">Najbolje ocenjeni korisnici</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCity('Svi gradovi');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1D4ED8]/15 hover:bg-[#DBEAFE] dark:hover:bg-[#1D4ED8]/25 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                      Obriši pretragu · Nazad na istaknute oglase
                    </button>
                  </div>
                </div>

                {homeSearchResults.length === 0 ? (
                  <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-12 text-center space-y-3">
                    <p className="text-base font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      Nema pronađenih oglasa ni u jednoj od 3 sekcije
                    </p>
                    <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                      Pokušajte sa kraćim pojmom, promenite grad/opštinu ili se vratite na naslovnu
                      stranu sa istaknutim oglasima.
                    </p>
                    <div className="flex items-center justify-center flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCity('Svi gradovi');
                        }}
                        className="px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
                      >
                        Obriši pretragu i prikaži istaknute oglase
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {homeSearchResults.map((item) => (
                      <EquipmentCard
                        key={item.id}
                        item={item}
                        owner={ownerMap.get(item.ownerId) ?? owners[0]}
                        displayUnit={selectedRentalUnit}
                        distanceKm={
                          isDistanceFilterActive ? (itemDistanceById.get(item.id) ?? null) : null
                        }
                        isFavorite={favoriteIdSet.has(item.id)}
                        isCompared={compareIdSet.has(item.id)}
                        showSectionLabel={true}
                        onToggleFavorite={handleToggleFavorite}
                        onToggleCompare={handleToggleCompare}
                        onViewOwnerListings={handleViewOwnerListings}
                        onViewOwnerReviews={handleViewOwnerReviews}
                        onSelect={(chosen) => {
                          if (searchQuery.trim().length >= 2) {
                            saveRecentSearch(searchQuery, selectedCity);
                          }
                          handleOpenListing(chosen.id);
                        }}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Case C: Single Section Catalog (ONLY listings from the active section, NO Featured Listings) */}
            {activeSection !== null && activeSectionConfig !== null && (
              <section
                id="oglasi-lista"
                className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleReturnToHome}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap"
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                    Naslovna (Istaknuti oglasi)
                  </button>
                </div>

                <div
                  className={
                    hasLeftCategorySidebar
                      ? 'flex flex-col lg:flex-row items-start gap-6'
                      : 'space-y-6'
                  }
                >
                  {/* Left-side directory for Iznajmljivanje and Kupovina-prodaja */}
                  {activeSection === 'iznajmljivanje' && (
                    <SaleGroupsSidebar
                      key="sidebar-iznajmljivanje"
                      groups={RENTAL_GROUPS}
                      title="Kategorije"
                      allLabel="Sve kategorije"
                      searchPlaceholder="Pronađi kategoriju..."
                      ariaLabel="Kategorije u sekciji Iznajmljivanje"
                      selectedCategory={selectedCategory}
                      countsByGroup={sectionCategoryCounts}
                      totalCount={sectionEquipment.length}
                      onSelectCategory={setSelectedCategory}
                    />
                  )}

                  {activeSection === 'kupovina_prodaja' && (
                    <SaleGroupsSidebar
                      key="sidebar-kupovina-prodaja"
                      groups={SALE_GROUPS}
                      title="Grupe"
                      allLabel="Sve grupe"
                      searchPlaceholder="Pronađi grupu..."
                      ariaLabel="Grupe u sekciji Kupovina-prodaja"
                      selectedCategory={selectedCategory}
                      countsByGroup={sectionCategoryCounts}
                      totalCount={sectionEquipment.length}
                      onSelectCategory={setSelectedCategory}
                    />
                  )}

                  <div
                    className={
                      hasLeftCategorySidebar ? 'flex-1 min-w-0 w-full space-y-6' : 'space-y-6'
                    }
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-center flex-wrap gap-2 min-w-0">
                        <h2 className="text-lg font-bold text-[#111827] dark:text-[#F9FAFB] truncate">
                          {selectedCategory === 'Sve'
                            ? `Svi oglasi — ${activeSectionConfig.label}`
                            : selectedCategory}
                        </h2>
                        {selectedCategory !== 'Sve' && (
                          <button
                            type="button"
                            onClick={() => setSelectedCategory('Sve')}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            {activeSection === 'kupovina_prodaja'
                              ? 'Prikaži sve grupe'
                              : activeSection === 'usluge'
                                ? 'Prikaži sve usluge'
                                : 'Prikaži sve kategorije'}
                          </button>
                        )}
                      </div>

                      {/* Rental period switcher (only for Iznajmljivanje), count & sort */}
                      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 shrink-0">
                        {activeSection === 'iznajmljivanje' && (
                          <div
                            role="group"
                            aria-label="Prikaz cene po periodu najma"
                            className="inline-flex items-center p-1 bg-[#ECEFF3] dark:bg-[#1E293B] rounded-lg"
                          >
                            {RENTAL_UNITS.map((unit) => {
                              const isActive = selectedRentalUnit === unit.id;
                              return (
                                <button
                                  key={unit.id}
                                  type="button"
                                  onClick={() => handleSelectRentalUnit(unit.id)}
                                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                                    isActive
                                      ? 'bg-white dark:bg-[#111827] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                                      : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                                  }`}
                                >
                                  {unit.label}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums whitespace-nowrap">
                          {filteredEquipment.length}{' '}
                          {filteredEquipment.length === 1 ? 'oglas' : 'oglasa'}
                        </span>

                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as SortOption)}
                          aria-label="Sortiranje oglasa"
                          className="px-3 py-2 text-xs sm:text-sm bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                        >
                          <option value="newest">Najnoviji oglasi</option>
                          <option value="views_desc">Najgledaniji oglasi</option>
                          <option value="favorites_desc">Najviše u favoritima</option>
                          {isDistanceFilterActive && (
                            <option value="distance_asc">Najbliže mojoj lokaciji</option>
                          )}
                          <option value="price_asc">Cena: najniža prvo</option>
                          <option value="price_desc">Cena: najviša prvo</option>
                          <option value="rating_desc">Najbolje ocenjeni korisnici</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <PriceRangeSlider
                        min={priceBounds.min}
                        max={priceBounds.max}
                        step={priceBounds.step}
                        value={activePriceRange}
                        unit={selectedRentalUnit}
                        rangeLabel={
                          activeSection === 'iznajmljivanje'
                            ? undefined
                            : activeSectionConfig.priceFilterLabel
                        }
                        onChange={setPriceRange}
                        onReset={() => setPriceRange(null)}
                      />

                      <DistanceRadiusFilter
                        status={geoStatus}
                        userCoords={userCoords}
                        radiusKm={radiusKm}
                        errorMessage={geoError}
                        matchingCount={filteredEquipment.length}
                        nearestListingKm={nearestSectionListingKm}
                        onRequestLocation={() => void handleRequestUserLocation()}
                        onChangeRadius={setRadiusKm}
                        onDisable={handleDisableDistanceFilter}
                      />
                    </div>

                    {filteredEquipment.length === 0 ? (
                      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-12 text-center space-y-3">
                        <p className="text-base font-semibold text-[#111827] dark:text-[#F9FAFB]">
                          {isDistanceFilterActive
                            ? `Nema dostupnih oglasa u radijusu od ${radiusKm} km od vaše lokacije`
                            : selectedCategory !== 'Sve'
                              ? `Trenutno nema oglasa u ${
                                  activeSection === 'kupovina_prodaja' ? 'grupi' : 'kategoriji'
                                } „${selectedCategory}”`
                              : 'Nema oglasa koji odgovaraju izabranim filterima'}
                        </p>
                        <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                          {isDistanceFilterActive
                            ? 'Proširite radijus pretrage iznad ili isključite filter po udaljenosti da biste videli oglase širom Srbije.'
                            : `Pokušajte sa drugom ${
                                activeSection === 'kupovina_prodaja' ? 'grupom' : 'kategorijom'
                              }, širim opsegom cene ili postavite prvi oglas.`}
                        </p>
                        <div className="flex items-center justify-center flex-wrap gap-3 pt-1">
                          {isDistanceFilterActive && radiusKm < 250 && (
                            <button
                              type="button"
                              onClick={() => setRadiusKm(250)}
                              className="px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
                            >
                              Proširi radijus na 250 km
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setSelectedCategory('Sve');
                              setSelectedCity('Svi gradovi');
                              setPriceRange(null);
                              handleDisableDistanceFilter();
                            }}
                            className="px-4 py-2 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                          >
                            Poništi sve filtere
                          </button>
                          {!isDistanceFilterActive && (
                            <button
                              type="button"
                              onClick={() => setCreateListingOpen(true)}
                              className="px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
                            >
                              Postavi oglas
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div
                        className={
                          hasLeftCategorySidebar
                            ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'
                            : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                        }
                      >
                        {filteredEquipment.map((item) => (
                          <EquipmentCard
                            key={item.id}
                            item={item}
                            owner={ownerMap.get(item.ownerId) ?? owners[0]}
                            displayUnit={selectedRentalUnit}
                            distanceKm={
                              isDistanceFilterActive ? (itemDistanceById.get(item.id) ?? null) : null
                            }
                            isFavorite={favoriteIdSet.has(item.id)}
                            isCompared={compareIdSet.has(item.id)}
                            onToggleFavorite={handleToggleFavorite}
                            onToggleCompare={handleToggleCompare}
                            onViewOwnerListings={handleViewOwnerListings}
                            onViewOwnerReviews={handleViewOwnerReviews}
                            onSelect={(chosen) => {
                              if (searchQuery.trim().length >= 2) {
                                saveRecentSearch(searchQuery, selectedCity);
                              }
                              handleOpenListing(chosen.id);
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Section 3: Direct Contact Model & Paid Advertising Options Strip */}
            <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    Direktan dogovor i oglašavanje
                  </div>
                  <h2 className="text-2xl font-bold text-[#111827] dark:text-[#F9FAFB] leading-snug">
                    0% provizije na robu — jedina plaćanja su zakup oglasnog prostora
                  </h2>
                  <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                    Rentirajme.rs ne posreduje u transakcijama za robu, najam niti usluge. Korisnici
                    se dogovaraju direktno sa oglašivačima, dok se preko sajta zakupljuju isključivo
                    reklamni paketi i isticanje oglasa kod vlasnika sajta.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handleNavigate('trust')}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] transition-colors"
                    >
                      Pogledajte pravila i cenovnik oglašavanja
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 border-t lg:border-t-0 lg:border-l border-[#E5E7EB] dark:border-[#263244] pt-6 lg:pt-0 lg:pl-8">
                  <div className="space-y-2">
                    <div className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                      01. Do {pricingConfig.freeListingsLimit} oglasa besplatno + paketi
                    </div>
                    <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                      Svaki oglašivač ima prvih {pricingConfig.freeListingsLimit} oglasa besplatno,
                      a za veći broj dostupni su paketi od 20, 50, 100 i 500 oglasa koje moderira
                      administrator sajta.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleNavigate('my_listings')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                    >
                      Pogledaj pakete oglasa
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    <div className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB] flex items-center gap-1.5">
                      02. Istaknuti oglasi na naslovnoj
                      <Award
                        className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                      Zakupite istaknutu poziciju na vrhu naslovne strane na 7, 14 ili 30 dana i
                      povećajte vidljivost svog oglasa za sve posetioce.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenPromoteModal(null)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] hover:underline"
                    >
                      Istakni svoj oglas
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* My Listings Management View */}
        {activeView === 'my_listings' && !selectedItem && (
          <MyListingsView
            owner={currentUserOwner}
            items={myListings}
            reviews={reviews}
            displayUnit={selectedRentalUnit}
            layout={profileLayout}
            onChangeLayout={handleChangeProfileLayout}
            reminderSettings={reminderSettings}
            reminderLogs={reminderLogs}
            onUpdateReminderSettings={handleUpdateReminderSettings}
            onConfirmAvailability={handleConfirmListingAvailability}
            onConfirmAllOverdue={handleConfirmAllOverdueAvailability}
            onRunManualReminder={() => {
              dispatchAvailabilityReminder('manual');
            }}
            onPreviewEmail={(email) => setExternalPreviewEmail(email)}
            pricingConfig={pricingConfig}
            subscription={advertiserSubscription}
            onSelectTier={handleSelectListingTier}
            onAddExtraListingCredit={handleAddExtraListingCredit}
            onOpenAdminModeration={() => {
              setAdminModalInitialTab('pricing');
              setAdminPricingModalOpen(true);
            }}
            onCreateNew={() => {
              setEditingItem(null);
              setCreateListingOpen(true);
            }}
            onEditProfile={() => setProfileModalOpen(true)}
            onEditItem={(itemToEdit) => {
              setCreateListingOpen(false);
              setEditingItem(itemToEdit);
            }}
            onToggleAvailability={handleToggleListingAvailability}
            onDeleteItem={handleDeleteListing}
            onViewItem={(chosen) => handleOpenListing(chosen.id)}
            onPromoteItem={(id) => handleOpenPromoteModal(id)}
            onOpenPromoteModal={() => handleOpenPromoteModal(null)}
            compareIdSet={compareIdSet}
            onCompareWithOthers={handleCompareWithOthers}
            onViewOwnerReviews={handleViewOwnerReviews}
            onSelectItemById={handleSelectItemById}
            onSaveReviewReply={handleSaveReviewReply}
          />
        )}

        {/* Favorites View */}
        {activeView === 'favorites' && !selectedItem && (
          <FavoritesView
            items={favoriteItems}
            allItems={equipment}
            ownerMap={ownerMap}
            fallbackOwner={owners[0]}
            displayUnit={selectedRentalUnit}
            compareIdSet={compareIdSet}
            priceAlerts={priceAlerts}
            onChangeDisplayUnit={setSelectedRentalUnit}
            onToggleFavorite={handleToggleFavorite}
            onToggleCompare={handleToggleCompare}
            onClearAll={handleClearFavorites}
            onSelectItem={(chosen) => handleOpenListing(chosen.id)}
            onViewOwnerListings={handleViewOwnerListings}
            onViewOwnerReviews={handleViewOwnerReviews}
            onEditPriceAlert={(chosen) => setPriceAlertModalItem(chosen)}
            onRemovePriceAlert={handleRemovePriceAlert}
            onTestPriceAlert={handleTestPriceAlert}
            onBrowseCatalog={() => handleNavigate('catalog')}
          />
        )}

        {/* Platform Rules & Ad Pricing View */}
        {activeView === 'trust' && (
          <TrustProposalView
            pricingConfig={pricingConfig}
            onBrowseCatalog={() => handleNavigate('catalog')}
            onGoToMyListings={() => handleNavigate('my_listings')}
            onOpenPromoteModal={() => handleOpenPromoteModal(null)}
            onOpenAdminModeration={() => {
              setAdminModalInitialTab('pricing');
              setAdminPricingModalOpen(true);
            }}
          />
        )}

        {/* Messages / Inbox View */}
        {activeView === 'messages' && (
          <MessagesView
            conversations={conversations}
            initialConversationId={activeConversationId}
            onSendMessage={handleSendChatMessage}
            onMarkAsRead={handleMarkConversationRead}
            onSelectItemById={handleSelectItemById}
            onBrowseCatalog={() => handleNavigate('catalog')}
          />
        )}

        {/* Verified Reviews Directory View */}
        {activeView === 'reviews' && (
          <ReviewsView
            reviews={reviews}
            owners={owners}
            initialOwnerId={reviewsOwnerFilter}
            initialSentiment={reviewsSentimentFilter}
            onSelectItemById={handleSelectItemById}
            onViewOwnerListings={handleViewOwnerListings}
            onSaveReviewReply={handleSaveReviewReply}
            onBackToCatalog={() => handleNavigate('catalog')}
          />
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="bg-white dark:bg-[#111827] border-t border-[#E5E7EB] dark:border-[#1F2937] mt-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <div className="flex items-center flex-wrap gap-2">
            <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">Rentirajme.rs</span>
            <span aria-hidden="true">·</span>
            <span>Oglasnik za iznajmljivanje, kupovinu-prodaju i usluge · Direktan kontakt</span>
          </div>
          <div className="flex items-center flex-wrap gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('catalog')}
              className="hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors"
            >
              Oglasi
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('my_listings')}
              className="hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors"
            >
              Moji oglasi
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('favorites')}
              className="hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors"
            >
              Moji favoriti
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('trust')}
              className="hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors"
            >
              Pravila i cenovnik
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('messages')}
              className="hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors"
            >
              Poruke
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('reviews')}
              className="hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors"
            >
              Ocene korisnika
            </button>
            <button
              type="button"
              onClick={() => {
                setAdminModalInitialTab('reports');
                setAdminPricingModalOpen(true);
              }}
              className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors font-medium"
            >
              Admin: Moderacija
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Multi-Listing Comparison Tray */}
      {!comparisonOpen && comparedItems.length > 0 && (
        <ComparisonTray
          items={comparedItems}
          maxItems={MAX_COMPARE_ITEMS}
          displayUnit={selectedRentalUnit}
          onRemoveItem={handleToggleCompare}
          onClearAll={handleClearCompare}
          onOpenComparison={() => setComparisonOpen(true)}
        />
      )}

      {/* Side-by-Side Comparison Table Modal */}
      {comparisonOpen && comparedItems.length >= 1 && (
        <ComparisonModal
          items={comparedItems}
          allItems={publicEquipment}
          maxItems={MAX_COMPARE_ITEMS}
          ownerMap={ownerMap}
          fallbackOwner={owners[0]}
          displayUnit={selectedRentalUnit}
          onChangeDisplayUnit={setSelectedRentalUnit}
          onAddItem={handleAddToCompare}
          onRemoveItem={handleToggleCompare}
          onClearAll={handleClearCompare}
          onSelectItem={(chosen) => {
            setActiveView('catalog');
            setSelectedOwnerId(null);
            handleOpenListing(chosen.id);
          }}
          onContactAdvertiser={(context) => setContactContext(context)}
          onViewOwnerReviews={handleViewOwnerReviews}
          onClose={() => setComparisonOpen(false)}
        />
      )}

      {/* Modals */}
      {contactContext && (
        <ContactAdvertiserModal
          context={contactContext}
          onClose={() => setContactContext(null)}
          onViewOwnerListings={handleViewOwnerListings}
          onMessageSent={handleContactMessageSent}
          onOpenMessages={() => handleNavigate('messages')}
        />
      )}

      {(createListingOpen || editingItem) && (
        <CreateListingModal
          key={editingItem?.id ?? 'create-new'}
          initialSection={activeSection ?? 'iznajmljivanje'}
          initialCategory={selectedCategory !== 'Sve' ? selectedCategory : undefined}
          editingItem={editingItem}
          currentListingsCount={myListings.length}
          pricingConfig={pricingConfig}
          subscription={advertiserSubscription}
          onUpgradeTier={handleSelectListingTier}
          onBuyExtraSlot={handleAddExtraListingCredit}
          onClose={() => {
            setCreateListingOpen(false);
            setEditingItem(null);
          }}
          onCreate={handleCreateListing}
          onSaveEdit={handleUpdateListing}
        />
      )}

      {profileModalOpen && (
        <AdvertiserProfileModal
          owner={currentUserOwner}
          onSave={handleSaveOwnerProfile}
          onClose={() => setProfileModalOpen(false)}
        />
      )}

      {promoteModalOpen && (
        <PromoteListingModal
          myListings={myListings}
          initialListingId={promoteInitialListingId}
          pricingConfig={pricingConfig}
          onConfirmPromote={handleConfirmPromoteListing}
          onRemoveFeatured={handleRemoveFeaturedListing}
          onCreateNewListing={() => {
            setEditingItem(null);
            setCreateListingOpen(true);
          }}
          onClose={() => {
            setPromoteModalOpen(false);
            setPromoteInitialListingId(null);
          }}
        />
      )}

      {priceAlertModalItem && (
        <PriceAlertModal
          item={priceAlertModalItem}
          existingAlert={
            priceAlerts.find((a) => a.equipmentId === priceAlertModalItem.id) ?? null
          }
          defaultEmail={
            reminderSettings.recipientEmail ||
            currentUserOwner.email ||
            DEFAULT_EMAIL_RECIPIENT
          }
          onSaveAlert={handleSavePriceAlert}
          onRemoveAlert={handleRemovePriceAlert}
          onClose={() => setPriceAlertModalItem(null)}
        />
      )}

      {reportModalItem && (
        <ReportListingModal
          item={reportModalItem}
          owner={ownerMap.get(reportModalItem.ownerId) ?? owners[0]}
          onReportSubmitted={(receipt: SubmitListingReportResponse) => {
            setReportedListingIds((prev) =>
              prev.includes(receipt.equipmentId) ? prev : [...prev, receipt.equipmentId]
            );
            showToast(`Prijava ${receipt.id} je poslata moderatorskom timu.`);
          }}
          onClose={() => setReportModalItem(null)}
        />
      )}

      {adminPricingModalOpen && (
        <AdminPricingModal
          pricingConfig={pricingConfig}
          adminToken={adminToken}
          initialTab={adminModalInitialTab}
          onChangeAdminToken={setAdminToken}
          onPricingUpdated={(updated) => {
            setPricingConfig(updated);
            showToast('Administrator je ažurirao cene paketa i istaknutih oglasa.');
          }}
          onHiddenListingsChanged={(nextHiddenIds, feedbackMessage) => {
            setHiddenListingIds(nextHiddenIds);
            const nextHiddenSet = new Set(nextHiddenIds);
            setCompareIds((prev) => prev.filter((id) => !nextHiddenSet.has(id)));
            if (feedbackMessage) {
              showToast(feedbackMessage);
            }
          }}
          onInspectListing={(equipmentId) => {
            setActiveView('catalog');
            setSelectedOwnerId(null);
            handleOpenListing(equipmentId);
          }}
          onClose={() => setAdminPricingModalOpen(false)}
        />
      )}
    </div>
  );
}
