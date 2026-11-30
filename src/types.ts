import type { Timestamp } from 'firebase/firestore';

export type Language = 'uz' | 'ru';
export type Currency = 'UZS' | 'USD';

export type UserRole = 'fermer' | 'olib_sotar' | 'xaridor';
export type VerificationStatus = 'none' | 'pending' | 'verified' | 'rejected';
export type RequestedRoleType = 'veterinar' | 'fermer' | 'olib_sotar';
export type LivestockSpecies = 'qoramol' | 'qoy' | 'echki' | 'ot' | 'tuya' | 'parranda';
export type LivestockGender = 'erkak' | 'urgochi';
export type LivestockPurpose = 'sotuvda' | 'soyish_gosht' | 'boqilmoqda';
export type LivestockStatus = 'active' | 'fattening' | 'sold';
export type UpdateCategory = 'yemlash' | 'vazn' | 'emlash' | 'umumiy';
export type BidSource = 'online' | 'offline_recorded';
export type BidStatus = 'pending' | 'accepted' | 'rejected';
export type DemandStatus = 'faol' | 'ortacha' | 'sust';

export interface UserPrivateProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  phoneVerified?: boolean;
  barnName: string;
  region: string;
  district?: string;
  role: UserRole;
  roles?: UserRole[];
  twoFactorEnabled?: boolean;
  verificationStatus?: VerificationStatus;
  passportDocUrl?: string;
  barnAddressPrivate?: string;
  vetVerified?: boolean;
  bio: string;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface PublicBarn {
  ownerUid: string;
  ownerName: string;
  barnName: string;
  region: string;
  district?: string;
  role: UserRole;
  roles?: UserRole[];
  verifiedBadge?: boolean;
  vetBadge?: boolean;
  bio: string;
  visibility: 'public';
  updatedAt: Timestamp | Date;
}

export interface FarmProfile {
  ownerUid: string;
  ownerName: string;
  barnName: string;
  region: string;
  district: string;
  locationText: string;
  coverImageUrl: string;
  yearsActive: number;
  roles: UserRole[];
  verifiedBadge: boolean;
  vetBadge: boolean;
  ratingAvg: number;
  reviewCount: number;
  completedDealsCount: number;
  bio: string;
  visibility: 'public';
  updatedAt: Timestamp | Date;
}

export interface RoleRequestItem {
  id: string;
  userUid: string;
  userName: string;
  requestedRole: RequestedRoleType;
  credentialsNote: string;
  documentUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface UserSessionItem {
  id: string;
  ownerUid: string;
  deviceName: string;
  userAgent: string;
  active: boolean;
  createdAt: Timestamp | Date;
  lastSeenAt: Timestamp | Date;
}

export interface AuditLogItem {
  id: string;
  actorUid: string;
  action: string;
  targetPath: string;
  summary: string;
  createdAt: Timestamp | Date;
}

export interface LivestockItem {
  id: string;
  ownerUid: string;
  ownerName: string;
  barnName: string;
  title: string;
  species: LivestockSpecies;
  breed: string;
  gender: LivestockGender;
  ageMonths: number;
  weightKg: number;
  purpose: LivestockPurpose;
  feedingPlan: string;
  dailyGainGrams: number;
  askingPriceUzs: number;
  region: string;
  description: string;
  imageUrl: string;
  videoUrl: string;
  status: LivestockStatus;
  visibility: 'public' | 'private';
  highestBidUzs: number;
  bidCount: number;
  lastBidId: string;
  soldPriceUzs: number;
  soldToUid: string;
  soldToName: string;
  saleId: string;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
  isShowcase?: boolean;
}

export interface BarnUpdateItem {
  id: string;
  ownerUid: string;
  ownerName: string;
  barnName: string;
  listingId: string;
  listingTitle: string;
  category: UpdateCategory;
  content: string;
  imageUrl: string;
  videoUrl: string;
  visibility: 'public';
  createdAt: Timestamp | Date;
  isShowcase?: boolean;
}

export interface BidItem {
  id: string;
  listingId: string;
  listingTitle: string;
  sellerUid: string;
  buyerUid: string;
  buyerName: string;
  buyerNote: string;
  offerAmountUzs: number;
  source: BidSource;
  status: BidStatus;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface SaleItem {
  id: string;
  listingId: string;
  bidId: string;
  sellerUid: string;
  buyerUid: string;
  buyerName: string;
  animalTitle: string;
  species: LivestockSpecies;
  breed: string;
  weightKg: number;
  askingPriceUzs: number;
  finalPriceUzs: number;
  region: string;
  soldAt: Timestamp | Date;
}

export interface MarketReportItem {
  id: string;
  authorUid: string;
  authorName: string;
  barnName: string;
  region: string;
  marketName: string;
  species: LivestockSpecies;
  liveWeightPriceUzs: number;
  meatPriceUzs: number;
  avgHeadPriceUzs: number;
  demandStatus: DemandStatus;
  summary: string;
  visibility: 'public';
  createdAt: Timestamp | Date;
  isShowcase?: boolean;
}
