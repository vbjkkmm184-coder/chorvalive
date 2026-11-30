import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Gavel,
  Play,
  Scale,
  Warehouse,
  X,
} from 'lucide-react';
import {
  formatMoney,
  formatShortDate,
  GENDER_LABELS,
  PURPOSE_LABELS,
  SPECIES_LABELS,
  STATUS_LABELS,
  T,
  UPDATE_CATEGORY_LABELS,
  USD_RATE_UZS,
} from '../i18n';
import type {
  BarnUpdateItem,
  Currency,
  Language,
  LivestockItem,
  UserPrivateProfile,
} from '../types';
import { getVideoEmbedInfo } from '../utils/media';
import { SafeImage } from './SafeImage';

interface LivestockDetailModalProps {
  listing: LivestockItem;
  barnUpdates: BarnUpdateItem[];
  lang: Language;
  currency: Currency;
  currentUserProfile: UserPrivateProfile | null;
  onClose: () => void;
  onSignIn: () => void;
  onSubmitBid: (offerAmountUzs: number, note: string) => Promise<void>;
  onGoToBarn: () => void;
}

export function LivestockDetailModal({
  listing,
  barnUpdates,
  lang,
  currency,
  currentUserProfile,
  onClose,
  onSignIn,
  onSubmitBid,
  onGoToBarn,
}: LivestockDetailModalProps) {
  const t = T[lang];
  const suggestedOffer =
    listing.highestBidUzs > 0
      ? listing.highestBidUzs + 200000
      : Math.max(100000, Math.round(listing.askingPriceUzs * 0.95));

  const [offerInput, setOfferInput] = useState<string>(String(suggestedOffer));
  const [noteInput, setNoteInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [mediaTab, setMediaTab] = useState<'photo' | 'video'>('photo');

  const isOwner = Boolean(currentUserProfile && currentUserProfile.uid === listing.ownerUid);
  const videoInfo = getVideoEmbedInfo(listing.videoUrl);
  const relatedUpdates = barnUpdates.filter(
    (u) => u.listingId === listing.id || u.barnName === listing.barnName
  );
  const pricePerKg = Math.round(listing.askingPriceUzs / Math.max(1, listing.weightKg));
  const parsedOffer = Number(offerInput.replace(/\s+/g, ''));

  async function handleBidSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!Number.isFinite(parsedOffer) || parsedOffer < 10000) {
      setErrorMsg(
        lang === 'uz'
          ? "Iltimos, to'g'ri narx kiriting (kamida 10 000 so'm)."
          : 'Укажите корректную сумму (не менее 10 000 сум).'
      );
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitBid(parsedOffer, noteInput);
      setSuccessMsg(
        listing.isShowcase
          ? lang === 'uz'
            ? "Namuna taklifingiz qayd etildi! Haqiqiy savdo uchun o'z molxonangizni yarating."
            : 'Демо-предложение учтено! Для реальных сделок создайте свой электронный хлев.'
          : lang === 'uz'
          ? "Narx taklifingiz sotuvchiga yuborildi. Sotuvchi eng maqbul narxni tanlaydi."
          : 'Ваше предложение отправлено продавцу. Продавец выберет лучшую цену.'
      );
      setNoteInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E5E8E3] rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#E5E8E3] px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5E6D63]">
              <span>{SPECIES_LABELS[listing.species][lang]}</span>
              <span>·</span>
              <span>{listing.breed}</span>
              <span>·</span>
              <span>{listing.region}</span>
              <span>·</span>
              <span className="font-medium text-[#1B4332]">
                {STATUS_LABELS[listing.status][lang]}
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-[#17211B] truncate mt-0.5">
              {listing.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="p-2 rounded-lg text-[#5E6D63] hover:text-[#17211B] hover:bg-[#F2F4F0] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contiguous 2-column PDP Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 lg:p-8">
          {/* Left: Media Gallery + Feeding Details + Barn Updates */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              {videoInfo.type !== 'none' && (
                <div className="flex items-center gap-1 p-1 bg-[#EFF2ED] rounded-lg w-fit mb-3">
                  <button
                    type="button"
                    onClick={() => setMediaTab('photo')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      mediaTab === 'photo' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
                    }`}
                  >
                    {lang === 'uz' ? 'Rasm' : 'Фото'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaTab('video')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
                      mediaTab === 'video' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
                    }`}
                  >
                    <Play className="w-3 h-3" />
                    {t.watchVideo}
                  </button>
                </div>
              )}

              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EEF2EC] border border-[#E5E8E3]">
                {mediaTab === 'video' && videoInfo.type === 'youtube' ? (
                  <iframe
                    src={videoInfo.embedUrl}
                    title={listing.title}
                    className="w-full h-full"
                    allowFullScreen
                  />
                ) : mediaTab === 'video' && videoInfo.type === 'mp4' ? (
                  <video src={videoInfo.embedUrl} controls className="w-full h-full object-cover" />
                ) : mediaTab === 'video' && videoInfo.type === 'external' ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                    <Play className="w-10 h-10 text-[#1B4332] mb-3" />
                    <p className="text-sm font-medium text-[#17211B] mb-3">
                      {lang === 'uz' ? "Tashqi video havolasi" : 'Внешняя ссылка на видео'}
                    </p>
                    <a
                      href={videoInfo.embedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#1B4332] text-white rounded-lg"
                    >
                      {t.watchVideo}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : (
                  <SafeImage
                    src={listing.imageUrl}
                    alt={listing.title}
                    fallbackLabel={listing.title}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>

            {/* Feeding & Care Section */}
            <div className="pt-2 border-t border-[#EFF2ED]">
              <h3 className="text-sm font-semibold text-[#17211B] mb-2">
                {t.feedingPlan}
              </h3>
              <p className="text-sm text-[#425047] leading-relaxed mb-3">
                {listing.feedingPlan || (lang === 'uz' ? 'Yemlash rejasi kiritilmagan.' : 'Рацион не указан.')}
              </p>
              {listing.dailyGainGrams > 0 && (
                <div className="inline-flex items-center gap-2 text-xs text-[#1B4332] font-medium">
                  <Scale className="w-4 h-4" />
                  <span>
                    {t.dailyGain}: <strong className="font-mono tabular-nums">+{listing.dailyGainGrams} g / {lang === 'uz' ? 'kun' : 'день'}</strong>
                  </span>
                </div>
              )}
            </div>

            {listing.description && (
              <div className="pt-4 border-t border-[#EFF2ED]">
                <h3 className="text-sm font-semibold text-[#17211B] mb-2">
                  {lang === 'uz' ? "Qo'shimcha tafsilotlar" : 'Дополнительное описание'}
                </h3>
                <p className="text-sm text-[#425047] leading-relaxed">{listing.description}</p>
              </div>
            )}

            {/* Barn Updates History */}
            <div className="pt-4 border-t border-[#EFF2ED]">
              <h3 className="text-sm font-semibold text-[#17211B] mb-3">
                {t.barnDiaryTitle}
              </h3>
              {relatedUpdates.length === 0 ? (
                <p className="text-xs text-[#6B7A70]">{t.noDiaryEntries}</p>
              ) : (
                <div className="space-y-3">
                  {relatedUpdates.slice(0, 4).map((upd) => (
                    <div key={upd.id} className="pb-3 border-b border-[#F2F4F0] last:border-b-0">
                      <div className="flex items-center gap-2 text-xs text-[#5E6D63] mb-1">
                        <span className="font-medium text-[#1B4332]">
                          {UPDATE_CATEGORY_LABELS[upd.category][lang]}
                        </span>
                        <span>·</span>
                        <span>{formatShortDate(upd.createdAt, lang)}</span>
                      </div>
                      <p className="text-sm text-[#35433A]">{upd.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Contiguous Specs & Bidding Module */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#FAFBF9] border border-[#E5E8E3] rounded-xl p-6 space-y-5">
              {/* Price Display */}
              <div>
                <p className="text-xs text-[#5E6D63] mb-1">{t.askingPrice}</p>
                <div className="flex items-baseline gap-3 flex-wrap">
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#17211B]">
                    {formatMoney(listing.askingPriceUzs, currency, lang)}
                  </p>
                  <p className="font-mono tabular-nums text-xs text-[#5E6D63]">
                    {currency === 'UZS'
                      ? `≈ $${Math.round(listing.askingPriceUzs / USD_RATE_UZS).toLocaleString('en-US')}`
                      : `≈ ${listing.askingPriceUzs.toLocaleString('ru-RU')} so'm`}
                  </p>
                </div>
                <p className="font-mono tabular-nums text-xs text-[#5E6D63] mt-1">
                  {formatMoney(pricePerKg, currency, lang)} {t.pricePerKg}
                </p>
              </div>

              {/* Highest Offer Summary */}
              <div className="pt-4 border-t border-[#E5E8E3] flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#5E6D63]">{t.highestBid}</p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#1B4332]">
                    {listing.highestBidUzs > 0
                      ? formatMoney(listing.highestBidUzs, currency, lang)
                      : t.noBidsYet}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#5E6D63]">{lang === 'uz' ? 'Takliflar' : 'Ставки'}</p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#17211B]">
                    {listing.bidCount}
                  </p>
                </div>
              </div>

              {/* Specs Grid */}
              <dl className="pt-4 border-t border-[#E5E8E3] grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                <div>
                  <dt className="text-[#6B7A70]">{t.weight}</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#17211B] mt-0.5">
                    {listing.weightKg} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6B7A70]">{t.age}</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#17211B] mt-0.5">
                    {listing.ageMonths} {t.months}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6B7A70]">{t.purpose}</dt>
                  <dd className="font-semibold text-[#17211B] mt-0.5">
                    {PURPOSE_LABELS[listing.purpose][lang]}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6B7A70]">{lang === 'uz' ? 'Jinsi' : 'Пол'}</dt>
                  <dd className="font-semibold text-[#17211B] mt-0.5">
                    {GENDER_LABELS[listing.gender][lang]}
                  </dd>
                </div>
                <div className="col-span-2 pt-1">
                  <dt className="text-[#6B7A70]">{lang === 'uz' ? 'Elektron molxona' : 'Электронный хлев'}</dt>
                  <dd className="font-semibold text-[#17211B] mt-0.5 flex items-center gap-1.5">
                    <Warehouse className="w-3.5 h-3.5 text-[#1B4332]" />
                    {listing.barnName} · {listing.ownerName}
                  </dd>
                </div>
              </dl>

              {/* Bidding Action Area */}
              <div className="pt-4 border-t border-[#E5E8E3]">
                {listing.status === 'sold' ? (
                  <div className="bg-[#EEF6F0] border border-[#CBE4D2] rounded-lg p-4">
                    <p className="text-sm font-semibold text-[#15803D] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      {t.soldBanner}
                    </p>
                    <p className="text-xs text-[#2B5939] mt-1 font-mono tabular-nums">
                      {t.soldFor}: {formatMoney(listing.soldPriceUzs || listing.askingPriceUzs, currency, lang)}
                      {listing.soldToName ? ` · ${listing.soldToName}` : ''}
                    </p>
                  </div>
                ) : isOwner ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#4F5D54] leading-relaxed">{t.ownListingNote}</p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoToBarn();
                      }}
                      className="w-full py-2.5 px-4 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors cursor-pointer"
                    >
                      {t.navBarn} →
                    </button>
                  </div>
                ) : !currentUserProfile && !listing.isShowcase ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#4F5D54]">{t.signInToBid}</p>
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="w-full py-2.5 px-4 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors cursor-pointer"
                    >
                      {t.signIn}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleBidSubmit} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#17211B] flex items-center gap-1.5">
                        <Gavel className="w-4 h-4 text-[#1B4332]" />
                        {t.makeOfferTitle}
                      </h3>
                      {listing.isShowcase && (
                        <span className="text-[11px] text-[#6B7A70]">{t.showcaseLabel}</span>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs text-[#4F5D54] mb-1">
                        {t.yourOfferUzs}
                      </label>
                      <input
                        type="number"
                        min={10000}
                        step={50000}
                        required
                        value={offerInput}
                        onChange={(e) => setOfferInput(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-[#D4DBD1] rounded-lg text-[#17211B] focus:outline-none focus:border-[#1B4332]"
                      />
                      {Number.isFinite(parsedOffer) && parsedOffer > 0 && (
                        <p className="text-[11px] font-mono tabular-nums text-[#5E6D63] mt-1">
                          ≈ ${Math.round(parsedOffer / USD_RATE_UZS).toLocaleString('en-US')} USD
                        </p>
                      )}
                    </div>

                    <div>
                      <textarea
                        rows={2}
                        maxLength={400}
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder={t.offerNotePlaceholder}
                        className="w-full px-3.5 py-2 text-sm bg-white border border-[#D4DBD1] rounded-lg text-[#17211B] placeholder:text-[#86948B] focus:outline-none focus:border-[#1B4332] resize-none"
                      />
                    </div>

                    {errorMsg && (
                      <p className="text-xs text-[#B91C1C] font-medium">{errorMsg}</p>
                    )}
                    {successMsg && (
                      <p className="text-xs text-[#15803D] font-medium">{successMsg}</p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {submitting ? t.saving : t.submitOffer}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
