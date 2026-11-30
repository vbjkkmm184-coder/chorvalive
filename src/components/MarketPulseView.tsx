import { useMemo, useState } from 'react';
import { MapPin, Plus, Trash2, TrendingUp, X } from 'lucide-react';
import {
  DEMAND_LABELS,
  formatMoney,
  formatShortDate,
  SPECIES_LABELS,
  SPECIES_LIST,
  T,
  UZBEKISTAN_REGIONS,
} from '../i18n';
import type {
  Currency,
  DemandStatus,
  Language,
  LivestockSpecies,
  MarketReportItem,
  UserPrivateProfile,
} from '../types';

interface MarketPulseViewProps {
  lang: Language;
  currency: Currency;
  reports: MarketReportItem[];
  profile: UserPrivateProfile | null;
  onSignIn: () => void;
  onCreateReport: (input: {
    region: string;
    marketName: string;
    species: LivestockSpecies;
    liveWeightPriceUzs: number;
    meatPriceUzs: number;
    avgHeadPriceUzs: number;
    demandStatus: DemandStatus;
    summary: string;
  }) => Promise<void>;
  onDeleteReport: (id: string) => Promise<void>;
}

export function MarketPulseView({
  lang,
  currency,
  reports,
  profile,
  onSignIn,
  onCreateReport,
  onDeleteReport,
}: MarketPulseViewProps) {
  const t = T[lang];
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [speciesFilter, setSpeciesFilter] = useState<LivestockSpecies | 'all'>('all');
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [region, setRegion] = useState(profile?.region || UZBEKISTAN_REGIONS[0]);
  const [marketName, setMarketName] = useState('');
  const [species, setSpecies] = useState<LivestockSpecies>('qoramol');
  const [liveWeightPriceUzs, setLiveWeightPriceUzs] = useState('54000');
  const [meatPriceUzs, setMeatPriceUzs] = useState('95000');
  const [avgHeadPriceUzs, setAvgHeadPriceUzs] = useState('21000000');
  const [demandStatus, setDemandStatus] = useState<DemandStatus>('faol');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (regionFilter !== 'all' && r.region !== regionFilter) return false;
      if (speciesFilter !== 'all' && r.species !== speciesFilter) return false;
      return true;
    });
  }, [reports, regionFilter, speciesFilter]);

  const averages = useMemo(() => {
    const cattle = reports.filter((r) => r.species === 'qoramol');
    const sheep = reports.filter((r) => r.species === 'qoy');
    const avg = (list: MarketReportItem[], key: 'liveWeightPriceUzs' | 'meatPriceUzs') => {
      if (list.length === 0) return 0;
      return Math.round(list.reduce((s, r) => s + r[key], 0) / list.length);
    };
    return {
      cattleLive: avg(cattle, 'liveWeightPriceUzs'),
      cattleMeat: avg(cattle, 'meatPriceUzs'),
      sheepLive: avg(sheep, 'liveWeightPriceUzs'),
      sheepMeat: avg(sheep, 'meatPriceUzs'),
    };
  }, [reports]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (marketName.trim().length < 2 || summary.trim().length < 5) {
      setError(
        lang === 'uz'
          ? "Bozor nomi va ahvoli haqida batafsilroq yozing."
          : 'Укажите название рынка и подробнее опишите ситуацию.'
      );
      return;
    }
    setSaving(true);
    try {
      await onCreateReport({
        region,
        marketName: marketName.trim(),
        species,
        liveWeightPriceUzs: Number(liveWeightPriceUzs) || 50000,
        meatPriceUzs: Number(meatPriceUzs) || 0,
        avgHeadPriceUzs: Number(avgHeadPriceUzs) || 1000000,
        demandStatus,
        summary: summary.trim(),
      });
      setMarketName('');
      setSummary('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="bg-white border border-[#E5E8E3] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#5E6D63] mb-1.5">
            {lang === 'uz' ? 'Viloyatlar kesimida jonli narxlar' : 'Живые цены по регионам Узбекистана'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17211B]">
            {t.marketPulseTitle}
          </h1>
          <p className="text-sm text-[#5E6D63] mt-1.5 max-w-2xl">{t.marketPulseSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!profile) {
              onSignIn();
            } else {
              setShowForm((v) => !v);
            }
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#1B4332] text-white hover:bg-[#143326] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t.addReportBtn}
        </button>
      </div>

      {/* Benchmark KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E8E3] bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E5E8E3]">
        <div className="p-5">
          <p className="text-xs text-[#5E6D63] mb-1">
            {lang === 'uz' ? 'Qoramol tirik vazn (o\'rtacha)' : 'КРС живой вес (ср.)'}
          </p>
          <p className="font-mono tabular-nums text-xl font-semibold text-[#17211B]">
            {averages.cattleLive > 0 ? `${formatMoney(averages.cattleLive, currency, lang)} / kg` : '—'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5E6D63] mb-1">
            {lang === 'uz' ? "Mol go'shti (1 kg o'rtacha)" : 'Говядина (1 кг ср.)'}
          </p>
          <p className="font-mono tabular-nums text-xl font-semibold text-[#1B4332]">
            {averages.cattleMeat > 0 ? `${formatMoney(averages.cattleMeat, currency, lang)} / kg` : '—'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5E6D63] mb-1">
            {lang === 'uz' ? "Qo'y tirik vazn (o'rtacha)" : 'Баранина живой вес (ср.)'}
          </p>
          <p className="font-mono tabular-nums text-xl font-semibold text-[#17211B]">
            {averages.sheepLive > 0 ? `${formatMoney(averages.sheepLive, currency, lang)} / kg` : '—'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5E6D63] mb-1">
            {lang === 'uz' ? "Qo'y go'shti (1 kg o'rtacha)" : 'Баранина мясо (1 кг ср.)'}
          </p>
          <p className="font-mono tabular-nums text-xl font-semibold text-[#1B4332]">
            {averages.sheepMeat > 0 ? `${formatMoney(averages.sheepMeat, currency, lang)} / kg` : '—'}
          </p>
        </div>
      </div>

      {/* Add Report Form */}
      {showForm && profile && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#C5D1C2] rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#17211B]">
              {lang === 'uz'
                ? "Mol bozordagi bugungi narx va ahvolni kiritish"
                : 'Добавить сводку цен с рынка'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 text-[#5E6D63] hover:text-[#17211B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Viloyat' : 'Регион'}
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#D4DBD1] rounded-lg bg-white"
              >
                {UZBEKISTAN_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Mol bozori nomi *' : 'Название рынка *'}
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={marketName}
                onChange={(e) => setMarketName(e.target.value)}
                placeholder={lang === 'uz' ? 'Masalan: Yangibozor mol bozori' : 'Например: Рынок Янгибазар'}
                className="w-full px-3.5 py-2.5 text-sm border border-[#D4DBD1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {t.colSpecies}
              </label>
              <select
                value={species}
                onChange={(e) => setSpecies(e.target.value as LivestockSpecies)}
                className="w-full px-3 py-2.5 text-sm border border-[#D4DBD1] rounded-lg bg-white"
              >
                {SPECIES_LIST.map((sp) => (
                  <option key={sp} value={sp}>
                    {SPECIES_LABELS[sp][lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {t.colLiveKg} (UZS)
              </label>
              <input
                type="number"
                required
                min={1000}
                max={5000000}
                step={500}
                value={liveWeightPriceUzs}
                onChange={(e) => setLiveWeightPriceUzs(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-[#D4DBD1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {t.colMeatKg} (UZS)
              </label>
              <input
                type="number"
                min={0}
                max={5000000}
                step={1000}
                value={meatPriceUzs}
                onChange={(e) => setMeatPriceUzs(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-[#D4DBD1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {t.colAvgHead} (UZS)
              </label>
              <input
                type="number"
                required
                min={10000}
                max={500000000}
                step={100000}
                value={avgHeadPriceUzs}
                onChange={(e) => setAvgHeadPriceUzs(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-[#D4DBD1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {t.colDemand}
              </label>
              <select
                value={demandStatus}
                onChange={(e) => setDemandStatus(e.target.value as DemandStatus)}
                className="w-full px-3 py-2.5 text-sm border border-[#D4DBD1] rounded-lg bg-white"
              >
                <option value="faol">{DEMAND_LABELS.faol[lang]}</option>
                <option value="ortacha">{DEMAND_LABELS.ortacha[lang]}</option>
                <option value="sust">{DEMAND_LABELS.sust[lang]}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4F5D54] mb-1">
              {lang === 'uz' ? "Bozordagi ahvol va yangiliklar *" : 'Ситуация на рынке и новости *'}
            </label>
            <textarea
              rows={3}
              required
              maxLength={1000}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={
                lang === 'uz'
                  ? "Masalan: Bugun bozorga yemlangan buqalar kam chiqdi, xaridorlar ko'p, narxlar o'tgan haftadan 2 000 so'mga ko'tarildi..."
                  : 'Например: Сегодня откормленных быков мало, спрос высокий, цены выросли на 2 000 сум/кг...'
              }
              className="w-full px-3.5 py-2.5 text-sm border border-[#D4DBD1] rounded-lg resize-none focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          {error && <p className="text-xs font-medium text-[#B91C1C]">{error}</p>}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium text-[#5E6D63] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] disabled:opacity-60 cursor-pointer"
            >
              {saving ? t.saving : lang === 'uz' ? 'Bozor xabarini joylash' : 'Опубликовать сводку'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFF2ED] rounded-lg">
          <button
            type="button"
            onClick={() => setSpeciesFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              speciesFilter === 'all' ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
            }`}
          >
            {t.allSpecies}
          </button>
          {SPECIES_LIST.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeciesFilter(sp)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                speciesFilter === sp ? 'bg-white text-[#17211B] shadow-xs' : 'text-[#526157]'
              }`}
            >
              {SPECIES_LABELS[sp][lang]}
            </button>
          ))}
        </div>

        <select
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium bg-white border border-[#DDE2DA] rounded-lg"
        >
          <option value="all">{t.allRegions}</option>
          {UZBEKISTAN_REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* Price Index Table */}
      <div className="bg-white border border-[#E5E8E3] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E8E3] bg-[#FAFBF9] text-xs font-semibold text-[#5E6D63]">
                <th className="py-3.5 px-4">{t.colMarket}</th>
                <th className="py-3.5 px-4">{t.colSpecies}</th>
                <th className="py-3.5 px-4 text-right">{t.colLiveKg}</th>
                <th className="py-3.5 px-4 text-right">{t.colMeatKg}</th>
                <th className="py-3.5 px-4 text-right">{t.colAvgHead}</th>
                <th className="py-3.5 px-4">{t.colDemand}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2ED] text-sm">
              {filteredReports.map((rep) => (
                <tr key={rep.id} className="hover:bg-[#FAFBF9] transition-colors">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-[#17211B]">{rep.marketName}</p>
                    <p className="text-xs text-[#5E6D63]">
                      {rep.region} · {formatShortDate(rep.createdAt, lang)}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-[#17211B]">
                    {SPECIES_LABELS[rep.species][lang]}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#17211B]">
                    {formatMoney(rep.liveWeightPriceUzs, currency, lang)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#4F5D54]">
                    {rep.meatPriceUzs > 0 ? formatMoney(rep.meatPriceUzs, currency, lang) : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#17211B]">
                    {formatMoney(rep.avgHeadPriceUzs, currency, lang)}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`text-xs font-semibold ${
                        rep.demandStatus === 'faol'
                          ? 'text-[#15803D]'
                          : rep.demandStatus === 'sust'
                          ? 'text-[#B91C1C]'
                          : 'text-[#B45309]'
                      }`}
                    >
                      {DEMAND_LABELS[rep.demandStatus][lang]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trader Ground Reports Feed */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#17211B]">
          {lang === 'uz' ? "Olib-sotarlarning bozordan jonli yangiliklari" : 'Сводки и новости с рынков от трейдеров'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredReports.map((rep) => (
            <article
              key={`card-${rep.id}`}
              className="bg-white border border-[#E5E8E3] rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5E6D63]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#17211B]">
                      <MapPin className="w-3.5 h-3.5 text-[#1B4332]" />
                      {rep.marketName}
                    </span>
                    <span>·</span>
                    <span>{rep.region}</span>
                    <span>·</span>
                    <span>{formatShortDate(rep.createdAt, lang)}</span>
                  </div>
                  {profile && rep.authorUid === profile.uid && !rep.isShowcase && (
                    <button
                      type="button"
                      onClick={() => onDeleteReport(rep.id)}
                      aria-label={t.delete}
                      className="p-1 text-[#6B7A70] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="text-sm text-[#35433A] leading-relaxed mb-4">{rep.summary}</p>
              </div>

              <div className="pt-3 border-t border-[#EFF2ED] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#5E6D63]">
                  {rep.authorName}
                  {rep.barnName ? ` · ${rep.barnName}` : ''}
                </span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#1B4332]">
                  <TrendingUp className="w-3.5 h-3.5" />
                  {formatMoney(rep.liveWeightPriceUzs, currency, lang)} / kg
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
