import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MessageSquare,
  Phone,
  PhoneOff,
  Send,
  X,
} from 'lucide-react';
import { EquipmentItem, OwnerProfile } from '../types/rental';
import { formatRsd } from '../data/mockMarketplace';

export interface ContactContext {
  item: EquipmentItem;
  owner: OwnerProfile;
  priceLabel: string;
  periodSummary?: string;
}

interface ContactAdvertiserModalProps {
  context: ContactContext;
  onClose: () => void;
  onMessageSent?: (ownerName: string, messageText: string) => void;
  onViewOwnerListings?: (ownerId: string) => void;
  onOpenMessages?: () => void;
}

const QUICK_MESSAGES_BY_SECTION = {
  iznajmljivanje: [
    'Zdravo, da li je oprema slobodna za izabrani termin?',
    'Da li je moguće lično preuzimanje danas?',
    'Da li dolazi sva dodatna oprema iz opisa?',
  ],
  kupovina_prodaja: [
    'Zdravo, da li je artikal još uvek dostupan?',
    'Da li je moguće lično preuzimanje i provera pre kupovine?',
    'Da li je cena fiksna ili postoji mogućnost dogovora?',
  ],
  usluge: [
    'Zdravo, da li imate slobodan termin ove nedelje?',
    'Možete li mi dati okvirnu procenu trajanja i cene?',
    'Da li dolazite na adresu u mom delu grada?',
  ],
} as const;

export function ContactAdvertiserModal({
  context,
  onClose,
  onMessageSent,
  onViewOwnerListings,
  onOpenMessages,
}: ContactAdvertiserModalProps) {
  const { item, owner, priceLabel, periodSummary } = context;
  const section = item.section ?? 'iznajmljivanje';
  const phoneDisplay = owner.phone ?? '+381 64 218 4410';

  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [senderName, setSenderName] = useState('Milan Đukić');
  const [senderPhone, setSenderPhone] = useState('+381 64 555 0192');
  const [message, setMessage] = useState(
    periodSummary
      ? `Zdravo ${owner.name.split(' ')[0]}, zanima me „${item.title}” (${periodSummary}). Da li je dostupno?`
      : `Zdravo ${owner.name.split(' ')[0]}, zanima me oglas „${item.title}”. Da li je još uvek aktuelno?`
  );
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const quickMessages = QUICK_MESSAGES_BY_SECTION[section];

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(phoneDisplay);
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      // Ignore clipboard permission errors in sandboxed iframes
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim()) {
      setError('Unesite vaše ime i prezime.');
      return;
    }
    if (message.trim().length < 8) {
      setError('Unesite poruku za oglašivača (najmanje 8 karaktera).');
      return;
    }
    setError('');
    setSent(true);
    onMessageSent?.(owner.name, message.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111827]/55 dark:bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-advertiser-title"
    >
      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl w-full max-w-xl overflow-hidden shadow-xl my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <MessageSquare
              className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]"
              aria-hidden="true"
            />
            <h2
              id="contact-advertiser-title"
              className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]"
            >
              Kontaktiraj oglašivača
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori prozor"
            className="p-1.5 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Advertiser card with explicit phone verification beneath the name */}
          <div className="bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                {owner.name}
              </div>
              {/* Phone verification status & Svi oglasi directly below advertiser name */}
              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1">
                {owner.verifiedPhone ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#047857] dark:text-[#34D399]">
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    Verifikovan putem telefona
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    <PhoneOff className="w-3.5 h-3.5" aria-hidden="true" />
                    Nije verifikovan putem telefona
                  </div>
                )}

                {onViewOwnerListings && (
                  <>
                    <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569] text-xs">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onViewOwnerListings(owner.id);
                      }}
                      className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
                    >
                      Svi oglasi
                    </button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF] pt-0.5">
                <span>{owner.city}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  Odgovara {owner.responseTime}
                </span>
              </div>
            </div>

            <div className="shrink-0">
              {!phoneRevealed ? (
                <button
                  type="button"
                  onClick={() => setPhoneRevealed(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] bg-white dark:bg-[#111827] border border-[#CBD5E1] dark:border-[#334155] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  Prikaži broj telefona
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <a
                    href={`tel:${phoneDisplay.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold font-mono text-[#111827] dark:text-[#F9FAFB] bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#334155] rounded-lg hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] transition-colors whitespace-nowrap"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" />
                    {phoneDisplay}
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyPhone()}
                    aria-label="Kopiraj broj telefona"
                    title="Kopiraj broj"
                    className="p-2 text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#334155] rounded-lg transition-colors"
                  >
                    {copiedPhone ? (
                      <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Listing reference summary */}
          <div className="flex items-center justify-between gap-3 text-xs border-b border-[#E5E7EB] dark:border-[#263244] pb-4">
            <div className="min-w-0">
              <div className="font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                {item.title}
              </div>
              {periodSummary && (
                <div className="text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 font-mono">
                  {periodSummary}
                </div>
              )}
            </div>
            <div className="font-mono font-bold text-[#111827] dark:text-[#F9FAFB] shrink-0">
              {priceLabel || formatRsd(item.pricePerDay)}
            </div>
          </div>

          {sent ? (
            <div className="py-4 space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="w-6 h-6 text-[#047857] dark:text-[#34D399] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
                    Poruka je poslata oglašivaču {owner.name}
                  </h3>
                  <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                    Oglašivač prosečno odgovara {owner.responseTime}. Vaš kontakt ({senderPhone}) je
                    prosleđen uz upit kako biste se najbrže dogovorili oko detalja.
                  </p>
                </div>
              </div>

              <div className="bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-lg p-3.5 text-xs text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                „{message.trim()}”
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E5E7EB] dark:border-[#263244]">
                {onOpenMessages && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMessages();
                    }}
                    className="px-4 py-2.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1D4ED8]/20 rounded-lg transition-colors"
                  >
                    Otvori u Porukama
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
                >
                  Zatvori
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="contact-sender-name"
                    className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                  >
                    Vaše ime i prezime
                  </label>
                  <input
                    id="contact-sender-name"
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161F2E] border border-[#D1D5DB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-sender-phone"
                    className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                  >
                    Vaš broj telefona (opciono)
                  </label>
                  <input
                    id="contact-sender-phone"
                    type="tel"
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161F2E] border border-[#D1D5DB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] font-mono focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                  />
                </div>
              </div>

              {/* Quick inquiry buttons */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                  Brzi predlozi poruke
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {quickMessages.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMessage(preset)}
                      className="px-2.5 py-1.5 text-xs text-left text-[#374151] dark:text-[#D1D5DB] bg-[#F7F8FA] dark:bg-[#161F2E] hover:bg-[#EFF6FF] dark:hover:bg-[#1D4ED8]/20 hover:text-[#1D4ED8] dark:hover:text-[#93C5FD] border border-[#E5E7EB] dark:border-[#263244] rounded-lg transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Poruka za oglašivača
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Napišite pitanje u vezi dostupnosti, preuzimanja ili detalja oglasa..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#161F2E] border border-[#D1D5DB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171]" role="alert">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E5E7EB] dark:border-[#263244]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg transition-colors"
                >
                  Odustani
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  Pošalji poruku
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
