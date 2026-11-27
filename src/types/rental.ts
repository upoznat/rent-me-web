import { SaleGroup } from '../data/saleGroups';
import { RentalGroup } from '../data/rentalGroups';

export type MarketplaceSection = 'iznajmljivanje' | 'kupovina_prodaja' | 'usluge';

export type EquipmentCategory =
  | 'Sve'
  | RentalGroup
  | SaleGroup
  | 'Majstorske usluge'
  | 'Foto i video produkcija'
  | 'Transport i selidbe'
  | 'Servis i održavanje';

export type City = 'Svi gradovi' | (string & {});

export interface OwnerProfile {
  id: string;
  name: string;
  city: string;
  phone?: string;
  email?: string;
  avatarUrl?: string;
  bio?: string;
  memberSince: string;
  verifiedId: boolean;
  verifiedPhone: boolean;
  positiveRatings: number;
  negativeRatings: number;
  averageRating: number;
  completedRentals: number;
  disputesCount?: number;
  responseTime: string;
}

export interface EquipmentSpec {
  label: string;
  value: string;
}

export type RentalUnit = 'hour' | 'day' | 'month' | 'year';

export type RentalRates = Record<RentalUnit, number>;

export type FeaturedPlanId = 'featured-7' | 'featured-14' | 'featured-30';

export interface PriceHistoryPoint {
  date: string; // YYYY-MM-DD
  price: number;
  note?: string;
}

export interface EquipmentItem {
  id: string;
  section: MarketplaceSection;
  title: string;
  category: Exclude<EquipmentCategory, 'Sve'>;
  city: Exclude<City, 'Svi gradovi'>;
  district: string;
  coordinates?: { lat: number; lng: number };
  pricePerDay: number;
  rates?: RentalRates;
  salePrice?: number;
  serviceRate?: number;
  servicePricingLabel?: string;
  deposit: number;
  condition:
    | 'Novo'
    | 'Kao novo'
    | 'Odlično stanje'
    | 'Korišćeno, potpuno ispravno'
    | 'Verifikovan izvođač';
  description: string;
  imageUrl: string;
  images?: string[];
  ownerId: string;
  specs: EquipmentSpec[];
  pickupNote: string;
  minDays: number;
  createdAt: string;
  availabilityUpdatedAt?: string;
  lastReminderSentAt?: string;
  available: boolean;
  viewsCount?: number;
  favoritesCount?: number;
  isFeatured?: boolean;
  featuredPlanId?: FeaturedPlanId;
  featuredUntil?: string;
  featuredActivatedAt?: string;
  featuredPricePaidRsd?: number;
  priceHistory?: PriceHistoryPoint[];
}

export type ReviewReplyAuthorRole = 'oglasivac' | 'korisnik';

export interface ReviewReply {
  id: string;
  authorRole: ReviewReplyAuthorRole;
  authorName: string;
  text: string;
  date: string;
  editedAt?: string;
}

export interface Review {
  id: string;
  orderId: string;
  equipmentId: string;
  equipmentTitle: string;
  ownerId: string;
  ownerName: string;
  authorName: string;
  authorRole: 'Zakupac' | 'Vlasnik';
  authorCity?: string;
  authorVerified?: boolean;
  sentiment: 'positive' | 'negative';
  overallRating: number;
  accuracyRating: number;
  communicationRating: number;
  conditionRating: number;
  justification: string;
  comment: string;
  date: string;
  verifiedTransaction: boolean;
  replies?: ReviewReply[];
}

export type PaymentMethod = 'card' | 'ips_qr' | 'wallet';

export interface ChatMessage {
  id: string;
  sender: 'me' | 'other';
  text: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  equipmentId: string;
  equipmentTitle: string;
  equipmentImage: string;
  priceLabel: string;
  participantId: string;
  participantName: string;
  participantCity: string;
  participantPhone?: string;
  participantVerifiedPhone: boolean;
  role: 'moj_oglas' | 'moj_upit';
  unreadCount: number;
  updatedAt: string;
  messages: ChatMessage[];
}

export type AppView =
  | 'catalog'
  | 'my_listings'
  | 'favorites'
  | 'trust'
  | 'messages'
  | 'reviews';
