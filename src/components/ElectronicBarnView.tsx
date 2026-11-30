import { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Gavel,
  ImagePlus,
  Newspaper,
  Plus,
  Sparkles,
  Trash2,
  Warehouse,
  X,
} from 'lucide-react';
import {
  formatMoney,
  formatShortDate,
  PURPOSE_LABELS,
  ROLE_LABELS,
  SPECIES_LABELS,
  STATUS_LABELS,
  T,
  UPDATE_CATEGORY_LABELS,
} from '../i18n';
import type {
  BarnUpdateItem,
  BidItem,
  Currency,
  Language,
  LivestockItem,
  UpdateCategory,
  UserPrivateProfile,
} from '../types';
import type { LivestockInput } from '../services/firestoreService';
import { compressImageFile } from '../utils/media';
import { LivestockFormModal } from './LivestockFormModal';
import { SafeImage } from './SafeImage';

interface ElectronicBarnViewProps {
  lang: Language;
  currency: Currency;
  profile: UserPrivateProfile | null;
  myLivestock: LivestockItem[];
  incomingBids: BidItem[];
  myOutgoingBids: BidItem[];
  myBarnUpdates: BarnUpdateItem[];
  onSignIn: () => void;
  onCreateLivestock: (input: LivestockInput) => Promise<void>;
  onUpdateLivestock: (id: string, input: LivestockInput) => Promise<void>;
  onDeleteLivestock: (id: string) => Promise<void>;
  onSeedStarterHerd: () => Promise<void>;
  onAcceptBid: (listing: LivestockItem, bid: BidItem, otherPending: BidItem[]) => Promise<void>;
  onRejectBid: (bidId: string) => Promise<void>;
  onRecordOfflineBid: (
    listing: LivestockItem,
    buyerName: string,
    offerAmountUzs: number,
    note: string
  ) => Promise<void>;
  onCreateBarnUpdate: (input: {
    listingId: string;
    listingTitle: string;
    category: UpdateCategory;
    content: string;
    imageUrl: string;
    videoUrl: string;
  }) => Promise<void>;
  onDeleteBarnUpdate: (id: string) => Promise<void>;
  onSelectListing: (item: LivestockItem) => void;
}

export function ElectronicBarnView({
  lang,
  currency,
  profile,
  myLivestock,
  incomingBids,
  myOutgoingBids,
  myBarnUpdates,
  onSignIn,
  onCreateLivestock,
  onUpdateLivestock,
  onDeleteLivestock,
  onSeedStarterHerd,
  onAcceptBid,
  onRejectBid,
  onRecordOfflineBid,
  onCreateBarnUpdate,
  onDeleteBarnUpdate,
  onSelectListing,
}: ElectronicBarnViewProps) {
  const t = T[lang];
  const [activeTab, setActiveTab] = useState<'herd' | 'bids' | 'diary' | 'myBids'>('herd');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'fattening' | 'sold'>('all');
  const [showLivestockModal, setShowLivestockModal] = useState(false);
  const [editingItem, setEditingItem] = useState<LivestockItem | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [processingBidId, setProcessingBidId] = useState<string | null>(null);

  // Offline / external buyer offer modal state
  const [offlineBidListing, setOfflineBidListing] = useState<LivestockItem | null>(null);
  const [offlineBuyerName, setOfflineBuyerName] = useState('');
  const [offlineAmount, setOfflineAmount] = useState('');
  const [offlineNote, setOfflineNote] = useState('');
  const [savingOfflineBid, setSavingOfflineBid] = useState(false);

  // Barn update composer state
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [updListingId, setUpdListingId] = useState('');
  const [updCategory, setUpdCategory] = useState<UpdateCategory>('yemlash');
  const [updContent, setUpdContent] = useState('');
  const [updImageUrl, setUpdImageUrl] = useState('');
  const [updVideoUrl, setUpdVideoUrl] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);

  const counts = useMemo(() => {
    const active = myLivestock.filter((i) => i.status === 'active').length;
    const fattening = myLivestock.filter((i) => i.status === 'fattening').length;
    const sold = myLivestock.filter((i) => i.status === 'sold').length;
    const pendingBids = incomingBids.filter((b) => b.status === 'pending').length;
    return { total: myLivestock.length, active, fattening, sold, pendingBids };
  }, [myLivestock, incomingBids]);

  const filteredHerd = useMemo(() => {
    if (statusFilter === 'all') return myLivestock;
    return myLivestock.filter((i) => i.status === statusFilter);
  }, [myLivestock, statusFilter]);

  const sortedIncomingBids = useMemo(() => {
    return [...incomingBids].sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (a.status !== 'pending' && b.status === 'pending') return 1;
      return b.offerAmountUzs - a.offerAmountUzs;
    });
  }, [incomingBids]);

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto my-12 bg-white border border-[#E5E8E3] rounded-2xl p-10 text-center">
        <div className="w-12 h-12 rounded-xl bg-[#EEF3ED] text-[#1B4332] flex items-center justify-center mx-auto mb-4">
          <Warehouse className="w-6 h-6" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#17211B] mb-3">
          {lang === 'uz' ? "Shaxsiy Elektron Molxonangizni yarating" : 'Создайте свой электронный хлев'}
        </h2>
        <p className="text-sm text-[#4F5D54] leading-relaxed mb-6">
          {lang === 'uz'
            ? "Google akkauntingiz bilan kiring: podangizdagi har bir molni kiriting, yemlash jarayoni va videolarini yuklang, xaridorlar takliflarini taqqoslab eng maqbul narxda soting."
            : 'Войдите через Google, чтобы вести учет поголовья, публиковать рацион и видео, принимать предложения покупателей и фиксировать продажи в статистике.'}
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-6 py-3 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors cursor-pointer"
        >
          {t.signIn}
        </button>
      </div>
    );
  }

  async function handleAccept(bid: BidItem) {
    const listing = myLivestock.find((l) => l.id === bid.listingId);
    if (!listing || listing.status === 'sold') return;
    setProcessingBidId(bid.id);
    try {
      const otherPending = incomingBids.filter(
        (b) => b.listingId === bid.listingId && b.id !== bid.id && b.status === 'pending'
      );
      await onAcceptBid(listing, bid, otherPending);
    } finally {
      setProcessingBidId(null);
    }
  }

  async function handleReject(bidId: string) {
    setProcessingBidId(bidId);
    try {
      await onRejectBid(bidId);
    } finally {
      setProcessingBidId(null);
    }
  }

  async function handleOfflineBidSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!offlineBidListing) return;
    const amount = Number(offlineAmount);
    if (!offlineBuyerName.trim() || !Number.isFinite(amount) || amount < 10000) return;
    setSavingOfflineBid(true);
    try {
      await onRecordOfflineBid(offlineBidListing, offlineBuyerName.trim(), amount, offlineNote.trim());
      setOfflineBidListing(null);
      setOfflineBuyerName('');
      setOfflineAmount('');
      setOfflineNote('');
      setActiveTab('bids');
    } finally {
      setSavingOfflineBid(false);
    }
  }

  async function handleCreateUpdateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (updContent.trim().length < 3) return;
    setSavingUpdate(true);
    try {
      const linked = myLivestock.find((l) => l.id === updListingId);
      await onCreateBarnUpdate({
        listingId: linked ? linked.id : '',
        listingTitle: linked ? linked.title : '',
        category: updCategory,
        content: updContent.trim(),
        imageUrl: updImageUrl,
        videoUrl: updVideoUrl.trim(),
      });
      setUpdContent('');
      setUpdListingId('');
      setUpdImageUrl('');
      setUpdVideoUrl('');
      setShowUpdateForm(false);
      setActiveTab('diary');
    } finally {
      setSavingUpdate(false);
    }
  }

  async function handleUpdateImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFile(file);
    setUpdImageUrl(compressed);
  }

  return (
    <div className="space-y-8 pb-16">
      {/* Barn Workspace Header */}
      <div className="bg-white border border-[#E5E8E3] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E6D63] mb-1.5">
            <span>{ROLE_LABELS[profile.role][lang]}</span>
            <span>·</span>
            <span>{profile.region}</span>
            <span>·</span>
            <span>{profile.displayName}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17211B]">
            {profile.barnName}
          </h1>
          <p className="text-sm text-[#5E6D63] mt-1 max-w-2xl">{t.barnHeaderSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowUpdateForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#17211B] bg-[#F2F4F0] hover:bg-[#E5EAE2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Newspaper className="w-4 h-4" />
            {t.postUpdateBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setShowLivestockModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#1B4332] text-white hover:bg-[#143326] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.addLivestockBtn}
          </button>
        </div>
      </div>

      {/* Herd KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E8E3] bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E5E8E3]">
        <div className="p-5">
          <p className="text-xs text-[#5E6D63] mb-1">
            {lang === 'uz' ? 'Jami qayd etilgan mollar' : 'Всего голов в учете'}
          </p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#17211B]">
            {counts.total}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5E6D63] mb-1">
            {lang === 'uz' ? 'Sotuvda / Tayyor' : 'В продаже / Готовы'}
          </p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#15803D]">
            {counts.active}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5E6D63] mb-1">
            {lang === 'uz' ? 'Yemlanib boqilmoqda' : 'На откорме'}
          </p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#B45309]">
            {counts.fattening}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5E6D63] mb-1">
            {lang === 'uz' ? 'Kutilayotgan takliflar' : 'Ожидающие ставки'}
          </p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#1B4332]">
            {counts.pendingBids}
          </p>
        </div>
      </div>

      {/* Inline Barn Update Composer */}
      {showUpdateForm && (
        <form
          onSubmit={handleCreateUpdateSubmit}
          className="bg-white border border-[#C5D1C2] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#17211B]">
              {lang === 'uz'
                ? "Molxonadan yangi yemlash yoki vazn hisobotini yuklash"
                : 'Опубликовать новость откорма или взвешивания'}
            </h3>
            <button
              type="button"
              onClick={() => setShowUpdateForm(false)}
              className="p-1.5 text-[#5E6D63] hover:text-[#17211B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Yangilik turi' : 'Категория'}
              </label>
              <select
                value={updCategory}
                onChange={(e) => setUpdCategory(e.target.value as UpdateCategory)}
                className="w-full px-3 py-2 text-sm border border-[#D4DBD1] rounded-lg bg-white"
              >
                <option value="yemlash">{UPDATE_CATEGORY_LABELS.yemlash[lang]}</option>
                <option value="vazn">{UPDATE_CATEGORY_LABELS.vazn[lang]}</option>
                <option value="emlash">{UPDATE_CATEGORY_LABELS.emlash[lang]}</option>
                <option value="umumiy">{UPDATE_CATEGORY_LABELS.umumiy[lang]}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Qaysi molga tegishli (ixtiyoriy)' : 'Связанное животное (опционально)'}
              </label>
              <select
                value={updListingId}
                onChange={(e) => setUpdListingId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D4DBD1] rounded-lg bg-white"
              >
                <option value="">{lang === 'uz' ? 'Umumiy molxona yangiligi' : 'Общая новость хлева'}</option>
                {myLivestock.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            rows={3}
            required
            maxLength={1200}
            value={updContent}
            onChange={(e) => setUpdContent(e.target.value)}
            placeholder={
              lang === 'uz'
                ? "Masalan: Bugun buqachalarni tarozida tortdik — 2 haftada +19 kg qo'shdi, makkajo'xori yormasini ko'paytirdik..."
                : 'Например: Провели контрольное взвешивание — за 2 недели привес +19 кг...'
            }
            className="w-full px-3.5 py-2.5 text-sm border border-[#D4DBD1] rounded-lg resize-none focus:outline-none focus:border-[#1B4332]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-[#F2F4F0] hover:bg-[#E5EAE2] rounded-lg cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                {updImageUrl
                  ? lang === 'uz'
                    ? 'Rasm tanlandi'
                    : 'Фото выбрано'
                  : lang === 'uz'
                  ? 'Rasm biriktirish'
                  : 'Прикрепить фото'}
                <input type="file" accept="image/*" onChange={handleUpdateImageUpload} className="hidden" />
              </label>
              <input
                type="url"
                maxLength={500}
                value={updVideoUrl}
                onChange={(e) => setUpdVideoUrl(e.target.value)}
                placeholder={lang === 'uz' ? 'Video havola (ixtiyoriy)' : 'Ссылка на видео'}
                className="px-3 py-2 text-xs border border-[#D4DBD1] rounded-lg w-60"
              />
            </div>

            <button
              type="submit"
              disabled={savingUpdate}
              className="px-4 py-2 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] disabled:opacity-60 cursor-pointer"
            >
              {savingUpdate ? t.saving : lang === 'uz' ? 'Yangilikni joylash' : 'Опубликовать'}
            </button>
          </div>
        </form>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E8E3] pb-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFF2ED] rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('herd')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'herd' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
            }`}
          >
            {t.tabHerd} ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bids')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'bids' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
            }`}
          >
            {t.tabBids} ({counts.pendingBids})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('diary')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'diary' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
            }`}
          >
            {t.tabDiary} ({myBarnUpdates.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('myBids')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'myBids' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
            }`}
          >
            {t.tabMyBids} ({myOutgoingBids.length})
          </button>
        </div>

        {activeTab === 'herd' && (
          <div className="flex items-center gap-2 text-xs">
            {(['all', 'active', 'fattening', 'sold'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#1B4332] text-white font-medium'
                    : 'text-[#5E6D63] hover:text-[#17211B]'
                }`}
              >
                {st === 'all' ? (lang === 'uz' ? 'Barchasi' : 'Все') : STATUS_LABELS[st][lang]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB 1: HERD INVENTORY */}
      {activeTab === 'herd' && (
        <>
          {myLivestock.length === 0 ? (
            <div className="bg-white border border-[#E5E8E3] rounded-xl p-12 text-center">
              <h3 className="font-display text-lg font-bold text-[#17211B] mb-2">
                {t.emptyHerdTitle}
              </h3>
              <p className="text-sm text-[#5E6D63] max-w-md mx-auto mb-6">{t.emptyHerdDesc}</p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setShowLivestockModal(true);
                  }}
                  className="px-4 py-2.5 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] cursor-pointer"
                >
                  {t.addLivestockBtn}
                </button>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={async () => {
                    setSeeding(true);
                    try {
                      await onSeedStarterHerd();
                    } finally {
                      setSeeding(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#F2F4F0] hover:bg-[#E5EAE2] text-[#17211B] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4 text-[#1B4332]" />
                  {seeding ? t.saving : t.quickSeedBtn}
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#E5E8E3] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E8E3] bg-[#FAFBF9] text-xs font-semibold text-[#5E6D63]">
                      <th className="py-3.5 px-4">{lang === 'uz' ? 'Mol va Zoti' : 'Животное'}</th>
                      <th className="py-3.5 px-4">{t.purpose}</th>
                      <th className="py-3.5 px-4 text-right">{t.weight}</th>
                      <th className="py-3.5 px-4 text-right">{t.askingPrice}</th>
                      <th className="py-3.5 px-4 text-right">{t.highestBid}</th>
                      <th className="py-3.5 px-4 text-right">{lang === 'uz' ? 'Amallar' : 'Действия'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF2ED] text-sm">
                    {filteredHerd.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAFBF9] transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              onClick={() => onSelectListing(item)}
                              className="w-14 h-11 rounded-md overflow-hidden bg-[#EEF2EC] shrink-0 cursor-pointer"
                            >
                              <SafeImage
                                src={item.imageUrl}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onSelectListing(item)}
                                className="font-semibold text-[#17211B] hover:text-[#1B4332] text-left line-clamp-1 cursor-pointer"
                              >
                                {item.title}
                              </button>
                              <p className="text-xs text-[#5E6D63]">
                                {SPECIES_LABELS[item.species][lang]} · {item.breed} · {item.ageMonths} {t.months}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-medium text-[#17211B]">
                            {PURPOSE_LABELS[item.purpose][lang]}
                          </p>
                          <p
                            className={`text-xs mt-0.5 ${
                              item.status === 'sold'
                                ? 'text-[#15803D] font-semibold'
                                : item.status === 'fattening'
                                ? 'text-[#B45309]'
                                : 'text-[#5E6D63]'
                            }`}
                          >
                            {STATUS_LABELS[item.status][lang]}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[#17211B]">
                          {item.weightKg} kg
                          {item.dailyGainGrams > 0 && (
                            <div className="text-[11px] text-[#15803D]">+{item.dailyGainGrams} g/k</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#17211B]">
                          {formatMoney(item.askingPriceUzs, currency, lang)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          {item.status === 'sold' ? (
                            <span className="text-[#15803D] font-semibold">
                              {formatMoney(item.soldPriceUzs, currency, lang)}
                            </span>
                          ) : item.highestBidUzs > 0 ? (
                            <div>
                              <span className="text-[#1B4332] font-semibold">
                                {formatMoney(item.highestBidUzs, currency, lang)}
                              </span>
                              <div className="text-[11px] text-[#5E6D63]">
                                {item.bidCount} {t.bidsCount}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-[#86948B]">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {item.status !== 'sold' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setOfflineBidListing(item);
                                  setOfflineAmount(String(item.askingPriceUzs));
                                }}
                                title={t.recordOfflineBid}
                                className="px-2.5 py-1.5 text-xs font-medium text-[#1B4332] bg-[#EEF4EE] hover:bg-[#E0EBE1] rounded-md whitespace-nowrap cursor-pointer"
                              >
                                <Gavel className="w-3.5 h-3.5 inline mr-1" />
                                {lang === 'uz' ? 'Taklif' : 'Ставка'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingItem(item);
                                  setShowLivestockModal(true);
                                }}
                                aria-label={t.edit}
                                className="p-1.5 text-[#5E6D63] hover:text-[#17211B] hover:bg-[#F2F4F0] rounded-md cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteLivestock(item.id)}
                                aria-label={t.delete}
                                className="p-1.5 text-[#5E6D63] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-[#15803D] font-medium">
                              {item.soldToName}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: INCOMING BIDS & SELL TO BEST OFFER */}
      {activeTab === 'bids' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#5E6D63]">
              {lang === 'uz'
                ? "Xaridorlar yuborgan va telefon orqali qayd etilgan narx takliflari. Eng yoqqan narxni tanlab sotuvni yakunlang — statistika avtomatik yangilanadi."
                : 'Входящие онлайн-ставки и записанные предложения покупателей. Выберите лучшую цену для закрытия сделки.'}
            </p>
            {myLivestock.some((i) => i.status !== 'sold') && (
              <button
                type="button"
                onClick={() => {
                  const firstActive = myLivestock.find((i) => i.status !== 'sold') || null;
                  setOfflineBidListing(firstActive);
                  setOfflineAmount(firstActive ? String(firstActive.askingPriceUzs) : '');
                }}
                className="px-3.5 py-2 text-xs font-semibold bg-[#F2F4F0] hover:bg-[#E5EAE2] text-[#17211B] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.recordOfflineBid}
              </button>
            )}
          </div>

          {sortedIncomingBids.length === 0 ? (
            <div className="bg-white border border-[#E5E8E3] rounded-xl p-10 text-center">
              <p className="text-sm font-semibold text-[#17211B] mb-1">
                {lang === 'uz' ? "Hozircha narx takliflari kelmagan" : 'Пока нет входящих предложений'}
              </p>
              <p className="text-xs text-[#5E6D63]">
                {lang === 'uz'
                  ? "Xaridorlar e'loningizga narx taklif qilishi bilan shu yerda ko'rinadi, yoki telefon orqali kelgan taklifni o'zingiz kiritishingiz mumkin."
                  : 'Новые предложения появятся здесь автоматически или вы можете записать предложение от покупателя по телефону.'}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E5E8E3] rounded-xl divide-y divide-[#EFF2ED]">
              {sortedIncomingBids.map((bid) => {
                const listing = myLivestock.find((l) => l.id === bid.listingId);
                const isBusy = processingBidId === bid.id;
                return (
                  <div
                    key={bid.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E6D63]">
                        <span className="font-semibold text-[#17211B]">{bid.buyerName}</span>
                        <span>·</span>
                        <span>{bid.source === 'online' ? t.onlineBid : t.offlineBid}</span>
                        <span>·</span>
                        <span>{formatShortDate(bid.createdAt, lang)}</span>
                        <span>·</span>
                        <span
                          className={
                            bid.status === 'accepted'
                              ? 'text-[#15803D] font-semibold'
                              : bid.status === 'rejected'
                              ? 'text-[#B91C1C]'
                              : 'text-[#B45309] font-medium'
                          }
                        >
                          {bid.status === 'accepted'
                            ? t.accepted
                            : bid.status === 'rejected'
                            ? t.rejected
                            : t.pending}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#17211B]">{bid.listingTitle}</p>
                      {bid.buyerNote && (
                        <p className="text-xs text-[#4F5D54]">{bid.buyerNote}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="font-mono tabular-nums text-lg font-bold text-[#1B4332]">
                          {formatMoney(bid.offerAmountUzs, currency, lang)}
                        </p>
                        {listing && (
                          <p className="text-[11px] font-mono tabular-nums text-[#6B7A70]">
                            {t.askingPrice}: {formatMoney(listing.askingPriceUzs, currency, lang)}
                          </p>
                        )}
                      </div>

                      {bid.status === 'pending' && listing && listing.status !== 'sold' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleAccept(bid)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1B4332] text-white hover:bg-[#143326] rounded-lg disabled:opacity-60 whitespace-nowrap cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            {t.acceptBestOffer}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReject(bid.id)}
                            className="px-3 py-2 text-xs font-medium text-[#5E6D63] hover:text-[#B91C1C] bg-[#F2F4F0] hover:bg-[#FEF2F2] rounded-lg whitespace-nowrap cursor-pointer"
                          >
                            {t.rejectOffer}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BARN UPDATES DIARY */}
      {activeTab === 'diary' && (
        <div className="space-y-4">
          {myBarnUpdates.length === 0 ? (
            <div className="bg-white border border-[#E5E8E3] rounded-xl p-10 text-center">
              <p className="text-sm font-semibold text-[#17211B] mb-2">
                {lang === 'uz' ? "Molxona yangiliklari hali yuklanmagan" : 'Новостей хлева пока нет'}
              </p>
              <button
                type="button"
                onClick={() => setShowUpdateForm(true)}
                className="px-4 py-2 text-xs font-semibold bg-[#1B4332] text-white rounded-lg cursor-pointer"
              >
                {t.postUpdateBtn}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {myBarnUpdates.map((upd) => (
                <div
                  key={upd.id}
                  className="bg-white border border-[#E5E8E3] rounded-xl p-5 flex gap-4 justify-between"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#5E6D63]">
                      <span className="font-semibold text-[#1B4332]">
                        {UPDATE_CATEGORY_LABELS[upd.category][lang]}
                      </span>
                      <span>·</span>
                      <span>{formatShortDate(upd.createdAt, lang)}</span>
                    </div>
                    {upd.listingTitle && (
                      <p className="text-sm font-semibold text-[#17211B]">{upd.listingTitle}</p>
                    )}
                    <p className="text-sm text-[#425047] leading-relaxed">{upd.content}</p>
                  </div>
                  <div className="flex flex-col items-end justify-between shrink-0 gap-2">
                    {upd.imageUrl && (
                      <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#EEF2EC]">
                        <SafeImage src={upd.imageUrl} alt={upd.barnName} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteBarnUpdate(upd.id)}
                      className="p-1.5 text-[#6B7A70] hover:text-[#B91C1C] cursor-pointer"
                      aria-label={t.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MY OUTGOING BIDS */}
      {activeTab === 'myBids' && (
        <div className="bg-white border border-[#E5E8E3] rounded-xl divide-y divide-[#EFF2ED]">
          {myOutgoingBids.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#5E6D63]">
              {lang === 'uz'
                ? "Siz hali boshqa fermerlarning mollariga narx taklif qilmagansiz."
                : 'Вы еще не отправляли предложения другим фермерам.'}
            </div>
          ) : (
            myOutgoingBids.map((bid) => (
              <div key={bid.id} className="p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#17211B]">{bid.listingTitle}</p>
                  <p className="text-xs text-[#5E6D63] mt-0.5">
                    {formatShortDate(bid.createdAt, lang)}
                    {bid.buyerNote ? ` · ${bid.buyerNote}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono tabular-nums text-base font-bold text-[#17211B]">
                    {formatMoney(bid.offerAmountUzs, currency, lang)}
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      bid.status === 'accepted'
                        ? 'text-[#15803D]'
                        : bid.status === 'rejected'
                        ? 'text-[#B91C1C]'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {bid.status === 'accepted'
                      ? t.accepted
                      : bid.status === 'rejected'
                      ? t.rejected
                      : t.pending}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add / Edit Livestock Modal */}
      {showLivestockModal && (
        <LivestockFormModal
          lang={lang}
          defaultRegion={profile.region}
          initialItem={editingItem}
          onClose={() => {
            setShowLivestockModal(false);
            setEditingItem(null);
          }}
          onSave={async (input) => {
            if (editingItem) {
              await onUpdateLivestock(editingItem.id, input);
            } else {
              await onCreateLivestock(input);
            }
          }}
        />
      )}

      {/* Record Offline / External Buyer Bid Modal */}
      {offlineBidListing && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOfflineBidListing(null)}
        >
          <div
            className="bg-white border border-[#E5E8E3] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#17211B]">
                {t.recordOfflineBid}
              </h3>
              <button
                type="button"
                onClick={() => setOfflineBidListing(null)}
                className="p-1.5 text-[#5E6D63] hover:text-[#17211B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleOfflineBidSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                  {lang === 'uz' ? 'Qaysi mol uchun' : 'Для какого животного'}
                </label>
                <select
                  value={offlineBidListing.id}
                  onChange={(e) => {
                    const found = myLivestock.find((l) => l.id === e.target.value) || null;
                    setOfflineBidListing(found);
                  }}
                  className="w-full px-3 py-2 text-sm border border-[#D4DBD1] rounded-lg bg-white"
                >
                  {myLivestock
                    .filter((i) => i.status !== 'sold')
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                  {lang === 'uz' ? 'Xaridor ismi *' : 'Имя покупателя *'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={offlineBuyerName}
                  onChange={(e) => setOfflineBuyerName(e.target.value)}
                  placeholder={lang === 'uz' ? 'Masalan: Abdurahmon qassob' : 'Например: Абдурахмон'}
                  className="w-full px-3.5 py-2 text-sm border border-[#D4DBD1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                  {lang === 'uz' ? "Taklif qilingan narx (so'm) *" : 'Предложенная цена (сум) *'}
                </label>
                <input
                  type="number"
                  required
                  min={10000}
                  step={50000}
                  value={offlineAmount}
                  onChange={(e) => setOfflineAmount(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#D4DBD1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                  {lang === 'uz' ? 'Izoh' : 'Заметка'}
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={offlineNote}
                  onChange={(e) => setOfflineNote(e.target.value)}
                  placeholder={lang === 'uz' ? 'Telefon orqali kelishildi / naqd' : 'По телефону / наличные'}
                  className="w-full px-3.5 py-2 text-sm border border-[#D4DBD1] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOfflineBidListing(null)}
                  className="px-4 py-2 text-xs font-medium text-[#5E6D63] cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingOfflineBid}
                  className="px-4 py-2 text-xs font-semibold bg-[#1B4332] text-white rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {savingOfflineBid ? t.saving : t.saveProfile}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
