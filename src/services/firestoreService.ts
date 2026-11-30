import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { GENERATED_IMAGES } from '../data/seedData';
import type {
  BidItem,
  BidSource,
  DemandStatus,
  LivestockGender,
  LivestockItem,
  LivestockPurpose,
  LivestockSpecies,
  LivestockStatus,
  UpdateCategory,
  UserPrivateProfile,
  UserRole,
} from '../types';

function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export const ADMIN_BOOTSTRAP_EMAIL = 'd00954173@gmail.com';

function detectDeviceName(): string {
  if (typeof navigator === 'undefined') return 'Web Brauzer';
  const ua = navigator.userAgent || '';
  const os = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Mac OS X/i.test(ua)
    ? 'macOS'
    : /Windows/i.test(ua)
    ? 'Windows'
    : /Linux/i.test(ua)
    ? 'Linux'
    : 'Qurilma';
  const browser = /Edg/i.test(ua)
    ? 'Edge'
    : /Chrome/i.test(ua)
    ? 'Chrome'
    : /Safari/i.test(ua)
    ? 'Safari'
    : /Firefox/i.test(ua)
    ? 'Firefox'
    : 'Brauzer';
  return `${os} · ${browser}`.slice(0, 120);
}

function normalizeRoles(roles: UserRole[] | undefined, fallback: UserRole): UserRole[] {
  const valid = (roles || []).filter(
    (r): r is UserRole => r === 'fermer' || r === 'olib_sotar' || r === 'xaridor'
  );
  const unique = Array.from(new Set(valid));
  return unique.length > 0 ? unique.slice(0, 3) : [fallback];
}

export async function ensureUserProfile(user: User): Promise<UserPrivateProfile> {
  const userRef = doc(db, 'users', user.uid);
  const farmRef = doc(db, 'farms', user.uid);

  let existingProfile: UserPrivateProfile | null = null;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      existingProfile = snap.data() as UserPrivateProfile;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
  }

  if (existingProfile) {
    // Ensure farms/{uid} document exists for older pre-Stage-1 accounts
    try {
      const farmSnap = await getDoc(farmRef);
      if (!farmSnap.exists()) {
        const rolesList = normalizeRoles(existingProfile.roles, existingProfile.role);
        await writeBatch(db)
          .set(farmRef, {
            ownerUid: user.uid,
            ownerName: clampString(existingProfile.displayName, 80) || 'Fermer',
            barnName: clampString(existingProfile.barnName, 100) || 'Elektron Molxona',
            region: clampString(existingProfile.region, 80) || 'Toshkent viloyati',
            district: clampString(existingProfile.district || '', 80),
            locationText: clampString(existingProfile.region, 160),
            coverImageUrl: '',
            yearsActive: 1,
            roles: rolesList,
            verifiedBadge: false,
            vetBadge: false,
            ratingAvg: 0,
            reviewCount: 0,
            completedDealsCount: 0,
            bio: clampString(existingProfile.bio || '', 500),
            visibility: 'public',
            updatedAt: serverTimestamp(),
          })
          .commit();
      }
    } catch {
      // Non-fatal if farm doc already exists or is unavailable
    }
    return existingProfile;
  }

  const displayName = clampString(user.displayName || 'Fermer', 80) || 'Fermer';
  const email = clampString(user.email || 'user@chorvalive.uz', 160);
  const barnName = clampString(`${displayName} Molxonasi`, 100);
  const region = 'Toshkent viloyati';
  const role: UserRole = 'fermer';
  const roles: UserRole[] = ['fermer'];

  const batch = writeBatch(db);
  batch.set(userRef, {
    uid: user.uid,
    displayName,
    email,
    phone: '',
    phoneVerified: false,
    barnName,
    region,
    district: '',
    role,
    roles,
    twoFactorEnabled: false,
    verificationStatus: 'none',
    passportDocUrl: '',
    barnAddressPrivate: '',
    vetVerified: false,
    bio: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'barns', user.uid), {
    ownerUid: user.uid,
    ownerName: displayName,
    barnName,
    region,
    district: '',
    role,
    roles,
    verifiedBadge: false,
    vetBadge: false,
    bio: '',
    visibility: 'public',
    updatedAt: serverTimestamp(),
  });
  batch.set(farmRef, {
    ownerUid: user.uid,
    ownerName: displayName,
    barnName,
    region,
    district: '',
    locationText: region,
    coverImageUrl: '',
    yearsActive: 1,
    roles,
    verifiedBadge: false,
    vetBadge: false,
    ratingAvg: 0,
    reviewCount: 0,
    completedDealsCount: 0,
    bio: '',
    visibility: 'public',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }

  return {
    uid: user.uid,
    displayName,
    email,
    phone: '',
    phoneVerified: false,
    barnName,
    region,
    district: '',
    role,
    roles,
    twoFactorEnabled: false,
    verificationStatus: 'none',
    passportDocUrl: '',
    barnAddressPrivate: '',
    vetVerified: false,
    bio: '',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

export async function updateUserProfile(
  uid: string,
  input: {
    displayName: string;
    phone: string;
    barnName: string;
    region: string;
    district?: string;
    role: UserRole;
    roles?: UserRole[];
    twoFactorEnabled?: boolean;
    bio: string;
  }
): Promise<void> {
  const displayName = clampString(input.displayName, 80) || 'Fermer';
  const phone = clampString(input.phone, 32);
  const barnName = clampString(input.barnName, 100);
  const region = clampString(input.region, 80);
  const district = clampString(input.district || '', 80);
  const bio = clampString(input.bio, 500);
  const roles = normalizeRoles(input.roles, input.role);
  const primaryRole = roles[0];

  if (barnName.length < 2 || region.length < 2) {
    throw new Error("Molxona nomi va viloyat kamida 2 ta belgidan iborat bo'lishi kerak.");
  }

  const batch = writeBatch(db);
  const userPatch: Record<string, unknown> = {
    displayName,
    phone,
    barnName,
    region,
    district,
    role: primaryRole,
    roles,
    bio,
    updatedAt: serverTimestamp(),
  };
  if (typeof input.twoFactorEnabled === 'boolean') {
    userPatch.twoFactorEnabled = input.twoFactorEnabled;
  }

  batch.update(doc(db, 'users', uid), userPatch);
  batch.update(doc(db, 'barns', uid), {
    ownerName: displayName,
    barnName,
    region,
    district,
    role: primaryRole,
    roles,
    bio,
    updatedAt: serverTimestamp(),
  });

  // Update farms/{uid} if present
  try {
    const farmSnap = await getDoc(doc(db, 'farms', uid));
    if (farmSnap.exists()) {
      batch.update(doc(db, 'farms', uid), {
        ownerName: displayName,
        barnName,
        region,
        district,
        locationText: district ? `${region}, ${district}` : region,
        roles,
        bio,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Skip farm patch if unreachable
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function writeAuditLog(params: {
  actorUid: string;
  action: string;
  targetPath: string;
  summary: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'audit_logs'), {
      actorUid: params.actorUid,
      action: clampString(params.action, 80),
      targetPath: clampString(params.targetPath, 160),
      summary: clampString(params.summary, 400),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'audit_logs');
  }
}

export async function markPhoneVerified(uid: string, normalizedPhone: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      phone: clampString(normalizedPhone, 32),
      phoneVerified: true,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorUid: uid,
      action: 'phone_otp_verified',
      targetPath: `users/${uid}`,
      summary: `Telefon raqami SMS OTP orqali tasdiqlandi (${normalizedPhone.slice(0, 7)}***${normalizedPhone.slice(-2)})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function toggleTwoFactorAuth(uid: string, enabled: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      twoFactorEnabled: enabled,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorUid: uid,
      action: enabled ? '2fa_enabled' : '2fa_disabled',
      targetPath: `users/${uid}`,
      summary: enabled ? 'Ikki bosqichli himoya (2FA) yoqildi' : "Ikki bosqichli himoya (2FA) o'chirildi",
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function submitProfileVerification(
  uid: string,
  passportDocUrl: string,
  barnAddressPrivate: string
): Promise<void> {
  const safeDoc = passportDocUrl.slice(0, 350000);
  const safeAddress = clampString(barnAddressPrivate, 200);
  if (!safeDoc || safeAddress.length < 5) {
    throw new Error("Shaxsni tasdiqlovchi hujjat rasmi va aniq molxona manzili kiritilishi shart.");
  }

  try {
    await updateDoc(doc(db, 'users', uid), {
      verificationStatus: 'pending',
      passportDocUrl: safeDoc,
      barnAddressPrivate: safeAddress,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorUid: uid,
      action: 'profile_verification_submitted',
      targetPath: `users/${uid}`,
      summary: 'Tasdiqlangan profil uchun maxfiy hujjat va manzil yuborildi',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function submitRoleRequest(params: {
  profile: UserPrivateProfile;
  requestedRole: 'veterinar' | 'fermer' | 'olib_sotar';
  credentialsNote: string;
  documentUrl: string;
}): Promise<string> {
  const note = clampString(params.credentialsNote, 500);
  if (note.length < 3) {
    throw new Error("Malaka yoki litsenziya ma'lumotini kamida 3 ta belgi bilan kiriting.");
  }
  try {
    const ref = await addDoc(collection(db, 'roles'), {
      userUid: params.profile.uid,
      userName: clampString(params.profile.displayName, 80) || 'Foydalanuvchi',
      requestedRole: params.requestedRole,
      credentialsNote: note,
      documentUrl: params.documentUrl.slice(0, 350000),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorUid: params.profile.uid,
      action: 'role_request_submitted',
      targetPath: `roles/${ref.id}`,
      summary: `${params.requestedRole} roli uchun ariza yuborildi`,
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'roles');
  }
}

export async function registerDeviceSession(uid: string): Promise<string> {
  const storageKey = `molbozor_session_id_${uid}`;
  const existingId = typeof window !== 'undefined' ? window.localStorage.getItem(storageKey) : null;
  if (existingId) {
    try {
      const snap = await getDoc(doc(db, 'sessions', existingId));
      if (snap.exists() && (snap.data() as { active?: boolean }).active) {
        await updateDoc(doc(db, 'sessions', existingId), {
          active: true,
          lastSeenAt: serverTimestamp(),
        });
        return existingId;
      }
    } catch {
      // Create a fresh session document below
    }
  }

  const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '').slice(0, 240) : '';
  try {
    const ref = await addDoc(collection(db, 'sessions'), {
      ownerUid: uid,
      deviceName: detectDeviceName(),
      userAgent: ua,
      active: true,
      createdAt: serverTimestamp(),
      lastSeenAt: serverTimestamp(),
    });
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(storageKey, ref.id);
    }
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'sessions');
  }
}

export async function revokeDeviceSession(sessionId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'sessions', sessionId), {
      active: false,
      lastSeenAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `sessions/${sessionId}`);
  }
}

export async function revokeAllUserSessions(uid: string, sessionIds: string[]): Promise<void> {
  const batch = writeBatch(db);
  for (const id of sessionIds) {
    batch.update(doc(db, 'sessions', id), {
      active: false,
      lastSeenAt: serverTimestamp(),
    });
  }
  try {
    if (sessionIds.length > 0) {
      await batch.commit();
    }
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(`molbozor_session_id_${uid}`);
    }
    await writeAuditLog({
      actorUid: uid,
      action: 'logout_all_devices',
      targetPath: `users/${uid}`,
      summary: `Barcha qurilmalardan chiqish bajarildi (${sessionIds.length} ta sessiya yopildi)`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'sessions');
  }
}

export async function adminReviewProfileVerification(params: {
  adminUid: string;
  targetUid: string;
  approve: boolean;
}): Promise<void> {
  const { adminUid, targetUid, approve } = params;
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUid), {
    verificationStatus: approve ? 'verified' : 'rejected',
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'barns', targetUid), {
    verifiedBadge: approve,
    updatedAt: serverTimestamp(),
  });

  try {
    const farmSnap = await getDoc(doc(db, 'farms', targetUid));
    if (farmSnap.exists()) {
      batch.update(doc(db, 'farms', targetUid), {
        verifiedBadge: approve,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Ignore if farm doc does not exist yet
  }

  try {
    await batch.commit();
    await writeAuditLog({
      actorUid: adminUid,
      action: approve ? 'admin_verify_profile_approved' : 'admin_verify_profile_rejected',
      targetPath: `users/${targetUid}`,
      summary: approve
        ? 'Admin foydalanuvchi profilini tasdiqladi (Tasdiqlangan profil)'
        : 'Admin foydalanuvchi tasdiqlash so\'rovini rad etdi',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function adminReviewRoleRequest(params: {
  adminUid: string;
  requestId: string;
  userUid: string;
  requestedRole: 'veterinar' | 'fermer' | 'olib_sotar';
  approve: boolean;
}): Promise<void> {
  const { adminUid, requestId, userUid, requestedRole, approve } = params;
  const batch = writeBatch(db);
  batch.update(doc(db, 'roles', requestId), {
    status: approve ? 'approved' : 'rejected',
    updatedAt: serverTimestamp(),
  });

  if (requestedRole === 'veterinar') {
    batch.update(doc(db, 'users', userUid), {
      vetVerified: approve,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'barns', userUid), {
      vetBadge: approve,
      updatedAt: serverTimestamp(),
    });
    try {
      const farmSnap = await getDoc(doc(db, 'farms', userUid));
      if (farmSnap.exists()) {
        batch.update(doc(db, 'farms', userUid), {
          vetBadge: approve,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-fatal
    }
  }

  try {
    await batch.commit();
    await writeAuditLog({
      actorUid: adminUid,
      action: approve ? 'admin_role_approved' : 'admin_role_rejected',
      targetPath: `roles/${requestId}`,
      summary: `${requestedRole} roli arizasi ${approve ? 'tasdiqlandi' : 'rad etildi'}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `roles/${requestId}`);
  }
}

export interface LivestockInput {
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
  visibility?: 'public' | 'private';
}

export async function createLivestock(
  profile: UserPrivateProfile,
  input: LivestockInput
): Promise<string> {
  const status: LivestockStatus = input.purpose === 'boqilmoqda' ? 'fattening' : 'active';
  const payload = {
    ownerUid: profile.uid,
    ownerName: clampString(profile.displayName, 80) || 'Fermer',
    barnName: clampString(profile.barnName, 100) || 'Elektron Molxona',
    title: clampString(input.title, 120),
    species: input.species,
    breed: clampString(input.breed, 80),
    gender: input.gender,
    ageMonths: clampNumber(input.ageMonths, 1, 360),
    weightKg: clampNumber(input.weightKg, 1, 2500),
    purpose: input.purpose,
    feedingPlan: clampString(input.feedingPlan, 500),
    dailyGainGrams: clampNumber(input.dailyGainGrams, 0, 5000),
    askingPriceUzs: clampNumber(input.askingPriceUzs, 10000, 10000000000),
    region: clampString(input.region || profile.region, 80),
    description: clampString(input.description, 1500),
    imageUrl: input.imageUrl.slice(0, 350000),
    videoUrl: clampString(input.videoUrl, 500),
    status,
    visibility: input.visibility || 'public',
    highestBidUzs: 0,
    bidCount: 0,
    lastBidId: '',
    soldPriceUzs: 0,
    soldToUid: '',
    soldToName: '',
    saleId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'livestock'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'livestock');
  }
}

export async function updateLivestock(
  listingId: string,
  input: Omit<LivestockInput, 'species' | 'gender'>
): Promise<void> {
  const status: LivestockStatus = input.purpose === 'boqilmoqda' ? 'fattening' : 'active';
  const payload = {
    title: clampString(input.title, 120),
    breed: clampString(input.breed, 80),
    ageMonths: clampNumber(input.ageMonths, 1, 360),
    weightKg: clampNumber(input.weightKg, 1, 2500),
    purpose: input.purpose,
    feedingPlan: clampString(input.feedingPlan, 500),
    dailyGainGrams: clampNumber(input.dailyGainGrams, 0, 5000),
    askingPriceUzs: clampNumber(input.askingPriceUzs, 10000, 10000000000),
    region: clampString(input.region, 80),
    description: clampString(input.description, 1500),
    imageUrl: input.imageUrl.slice(0, 350000),
    videoUrl: clampString(input.videoUrl, 500),
    status,
    visibility: input.visibility || 'public',
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'livestock', listingId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `livestock/${listingId}`);
  }
}

export async function deleteLivestock(listingId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'livestock', listingId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `livestock/${listingId}`);
  }
}

export async function placeBidAtomic(params: {
  listing: LivestockItem;
  buyerUid: string;
  buyerName: string;
  buyerNote: string;
  offerAmountUzs: number;
  source: BidSource;
}): Promise<string> {
  const { listing, buyerUid, buyerName, buyerNote, offerAmountUzs, source } = params;
  const safeOffer = clampNumber(offerAmountUzs, 10000, 10000000000);
  const newHighest = safeOffer > listing.highestBidUzs ? safeOffer : listing.highestBidUzs;

  const bidRef = doc(collection(db, 'bids'));
  const listingRef = doc(db, 'livestock', listing.id);

  const batch = writeBatch(db);
  batch.set(bidRef, {
    listingId: listing.id,
    listingTitle: clampString(listing.title, 120),
    sellerUid: listing.ownerUid,
    buyerUid,
    buyerName: clampString(buyerName, 80) || 'Xaridor',
    buyerNote: clampString(buyerNote, 400),
    offerAmountUzs: safeOffer,
    source,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(listingRef, {
    highestBidUzs: newHighest,
    bidCount: listing.bidCount + 1,
    lastBidId: bidRef.id,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return bidRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bids/${bidRef.id}`);
  }
}

export async function acceptBidAndCompleteSale(params: {
  listing: LivestockItem;
  winningBid: BidItem;
  otherPendingBids: BidItem[];
}): Promise<string> {
  const { listing, winningBid, otherPendingBids } = params;
  const saleRef = doc(collection(db, 'sales'));
  const listingRef = doc(db, 'livestock', listing.id);
  const winningBidRef = doc(db, 'bids', winningBid.id);

  const batch = writeBatch(db);

  batch.set(saleRef, {
    listingId: listing.id,
    bidId: winningBid.id,
    sellerUid: listing.ownerUid,
    buyerUid: winningBid.buyerUid,
    buyerName: clampString(winningBid.buyerName, 80),
    animalTitle: clampString(listing.title, 120),
    species: listing.species,
    breed: clampString(listing.breed, 80),
    weightKg: listing.weightKg,
    askingPriceUzs: listing.askingPriceUzs,
    finalPriceUzs: winningBid.offerAmountUzs,
    region: clampString(listing.region, 80),
    soldAt: serverTimestamp(),
  });

  batch.update(listingRef, {
    status: 'sold',
    soldPriceUzs: winningBid.offerAmountUzs,
    soldToUid: winningBid.buyerUid,
    soldToName: clampString(winningBid.buyerName, 80),
    saleId: saleRef.id,
    updatedAt: serverTimestamp(),
  });

  batch.update(winningBidRef, {
    status: 'accepted',
    updatedAt: serverTimestamp(),
  });

  for (const bid of otherPendingBids) {
    if (bid.id !== winningBid.id && bid.status === 'pending') {
      batch.update(doc(db, 'bids', bid.id), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
    return saleRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `sales/${saleRef.id}`);
  }
}

export async function rejectBid(bidId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'bids', bidId), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bids/${bidId}`);
  }
}

export async function createBarnUpdate(
  profile: UserPrivateProfile,
  input: {
    listingId: string;
    listingTitle: string;
    category: UpdateCategory;
    content: string;
    imageUrl: string;
    videoUrl: string;
  }
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'barnUpdates'), {
      ownerUid: profile.uid,
      ownerName: clampString(profile.displayName, 80) || 'Fermer',
      barnName: clampString(profile.barnName, 100) || 'Elektron Molxona',
      listingId: clampString(input.listingId, 128),
      listingTitle: clampString(input.listingTitle, 120),
      category: input.category,
      content: clampString(input.content, 1200),
      imageUrl: input.imageUrl.slice(0, 350000),
      videoUrl: clampString(input.videoUrl, 500),
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'barnUpdates');
  }
}

export async function deleteBarnUpdate(updateId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'barnUpdates', updateId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `barnUpdates/${updateId}`);
  }
}

export async function createMarketReport(
  profile: UserPrivateProfile,
  input: {
    region: string;
    marketName: string;
    species: LivestockSpecies;
    liveWeightPriceUzs: number;
    meatPriceUzs: number;
    avgHeadPriceUzs: number;
    demandStatus: DemandStatus;
    summary: string;
  }
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'marketReports'), {
      authorUid: profile.uid,
      authorName: clampString(profile.displayName, 80) || 'Fermer',
      barnName: clampString(profile.barnName, 100),
      region: clampString(input.region, 80),
      marketName: clampString(input.marketName, 120),
      species: input.species,
      liveWeightPriceUzs: clampNumber(input.liveWeightPriceUzs, 1000, 5000000),
      meatPriceUzs: clampNumber(input.meatPriceUzs, 0, 5000000),
      avgHeadPriceUzs: clampNumber(input.avgHeadPriceUzs, 10000, 500000000),
      demandStatus: input.demandStatus,
      summary: clampString(input.summary, 1000),
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'marketReports');
  }
}

export async function deleteMarketReport(reportId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'marketReports', reportId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `marketReports/${reportId}`);
  }
}

export async function seedStarterHerdForUser(profile: UserPrivateProfile): Promise<void> {
  const samples: LivestockInput[] = [
    {
      title: 'Simmental boqilgan buqa — 510 kg',
      species: 'qoramol',
      breed: 'Simmental',
      gender: 'erkak',
      ageMonths: 20,
      weightKg: 510,
      purpose: 'soyish_gosht',
      feedingPlan: "Kuniga 5.5 kg makkajo'xori yormasi, 3.5 kg kepak, 8 kg beda va mineral tuz.",
      dailyGainGrams: 1280,
      askingPriceUzs: 27800000,
      region: profile.region,
      description: "Go'shtga tayyor, 3.5 oy bog'lab yemlangan. Veterinariya nazoratidan o'tgan.",
      imageUrl: GENERATED_IMAGES.simmental,
      videoUrl: '',
    },
    {
      title: 'Angus yosh buqacha — intensiv boqilmoqda',
      species: 'qoramol',
      breed: 'Aberdin-Angus',
      gender: 'erkak',
      ageMonths: 13,
      weightKg: 345,
      purpose: 'boqilmoqda',
      feedingPlan: "Makkajo'xori silosi 10 kg, arpa yormasi 3 kg, soya shroti 1.2 kg, sifatli beda.",
      dailyGainGrams: 1420,
      askingPriceUzs: 19600000,
      region: profile.region,
      description: "Keyingi oy oxirida so'yish vazniga yetadi. Oldindan narx taklif qilib band qilish mumkin.",
      imageUrl: GENERATED_IMAGES.angus,
      videoUrl: '',
    },
    {
      title: "Hisori zotli semiz qo'chqor — 88 kg",
      species: 'qoy',
      breed: 'Hisori',
      gender: 'erkak',
      ageMonths: 14,
      weightKg: 88,
      purpose: 'sotuvda',
      feedingPlan: "Arpa doni, bug'doy kepagi va quruq tog' bedasi bilan boqilgan.",
      dailyGainGrams: 290,
      askingPriceUzs: 5200000,
      region: profile.region,
      description: "Sog'lom, yirik dumbali qo'chqor. Kelishilgan narxda darhol topshiriladi.",
      imageUrl: GENERATED_IMAGES.hisori,
      videoUrl: '',
    },
  ];

  for (const sample of samples) {
    await createLivestock(profile, sample);
  }
}
