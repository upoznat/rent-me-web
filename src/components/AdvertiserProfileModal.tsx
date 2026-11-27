import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ImagePlus,
  Palette,
  RefreshCw,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { OwnerProfile } from '../types/rental';
import { GENERATED_AVATAR_PRESETS } from '../data/mockMarketplace';
import {
  SERBIA_MUNICIPALITY_GROUPS,
  getMunicipalityOptionLabel,
} from '../data/serbiaMunicipalities';
import { OwnerAvatar } from './OwnerAvatar';
import { isValidEmailAddress } from '../services/availabilityReminders';

interface AdvertiserProfileModalProps {
  owner: OwnerProfile;
  mode?: 'edit' | 'create';
  onSave: (updatedOwner: OwnerProfile) => void;
  onClose: () => void;
}

type AvatarTab = 'studio' | 'monogram' | 'upload';

interface MonogramPalette {
  id: string;
  label: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  textColor: string;
}

const MONOGRAM_PALETTES: readonly MonogramPalette[] = [
  {
    id: 'cobalt',
    label: 'Kobalt plava',
    bgStart: '#1D4ED8',
    bgEnd: '#1E3A8A',
    accent: 'rgba(255,255,255,0.16)',
    textColor: '#FFFFFF',
  },
  {
    id: 'emerald',
    label: 'Smaragd zelena',
    bgStart: '#047857',
    bgEnd: '#064E3B',
    accent: 'rgba(255,255,255,0.16)',
    textColor: '#FFFFFF',
  },
  {
    id: 'slate',
    label: 'Grafit siva',
    bgStart: '#1F2937',
    bgEnd: '#0F172A',
    accent: 'rgba(255,255,255,0.14)',
    textColor: '#F9FAFB',
  },
  {
    id: 'amber',
    label: 'Topli ćilibar',
    bgStart: '#B45309',
    bgEnd: '#78350F',
    accent: 'rgba(255,255,255,0.18)',
    textColor: '#FFFBEB',
  },
  {
    id: 'indigo',
    label: 'Tamni indigo',
    bgStart: '#4338CA',
    bgEnd: '#312E81',
    accent: 'rgba(255,255,255,0.16)',
    textColor: '#FFFFFF',
  },
  {
    id: 'teal',
    label: 'Petrolej',
    bgStart: '#0F766E',
    bgEnd: '#134E4A',
    accent: 'rgba(255,255,255,0.16)',
    textColor: '#FFFFFF',
  },
];

type MonogramPattern = 'rings' | 'grid' | 'frame' | 'clean';

const MONOGRAM_PATTERNS: { id: MonogramPattern; label: string }[] = [
  { id: 'rings', label: 'Koncentrični krugovi' },
  { id: 'grid', label: 'Geometrijska mreža' },
  { id: 'frame', label: 'Arhitektonski okvir' },
  { id: 'clean', label: 'Minimalistički' },
];

const RESPONSE_TIME_OPTIONS = [
  'do 15 min',
  'do 20 min',
  'do 30 min',
  'do 1 sat',
  'u toku dana',
] as const;

function computeInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'OG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Renders a crisp 512x512 square PNG monogram avatar via HTML Canvas.
 */
function renderMonogramAvatarDataUrl(
  fullName: string,
  subtitle: string,
  palette: MonogramPalette,
  pattern: MonogramPattern
): string {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Diagonal gradient backdrop
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, palette.bgStart);
  grad.addColorStop(1, palette.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle geometric motif
  ctx.strokeStyle = palette.accent;
  ctx.fillStyle = palette.accent;

  if (pattern === 'rings') {
    ctx.lineWidth = 2;
    for (const radius of [165, 215, 265]) {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (pattern === 'grid') {
    ctx.lineWidth = 1.5;
    for (let pos = 64; pos < size; pos += 64) {
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(size, pos);
      ctx.stroke();
    }
  } else if (pattern === 'frame') {
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, size - 84, size - 84);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(58, 58, size - 116, size - 116);
  }

  // Centered monogram initials
  const initials = computeInitials(fullName);
  ctx.fillStyle = palette.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 184px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(initials, size / 2, subtitle.trim() ? size / 2 - 22 : size / 2 + 4);

  // Optional clean subtitle / city label
  const cleanSub = subtitle.trim().slice(0, 22);
  if (cleanSub) {
    ctx.globalAlpha = 0.85;
    ctx.font = '600 28px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.fillText(cleanSub, size / 2, size / 2 + 114);
    ctx.globalAlpha = 1;
  }

  return canvas.toDataURL('image/png');
}

/**
 * Center-crops and resizes an uploaded image file to 512x512 JPEG for crisp avatar display
 * and lightweight localStorage persistence.
 */
function compressUploadedAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Obrada slike nije dostupna u ovom pregledaču.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => reject(new Error('Izabrana datoteka nije ispravna fotografija.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Nije uspelo učitavanje slike sa uređaja.'));
    reader.readAsDataURL(file);
  });
}

export function AdvertiserProfileModal({
  owner,
  mode = 'edit',
  onSave,
  onClose,
}: AdvertiserProfileModalProps) {
  const [name, setName] = useState(owner.name);
  const [city, setCity] = useState(owner.city);
  const [phone, setPhone] = useState(owner.phone ?? '');
  const [email, setEmail] = useState(owner.email ?? '');
  const [responseTime, setResponseTime] = useState(owner.responseTime || 'do 20 min');
  const [bio, setBio] = useState(owner.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(owner.avatarUrl);

  const [avatarTab, setAvatarTab] = useState<AvatarTab>('studio');
  const [selectedPaletteId, setSelectedPaletteId] = useState<string>(MONOGRAM_PALETTES[0].id);
  const [selectedPattern, setSelectedPattern] = useState<MonogramPattern>('rings');
  const [studioIndex, setStudioIndex] = useState<number>(() => {
    const idx = GENERATED_AVATAR_PRESETS.findIndex((preset) => preset.url === owner.avatarUrl);
    return idx >= 0 ? idx : 0;
  });
  const [avatarFeedback, setAvatarFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const selectedPalette =
    MONOGRAM_PALETTES.find((p) => p.id === selectedPaletteId) ?? MONOGRAM_PALETTES[0];

  const handleApplyStudioPreset = (index: number) => {
    const preset = GENERATED_AVATAR_PRESETS[index];
    if (!preset) return;
    setStudioIndex(index);
    setAvatarUrl(preset.url);
    setAvatarFeedback(`Primenjen generisani studio portret „${preset.label}”.`);
    setError(null);
  };

  const handleCycleStudioPortrait = () => {
    const nextIdx = (studioIndex + 1) % GENERATED_AVATAR_PRESETS.length;
    handleApplyStudioPreset(nextIdx);
  };

  const handleGenerateMonogram = (
    overridePalette?: MonogramPalette,
    overridePattern?: MonogramPattern
  ) => {
    const paletteToUse = overridePalette ?? selectedPalette;
    const patternToUse = overridePattern ?? selectedPattern;
    const dataUrl = renderMonogramAvatarDataUrl(
      name.trim() || owner.name,
      city,
      paletteToUse,
      patternToUse
    );
    if (dataUrl) {
      setAvatarUrl(dataUrl);
      setAvatarFeedback('Generisana je nova 1:1 monogram profilna slika.');
      setError(null);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Izaberite validnu sliku (JPG, PNG ili WebP).');
      return;
    }
    try {
      const compressed = await compressUploadedAvatar(file);
      setAvatarUrl(compressed);
      setAvatarFeedback('Fotografija sa uređaja je učitana i prilagođena u 1:1 format.');
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Greška pri učitavanju slike.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = name.trim();
    if (cleanedName.length < 3) {
      setError('Unesite ime i prezime ili naziv oglašivača (najmanje 3 karaktera).');
      return;
    }

    const cleanedEmail = email.trim();
    if (cleanedEmail && !isValidEmailAddress(cleanedEmail)) {
      setError('Unesite ispravnu e-mail adresu (npr. ime@domen.rs).');
      return;
    }

    onSave({
      ...owner,
      name: cleanedName,
      city: city.trim() || owner.city,
      phone: phone.trim() || undefined,
      email: cleanedEmail || undefined,
      responseTime,
      bio: bio.trim() || undefined,
      avatarUrl,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="advertiser-profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/60 dark:bg-black/75 backdrop-blur-[2px] overflow-y-auto"
    >
      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl shadow-2xl w-full max-w-2xl my-auto overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between gap-4">
          <div>
            <h2
              id="advertiser-profile-modal-title"
              className="text-lg font-bold text-[#111827] dark:text-[#F9FAFB]"
            >
              {mode === 'create' ? 'Kreiraj profil oglašivača' : 'Ažuriraj profil oglašivača'}
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              Profilna slika i podaci oglašivača prikazuju se na vašim oglasima i javnom profilu.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori formu za profil oglašivača"
            className="p-2 rounded-lg text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] overflow-y-auto">
          <div className="p-6 space-y-6">
            {/* Profile picture preview & generator section */}
            <section className="space-y-4 pb-6 border-b border-[#E5E7EB] dark:border-[#263244]">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="relative self-start">
                  <OwnerAvatar name={name || owner.name} avatarUrl={avatarUrl} size="xl" />
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarTab('upload');
                      fileInputRef.current?.click();
                    }}
                    title="Otpremi fotografiju"
                    aria-label="Otpremi fotografiju sa uređaja"
                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border-2 border-white dark:border-[#111827] flex items-center justify-center shadow-xs transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                      Profilna slika oglašivača
                    </h3>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarUrl(undefined);
                          setAvatarFeedback('Profilna slika je uklonjena — prikazuju se inicijali.');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] dark:text-[#F87171] hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Ukloni sliku
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed">
                    Izaberite generisani studio portret, kreirajte personalizovani monogram avatar
                    ili otpremite svoju fotografiju.
                  </p>

                  {/* Segmented avatar tool mode selector */}
                  <div
                    role="tablist"
                    aria-label="Način kreiranja profilne slike"
                    className="inline-flex items-center p-1 bg-[#F3F4F6] dark:bg-[#1E293B] rounded-lg"
                  >
                    {(
                      [
                        { id: 'studio', label: 'Studio portreti', icon: ImagePlus },
                        { id: 'monogram', label: 'Generiši monogram', icon: Palette },
                        { id: 'upload', label: 'Otpremi sliku', icon: Upload },
                      ] as const
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const isActive = avatarTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setAvatarTab(tab.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            isActive
                              ? 'bg-white dark:bg-[#111827] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                              : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Tab 1: Generated 1:1 Studio Portraits */}
              {avatarTab === 'studio' && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF]">
                      Generisani 1:1 studio portreti po delatnosti
                    </span>
                    <button
                      type="button"
                      onClick={handleCycleStudioPortrait}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1D4ED8]/15 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Predloži sledeću sliku
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {GENERATED_AVATAR_PRESETS.map((preset, idx) => {
                      const isSelected = avatarUrl === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyStudioPreset(idx)}
                          className={`group text-left rounded-xl overflow-hidden border transition-all focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                            isSelected
                              ? 'border-[#1D4ED8] dark:border-[#60A5FA] ring-2 ring-[#1D4ED8]/20 dark:ring-[#60A5FA]/25'
                              : 'border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                          }`}
                        >
                          <div className="aspect-square w-full bg-[#ECEFF3] dark:bg-[#1E293B] relative overflow-hidden">
                            <img
                              src={preset.url}
                              alt={preset.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                            />
                            {isSelected && (
                              <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center shadow-xs">
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <div className="p-2 bg-white dark:bg-[#161F2E]">
                            <div className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                              {preset.label}
                            </div>
                            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                              {preset.categoryHint}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tab 2: Custom Canvas Monogram Avatar Generator */}
              {avatarTab === 'monogram' && (
                <div className="bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                        Paleta boja
                      </span>
                      <div className="flex items-center flex-wrap gap-2">
                        {MONOGRAM_PALETTES.map((palette) => {
                          const active = palette.id === selectedPaletteId;
                          return (
                            <button
                              key={palette.id}
                              type="button"
                              onClick={() => {
                                setSelectedPaletteId(palette.id);
                                handleGenerateMonogram(palette, selectedPattern);
                              }}
                              title={palette.label}
                              aria-label={`Boja: ${palette.label}`}
                              aria-pressed={active}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-transform ${
                                active
                                  ? 'ring-2 ring-offset-2 ring-[#1D4ED8] dark:ring-[#60A5FA] dark:ring-offset-[#161F2E] scale-105'
                                  : 'hover:scale-105'
                              }`}
                              style={{
                                background: `linear-gradient(135deg, ${palette.bgStart}, ${palette.bgEnd})`,
                              }}
                            >
                              {active && <Check className="w-4 h-4 text-white" aria-hidden="true" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                        Geometrijski motiv
                      </span>
                      <div className="flex items-center flex-wrap gap-1.5">
                        {MONOGRAM_PATTERNS.map((pat) => {
                          const active = pat.id === selectedPattern;
                          return (
                            <button
                              key={pat.id}
                              type="button"
                              onClick={() => {
                                setSelectedPattern(pat.id);
                                handleGenerateMonogram(selectedPalette, pat.id);
                              }}
                              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-[#1D4ED8] dark:bg-[#2563EB] border-[#1D4ED8] dark:border-[#2563EB] text-white'
                                  : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#374151] dark:text-[#D1D5DB] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                              }`}
                            >
                              {pat.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E5E7EB] dark:border-[#263244]">
                    <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      Generiše 512×512 PNG sliku sa inicijalima „{computeInitials(name || owner.name)}” i gradom.
                    </span>
                    <button
                      type="button"
                      onClick={() => handleGenerateMonogram()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                      Generiši profilnu sliku
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 3: Upload custom photo */}
              {avatarTab === 'upload' && (
                <div className="bg-[#F7F8FA] dark:bg-[#161F2E] border border-dashed border-[#CBD5E1] dark:border-[#334155] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      Otpremite ličnu fotografiju ili logo radnje
                    </div>
                    <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      Slika će automatski biti isečena na 1:1 kvadratni format (JPG, PNG ili WebP).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    Izaberi sa uređaja
                  </button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />

              {avatarFeedback && (
                <p
                  role="status"
                  className="text-xs font-medium text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {avatarFeedback}
                </p>
              )}
            </section>

            {/* Profile details fields */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-owner-name"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Ime i prezime ili naziv oglašivača *
                </label>
                <input
                  id="profile-owner-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="npr. Marko Jovanović"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-owner-city"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Grad / Opština
                </label>
                <select
                  id="profile-owner-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                >
                  {SERBIA_MUNICIPALITY_GROUPS.map((group) => (
                    <optgroup key={group.letter} label={group.letter}>
                      {group.municipalities.map((municipality) => (
                        <option key={municipality} value={municipality}>
                          {getMunicipalityOptionLabel(municipality)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-owner-response"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Prosečno vreme odgovora
                </label>
                <select
                  id="profile-owner-response"
                  value={responseTime}
                  onChange={(e) => setResponseTime(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                >
                  {RESPONSE_TIME_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-owner-phone"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Kontakt telefon
                </label>
                <input
                  id="profile-owner-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+381 64 000 0000"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-owner-email"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  E-mail adresa za podsetnike
                </label>
                <input
                  id="profile-owner-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ime.prezime@rentirajme.rs"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-owner-bio"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Kratak opis oglašivača i ponude
                </label>
                <textarea
                  id="profile-owner-bio"
                  rows={3}
                  maxLength={240}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Npr. Izdavanje stanova, vozila, alata, konzola, bicikala ili SUP dasaka uz brzu i sigurnu primopredaju..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA] resize-none"
                />
                <div className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] text-right mt-1">
                  {bio.length} / 240
                </div>
              </div>
            </section>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">
                {error}
              </p>
            )}
          </div>

          {/* Footer actions */}
          <div className="px-6 py-4 bg-[#F7F8FA] dark:bg-[#161F2E] border-t border-[#E5E7EB] dark:border-[#263244] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#4B5563] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors"
            >
              Otkaži
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              Sačuvaj profil
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
