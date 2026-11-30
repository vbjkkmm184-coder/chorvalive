import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Play,
  Search,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  formatMoney,
  formatShortDate,
  PURPOSE_LABELS,
  SPECIES_LABELS,
  SPECIES_LIST,
  STATUS_LABELS,
  T,
  UPDATE_CATEGORY_LABELS,
  UZBEKISTAN_REGIONS,
} from '../i18n';
import { GENERATED_IMAGES } from '../data/seedData';
import type {
  BarnUpdateItem,
  Currency,
  Language,
  LivestockItem,
  LivestockPurpose,
  LivestockSpecies,
  MarketReportItem,
} from '../types';
import { SafeImage } from './SafeImage';

interface MarketplaceViewProps {
  lang: Language;
  currency: Currency;
  listings: LivestockItem[];
  barnUpdates: BarnUpdateItem[];
  marketReports: MarketReportItem[];
  onSelectListing: (item: LivestockItem) => void;
  onOpenBarn: () => void;
  onOpenPulse: () => void;
}

export function MarketplaceView({
  lang,
  currency,
  listings,
  barnUpdates,
  marketReports,
  onSelectListing,
  onOpenBarn,
  onOpenPulse,
}: MarketplaceViewProps) {
  const t = T[lang];
  const [searchQuery, setSearchQuery] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState<LivestockSpecies | 'all'>('all');
  const [purposeFilter, setPurposeFilter] = useState<LivestockPurpose | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [barnFilter, setBarnFilter] = useState<string>('all');
  const [showSold, setShowSold] = useState(false);

  const uniqueBarns = useMemo(() => {
    const map = new Map<string, { barnName: string; ownerName: string; region: string; count: number }>();
    for (const item of listings) {
      const existing = map.get(item.barnName);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(item.barnName, {
          barnName: item.barnName,
          ownerName: item.ownerName,
          region: item.region,
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [listings]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (!showSold && item.status === 'sold') return false;
      if (speciesFilter !== 'all' && item.species !== speciesFilter) return false;
      if (purposeFilter !== 'all' && item.purpose !== purposeFilter) return false;
      if (regionFilter !== 'all' && item.region !== regionFilter) return false;
      if (barnFilter !== 'all' && item.barnName !== barnFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.breed} ${item.barnName} ${item.region} ${item.ownerName} ${item.feedingPlan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, showSold, speciesFilter, purposeFilter, regionFilter, barnFilter, searchQuery]);

  const activeHeadCount = useMemo(
    () => listings.filter((i) => i.status !== 'sold').length,
    [listings]
  );

  const avgLiveKgPrice = useMemo(() => {
    if (marketReports.length === 0) return 54000;
    const sum = marketReports.reduce((acc, r) => acc + r.liveWeightPriceUzs, 0);
    return Math.round(sum / marketReports.length);
  }, [marketReports]);

  return (
    <div className="space-y-12 pb-16">
      {/* Split Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-[#E5E8E3] rounded-xl p-8 lg:p-10">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#4F5D54] mb-4">
              {lang === 'uz'
                ? "O'zbekiston · Elektron Molxonalar va Jonli Savdo"
                : 'Узбекистан · Электронные хлева и живые торги'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#17211B] leading-[1.12] mb-5">
              {t.heroTitle}
            </h1>
            <p className="text-[15px] leading-relaxed text-[#4F5D54] max-w-xl mb-8">
              {t.heroSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="#catalog"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0"
            >
              {t.heroCtaMarket}
              <ArrowRight className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={onOpenBarn}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#17211B] bg-[#F2F4F0] hover:bg-[#E5EAE2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.heroCtaBarn}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-[#E5E8E3] min-h-[280px] lg:min-h-full">
          <SafeImage
            src={GENERATED_IMAGES.hero}
            alt={lang === 'uz' ? "O'zbekiston chorva fermasi" : 'Животноводческая ферма Узбекистана'}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-6">
            <p className="text-white text-sm font-medium">
              {lang === 'uz'
                ? "To'g'ridan-to'g'ri fermer molxonasidan · Rasm, video va yemlash tarixi bilan"
                : 'Напрямую из фермерского хозяйства · Фото, видео и история откорма'}
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E8E3] bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E5E8E3]">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#5E6D63] mb-1.5">{t.metricActiveHead}</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#17211B]">
            {activeHeadCount}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#5E6D63] mb-1.5">{t.metricAvgLive}</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#1B4332]">
            {formatMoney(avgLiveKgPrice, currency, lang)}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#5E6D63] mb-1.5">{t.metricBarns}</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#17211B]">
            {uniqueBarns.length}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPulse}
          className="p-5 sm:p-6 text-left hover:bg-[#F7F9F6] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs text-[#5E6D63]">{t.metricReports}</p>
            <TrendingUp className="w-4 h-4 text-[#1B4332] group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#17211B]">
            {marketReports.length}
          </p>
        </button>
      </section>

      {/* Catalog & Filters */}
      <section id="catalog" className="space-y-6">
        <div className="flex flex-col gap-4 pb-5 border-b border-[#E5E8E3]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#17211B]">
                {lang === 'uz' ? 'Chorva mollari katalogi' : 'Каталог скота'}
              </h2>
              <p className="text-sm text-[#5E6D63] mt-0.5">
                {lang === 'uz'
                  ? `${filteredListings.length} ta e'lon ko'rsatilmoqda`
                  : `Показано объявлений: ${filteredListings.length}`}
              </p>
            </div>

            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 text-[#6B7A70] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#DDE2DA] rounded-lg text-[#17211B] placeholder:text-[#7D8C82] focus:outline-none focus:border-[#1B4332]"
              />
            </div>
          </div>

          {/* Interactive Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFF2ED] rounded-lg">
              <button
                type="button"
                onClick={() => setSpeciesFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  speciesFilter === 'all'
                    ? 'bg-white text-[#17211B] shadow-xs'
                    : 'text-[#526157] hover:text-[#17211B]'
                }`}
              >
                {t.allSpecies}
              </button>
              {SPECIES_LIST.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeciesFilter(sp)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    speciesFilter === sp
                      ? 'bg-white text-[#17211B] shadow-xs'
                      : 'text-[#526157] hover:text-[#17211B]'
                  }`}
                >
                  {SPECIES_LABELS[sp][lang]}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-xs text-[#5E6D63]">
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </div>
              <select
                value={purposeFilter}
                onChange={(e) => setPurposeFilter(e.target.value as LivestockPurpose | 'all')}
                className="px-3 py-2 text-xs font-medium bg-white border border-[#DDE2DA] rounded-lg text-[#17211B] focus:outline-none focus:border-[#1B4332]"
              >
                <option value="all">{t.allPurposes}</option>
                <option value="sotuvda">{PURPOSE_LABELS.sotuvda[lang]}</option>
                <option value="soyish_gosht">{PURPOSE_LABELS.soyish_gosht[lang]}</option>
                <option value="boqilmoqda">{PURPOSE_LABELS.boqilmoqda[lang]}</option>
              </select>

              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-white border border-[#DDE2DA] rounded-lg text-[#17211B] focus:outline-none focus:border-[#1B4332]"
              >
                <option value="all">{t.allRegions}</option>
                {UZBEKISTAN_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              {uniqueBarns.length > 0 && (
                <select
                  value={barnFilter}
                  onChange={(e) => setBarnFilter(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-white border border-[#DDE2DA] rounded-lg text-[#17211B] focus:outline-none focus:border-[#1B4332] max-w-[200px]"
                >
                  <option value="all">
                    {lang === 'uz' ? 'Barcha molxonalar' : 'Все хозяйства'}
                  </option>
                  {uniqueBarns.map((b) => (
                    <option key={b.barnName} value={b.barnName}>
                      {b.barnName} ({b.count})
                    </option>
                  ))}
                </select>
              )}

              <label className="inline-flex items-center gap-2 text-xs text-[#4F5D54] select-none cursor-pointer pl-1">
                <input
                  type="checkbox"
                  checked={showSold}
                  onChange={(e) => setShowSold(e.target.checked)}
                  className="accent-[#1B4332] rounded"
                />
                {lang === 'uz' ? "Sotilganlarni ham ko'rsatish" : 'Показать проданные'}
              </label>
            </div>
          </div>
        </div>

        {/* 3-Column Product Grid */}
        {filteredListings.length === 0 ? (
          <div className="bg-white border border-[#E5E8E3] rounded-xl p-12 text-center">
            <p className="text-base font-semibold text-[#17211B] mb-2">
              {lang === 'uz' ? "Tanlangan filtr bo'yicha chorva topilmadi" : 'По выбранному фильтру скот не найден'}
            </p>
            <p className="text-sm text-[#5E6D63] mb-5">
              {lang === 'uz'
                ? 'Filtrlarni tozalang yoki barcha hududlar bo\'yicha qidiring.'
                : 'Сбросьте фильтры или расширьте поиск по регионам.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSpeciesFilter('all');
                setPurposeFilter('all');
                setRegionFilter('all');
                setBarnFilter('all');
              }}
              className="px-4 py-2 text-xs font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors cursor-pointer"
            >
              {lang === 'uz' ? 'Filtrlarni tozalash' : 'Сбросить фильтры'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredListings.map((item) => {
              const pricePerKg = Math.round(item.askingPriceUzs / Math.max(1, item.weightKg));
              return (
                <article
                  key={item.id}
                  onClick={() => onSelectListing(item)}
                  className="group bg-white border border-[#E5E8E3] rounded-xl overflow-hidden hover:-translate-y-0.5 hover:border-[#C5CFC2] transition-all duration-150 flex flex-col cursor-pointer"
                >
                  <div className="relative aspect-[4/3] bg-[#EEF2EC] overflow-hidden">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.title}
                      fallbackLabel={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    {item.videoUrl && (
                      <div className="absolute top-3 right-3 bg-black/70 text-white text-[11px] font-medium px-2.5 py-1 rounded-md inline-flex items-center gap-1">
                        <Play className="w-3 h-3 fill-current" />
                        Video
                      </div>
                    )}
                    {item.status === 'sold' && (
                      <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                        <span className="bg-white text-[#17211B] text-xs font-semibold px-3.5 py-1.5 rounded-md">
                          {STATUS_LABELS.sold[lang]}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      {/* Clean unboxed metadata row (Zero-Pill Discipline) */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5E6D63] mb-2">
                        <span>{SPECIES_LABELS[item.species][lang]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.breed}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.weightKg} kg</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.region}</span>
                      </div>

                      <h3 className="text-base font-semibold text-[#17211B] leading-snug mb-1.5 group-hover:text-[#1B4332] transition-colors">
                        {item.title}
                      </h3>

                      <p className="text-xs text-[#4F5D54] mb-3">
                        <span
                          className={
                            item.purpose === 'soyish_gosht'
                              ? 'text-[#B45309] font-medium'
                              : item.purpose === 'boqilmoqda'
                              ? 'text-[#1B4332] font-medium'
                              : 'text-[#15803D] font-medium'
                          }
                        >
                          {PURPOSE_LABELS[item.purpose][lang]}
                        </span>
                        <span className="mx-1.5 text-[#C3CCC0]">·</span>
                        <span>{item.barnName}</span>
                      </p>

                      {item.feedingPlan && (
                        <p className="text-xs text-[#5E6D63] line-clamp-2 leading-relaxed">
                          {item.feedingPlan}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#EFF2ED] space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <p className="text-[11px] text-[#6B7A70]">{t.askingPrice}</p>
                          <p className="font-mono tabular-nums text-base font-semibold text-[#17211B]">
                            {formatMoney(item.askingPriceUzs, currency, lang)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-[#6B7A70]">{t.highestBid}</p>
                          {item.highestBidUzs > 0 ? (
                            <p className="font-mono tabular-nums text-sm font-semibold text-[#1B4332]">
                              {formatMoney(item.highestBidUzs, currency, lang)}
                            </p>
                          ) : (
                            <p className="text-xs text-[#7D8C82]">{t.noBidsYet}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#6B7A70] pt-1">
                        <span className="font-mono tabular-nums">
                          {formatMoney(pricePerKg, currency, lang)} / kg
                        </span>
                        <span className="font-medium text-[#1B4332]">
                          {item.bidCount > 0 ? `${item.bidCount} ${t.bidsCount} · ` : ''}
                          {t.viewDetails} →
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Electronic Barn Feeding Updates Feed */}
      <section className="pt-4 border-t border-[#E5E8E3]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#17211B]">
              {lang === 'uz' ? 'Elektron molxonalardan so\'nggi yemlash yangiliklari' : 'Последние новости откорма из хозяйств'}
            </h2>
            <p className="text-sm text-[#5E6D63] mt-1">
              {lang === 'uz'
                ? 'Fermerlar o\'z mollarining qanday yemlanayotgani va vazn o\'sishini muntazam yuklab boradi.'
                : 'Фермеры регулярно публикуют рацион откорма и контрольные взвешивания скота.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBarn}
            className="text-xs font-semibold text-[#1B4332] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'uz' ? "O'z molxonangizdan yangilik qo'shish →" : 'Опубликовать новость своего хлева →'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {barnUpdates.slice(0, 4).map((upd) => (
            <div
              key={upd.id}
              className="bg-white border border-[#E5E8E3] rounded-xl p-6 flex flex-col sm:flex-row gap-5"
            >
              {upd.imageUrl && (
                <div className="w-full sm:w-32 h-32 rounded-lg overflow-hidden shrink-0 bg-[#EEF2EC]">
                  <SafeImage
                    src={upd.imageUrl}
                    alt={upd.barnName}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5E6D63] mb-2">
                  <span className="font-medium text-[#1B4332]">
                    {UPDATE_CATEGORY_LABELS[upd.category][lang]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3 h-3" />
                    {upd.barnName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {formatShortDate(upd.createdAt, lang)}
                  </span>
                </div>
                {upd.listingTitle && (
                  <p className="text-sm font-semibold text-[#17211B] mb-1.5 truncate">
                    {upd.listingTitle}
                  </p>
                )}
                <p className="text-sm text-[#425047] leading-relaxed">
                  {upd.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
