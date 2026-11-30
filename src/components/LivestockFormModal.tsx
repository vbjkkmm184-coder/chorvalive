import { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import {
  GENDER_LABELS,
  PURPOSE_LABELS,
  SPECIES_LABELS,
  SPECIES_LIST,
  T,
  USD_RATE_UZS,
  UZBEKISTAN_REGIONS,
} from '../i18n';
import { GENERATED_IMAGES } from '../data/seedData';
import type {
  Language,
  LivestockGender,
  LivestockItem,
  LivestockPurpose,
  LivestockSpecies,
} from '../types';
import type { LivestockInput } from '../services/firestoreService';
import { compressImageFile } from '../utils/media';
import { SafeImage } from './SafeImage';

interface LivestockFormModalProps {
  lang: Language;
  defaultRegion: string;
  initialItem?: LivestockItem | null;
  onClose: () => void;
  onSave: (input: LivestockInput) => Promise<void>;
}

const PRESET_PHOTOS = [
  { label: 'Simmental buqa', url: GENERATED_IMAGES.simmental },
  { label: 'Angus yemlash', url: GENERATED_IMAGES.angus },
  { label: "Hisori qo'chqor", url: GENERATED_IMAGES.hisori },
  { label: 'Golshteyn sigir', url: GENERATED_IMAGES.holstein },
  { label: 'Qorabayir ot', url: GENERATED_IMAGES.qorabayir },
];

export function LivestockFormModal({
  lang,
  defaultRegion,
  initialItem,
  onClose,
  onSave,
}: LivestockFormModalProps) {
  const t = T[lang];
  const isEditing = Boolean(initialItem);

  const [title, setTitle] = useState(initialItem?.title || '');
  const [species, setSpecies] = useState<LivestockSpecies>(initialItem?.species || 'qoramol');
  const [breed, setBreed] = useState(initialItem?.breed || 'Simmental');
  const [gender, setGender] = useState<LivestockGender>(initialItem?.gender || 'erkak');
  const [ageMonths, setAgeMonths] = useState(String(initialItem?.ageMonths || 18));
  const [weightKg, setWeightKg] = useState(String(initialItem?.weightKg || 420));
  const [purpose, setPurpose] = useState<LivestockPurpose>(initialItem?.purpose || 'sotuvda');
  const [feedingPlan, setFeedingPlan] = useState(
    initialItem?.feedingPlan ||
      "Makkajo'xori yormasi, arpa, kepak va quruq beda bilan kuniga 3 mahal yemlanmoqda."
  );
  const [dailyGainGrams, setDailyGainGrams] = useState(String(initialItem?.dailyGainGrams || 1100));
  const [askingPriceUzs, setAskingPriceUzs] = useState(
    String(initialItem?.askingPriceUzs || 24000000)
  );
  const [region, setRegion] = useState(initialItem?.region || defaultRegion || UZBEKISTAN_REGIONS[0]);
  const [description, setDescription] = useState(initialItem?.description || '');
  const [imageUrl, setImageUrl] = useState(initialItem?.imageUrl || GENERATED_IMAGES.simmental);
  const [videoUrl, setVideoUrl] = useState(initialItem?.videoUrl || '');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingImg(true);
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rasm yuklashda xatolik');
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (title.trim().length < 2) {
      setError(lang === 'uz' ? 'Sarlavha kamida 2 ta harf bo\'lsin.' : 'Минимум 2 символа в названии.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        species,
        breed: breed.trim() || 'Mahalliy',
        gender,
        ageMonths: Number(ageMonths) || 12,
        weightKg: Number(weightKg) || 100,
        purpose,
        feedingPlan: feedingPlan.trim(),
        dailyGainGrams: Number(dailyGainGrams) || 0,
        askingPriceUzs: Number(askingPriceUzs) || 1000000,
        region,
        description: description.trim(),
        imageUrl,
        videoUrl: videoUrl.trim(),
        visibility: 'public',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlashda xatolik yuz berdi');
    } finally {
      setSaving(false);
    }
  }

  const priceNum = Number(askingPriceUzs) || 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E5E8E3] rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-[#E5E8E3] px-6 py-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#17211B]">
            {isEditing
              ? lang === 'uz'
                ? "Mol ma'lumotlarini tahrirlash"
                : 'Редактировать животное'
              : lang === 'uz'
              ? "Elektron molxonaga yangi mol qo'shish"
              : 'Добавить животное в электронный хлев'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#5E6D63] hover:bg-[#F2F4F0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-[#4F5D54] mb-1">
              {lang === 'uz' ? "Sarlavha *" : 'Название *'}
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === 'uz' ? 'Masalan: Simmental buqa — 480 kg, yemdan chiqqan' : 'Например: Бык Симментал 480 кг'}
              className="w-full px-3.5 py-2.5 text-sm border border-[#D4DBD1] rounded-lg focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Chorva turi' : 'Вид скота'}
              </label>
              <select
                disabled={isEditing}
                value={species}
                onChange={(e) => setSpecies(e.target.value as LivestockSpecies)}
                className="w-full px-3 py-2.5 text-sm border border-[#D4DBD1] rounded-lg bg-white disabled:bg-[#F2F4F0]"
              >
                {SPECIES_LIST.map((sp) => (
                  <option key={sp} value={sp}>
                    {SPECIES_LABELS[sp][lang]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {t.breed} *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#D4DBD1] rounded-lg focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? 'Jinsi' : 'Пол'}
              </label>
              <select
                disabled={isEditing}
                value={gender}
                onChange={(e) => setGender(e.target.value as LivestockGender)}
                className="w-full px-3 py-2.5 text-sm border border-[#D4DBD1] rounded-lg bg-white disabled:bg-[#F2F4F0]"
              >
                <option value="erkak">{GENDER_LABELS.erkak[lang]}</option>
                <option value="urgochi">{GENDER_LABELS.urgochi[lang]}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {t.weight} (kg)
              </label>
              <input
                type="number"
                required
                min={1}
                max={2500}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-[#D4DBD1] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {t.age} ({t.months})
              </label>
              <input
                type="number"
                required
                min={1}
                max={360}
                value={ageMonths}
                onChange={(e) => setAgeMonths(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-[#D4DBD1] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {lang === 'uz' ? "Kunlik o'sish (g)" : 'Привес/день (г)'}
              </label>
              <input
                type="number"
                min={0}
                max={5000}
                value={dailyGainGrams}
                onChange={(e) => setDailyGainGrams(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-[#D4DBD1] rounded-lg"
              />
            </div>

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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {t.purpose}
              </label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value as LivestockPurpose)}
                className="w-full px-3 py-2.5 text-sm border border-[#D4DBD1] rounded-lg bg-white"
              >
                <option value="sotuvda">{PURPOSE_LABELS.sotuvda[lang]}</option>
                <option value="soyish_gosht">{PURPOSE_LABELS.soyish_gosht[lang]}</option>
                <option value="boqilmoqda">{PURPOSE_LABELS.boqilmoqda[lang]}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5D54] mb-1">
                {t.askingPrice} (UZS) *
              </label>
              <input
                type="number"
                required
                min={10000}
                max={10000000000}
                step={50000}
                value={askingPriceUzs}
                onChange={(e) => setAskingPriceUzs(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D4DBD1] rounded-lg"
              />
              {priceNum > 0 && (
                <p className="text-[11px] font-mono tabular-nums text-[#5E6D63] mt-1">
                  ≈ ${Math.round(priceNum / USD_RATE_UZS).toLocaleString('en-US')} USD
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4F5D54] mb-1">
              {t.feedingPlan}
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={feedingPlan}
              onChange={(e) => setFeedingPlan(e.target.value)}
              placeholder={
                lang === 'uz'
                  ? "Qanday yem, silos, beda va ozuqa qo'shimchalari berilayotganini yozing..."
                  : 'Опишите рацион: кукуруза, силос, люцерна, комбикорм...'
              }
              className="w-full px-3.5 py-2 text-sm border border-[#D4DBD1] rounded-lg resize-none focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4F5D54] mb-1">
              {lang === 'uz' ? "Qo'shimcha ma'lumot (sog'lig'i, go'sht chiqishi, emlash)" : 'Описание (здоровье, выход мяса, прививки)'}
            </label>
            <textarea
              rows={2}
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#D4DBD1] rounded-lg resize-none focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          {/* Photo upload & preset selector */}
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-[#4F5D54]">
              {lang === 'uz' ? 'Mol rasmi (yuklash yoki tayyor rasmdan tanlash)' : 'Фото животного'}
            </label>
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="w-36 aspect-[4/3] rounded-lg overflow-hidden border border-[#E5E8E3] shrink-0 bg-[#EEF2EC]">
                <SafeImage src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 space-y-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#F2F4F0] hover:bg-[#E6EAE3] text-[#17211B] rounded-lg cursor-pointer transition-colors">
                  <ImagePlus className="w-4 h-4" />
                  {uploadingImg
                    ? lang === 'uz'
                      ? 'Yuklanmoqda...'
                      : 'Загрузка...'
                    : lang === 'uz'
                    ? 'Qurilmadan rasm yuklash'
                    : 'Загрузить фото с устройства'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_PHOTOS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className={`px-2.5 py-1 text-[11px] rounded-md border transition-colors cursor-pointer ${
                        imageUrl === preset.url
                          ? 'border-[#1B4332] bg-[#1B4332] text-white'
                          : 'border-[#DDE2DA] text-[#4F5D54] hover:border-[#1B4332]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4F5D54] mb-1">
              {lang === 'uz' ? 'Video havolasi (YouTube yoki MP4, ixtiyoriy)' : 'Ссылка на видео (YouTube или MP4, опционально)'}
            </label>
            <input
              type="url"
              maxLength={500}
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full px-3.5 py-2 text-sm border border-[#D4DBD1] rounded-lg focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          {error && <p className="text-xs font-medium text-[#B91C1C]">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EFF2ED]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#4F5D54] hover:text-[#17211B] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImg}
              className="px-5 py-2.5 text-sm font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? t.saving : t.saveProfile}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
