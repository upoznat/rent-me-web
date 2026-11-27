import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  ExternalLink,
  MessageSquareQuote,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { OwnerProfile, Review } from '../types/rental';
import { ReviewRepliesSection, ReviewReplyDraft } from './ReviewRepliesSection';

interface OwnerRecentReviewsProps {
  owner: OwnerProfile;
  reviews: Review[];
  maxVisible?: number;
  onViewAllReviews?: (ownerId: string, sentiment?: 'all' | 'positive' | 'negative') => void;
  onSelectItemById?: (equipmentId: string) => void;
  onSaveReviewReply?: (reviewId: string, draft: ReviewReplyDraft) => void;
}

const SERBIAN_MONTHS: Record<string, number> = {
  januar: 0,
  februar: 1,
  mart: 2,
  april: 3,
  maj: 4,
  jun: 5,
  jul: 6,
  avgust: 7,
  septembar: 8,
  oktobar: 9,
  novembar: 10,
  decembar: 11,
};

function parseSerbianDateMs(dateStr: string): number {
  const match = dateStr.trim().match(/^(\d{1,2})\.\s*([a-zšđčćž]+)\s*(\d{4})\.?$/i);
  if (match) {
    const day = Number(match[1]);
    const month = SERBIAN_MONTHS[match[2].toLowerCase()];
    const year = Number(match[3]);
    if (month !== undefined && !Number.isNaN(day) && !Number.isNaN(year)) {
      return new Date(year, month, day).getTime();
    }
  }
  const fallback = Date.parse(dateStr);
  return Number.isNaN(fallback) ? 0 : fallback;
}

function StarRatingDisplay({ rating }: { rating: number }) {
  const clamped = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <div
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`Ocena ${rating.toFixed(1)} od 5`}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const filled = starIndex <= clamped;
        return (
          <Star
            key={starIndex}
            className={`w-4 h-4 ${
              filled
                ? 'fill-[#F59E0B] text-[#F59E0B] dark:fill-[#FBBF24] dark:text-[#FBBF24]'
                : 'text-[#D1D5DB] dark:text-[#334155]'
            }`}
            aria-hidden="true"
          />
        );
      })}
    </div>
  );
}

export function OwnerRecentReviews({
  owner,
  reviews,
  maxVisible = 3,
  onViewAllReviews,
  onSelectItemById,
  onSaveReviewReply,
}: OwnerRecentReviewsProps) {
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const ownerReviews = useMemo(() => {
    const matching = reviews.filter((review) => review.ownerId === owner.id);
    return matching
      .map((review, index) => ({
        review,
        index,
        timestamp: parseSerbianDateMs(review.date),
      }))
      .sort((a, b) => {
        if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
        return a.index - b.index;
      })
      .map((entry) => entry.review);
  }, [reviews, owner.id]);

  const verifiedCount = useMemo(
    () => ownerReviews.filter((review) => review.authorVerified !== false).length,
    [ownerReviews]
  );

  const hasUnverified = ownerReviews.length > verifiedCount;

  const filteredReviews = useMemo(() => {
    if (!verifiedOnly) return ownerReviews;
    return ownerReviews.filter((review) => review.authorVerified !== false);
  }, [ownerReviews, verifiedOnly]);

  const recentReviews = useMemo(
    () => filteredReviews.slice(0, maxVisible),
    [filteredReviews, maxVisible]
  );

  const gridColsClass =
    recentReviews.length === 1
      ? 'grid-cols-1'
      : recentReviews.length === 2
        ? 'grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x'
        : 'grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x';

  return (
    <section
      aria-label={`Nedavne recenzije za oglašivača ${owner.name}`}
      className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl overflow-hidden"
    >
      {/* Header bar */}
      <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E5E7EB] dark:border-[#263244] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
            <MessageSquareQuote className="w-4 h-4" aria-hidden="true" />
            Utisci zakupaca i kupaca
          </div>
          <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1">
            <h3 className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
              Nedavne recenzije oglašivača
            </h3>
            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB]">
              <Star
                className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B] dark:fill-[#FBBF24] dark:text-[#FBBF24]"
                aria-hidden="true"
              />
              {owner.averageRating.toFixed(1)}
            </span>
            <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
              ·
            </span>
            <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
              {ownerReviews.length}{' '}
              {ownerReviews.length === 1
                ? 'recenzija'
                : ownerReviews.length >= 2 && ownerReviews.length <= 4
                  ? 'recenzije'
                  : 'recenzija'}{' '}
              ({verifiedCount} verifikovanih)
            </span>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-3 shrink-0">
          {hasUnverified && (
            <div
              role="group"
              aria-label="Filter recenzija po verifikaciji"
              className="inline-flex items-center p-0.5 bg-[#F3F4F6] dark:bg-[#1E293B] rounded-lg"
            >
              <button
                type="button"
                onClick={() => setVerifiedOnly(false)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  !verifiedOnly
                    ? 'bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] shadow-xs'
                    : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                }`}
              >
                Sve ({ownerReviews.length})
              </button>
              <button
                type="button"
                onClick={() => setVerifiedOnly(true)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  verifiedOnly
                    ? 'bg-white dark:bg-[#111827] text-[#047857] dark:text-[#34D399] shadow-xs'
                    : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                }`}
              >
                Verifikovani ({verifiedCount})
              </button>
            </div>
          )}

          {onViewAllReviews && ownerReviews.length > 0 && (
            <button
              type="button"
              onClick={() => onViewAllReviews(owner.id, 'all')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded"
            >
              Sve recenzije
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Reviews grid */}
      {recentReviews.length === 0 ? (
        <div className="px-6 py-10 text-center space-y-1.5">
          <p className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
            {verifiedOnly
              ? 'Nema recenzija od verifikovanih profila.'
              : 'Još uvek nema objavljenih recenzija za ovog oglašivača.'}
          </p>
          {verifiedOnly && (
            <button
              type="button"
              onClick={() => setVerifiedOnly(false)}
              className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
            >
              Prikaži sve recenzije
            </button>
          )}
        </div>
      ) : (
        <div className={`grid ${gridColsClass} divide-[#E5E7EB] dark:divide-[#263244]`}>
          {recentReviews.map((review) => {
            const isVerifiedReviewer = review.authorVerified !== false;
            return (
              <article
                key={review.id}
                className="p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top row: Stars + numeric rating & date */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <StarRatingDisplay rating={review.overallRating} />
                      <span className="text-xs font-mono tabular-nums font-bold text-[#111827] dark:text-[#F9FAFB]">
                        {review.overallRating.toFixed(1)}
                      </span>
                    </div>
                    <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap">
                      {review.date}
                    </span>
                  </div>

                  {/* Comment text */}
                  <p className="text-sm text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                    „{review.comment}”
                  </p>

                  {/* Compact official replies & inline reply action */}
                  <ReviewRepliesSection
                    review={review}
                    onSaveReply={onSaveReviewReply}
                    compact
                  />
                </div>

                {/* Footer: Reviewer name, verification status & listing attribution */}
                <div className="pt-3 border-t border-[#F3F4F6] dark:border-[#1F2937] space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs">
                      <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                        {review.authorName}
                      </span>
                      {review.authorCity && (
                        <>
                          <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                            ·
                          </span>
                          <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                            {review.authorCity}
                          </span>
                        </>
                      )}
                    </div>

                    {isVerifiedReviewer ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] dark:text-[#34D399] whitespace-nowrap">
                        <BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Verifikovan recenzent
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309] dark:text-[#FBBF24] whitespace-nowrap">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Neverifikovan profil
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate">
                    {onSelectItemById ? (
                      <button
                        type="button"
                        onClick={() => onSelectItemById(review.equipmentId)}
                        className="inline-flex items-center gap-1 max-w-full text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors truncate"
                        title={review.equipmentTitle}
                      >
                        <span className="truncate">{review.equipmentTitle}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </button>
                    ) : (
                      <span title={review.equipmentTitle}>{review.equipmentTitle}</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
