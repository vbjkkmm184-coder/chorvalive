import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { CheckCircle2 } from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  logoutUser,
  OperationType,
  signInWithGoogle,
} from './firebase';
import {
  SHOWCASE_BARN_UPDATES,
  SHOWCASE_LIVESTOCK,
  SHOWCASE_MARKET_REPORTS,
} from './data/seedData';
import { T, USD_RATE_UZS } from './i18n';
import {
  acceptBidAndCompleteSale,
  createBarnUpdate,
  createLivestock,
  createMarketReport,
  deleteBarnUpdate,
  deleteLivestock,
  deleteMarketReport,
  ensureUserProfile,
  placeBidAtomic,
  rejectBid,
  seedStarterHerdForUser,
  updateLivestock,
  updateUserProfile,
} from './services/firestoreService';
import type {
  BarnUpdateItem,
  BidItem,
  Currency,
  Language,
  LivestockItem,
  MarketReportItem,
  SaleItem,
  UserPrivateProfile,
} from './types';
import { ElectronicBarnView } from './components/ElectronicBarnView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LivestockDetailModal } from './components/LivestockDetailModal';
import { MarketplaceView } from './components/MarketplaceView';
import { MarketPulseView } from './components/MarketPulseView';
import { ProfileStatsView } from './components/ProfileStatsView';
import {
  SimpleRegistrationModal,
  type SimpleRegistrationData,
} from './components/SimpleRegistrationModal';

type ActiveView = 'market' | 'barn' | 'pulse' | 'stats';

function toMillis(val: unknown): number {
  if (!val) return 0;
  if (val instanceof Date) return val.getTime();
  if (
    typeof val === 'object' &&
    val !== null &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function MolxonaApp() {
  const [view, setView] = useState<ActiveView>('market');
  const [lang, setLang] = useState<Language>('uz');
  const [currency, setCurrency] = useState<Currency>('UZS');

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserPrivateProfile | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const pendingRegRef = useRef<SimpleRegistrationData | null>(null);

  // Live Firestore collections
  const [liveLivestock, setLiveLivestock] = useState<LivestockItem[]>([]);
  const [liveBarnUpdates, setLiveBarnUpdates] = useState<BarnUpdateItem[]>([]);
  const [liveMarketReports, setLiveMarketReports] = useState<MarketReportItem[]>([]);
  const [incomingBids, setIncomingBids] = useState<BidItem[]>([]);
  const [outgoingBids, setOutgoingBids] = useState<BidItem[]>([]);
  const [mySales, setMySales] = useState<SaleItem[]>([]);

  // Local showcase bid overrides so visitors can test bidding on showcase items seamlessly
  const [showcaseOverrides, setShowcaseOverrides] = useState<
    Record<string, { highestBidUzs: number; bidCount: number }>
  >({});

  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string>('');

  const t = T[lang];

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? '' : prev));
    }, 3600);
  }

  // Auth listener & profile hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        try {
          let prof = await ensureUserProfile(user);
          const pending = pendingRegRef.current;
          if (pending) {
            pendingRegRef.current = null;
            await updateUserProfile(user.uid, {
              displayName: pending.displayName,
              phone: pending.phone,
              barnName: pending.barnName,
              region: pending.region,
              role: pending.role,
              roles: pending.roles,
              bio: prof.bio || '',
            });
            prof = {
              ...prof,
              displayName: pending.displayName,
              phone: pending.phone,
              barnName: pending.barnName,
              region: pending.region,
              role: pending.role,
              roles: pending.roles,
            };
            setShowRegisterModal(false);
          } else if (!prof.phone) {
            // Returning Google login without phone/role completed yet -> prompt simple form
            setShowRegisterModal(true);
          }
          setProfile(prof);
        } catch (err) {
          console.error('Failed to ensure profile:', err);
        }
      } else {
        setProfile(null);
        setLiveLivestock([]);
        setLiveBarnUpdates([]);
        setLiveMarketReports([]);
        setIncomingBids([]);
        setOutgoingBids([]);
        setMySales([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Attach Firestore real-time listeners ONLY when auth is ready and user is authenticated
  useEffect(() => {
    if (!authReady || !authUser) return;

    const unsubLivestock = onSnapshot(
      query(collection(db, 'livestock'), where('visibility', '==', 'public')),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<LivestockItem, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setLiveLivestock(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'livestock')
    );

    const unsubUpdates = onSnapshot(
      query(collection(db, 'barnUpdates'), where('visibility', '==', 'public')),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<BarnUpdateItem, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setLiveBarnUpdates(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'barnUpdates')
    );

    const unsubReports = onSnapshot(
      query(collection(db, 'marketReports'), where('visibility', '==', 'public')),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<MarketReportItem, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setLiveMarketReports(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'marketReports')
    );

    const unsubIncomingBids = onSnapshot(
      query(collection(db, 'bids'), where('sellerUid', '==', authUser.uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<BidItem, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setIncomingBids(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bids')
    );

    const unsubOutgoingBids = onSnapshot(
      query(collection(db, 'bids'), where('buyerUid', '==', authUser.uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<BidItem, 'id'>) }))
          .filter((b) => b.source === 'online')
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setOutgoingBids(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bids')
    );

    const unsubSales = onSnapshot(
      query(collection(db, 'sales'), where('sellerUid', '==', authUser.uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<SaleItem, 'id'>) }))
          .sort((a, b) => toMillis(b.soldAt) - toMillis(a.soldAt));
        setMySales(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'sales')
    );

    return () => {
      unsubLivestock();
      unsubUpdates();
      unsubReports();
      unsubIncomingBids();
      unsubOutgoingBids();
      unsubSales();
    };
  }, [authReady, authUser]);

  // Combined live + showcase datasets so the marketplace is always vibrant
  const allListings = useMemo(() => {
    const hydratedShowcase = SHOWCASE_LIVESTOCK.map((item) => {
      const ov = showcaseOverrides[item.id];
      return ov ? { ...item, highestBidUzs: ov.highestBidUzs, bidCount: ov.bidCount } : item;
    });
    return [...liveLivestock, ...hydratedShowcase];
  }, [liveLivestock, showcaseOverrides]);

  const allBarnUpdates = useMemo(
    () => [...liveBarnUpdates, ...SHOWCASE_BARN_UPDATES],
    [liveBarnUpdates]
  );

  const allMarketReports = useMemo(
    () => [...liveMarketReports, ...SHOWCASE_MARKET_REPORTS],
    [liveMarketReports]
  );

  const myLivestock = useMemo(
    () => (authUser ? liveLivestock.filter((i) => i.ownerUid === authUser.uid) : []),
    [liveLivestock, authUser]
  );

  const myBarnUpdates = useMemo(
    () => (authUser ? liveBarnUpdates.filter((u) => u.ownerUid === authUser.uid) : []),
    [liveBarnUpdates, authUser]
  );

  const selectedListing = useMemo(
    () => allListings.find((i) => i.id === selectedListingId) || null,
    [allListings, selectedListingId]
  );

  function openSimpleAuth() {
    setShowRegisterModal(true);
  }

  async function handleCompleteRegistration(data: SimpleRegistrationData) {
    if (authUser && profile) {
      await updateUserProfile(authUser.uid, {
        displayName: data.displayName,
        phone: data.phone,
        barnName: data.barnName,
        region: data.region,
        role: data.role,
        roles: data.roles,
        bio: profile.bio || '',
      });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: data.displayName,
              phone: data.phone,
              barnName: data.barnName,
              region: data.region,
              role: data.role,
              roles: data.roles,
            }
          : prev
      );
      setShowRegisterModal(false);
      showToast(
        lang === 'uz'
          ? "Ma'lumotlaringiz saqlandi! Xush kelibsiz!"
          : 'Данные сохранены! Добро пожаловать!'
      );
      return;
    }

    pendingRegRef.current = data;
    try {
      await signInWithGoogle();
      showToast(
        lang === 'uz'
          ? "Muvaffaqiyatli ro'yxatdan o'tdingiz!"
          : 'Вы успешно зарегистрировались!'
      );
    } catch (err) {
      pendingRegRef.current = null;
      console.error('Sign in failed:', err);
      throw new Error(
        lang === 'uz'
          ? 'Kirish bekor qilindi yoki xatolik yuz berdi.'
          : 'Вход отменен или произошла ошибка.'
      );
    }
  }

  async function handleQuickSignInExisting() {
    try {
      await signInWithGoogle();
      setShowRegisterModal(false);
      showToast(
        lang === 'uz' ? 'Tizimga muvaffaqiyatli kirdingiz!' : 'Вы успешно вошли в систему!'
      );
    } catch (err) {
      console.error('Sign in failed:', err);
      showToast(
        lang === 'uz'
          ? 'Kirish bekor qilindi yoki xatolik yuz berdi.'
          : 'Вход отменен или произошла ошибка.'
      );
    }
  }

  async function handleSignOut() {
    await logoutUser();
    showToast(lang === 'uz' ? 'Tizimdan chiqdingiz.' : 'Вы вышли из аккаунта.');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF9] text-[#17211B]">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E5E8E3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setView('market')}
            className="font-display text-xl font-bold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0 cursor-pointer"
          >
            ChorvaLive.uz
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                ['market', t.navMarket],
                ['barn', t.navBarn],
                ['pulse', t.navPulse],
                ['stats', t.navStats],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setView(key)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  view === key
                    ? 'text-[#17211B] border-[#1B4332] font-semibold'
                    : 'text-[#5E6D63] border-transparent hover:text-[#17211B]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {profile ? (
              <button
                type="button"
                onClick={() => setView('stats')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[180px] truncate cursor-pointer"
              >
                {profile.displayName}
              </button>
            ) : (
              <button
                type="button"
                onClick={openSimpleAuth}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'uz' ? "Ro'yxatdan o'tish" : 'Регистрация'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Utility Strip (Language UZ/RU, Currency UZS/USD, Mobile Nav) */}
      <div className="border-b border-[#E5E8E3] bg-[#F5F7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          {/* Mobile Section Tabs */}
          <div className="flex md:hidden items-center gap-1 overflow-x-auto">
            {(
              [
                ['market', t.navMarket],
                ['barn', t.navBarn],
                ['pulse', t.navPulse],
                ['stats', t.navStats],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setView(key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  view === key ? 'bg-[#1B4332] text-white' : 'text-[#4F5D54]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <p className="hidden md:block text-xs text-[#5E6D63] font-mono tabular-nums">
            1 USD = {USD_RATE_UZS.toLocaleString('ru-RU')} UZS
          </p>

          <div className="flex items-center gap-3 ml-auto">
            {/* Currency Segmented Toggle */}
            <div className="inline-flex items-center p-0.5 bg-[#E6EBE4] rounded-md text-xs font-medium">
              <button
                type="button"
                onClick={() => setCurrency('UZS')}
                className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap cursor-pointer ${
                  currency === 'UZS' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
                }`}
              >
                UZS
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap cursor-pointer ${
                  currency === 'USD' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
                }`}
              >
                USD
              </button>
            </div>

            {/* Language Segmented Toggle */}
            <div className="inline-flex items-center p-0.5 bg-[#E6EBE4] rounded-md text-xs font-medium">
              <button
                type="button"
                onClick={() => setLang('uz')}
                className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'uz' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
                }`}
              >
                O'zbek
              </button>
              <button
                type="button"
                onClick={() => setLang('ru')}
                className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'ru' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
                }`}
              >
                Русский
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-8">
        {view === 'market' && (
          <MarketplaceView
            lang={lang}
            currency={currency}
            listings={allListings}
            barnUpdates={allBarnUpdates}
            marketReports={allMarketReports}
            onSelectListing={(item) => setSelectedListingId(item.id)}
            onOpenBarn={() => setView('barn')}
            onOpenPulse={() => setView('pulse')}
          />
        )}

        {view === 'barn' && (
          <ElectronicBarnView
            lang={lang}
            currency={currency}
            profile={profile}
            myLivestock={myLivestock}
            incomingBids={incomingBids}
            myOutgoingBids={outgoingBids}
            myBarnUpdates={myBarnUpdates}
            onSignIn={openSimpleAuth}
            onCreateLivestock={async (input) => {
              if (!profile) return;
              await createLivestock(profile, input);
              showToast(
                lang === 'uz' ? "Yangi mol elektron molxonangizga qo'shildi!" : 'Животное добавлено в хлев!'
              );
            }}
            onUpdateLivestock={async (id, input) => {
              await updateLivestock(id, input);
              showToast(lang === 'uz' ? "Mol ma'lumotlari yangilandi." : 'Данные животного обновлены.');
            }}
            onDeleteLivestock={async (id) => {
              await deleteLivestock(id);
              showToast(lang === 'uz' ? "Mol ro'yxatdan o'chirildi." : 'Животное удалено из списка.');
            }}
            onSeedStarterHerd={async () => {
              if (!profile) return;
              await seedStarterHerdForUser(profile);
              showToast(
                lang === 'uz' ? "3 ta namunaviy mol molxonangizga qo'shildi!" : 'Добавлено 3 примера скота!'
              );
            }}
            onAcceptBid={async (listing, bid, otherPending) => {
              await acceptBidAndCompleteSale({ listing, winningBid: bid, otherPendingBids: otherPending });
              showToast(
                lang === 'uz'
                  ? "Sotuv yakunlandi va Statistika bo'limida saqlandi!"
                  : 'Продажа завершена и сохранена в статистике!'
              );
            }}
            onRejectBid={async (bidId) => {
              await rejectBid(bidId);
              showToast(lang === 'uz' ? 'Taklif rad etildi.' : 'Предложение отклонено.');
            }}
            onRecordOfflineBid={async (listing, buyerName, offerAmountUzs, note) => {
              if (!profile) return;
              await placeBidAtomic({
                listing,
                buyerUid: profile.uid,
                buyerName,
                buyerNote: note,
                offerAmountUzs,
                source: 'offline_recorded',
              });
              showToast(
                lang === 'uz' ? 'Xaridor taklifi qayd etildi.' : 'Предложение покупателя записано.'
              );
            }}
            onCreateBarnUpdate={async (input) => {
              if (!profile) return;
              await createBarnUpdate(profile, input);
              showToast(
                lang === 'uz' ? 'Molxona yangiligi chop etildi!' : 'Новость хлева опубликована!'
              );
            }}
            onDeleteBarnUpdate={async (id) => {
              await deleteBarnUpdate(id);
              showToast(lang === 'uz' ? "Yangilik o'chirildi." : 'Новость удалена.');
            }}
            onSelectListing={(item) => setSelectedListingId(item.id)}
          />
        )}

        {view === 'pulse' && (
          <MarketPulseView
            lang={lang}
            currency={currency}
            reports={allMarketReports}
            profile={profile}
            onSignIn={openSimpleAuth}
            onCreateReport={async (input) => {
              if (!profile) return;
              await createMarketReport(profile, input);
              showToast(
                lang === 'uz' ? "Mol bozori narxi va yangiligi qo'shildi!" : 'Сводка рынка опубликована!'
              );
            }}
            onDeleteReport={async (id) => {
              await deleteMarketReport(id);
              showToast(lang === 'uz' ? "Hisobot o'chirildi." : 'Сводка удалена.');
            }}
          />
        )}

        {view === 'stats' && (
          <ProfileStatsView
            key={profile?.uid || 'anon'}
            lang={lang}
            currency={currency}
            profile={profile}
            myLivestock={myLivestock}
            mySales={mySales}
            onSignIn={openSimpleAuth}
            onSignOut={handleSignOut}
            onUpdateProfile={async (input) => {
              if (!profile) return;
              await updateUserProfile(profile.uid, input);
              setProfile((prev) => (prev ? { ...prev, ...input } : prev));
              showToast(lang === 'uz' ? 'Molxona profili yangilandi!' : 'Профиль хлева обновлен!');
            }}
          />
        )}
      </main>

      {/* Quiet Clean Footer */}
      <footer className="border-t border-[#E5E8E3] bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5E6D63]">
          <p>{t.footerNote}</p>
          <p>© {new Date().getFullYear()} ChorvaLive.uz</p>
        </div>
      </footer>

      {/* Simple Registration Modal (Name, Phone, Role) */}
      {showRegisterModal && (
        <SimpleRegistrationModal
          lang={lang}
          initialName={profile?.displayName || ''}
          initialPhone={profile?.phone || '+998 '}
          initialRole={profile?.role || 'fermer'}
          initialRegion={profile?.region}
          isAlreadySignedIn={Boolean(authUser && profile)}
          onClose={() => setShowRegisterModal(false)}
          onSubmitRegistration={handleCompleteRegistration}
          onQuickSignInExisting={handleQuickSignInExisting}
        />
      )}

      {/* Livestock Detail & Bidding Modal */}
      {selectedListing && (
        <LivestockDetailModal
          listing={selectedListing}
          barnUpdates={allBarnUpdates}
          lang={lang}
          currency={currency}
          currentUserProfile={profile}
          onClose={() => setSelectedListingId(null)}
          onSignIn={openSimpleAuth}
          onGoToBarn={() => setView('barn')}
          onSubmitBid={async (offerAmountUzs, note) => {
            if (selectedListing.isShowcase) {
              setShowcaseOverrides((prev) => {
                const cur = prev[selectedListing.id] || {
                  highestBidUzs: selectedListing.highestBidUzs,
                  bidCount: selectedListing.bidCount,
                };
                return {
                  ...prev,
                  [selectedListing.id]: {
                    highestBidUzs: Math.max(cur.highestBidUzs, offerAmountUzs),
                    bidCount: cur.bidCount + 1,
                  },
                };
              });
              showToast(
                lang === 'uz' ? 'Namuna taklif qayd etildi.' : 'Демо-предложение записано.'
              );
              return;
            }
            if (!profile) return;
            await placeBidAtomic({
              listing: selectedListing,
              buyerUid: profile.uid,
              buyerName: profile.displayName,
              buyerNote: note,
              offerAmountUzs,
              source: 'online',
            });
            showToast(
              lang === 'uz' ? 'Narx taklifingiz yuborildi!' : 'Ваше предложение отправлено!'
            );
          }}
        />
      )}

      {/* Toast Feedback Banner */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#17211B] text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg inline-flex items-center gap-2 max-w-sm">
          <CheckCircle2 className="w-4 h-4 text-[#74C69D] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MolxonaApp />
    </ErrorBoundary>
  );
}
