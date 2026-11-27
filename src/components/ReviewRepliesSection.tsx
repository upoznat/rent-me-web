import { useState } from 'react';
import { CornerDownRight, Pencil, ShieldCheck, UserCheck } from 'lucide-react';
import { Review, ReviewReply, ReviewReplyAuthorRole } from '../types/rental';

export interface ReviewReplyDraft {
  authorRole: ReviewReplyAuthorRole;
  authorName: string;
  text: string;
}

interface ReviewRepliesSectionProps {
  review: Review;
  onSaveReply?: (reviewId: string, draft: ReviewReplyDraft) => void;
  compact?: boolean;
}

const MIN_REPLY_LENGTH = 15;
const MAX_REPLY_LENGTH = 600;

export function ReviewRepliesSection({
  review,
  onSaveReply,
  compact = false,
}: ReviewRepliesSectionProps) {
  const replies: ReviewReply[] = review.replies ?? [];
  const advertiserReply = replies.find((r) => r.authorRole === 'oglasivac');
  const userReply = replies.find((r) => r.authorRole === 'korisnik');

  const canAddAdvertiserReply = !advertiserReply;
  const canAddUserReply = !userReply;
  const hasOpenReplySlot = canAddAdvertiserReply || canAddUserReply;

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<ReviewReplyAuthorRole | null>(null);
  const [selectedRole, setSelectedRole] = useState<ReviewReplyAuthorRole>(() =>
    canAddAdvertiserReply ? 'oglasivac' : 'korisnik'
  );
  const [replyText, setReplyText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openNewReplyComposer = (preferredRole?: ReviewReplyAuthorRole) => {
    const resolvedRole: ReviewReplyAuthorRole =
      preferredRole ?? (canAddAdvertiserReply ? 'oglasivac' : 'korisnik');
    setEditingRole(null);
    setSelectedRole(resolvedRole);
    setReplyText('');
    setErrorMsg(null);
    setComposerOpen(true);
  };

  const openEditComposer = (existing: ReviewReply) => {
    setEditingRole(existing.authorRole);
    setSelectedRole(existing.authorRole);
    setReplyText(existing.text);
    setErrorMsg(null);
    setComposerOpen(true);
  };

  const handleCancel = () => {
    setComposerOpen(false);
    setEditingRole(null);
    setReplyText('');
    setErrorMsg(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!onSaveReply) return;

    const trimmed = replyText.trim();
    if (trimmed.length < MIN_REPLY_LENGTH) {
      setErrorMsg(
        `Unesite najmanje ${MIN_REPLY_LENGTH} karaktera kako bi javni odgovor bio jasan i koristan za buduće korisnike.`
      );
      return;
    }

    const activeRole = editingRole ?? selectedRole;
    const authorName = activeRole === 'oglasivac' ? review.ownerName : review.authorName;

    onSaveReply(review.id, {
      authorRole: activeRole,
      authorName,
      text: trimmed,
    });
    handleCancel();
  };

  const activeRole = editingRole ?? selectedRole;
  const activeAuthorName = activeRole === 'oglasivac' ? review.ownerName : review.authorName;
  const trimmedLength = replyText.trim().length;

  const newReplyButtonLabel =
    canAddAdvertiserReply && canAddUserReply
      ? 'Odgovori na recenziju'
      : canAddAdvertiserReply
        ? `Odgovori kao oglašivač`
        : `Odgovori kao korisnik`;

  return (
    <div className={compact ? 'space-y-2.5 pt-2.5 border-t border-[#F3F4F6] dark:border-[#1F2937]' : 'space-y-3 pt-2'}>
      {/* Existing public replies */}
      {replies.length > 0 && (
        <div className="space-y-2.5">
          {replies.map((reply) => {
            const isAdvertiser = reply.authorRole === 'oglasivac';
            return (
              <div
                key={reply.id}
                className={`rounded-lg border border-[#E5E7EB] dark:border-[#263244] ${
                  isAdvertiser
                    ? 'bg-[#F8FAFC] dark:bg-[#131D2E]'
                    : 'bg-[#F9FAFB] dark:bg-[#141D2A]'
                } ${compact ? 'p-3 space-y-1.5' : 'px-4 py-3.5 space-y-2'}`}
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs">
                    {isAdvertiser ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Odgovor oglašivača
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#047857] dark:text-[#34D399]">
                        <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Odgovor korisnika
                      </span>
                    )}
                    <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                      ·
                    </span>
                    <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      {reply.authorName}
                    </span>
                    <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                      ·
                    </span>
                    <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                      {reply.date}
                      {reply.editedAt ? ` (izmenjeno ${reply.editedAt})` : ''}
                    </span>
                  </div>

                  {onSaveReply && !composerOpen && (
                    <button
                      type="button"
                      onClick={() => openEditComposer(reply)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded"
                    >
                      <Pencil className="w-3 h-3 shrink-0" aria-hidden="true" />
                      Izmeni
                    </button>
                  )}
                </div>

                <p
                  className={`${
                    compact ? 'text-xs' : 'text-sm'
                  } text-[#374151] dark:text-[#D1D5DB] leading-relaxed`}
                >
                  {reply.text}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Action bar when composer is closed */}
      {onSaveReply && !composerOpen && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {hasOpenReplySlot ? (
            <button
              type="button"
              onClick={() => openNewReplyComposer()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded"
            >
              <CornerDownRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {newReplyButtonLabel}
            </button>
          ) : (
            <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              Obe strane su objavile zvaničan odgovor na ovu recenziju.
            </span>
          )}

          {!compact && hasOpenReplySlot && (
            <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              Pravo na javni odgovor radi zaštite ugleda oglašivača i korisnika
            </span>
          )}
        </div>
      )}

      {/* Inline reply / edit composer */}
      {onSaveReply && composerOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-4 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                {editingRole
                  ? editingRole === 'oglasivac'
                    ? `Izmena odgovora oglašivača (${review.ownerName})`
                    : `Izmena odgovora korisnika (${review.authorName})`
                  : 'Objavite javni odgovor na recenziju'}
              </div>
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                Odgovor ostaje javno vidljiv uz recenziju kako bi obe strane mogle da iznesu
                činjenice i zaštite svoj ugled.
              </p>
            </div>

            {!editingRole && canAddAdvertiserReply && canAddUserReply && (
              <div
                role="group"
                aria-label="Uloga pošiljaoca odgovora"
                className="inline-flex items-center p-0.5 bg-[#ECEFF3] dark:bg-[#1E293B] rounded-lg self-start sm:self-auto shrink-0"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('oglasivac');
                    setErrorMsg(null);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedRole === 'oglasivac'
                      ? 'bg-white dark:bg-[#111827] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                      : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                  }`}
                >
                  Oglašivač
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('korisnik');
                    setErrorMsg(null);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedRole === 'korisnik'
                      ? 'bg-white dark:bg-[#111827] text-[#047857] dark:text-[#34D399] shadow-xs'
                      : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                  }`}
                >
                  Korisnik
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`reply-input-${review.id}`}
              className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
            >
              Odgovarate kao:{' '}
              <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                {activeAuthorName}
              </span>{' '}
              <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                ({activeRole === 'oglasivac' ? 'oglašivač' : 'autor recenzije / korisnik'})
              </span>
            </label>
            <textarea
              id={`reply-input-${review.id}`}
              rows={compact ? 3 : 3}
              maxLength={MAX_REPLY_LENGTH}
              value={replyText}
              onChange={(e) => {
                setReplyText(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={
                activeRole === 'oglasivac'
                  ? 'Npr. Hvala na iskrenoj recenziji ili pojasnite okolnosti i korake preduzete radi rešavanja situacije...'
                  : 'Npr. Potvrđujem da je nesporazum rešen ili dopunite svoje iskustvo nakon odgovora oglašivača...'
              }
              className="w-full rounded-lg border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#111827] px-3 py-2 text-sm text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#9CA3AF] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-[#1D4ED8]"
            />
            <div className="flex items-center justify-between gap-2 text-[11px]">
              {errorMsg ? (
                <span className="text-[#B91C1C] dark:text-[#F87171] font-medium">{errorMsg}</span>
              ) : (
                <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                  Minimalno {MIN_REPLY_LENGTH} karaktera · Korektan i činjeničan odgovor
                </span>
              )}
              <span className="font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
                {trimmedLength}/{MAX_REPLY_LENGTH}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleCancel}
              className="px-3.5 py-2 text-xs font-semibold text-[#4B5563] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg border border-[#E5E7EB] dark:border-[#334155] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0"
            >
              Otkaži
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {editingRole ? 'Sačuvaj izmenu' : 'Objavi odgovor'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
