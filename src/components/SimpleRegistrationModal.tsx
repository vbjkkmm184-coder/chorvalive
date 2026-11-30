import { useState } from 'react';
import { Briefcase, ShoppingBag, Tractor, UserPlus, X } from 'lucide-react';
import { ROLE_LABELS, UZBEKISTAN_REGIONS } from '../i18n';
import type { Language, UserRole } from '../types';

export interface SimpleRegistrationData {
  displayName: string;
  phone: string;
  role: UserRole;
  roles: UserRole[];
  region: string;
  barnName: string;
}

interface SimpleRegistrationModalProps {
  lang: Language;
  initialName?: string;
  initialPhone?: string;
  initialRole?: UserRole;
  initialRegion?: string;
  isAlreadySignedIn: boolean;
  onClose: () => void;
  onSubmitRegistration: (data: SimpleRegistrationData) => Promise<void>;
  onQuickSignInExisting: () => Promise<void>;
}

const ROLE_CARDS: {
  id: UserRole;
  icon: typeof Tractor;
  descUz: string;
  descRu: string;
}[] = [
  {
    id: 'fermer',
    icon: Tractor,
    descUz: "Elektron molxona ochish, mollarni boqish va sotuvga qo'yish",
    descRu: 'Создать электронный хлев, вести откорм и продавать скот',
  },
  {
    id: 'olib_sotar',
    icon: Briefcase,
    descUz: 'Chorva olib-sotish, bozor narxlarini kiritish va taklif berish',
    descRu: 'Купля-продажа скота, публикация цен рынка и ставки',
  },
  {
    id: 'xaridor',
    icon: ShoppingBag,
    descUz: "Mollarni ko'rish, narx taklif qilish va to'g'ridan-to'g'ri xarid qilish",
    descRu: 'Просмотр скота, предложения цены и прямая покупка',
  },
];

export function SimpleRegistrationModal({
  lang,
  initialName = '',
  initialPhone = '+998 ',
  initialRole = 'fermer',
  initialRegion = UZBEKISTAN_REGIONS[0],
  isAlreadySignedIn,
  onClose,
  onSubmitRegistration,
  onQuickSignInExisting,
}: SimpleRegistrationModalProps) {
  const [displayName, setDisplayName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone || '+998 ');
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>([initialRole]);
  const [region, setRegion] = useState(initialRegion || UZBEKISTAN_REGIONS[0]);
  const [barnName, setBarnName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  function toggleRole(r: UserRole) {
    setSelectedRoles((prev) => {
      if (prev.includes(r)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== r);
      }
      return [...prev, r];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const cleanName = displayName.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setErrorMsg(
        lang === 'uz'
          ? 'Iltimos, ismingizni kiriting (kamida 2 ta harf).'
          : 'Пожалуйста, введите ваше имя (минимум 2 буквы).'
      );
      return;
    }

    const digits = cleanPhone.replace(/\D/g, '');
    if (digits.length < 9) {
      setErrorMsg(
        lang === 'uz'
          ? "Iltimos, telefon raqamingizni to'liq kiriting (masalan: +998 90 123 45 67)."
          : 'Введите корректный номер телефона (например: +998 90 123 45 67).'
      );
      return;
    }

    const primaryRole = selectedRoles[0] || 'fermer';
    const computedBarnName =
      barnName.trim().length >= 2 ? barnName.trim() : `${cleanName} Molxonasi`;

    setSubmitting(true);
    try {
      await onSubmitRegistration({
        displayName: cleanName,
        phone: cleanPhone,
        role: primaryRole,
        roles: selectedRoles,
        region,
        barnName: computedBarnName,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'uz'
          ? "Ro'yxatdan o'tishda xatolik yuz berdi."
          : 'Ошибка при регистрации.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17211B]/55 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-[#E5E8E3] rounded-2xl shadow-xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#EFF2ED] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#EEF3ED] text-[#1B4332] flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#17211B]">
                {isAlreadySignedIn
                  ? lang === 'uz'
                    ? "Ma'lumotlaringizni to'ldiring"
                    : 'Заполните профиль'
                  : lang === 'uz'
                  ? "Oddiy ro'yxatdan o'tish"
                  : 'Простая регистрация'}
              </h2>
              <p className="text-xs text-[#5E6D63]">
                {lang === 'uz'
                  ? 'Ismingiz, telefon raqamingiz va rolingizni tanlang — SMS kodsiz.'
                  : 'Укажите имя, телефон и выберите роль — без SMS-кода.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="p-2 text-[#5E6D63] hover:text-[#17211B] rounded-lg hover:bg-[#F2F4F0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#4F5D54] mb-1">
              {lang === 'uz' ? 'Ism va familiyangiz *' : 'Имя и фамилия *'}
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={lang === 'uz' ? 'Masalan: Akmaljon Karimov' : 'Например: Акмал Каримов'}
              className="w-full px-3.5 py-2.5 text-sm border border-[#D4DBD1] rounded-lg focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Telefon raqamingiz *' : 'Номер телефона *'}
              </label>
              <input
                type="tel"
                required
                maxLength={32}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998 90 123 45 67"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D4DBD1] rounded-lg focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Viloyat' : 'Регион'}
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#D4DBD1] rounded-lg bg-white focus:outline-none focus:border-[#1B4332]"
              >
                {UZBEKISTAN_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4F5D54] mb-2">
              {lang === 'uz'
                ? "Rolingizni tanlang (bir nechta tanlash mumkin) *"
                : 'Выберите роль (можно несколько) *'}
            </label>
            <div className="space-y-2">
              {ROLE_CARDS.map((card) => {
                const Icon = card.icon;
                const active = selectedRoles.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => toggleRole(card.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                      active
                        ? 'border-[#1B4332] bg-[#F2F6F1]'
                        : 'border-[#E5E8E3] bg-white hover:bg-[#FAFBF9]'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        active ? 'bg-[#1B4332] text-white' : 'bg-[#F2F4F0] text-[#4F5D54]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#17211B]">
                        {ROLE_LABELS[card.id][lang]}
                      </p>
                      <p className="text-xs text-[#5E6D63] mt-0.5">
                        {lang === 'uz' ? card.descUz : card.descRu}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {(selectedRoles.includes('fermer') || selectedRoles.includes('olib_sotar')) && (
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz'
                  ? 'Elektron molxona nomi (ixtiyoriy)'
                  : 'Название электронного хлева (необязательно)'}
              </label>
              <input
                type="text"
                maxLength={100}
                value={barnName}
                onChange={(e) => setBarnName(e.target.value)}
                placeholder={
                  displayName.trim()
                    ? `${displayName.trim()} Molxonasi`
                    : lang === 'uz'
                    ? 'Masalan: Baraka Chorva Molxonasi'
                    : 'Например: Ферма Барака'
                }
                className="w-full px-3.5 py-2.5 text-sm border border-[#D4DBD1] rounded-lg focus:outline-none focus:border-[#1B4332]"
              />
            </div>
          )}

          {errorMsg && <p className="text-xs font-medium text-[#B91C1C]">{errorMsg}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting
              ? lang === 'uz'
                ? 'Saqlanmoqda...'
                : 'Сохранение...'
              : isAlreadySignedIn
              ? lang === 'uz'
                ? 'Saqlash va davom etish'
                : 'Сохранить и продолжить'
              : lang === 'uz'
              ? "Ro'yxatdan o'tish"
              : 'Зарегистрироваться'}
          </button>

          {!isAlreadySignedIn && (
            <div className="pt-2 border-t border-[#EFF2ED] text-center">
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setSubmitting(true);
                  try {
                    await onQuickSignInExisting();
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
              >
                {lang === 'uz'
                  ? "Allaqachon ro'yxatdan o'tganmisiz? Tezkor kirish →"
                  : 'Уже зарегистрированы? Быстрый вход →'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
