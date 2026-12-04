import { useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, CheckCircle2, Mail, TrendingDown, X } from 'lucide-react';
import { EquipmentItem } from '../types/rental';
import { formatRsd } from '../data/mockMarketplace';
import { getListingBasePrice } from '../services/categoryPriceTrends';
import { isValidEmailAddress } from '../services/availabilityReminders';
import {
  PriceAlertSubscription,
  getPriceAlertUnitLabel,
} from '../services/priceAlerts';
import { SafeImage } from './SafeImage';

interface PriceAlertModalProps {
  item: EquipmentItem;
  existingAlert?: PriceAlertSubscription | null;
  defaultEmail: string;
  onSaveAlert: (payload: {
    equipmentId: string;
    targetPriceRsd: number;
    email: string;
  }) => void;
  onRemoveAlert?: (equipmentId: string) => void;
  onClose: () => void;
}

const DISCOUNT_PRESETS = [5, 10, 15, 20] as const;

function roundTargetPrice(value: number): number {
  if (value >= 100000) return Math.max(1000, Math.round(value / 1000) * 1000);
  if (value >= 10000) return Math.max(500, Math.round(value / 500) * 500);
  if (value >= 1000) return Math.max(100, Math.round(value / 100) * 100);
  return Math.max(50, Math.round(value / 50) * 50);
}

export function PriceAlertModal({
  item,
  existingAlert = null,
  defaultEmail,
  onSaveAlert,
  onRemoveAlert,
  onClose,
}: PriceAlertModalProps) {
  const currentPrice = getListingBasePrice(item);
  const unitLabel = getPriceAlertUnitLabel(item);
  const unitSuffix = unitLabel ? ` ${unitLabel}` : '';

  const initialTarget =
    existingAlert?.targetPriceRsd ??
    Math.min(currentPrice - 1, roundTargetPrice(currentPrice * 0.9));

  const [targetPriceInput, setTargetPriceInput] = useState<string>(
    String(Math.max(1, initialTarget))
  );
  const [email, setEmail] = useState<string>(existingAlert?.email || defaultEmail);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const parsedTarget = Number(targetPriceInput);
  const isValidNumber = Number.isFinite(parsedTarget) && parsedTarget > 0;
  const savingsRsd = isValidNumber ? Math.max(0, currentPrice - parsedTarget) : 0;
  const savingsPct =
    isValidNumber && currentPrice > 0
      ? Math.round(((currentPrice - parsedTarget) / currentPrice) * 100)
      : 0;

  const isAlreadyMet =
    Boolean(existingAlert) && currentPrice <= (existingAlert?.targetPriceRsd ?? 0);

  const handleApplyDiscount = (pct: number) => {
    const computed = Math.min(
      Math.max(1, currentPrice - 1),
      roundTargetPrice(currentPrice * (1 - pct / 100))
    );
    setTargetPriceInput(String(computed));
    setErrorMsg(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const numericTarget = Math.round(Number(targetPriceInput));
    if (!Number.isFinite(numericTarget) || numericTarget <= 0) {
      setErrorMsg('Unesite ispravnu ciljnu cenu u RSD.');
      return;
    }
    if (numericTarget >= currentPrice) {
      setErrorMsg(
        `Ciljna cena mora biti niža od trenutne cene (${formatRsd(currentPrice)}${unitSuffix}).`
      );
      return;
    }
    if (!isValidEmailAddress(email)) {
      setErrorMsg('Unesite ispravnu e-mail adresu za prijem obaveštenja.');
      return;
    }

    onSaveAlert({
      equipmentId: item.id,
      targetPriceRsd: numericTarget,
      email: email.trim(),
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="price-alert-modal-title"
      className="fixed inset-0 z-50 bg-[#111827]/55 dark:bg-black/75 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl max-w-md w-full shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {existingAlert ? (
              <BellRing
                className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Bell
                className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                aria-hidden="true"
              />
            )}
            <h2
              id="price-alert-modal-title"
              className="text-base font-bold text-[#111827] dark:text-[#F9FAFB] truncate"
            >
              {existingAlert ? 'Izmeni obaveštenje o ceni' : 'Obaveštenje o padu cene'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori prozor za obaveštenje o ceni"
            className="p-1.5 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Listing summary */}
        <div className="px-5 py-3.5 bg-[#F7F8FA] dark:bg-[#161F2E] border-b border-[#E5E7EB] dark:border-[#263244] flex items-center gap-3">
          <div className="w-14 h-11 rounded-lg overflow-hidden bg-[#E5E7EB] dark:bg-[#1E293B] shrink-0">
            <SafeImage
              src={item.imageUrl}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
              {item.title}
            </p>
            <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              <span>Trenutna cena:</span>
              <span className="font-mono tabular-nums font-bold text-[#111827] dark:text-[#F9FAFB]">
                {formatRsd(currentPrice)}
                {unitSuffix}
              </span>
            </div>
          </div>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {isAlreadyMet && existingAlert && (
            <div className="flex items-start gap-2 rounded-lg bg-[#ECFDF5] dark:bg-[#064E3B]/40 border border-[#A7F3D0] dark:border-[#047857] px-3 py-2.5 text-xs text-[#047857] dark:text-[#34D399]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Trenutna cena oglasa već je na ili ispod vašeg prethodnog praga (
                <strong className="font-mono tabular-nums">
                  {formatRsd(existingAlert.targetPriceRsd)}
                </strong>
                ). Možete postaviti novu, još nižu ciljnu cenu.
              </span>
            </div>
          )}

          {/* Target price input + quick percentage buttons */}
          <div className="space-y-2">
            <label
              htmlFor="price-alert-target"
              className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]"
            >
              Obavesti me kada cena padne na ili ispod (RSD{unitLabel ? ` ${unitLabel}` : ''})
            </label>
            <div className="relative">
              <input
                id="price-alert-target"
                type="number"
                inputMode="numeric"
                min={1}
                max={Math.max(1, currentPrice - 1)}
                step={currentPrice >= 10000 ? 500 : 100}
                value={targetPriceInput}
                onChange={(e) => {
                  setTargetPriceInput(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                className="w-full pl-3.5 pr-16 py-2.5 text-sm font-mono tabular-nums font-semibold rounded-lg border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-[#1D4ED8]"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#6B7280] dark:text-[#9CA3AF] pointer-events-none">
                RSD
              </span>
            </div>

            {/* Quick discount percentage selector */}
            <div className="flex items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mr-1">
                Brz izbor:
              </span>
              {DISCOUNT_PRESETS.map((pct) => {
                const presetVal = Math.min(
                  Math.max(1, currentPrice - 1),
                  roundTargetPrice(currentPrice * (1 - pct / 100))
                );
                const isSelected = parsedTarget === presetVal;
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => handleApplyDiscount(pct)}
                    className={`px-2.5 py-1 text-xs font-mono tabular-nums font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/25 border-[#1D4ED8] dark:border-[#60A5FA] text-[#1D4ED8] dark:text-[#93C5FD]'
                        : 'bg-white dark:bg-[#161F2E] border-[#E5E7EB] dark:border-[#263244] text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                    }`}
                  >
                    -{pct}%
                  </button>
                );
              })}
            </div>

            {isValidNumber && parsedTarget < currentPrice && (
              <div className="flex items-center gap-1.5 text-xs text-[#047857] dark:text-[#34D399] pt-1">
                <TrendingDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Ušteda najmanje{' '}
                  <strong className="font-mono tabular-nums">{formatRsd(savingsRsd)}</strong> (
                  <span className="font-mono tabular-nums">-{savingsPct}%</span> u odnosu na
                  trenutnu cenu)
                </span>
              </div>
            )}
          </div>

          {/* Email recipient */}
          <div className="space-y-1.5">
            <label
              htmlFor="price-alert-email"
              className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]"
            >
              E-mail adresa za obaveštenje
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="price-alert-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="vasa.adresa@primer.rs"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-[#1D4ED8]"
              />
            </div>
            <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              Obaveštenje dobijate automatski čim oglašivač snizi cenu ovog oglasa ispod zadatog
              praga. Možete ga otkazati u bilo kom trenutku.
            </p>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171]"
            >
              {errorMsg}
            </p>
          )}

          {/* Actions */}
          <div className="pt-2 border-t border-[#F3F4F6] dark:border-[#1F2937] flex items-center justify-between gap-2.5">
            {existingAlert && onRemoveAlert ? (
              <button
                type="button"
                onClick={() => {
                  onRemoveAlert(item.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/30 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                Ukloni praćenje
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-semibold text-[#4B5563] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg border border-[#E5E7EB] dark:border-[#334155] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0"
              >
                Otkaži
              </button>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
              {existingAlert ? 'Sačuvaj izmenu' : 'Aktiviraj obaveštenje'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
