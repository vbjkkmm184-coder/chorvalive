import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, LogOut, Save, UserCheck } from 'lucide-react';
import {
  formatMoney,
  formatShortDate,
  ROLE_LABELS,
  SPECIES_LABELS,
  T,
  USD_RATE_UZS,
  UZBEKISTAN_REGIONS,
} from '../i18n';
import type {
  Currency,
  Language,
  LivestockItem,
  SaleItem,
  UserPrivateProfile,
  UserRole,
} from '../types';

const ALL_ROLES: UserRole[] = ['fermer', 'olib_sotar', 'xaridor'];

interface ProfileStatsViewProps {
  lang: Language;
  currency: Currency;
  profile: UserPrivateProfile | null;
  myLivestock: LivestockItem[];
  mySales: SaleItem[];
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateProfile: (input: {
    displayName: string;
    phone: string;
    barnName: string;
    region: string;
    district?: string;
    role: UserRole;
    roles: UserRole[];
    bio: string;
  }) => Promise<void>;
}

export function ProfileStatsView({
  lang,
  currency,
  profile,
  myLivestock,
  mySales,
  onSignIn,
  onSignOut,
  onUpdateProfile,
}: ProfileStatsViewProps) {
  const t = T[lang];

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [barnName, setBarnName] = useState(profile?.barnName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [region, setRegion] = useState(profile?.region || UZBEKISTAN_REGIONS[0]);
  const [district, setDistrict] = useState(profile?.district || '');
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>(
    profile?.roles && profile.roles.length > 0 ? profile.roles : [profile?.role || 'fermer']
  );
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const stats = useMemo(() => {
    const totalRevenue = mySales.reduce((acc, s) => acc + s.finalPriceUzs, 0);
    const totalWeightSold = mySales.reduce((acc, s) => acc + s.weightKg, 0);
    const avgPrice = mySales.length > 0 ? Math.round(totalRevenue / mySales.length) : 0;
    const activeHerd = myLivestock.filter((i) => i.status !== 'sold').length;
    const totalDelta = mySales.reduce((acc, s) => acc + (s.finalPriceUzs - s.askingPriceUzs), 0);
    return {
      totalRevenue,
      soldCount: mySales.length,
      avgPrice,
      activeHerd,
      totalWeightSold,
      totalDelta,
    };
  }, [mySales, myLivestock]);

  const speciesChartData = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; count: number }>();
    for (const sale of mySales) {
      const label = SPECIES_LABELS[sale.species][lang];
      const existing = map.get(sale.species);
      const val =
        currency === 'USD'
          ? Math.round(sale.finalPriceUzs / USD_RATE_UZS)
          : Math.round((sale.finalPriceUzs / 1000000) * 10) / 10;
      if (existing) {
        existing.revenue = Math.round((existing.revenue + val) * 10) / 10;
        existing.count += 1;
      } else {
        map.set(sale.species, { name: label, revenue: val, count: 1 });
      }
    }
    return Array.from(map.values());
  }, [mySales, lang, currency]);

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto my-12 bg-white border border-[#E5E8E3] rounded-2xl p-10 text-center">
        <div className="w-12 h-12 rounded-xl bg-[#EEF3ED] text-[#1B4332] flex items-center justify-center mx-auto mb-4">
          <BarChart3 className="w-6 h-6" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#17211B] mb-3">
          {t.statsTitle}
        </h2>
        <p className="text-sm text-[#4F5D54] leading-relaxed mb-6">
          {lang === 'uz'
            ? "Sotilgan mollaringiz arxivi, umumiy daromad, turlar kesimidagi grafiklar va profil sozlamalari uchun oddiy ro'yxatdan o'ting."
            : 'Пройдите простую регистрацию, чтобы видеть архив продаж, общую выручку и настройки профиля.'}
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-6 py-3 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors cursor-pointer"
        >
          {lang === 'uz' ? "Ro'yxatdan o'tish / Kirish" : 'Регистрация / Вход'}
        </button>
      </div>
    );
  }

  function toggleRole(r: UserRole) {
    setSelectedRoles((prev) => {
      if (prev.includes(r)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== r);
      }
      return [...prev, r];
    });
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    const rolesToSave: UserRole[] = selectedRoles.length > 0 ? selectedRoles : ['fermer'];
    try {
      await onUpdateProfile({
        displayName: displayName.trim() || profile!.displayName,
        barnName: barnName.trim() || profile!.barnName,
        phone: phone.trim(),
        region,
        district: district.trim(),
        role: rolesToSave[0],
        roles: rolesToSave,
        bio: bio.trim(),
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  }

  const activeRolesLabel = (profile.roles && profile.roles.length > 0 ? profile.roles : [profile.role])
    .map((r) => ROLE_LABELS[r][lang])
    .join(', ');

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="bg-white border border-[#E5E8E3] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5E6D63] mb-1">
            {profile.displayName}
            {profile.phone ? ` · ${profile.phone}` : ''} · {activeRolesLabel}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17211B]">
            {t.statsTitle}
          </h1>
          <p className="text-sm text-[#5E6D63] mt-1">{t.statsSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#5E6D63] hover:text-[#B91C1C] bg-[#F2F4F0] hover:bg-[#FEF2F2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          {t.signOut}
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E8E3] bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E5E8E3]">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#5E6D63] mb-1.5">{t.kpiTotalRevenue}</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#1B4332]">
            {formatMoney(stats.totalRevenue, currency, lang)}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#5E6D63] mb-1.5">{t.kpiSoldCount}</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#17211B]">
            {stats.soldCount}
          </p>
          {stats.totalWeightSold > 0 && (
            <p className="text-[11px] font-mono tabular-nums text-[#5E6D63] mt-0.5">
              {stats.totalWeightSold.toLocaleString('ru-RU')} kg
            </p>
          )}
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#5E6D63] mb-1.5">{t.kpiAvgPrice}</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#17211B]">
            {stats.avgPrice > 0 ? formatMoney(stats.avgPrice, currency, lang) : '—'}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#5E6D63] mb-1.5">{t.kpiActiveHerd}</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#17211B]">
            {stats.activeHerd}
          </p>
        </div>
      </div>

      {/* Main Grid: Analytics + Simple Profile & Role Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Sales Chart & Permanent Sales Archive */}
        <div className="lg:col-span-7 space-y-6">
          {/* Revenue by Species Chart */}
          <div className="bg-white border border-[#E5E8E3] rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[#17211B]">
                {lang === 'uz'
                  ? "Chorva turlari bo'yicha sotuv tushumi"
                  : 'Выручка по видам скота'}
              </h2>
              <span className="text-xs font-mono text-[#5E6D63]">
                {currency === 'USD'
                  ? 'USD ($)'
                  : lang === 'uz'
                  ? "mln so'm"
                  : 'млн сум'}
              </span>
            </div>

            {speciesChartData.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-center text-sm text-[#5E6D63] bg-[#FAFBF9] rounded-lg border border-dashed border-[#DDE2DA] p-6">
                {t.noSalesYet}
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={speciesChartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E8E3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4F5D54' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#4F5D54' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E5E8E3',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="revenue" fill="#1B4332" radius={[6, 6, 0, 0]} maxBarSize={56} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Permanent Completed Sales Archive Table */}
          <div className="bg-white border border-[#E5E8E3] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E8E3] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#17211B]">
                {t.salesHistoryTitle}
              </h2>
              <span className="text-xs font-mono tabular-nums text-[#5E6D63]">
                {mySales.length} {lang === 'uz' ? 'ta bitim' : 'сделок'}
              </span>
            </div>

            {mySales.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#5E6D63]">{t.noSalesYet}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E8E3] bg-[#FAFBF9] text-xs font-semibold text-[#5E6D63]">
                      <th className="py-3 px-4">{lang === 'uz' ? 'Mol' : 'Животное'}</th>
                      <th className="py-3 px-4">{lang === 'uz' ? 'Xaridor' : 'Покупатель'}</th>
                      <th className="py-3 px-4 text-right">{t.askingPrice}</th>
                      <th className="py-3 px-4 text-right">{t.soldFor}</th>
                      <th className="py-3 px-4 text-right">{lang === 'uz' ? 'Sana' : 'Дата'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF2ED] text-sm">
                    {mySales.map((sale) => {
                      const diff = sale.finalPriceUzs - sale.askingPriceUzs;
                      return (
                        <tr key={sale.id} className="hover:bg-[#FAFBF9]">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#17211B] line-clamp-1">
                              {sale.animalTitle}
                            </p>
                            <p className="text-xs text-[#5E6D63]">
                              {SPECIES_LABELS[sale.species][lang]} · {sale.weightKg} kg
                            </p>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#17211B]">{sale.buyerName}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-[#5E6D63]">
                            {formatMoney(sale.askingPriceUzs, currency, lang)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            <p className="font-semibold text-[#15803D]">
                              {formatMoney(sale.finalPriceUzs, currency, lang)}
                            </p>
                            {diff !== 0 && (
                              <p
                                className={`text-[11px] ${
                                  diff > 0 ? 'text-[#15803D]' : 'text-[#B45309]'
                                }`}
                              >
                                {diff > 0 ? '+' : ''}
                                {formatMoney(Math.abs(diff), currency, lang)}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right text-xs text-[#5E6D63] whitespace-nowrap">
                            {formatShortDate(sale.soldAt, lang)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: Simple Profile, Phone & Role Settings */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-[#E5E8E3] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 pb-3 border-b border-[#EFF2ED]">
              <UserCheck className="w-5 h-5 text-[#1B4332]" />
              <h2 className="font-display text-lg font-bold text-[#17211B]">
                {t.profileSettingsTitle}
              </h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Ism va familiya *' : 'Имя и фамилия *'}
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#D4DBD1] rounded-lg focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Telefon raqamingiz *' : 'Ваш номер телефона *'}
              </label>
              <input
                type="tel"
                maxLength={32}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998 90 123 45 67"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D4DBD1] rounded-lg focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-2">
                {lang === 'uz' ? 'Rolingizni tanlang' : 'Выберите вашу роль'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {ALL_ROLES.map((r) => {
                  const checked = selectedRoles.includes(r);
                  return (
                    <label
                      key={r}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#1B4332] bg-[#F2F6F1] text-[#17211B] font-semibold'
                          : 'border-[#E5E8E3] bg-white text-[#4F5D54]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRole(r)}
                        className="accent-[#1B4332] w-3.5 h-3.5"
                      />
                      <span>{ROLE_LABELS[r][lang]}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Elektron molxona nomi *' : 'Название электронного хлева *'}
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={barnName}
                onChange={(e) => setBarnName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#D4DBD1] rounded-lg focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  {lang === 'uz' ? 'Tuman / Shahar' : 'Район / Город'}
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder={lang === 'uz' ? 'Masalan: Chinoz' : 'Например: Чиназ'}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D4DBD1] rounded-lg focus:outline-none focus:border-[#1B4332]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Molxona haqida qisqacha' : 'О вашем хозяйстве'}
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={
                  lang === 'uz'
                    ? "Qanday zotlar boqishingiz, yemlash usulingiz va manzilingiz haqida..."
                    : 'Какие породы вы выращиваете и особенности откорма...'
                }
                className="w-full px-3.5 py-2 text-sm border border-[#D4DBD1] rounded-lg resize-none focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            {savedNotice && (
              <p className="text-xs font-semibold text-[#15803D]">
                {lang === 'uz' ? 'Profil muvaffaqiyatli saqlandi!' : 'Профиль успешно сохранен!'}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? t.saving : t.saveProfile}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
