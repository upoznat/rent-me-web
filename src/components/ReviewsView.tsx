import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  Phone,
  PhoneOff,
  ShieldAlert,
  Star,
  ThumbsDown,
  ThumbsUp,
  User,
} from 'lucide-react';
import { OwnerProfile, Review } from '../types/rental';
import { ReviewRepliesSection, ReviewReplyDraft } from './ReviewRepliesSection';

interface ReviewsViewProps {
  reviews: Review[];
  owners: OwnerProfile[];
  initialOwnerId?: string;
  initialSentiment?: 'all' | 'positive' | 'negative';
  onSelectItemById?: (equipmentId: string) => void;
  onViewOwnerListings?: (ownerId: string) => void;
  onSaveReviewReply?: (reviewId: string, draft: ReviewReplyDraft) => void;
  onBackToCatalog?: () => void;
}

export function ReviewsView({
  reviews,
  owners,
  initialOwnerId = 'all',
  initialSentiment = 'all',
  onSelectItemById,
  onViewOwnerListings,
  onSaveReviewReply,
  onBackToCatalog,
}: ReviewsViewProps) {
  const [sentimentFilter, setSentimentFilter] = useState<'all' | 'positive' | 'negative'>(
    initialSentiment
  );
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>(initialOwnerId);
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  useEffect(() => {
    setSelectedOwnerId(initialOwnerId);
    setSentimentFilter(initialSentiment);
    setVerifiedOnly(false);
  }, [initialOwnerId, initialSentiment]);

  const ownerScopedReviews = useMemo(() => {
    if (selectedOwnerId === 'all') return reviews;
    return reviews.filter((r) => r.ownerId === selectedOwnerId);
  }, [reviews, selectedOwnerId]);

  const verifiedScopedCount = useMemo(
    () => ownerScopedReviews.filter((r) => r.authorVerified !== false).length,
    [ownerScopedReviews]
  );

  const filteredReviews = useMemo(() => {
    return ownerScopedReviews.filter((r) => {
      if (sentimentFilter !== 'all' && r.sentiment !== sentimentFilter) return false;
      if (verifiedOnly && r.authorVerified === false) return false;
      return true;
    });
  }, [ownerScopedReviews, sentimentFilter, verifiedOnly]);

  const positiveCount = ownerScopedReviews.filter((r) => r.sentiment === 'positive').length;
  const negativeCount = ownerScopedReviews.filter((r) => r.sentiment === 'negative').length;

  const sortedOwners = useMemo(
    () => [...owners].sort((a, b) => b.positiveRatings - a.positiveRatings),
    [owners]
  );

  const activeOwner = useMemo(
    () => owners.find((o) => o.id === selectedOwnerId) ?? null,
    [owners, selectedOwnerId]
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {activeOwner && onBackToCatalog && (
        <div>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] transition-colors rounded"
          >
            <ArrowLeft className="w-4 h-4" />
            Nazad na oglase
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight">
            {activeOwner ? `Sve ocene za ${activeOwner.name}` : 'Javne ocene korisnika'}
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 max-w-2xl">
            Za svaku ocenu jasno se vidi za koji oglas ili saradnju je dobijena, obavezno
            obrazloženje, komentar i verifikacija profila. Nakon objave recenzije i oglašivač i
            korisnik mogu objaviti javni odgovor radi zaštite svog ugleda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <div className="inline-flex items-center p-1 bg-[#ECEFF3] dark:bg-[#1E293B] rounded-lg">
            {(
              [
                { id: 'all', label: `Sve (${ownerScopedReviews.length})` },
                { id: 'positive', label: `Pozitivne (${positiveCount})` },
                { id: 'negative', label: `Negativne (${negativeCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSentimentFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sentimentFilter === tab.id
                    ? 'bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] shadow-xs'
                    : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={verifiedOnly}
            onClick={() => setVerifiedOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              verifiedOnly
                ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/40 border-[#047857] dark:border-[#34D399] text-[#047857] dark:text-[#34D399]'
                : 'bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#263244] text-[#4B5563] dark:text-[#D1D5DB] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
            }`}
          >
            <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Samo verifikovani profili ({verifiedScopedCount})
          </button>
        </div>
      </div>

      {/* Focused advertiser summary banner when inspecting a specific advertiser's ratings */}
      {activeOwner && (
        <section className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center flex-wrap gap-2">
              <span className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
                {activeOwner.name}
              </span>
              <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                ·
              </span>
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {activeOwner.city} · Član od {activeOwner.memberSince}
              </span>
            </div>
            <div className="flex items-center flex-wrap gap-3 text-xs">
              {activeOwner.verifiedPhone ? (
                <span className="inline-flex items-center gap-1 font-medium text-[#047857] dark:text-[#34D399]">
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  Verifikovan putem telefona
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#6B7280] dark:text-[#9CA3AF]">
                  <PhoneOff className="w-3.5 h-3.5" aria-hidden="true" />
                  Nije verifikovan putem telefona
                </span>
              )}
              <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                ·
              </span>
              <span className="text-[#4B5563] dark:text-[#D1D5DB]">
                <strong className="font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                  {verifiedScopedCount} / {ownerScopedReviews.length}
                </strong>{' '}
                ocena od verifikovanih profila
              </span>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-3 shrink-0">
            <div className="inline-flex items-center gap-3 px-3.5 py-2 bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-lg text-xs font-mono tabular-nums">
              <span className="inline-flex items-center gap-1 font-bold text-[#111827] dark:text-[#F9FAFB]">
                <Star className="w-3.5 h-3.5 fill-[#111827] dark:fill-[#F9FAFB]" aria-hidden="true" />
                {activeOwner.averageRating.toFixed(1)}
              </span>
              <span className="text-[#047857] dark:text-[#34D399] font-semibold">
                +{activeOwner.positiveRatings}
              </span>
              <span className="text-[#B91C1C] dark:text-[#F87171] font-semibold">
                −{activeOwner.negativeRatings}
              </span>
            </div>

            {onViewOwnerListings && (
              <button
                type="button"
                onClick={() => onViewOwnerListings(activeOwner.id)}
                className="px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 hover:bg-[#DBEAFE] dark:hover:bg-[#1D4ED8]/30 rounded-lg transition-colors whitespace-nowrap"
              >
                Svi oglasi oglašivača
              </button>
            )}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Reviews feed */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
              {activeOwner
                ? `Ocene koje je dobio/la ${activeOwner.name} (${filteredReviews.length})`
                : `Sve javne ocene (${filteredReviews.length})`}
            </h2>
            {activeOwner && (
              <button
                type="button"
                onClick={() => {
                  setSelectedOwnerId('all');
                  setSentimentFilter('all');
                  setVerifiedOnly(false);
                }}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
              >
                Prikaži ocene svih korisnika
              </button>
            )}
          </div>

          {filteredReviews.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-medium text-[#111827] dark:text-[#F9FAFB]">
                Nema ocena za izabrani filter.
              </p>
              {(sentimentFilter !== 'all' || verifiedOnly) && (
                <button
                  type="button"
                  onClick={() => {
                    setSentimentFilter('all');
                    setVerifiedOnly(false);
                  }}
                  className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                >
                  Poništi filtere ocena
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl divide-y divide-[#E5E7EB] dark:divide-[#263244]">
              {filteredReviews.map((review) => {
                const isAuthorVerified = review.authorVerified !== false;
                return (
                  <article key={review.id} className="p-6 space-y-4">
                    {/* Attribution row: Reviewer + Verified/Unverified profile status */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1.5">
                        <div className="flex items-center flex-wrap gap-1.5 text-sm">
                          <User
                            className="w-4 h-4 text-[#4B5563] dark:text-[#9CA3AF] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                            Ocenu dao/la:
                          </span>
                          <span className="font-bold text-[#111827] dark:text-[#F9FAFB]">
                            {review.authorName}
                          </span>
                          <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#6B7280]">
                            ·
                          </span>
                          <span className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                            {review.authorRole}
                            {review.authorCity ? `, ${review.authorCity}` : ''}
                          </span>
                        </div>

                        {/* Explicit reviewer profile verification status */}
                        <div className="flex items-center flex-wrap gap-2.5 text-xs">
                          {isAuthorVerified ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#047857] dark:text-[#34D399]">
                              <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              Verifikovan profil
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-[#B45309] dark:text-[#FBBF24]">
                              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                              Neverifikovan profil
                            </span>
                          )}
                          <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                            ·
                          </span>
                          <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                            Ocenjeni oglašivač:{' '}
                            <button
                              type="button"
                              onClick={() => setSelectedOwnerId(review.ownerId)}
                              className="font-semibold text-[#111827] dark:text-[#E5E7EB] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline"
                            >
                              {review.ownerName}
                            </button>
                          </span>
                        </div>
                      </div>
                      <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
                        {review.date}
                      </span>
                    </div>

                    {/* Prominent "Za šta je dobijena ocena" block */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] text-xs">
                      <div className="min-w-0">
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] mr-1.5">
                          Za šta je dobijena ocena:
                        </span>
                        {onSelectItemById ? (
                          <button
                            type="button"
                            onClick={() => onSelectItemById(review.equipmentId)}
                            className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1 text-left"
                          >
                            <span>{review.equipmentTitle}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </button>
                        ) : (
                          <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                            {review.equipmentTitle}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[#047857] dark:text-[#34D399] font-mono shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        #{review.orderId}
                      </span>
                    </div>

                    {/* Sentiment + tabular criteria scores */}
                    <div className="flex items-center flex-wrap gap-3 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          review.sentiment === 'positive'
                            ? 'text-[#047857] dark:text-[#34D399]'
                            : 'text-[#B91C1C] dark:text-[#F87171]'
                        }`}
                      >
                        {review.sentiment === 'positive' ? (
                          <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {review.sentiment === 'positive' ? 'Pozitivna ocena' : 'Negativna ocena'}
                      </span>
                      <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-[#111827] dark:text-[#E5E7EB]">
                        Opis {review.accuracyRating}/5
                      </span>
                      <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-[#111827] dark:text-[#E5E7EB]">
                        Komunikacija {review.communicationRating}/5
                      </span>
                      <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-[#111827] dark:text-[#E5E7EB]">
                        Stanje {review.conditionRating}/5
                      </span>
                    </div>

                    {/* Structured public justification + public comment */}
                    <div className="space-y-2 pt-1">
                      <div>
                        <div className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                          Obrazloženje ocene
                        </div>
                        <p className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] mt-0.5 leading-snug">
                          {review.justification ||
                            'Verifikovana ocena na osnovu realizovane saradnje.'}
                        </p>
                      </div>
                      <div>
                        <div className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                          Javni komentar korisnika
                        </div>
                        <p className="text-sm text-[#374151] dark:text-[#D1D5DB] mt-0.5 leading-relaxed">
                          {review.comment}
                        </p>
                      </div>
                    </div>

                    {/* Official public replies from advertiser & reviewer */}
                    <ReviewRepliesSection
                      review={review}
                      onSaveReply={onSaveReviewReply}
                    />
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Clickable owner reputation directory */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
              Reputacija oglašivača
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Kliknite na oglašivača ili na pozitivne (+) i negativne (−) ocene za pregled svih
              dobijenih ocena.
            </p>
          </div>
          <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl divide-y divide-[#E5E7EB] dark:divide-[#263244] overflow-hidden">
            {sortedOwners.map((owner) => {
              const isSelected = selectedOwnerId === owner.id;
              return (
                <div
                  key={owner.id}
                  className={`p-4 flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-[#EFF6FF]/70 dark:bg-[#1D4ED8]/20'
                      : 'hover:bg-[#F7F8FA] dark:hover:bg-[#161F2E]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setSelectedOwnerId('all');
                        setSentimentFilter('all');
                      } else {
                        setSelectedOwnerId(owner.id);
                        setSentimentFilter('all');
                      }
                    }}
                    className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded"
                  >
                    <div
                      className={`text-sm font-semibold truncate ${
                        isSelected
                          ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'text-[#111827] dark:text-[#F9FAFB]'
                      }`}
                    >
                      {owner.name}
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                      {owner.city} · {owner.completedRentals} saradnji
                    </div>
                  </button>

                  <div className="text-right shrink-0 space-y-1">
                    <div className="text-sm font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] inline-flex items-center gap-1">
                      <Star
                        className="w-3.5 h-3.5 fill-[#111827] dark:fill-[#F9FAFB]"
                        aria-hidden="true"
                      />
                      {owner.averageRating.toFixed(1)}
                    </div>
                    <div className="flex items-center justify-end gap-1 text-xs font-mono tabular-nums">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOwnerId(owner.id);
                          setSentimentFilter('positive');
                        }}
                        title={`Prikaži pozitivne ocene za ${owner.name}`}
                        className={`px-1.5 py-0.5 rounded transition-colors ${
                          isSelected && sentimentFilter === 'positive'
                            ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/50 text-[#047857] dark:text-[#34D399] font-semibold ring-1 ring-[#047857] dark:ring-[#34D399]'
                            : 'text-[#047857] dark:text-[#34D399] hover:bg-[#ECFDF5] dark:hover:bg-[#064E3B]/35'
                        }`}
                      >
                        +{owner.positiveRatings}
                      </button>
                      <span className="text-[#9CA3AF] dark:text-[#6B7280]">/</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOwnerId(owner.id);
                          setSentimentFilter('negative');
                        }}
                        title={`Prikaži negativne ocene za ${owner.name}`}
                        className={`px-1.5 py-0.5 rounded transition-colors ${
                          isSelected && sentimentFilter === 'negative'
                            ? 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/45 text-[#B91C1C] dark:text-[#F87171] font-semibold ring-1 ring-[#B91C1C] dark:ring-[#F87171]'
                            : owner.negativeRatings > 0
                              ? 'text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/35'
                              : 'text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B]'
                        }`}
                      >
                        −{owner.negativeRatings}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
