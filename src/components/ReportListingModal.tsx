import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Flag, ShieldAlert, X } from 'lucide-react';
import { EquipmentItem, OwnerProfile } from '../types/rental';
import {
  REPORT_REASON_OPTIONS,
  ReportReasonId,
  SubmitListingReportResponse,
  submitListingReport,
} from '../services/listingReports';

interface ReportListingModalProps {
  item: EquipmentItem;
  owner: OwnerProfile;
  defaultEmail?: string;
  onReportSubmitted: (receipt: SubmitListingReportResponse) => void;
  onClose: () => void;
}

const MIN_DESCRIPTION_LENGTH = 15;
const MAX_DESCRIPTION_LENGTH = 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function ReportListingModal({
  item,
  owner,
  defaultEmail = '',
  onReportSubmitted,
  onClose,
}: ReportListingModalProps) {
  const [reason, setReason] = useState<ReportReasonId | ''>('');
  const [description, setDescription] = useState('');
  const [reporterEmail, setReporterEmail] = useState(defaultEmail);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmitListingReportResponse | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const trimmedDescription = description.trim();
  const descriptionLength = trimmedDescription.length;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!reason) {
      setError('Izaberite razlog prijave oglasa.');
      return;
    }

    if (descriptionLength < MIN_DESCRIPTION_LENGTH) {
      setError(
        `Unesite detaljniji opis problema (najmanje ${MIN_DESCRIPTION_LENGTH} karaktera).`
      );
      return;
    }

    if (descriptionLength > MAX_DESCRIPTION_LENGTH) {
      setError(`Opis prijave može imati najviše ${MAX_DESCRIPTION_LENGTH} karaktera.`);
      return;
    }

    const cleanEmail = reporterEmail.trim();
    if (cleanEmail.length > 0 && !EMAIL_PATTERN.test(cleanEmail)) {
      setError('Unesite ispravnu email adresu ili ostavite polje prazno.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitListingReport({
        equipmentId: item.id,
        equipmentTitle: item.title,
        ownerId: owner.id,
        ownerName: owner.name,
        city: item.city,
        category: item.category,
        reason,
        description: trimmedDescription,
        reporterEmail: cleanEmail || undefined,
      });
      setReceipt(response);
      onReportSubmitted(response);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Slanje prijave nije uspelo. Pokušajte ponovo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F17]/65 backdrop-blur-[2px] overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-listing-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-xl my-auto bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-[#263244] flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 text-[#B91C1C] dark:text-[#F87171] flex items-center justify-center shrink-0 mt-0.5">
              <Flag className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="report-listing-modal-title"
                className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F9FAFB]"
              >
                Prijavi oglas
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate mt-0.5">
                {item.title} · {owner.name} · {item.city}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori prijavu oglasa"
            className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[80vh] overflow-y-auto px-6 py-5">
          {receipt ? (
            <div className="py-4 space-y-5">
              <div className="flex items-start gap-3.5">
                <span className="w-10 h-10 rounded-full bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#34D399] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    Prijava je uspešno zabeležena
                  </h3>
                  <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                    Hvala što pomažete da Rentirajme.rs ostane bezbedan. Moderatori sajta će
                    pregledati prijavu i po potrebi ukloniti sporan oglas.
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-[#E5E7EB] dark:border-[#263244] py-3.5 flex items-center justify-between gap-4 text-xs">
                <span className="text-[#6B7280] dark:text-[#9CA3AF]">Broj prijave</span>
                <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  {receipt.id}
                </span>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
                >
                  Zatvori
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5" noValidate>
              {/* Reason selection */}
              <fieldset className="space-y-2.5">
                <legend className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                  Razlog prijave <span className="text-[#B91C1C] dark:text-[#F87171]">*</span>
                </legend>

                <div className="divide-y divide-[#E5E7EB] dark:divide-[#263244] border border-[#E5E7EB] dark:border-[#263244] rounded-lg overflow-hidden">
                  {REPORT_REASON_OPTIONS.map((option) => {
                    const selected = reason === option.id;
                    return (
                      <label
                        key={option.id}
                        className={`flex items-start gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#EFF6FF]/70 dark:bg-[#1D4ED8]/15'
                            : 'bg-white dark:bg-[#111827] hover:bg-[#F9FAFB] dark:hover:bg-[#161F2E]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="report-reason"
                          value={option.id}
                          checked={selected}
                          onChange={() => {
                            setReason(option.id);
                            setError(null);
                          }}
                          className="mt-1 w-4 h-4 accent-[#1D4ED8] shrink-0"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-[#111827] dark:text-[#F9FAFB] leading-snug">
                            {option.label}
                          </span>
                          <span className="block text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 leading-relaxed">
                            {option.hint}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Detailed description */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="report-description"
                    className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]"
                  >
                    Detaljan opis problema{' '}
                    <span className="text-[#B91C1C] dark:text-[#F87171]">*</span>
                  </label>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      descriptionLength > MAX_DESCRIPTION_LENGTH
                        ? 'text-[#B91C1C] dark:text-[#F87171] font-semibold'
                        : descriptionLength >= MIN_DESCRIPTION_LENGTH
                          ? 'text-[#047857] dark:text-[#34D399]'
                          : 'text-[#6B7280] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {descriptionLength} / {MAX_DESCRIPTION_LENGTH}
                  </span>
                </div>
                <textarea
                  id="report-description"
                  rows={4}
                  required
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setError(null);
                  }}
                  placeholder="Opišite konkretno šta je sporno (npr. tražen novac unapred, netačna lokacija ili cena, preuzete fotografije, neprimereno ponašanje)..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#9CA3AF] dark:placeholder:text-[#6B7280] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA] resize-y"
                />
                <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                  Minimalno {MIN_DESCRIPTION_LENGTH} karaktera kako bi moderator mogao brzo da
                  proveri navode.
                </p>
              </div>

              {/* Optional contact email */}
              <div className="space-y-1.5">
                <label
                  htmlFor="report-contact-email"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]"
                >
                  Vaš kontakt email <span className="font-normal text-[#6B7280] dark:text-[#9CA3AF]">(opciono)</span>
                </label>
                <input
                  id="report-contact-email"
                  type="email"
                  maxLength={160}
                  value={reporterEmail}
                  onChange={(e) => {
                    setReporterEmail(e.target.value);
                    setError(null);
                  }}
                  placeholder="ime@primer.rs"
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#9CA3AF] dark:placeholder:text-[#6B7280] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
                <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                  Email adresa se ne deli sa oglašivačem — vidljiva je isključivo moderatoru sajta
                  u slučaju potrebe za dodatnim informacijama.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 text-xs font-medium text-[#B91C1C] dark:text-[#F87171] bg-[#FEF2F2] dark:bg-[#7F1D1D]/20 border border-[#FECACA] dark:border-[#991B1B]/60 rounded-lg px-3.5 py-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {/* Footer actions */}
              <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#263244] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Lažne prijave se odbacuju pri moderaciji
                </span>

                <div className="flex items-center justify-end gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={onClose}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#374151] dark:text-[#D1D5DB] bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    Otkaži
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {submitting ? 'Slanje prijave...' : 'Pošalji prijavu'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
