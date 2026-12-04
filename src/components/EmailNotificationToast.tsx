import { useState } from 'react';
import {
  ArrowRight,
  Clock,
  Mail,
  TrendingDown,
  X,
} from 'lucide-react';
import { EmailNotification, EmailNotificationKind } from '../services/emailNotifications';

interface EmailNotificationToastProps {
  notifications: EmailNotification[];
  onDismiss: (id: string) => void;
  externalPreviewEmail?: EmailNotification | null;
  onCloseExternalPreview?: () => void;
  onActionClick?: (email: EmailNotification) => void;
}

function getStatusAccent(status: EmailNotificationKind): {
  iconBg: string;
  iconColor: string;
  labelColor: string;
} {
  if (status === 'price_alert') {
    return {
      iconBg: 'bg-[#ECFDF5] dark:bg-[#064E3B]/45',
      iconColor: 'text-[#047857] dark:text-[#34D399]',
      labelColor: 'text-[#047857] dark:text-[#34D399]',
    };
  }
  return {
    iconBg: 'bg-[#FFFBEB] dark:bg-[#78350F]/45',
    iconColor: 'text-[#B45309] dark:text-[#FBBF24]',
    labelColor: 'text-[#B45309] dark:text-[#FBBF24]',
  };
}

function StatusIcon({ status, className }: { status: EmailNotificationKind; className: string }) {
  if (status === 'price_alert') {
    return <TrendingDown className={className} aria-hidden="true" />;
  }
  return <Clock className={className} aria-hidden="true" />;
}

export function EmailNotificationToast({
  notifications,
  onDismiss,
  externalPreviewEmail = null,
  onCloseExternalPreview,
  onActionClick,
}: EmailNotificationToastProps) {
  const [localPreviewEmail, setLocalPreviewEmail] = useState<EmailNotification | null>(null);

  const activePreviewEmail = externalPreviewEmail ?? localPreviewEmail;
  const closePreview = () => {
    setLocalPreviewEmail(null);
    onCloseExternalPreview?.();
  };

  if (notifications.length === 0 && !activePreviewEmail) return null;

  return (
    <>
      {notifications.length > 0 && (
        <div
          aria-live="polite"
          aria-label="Email obaveštenja"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 w-[calc(100vw-2.5rem)] max-w-md pointer-events-none"
        >
          {notifications.map((email) => {
            const accent = getStatusAccent(email.status);
            return (
              <div
                key={email.id}
                role="status"
                className="pointer-events-auto bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl shadow-lg dark:shadow-black/50 p-4 space-y-2.5"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${accent.iconBg}`}
                  >
                    <Mail className={`w-4 h-4 ${accent.iconColor}`} aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide ${accent.labelColor}`}
                      >
                        <StatusIcon status={email.status} className="w-3.5 h-3.5" />
                        E-mail poslat · {email.statusTitle}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-[#9CA3AF] dark:text-[#6B7280] shrink-0">
                        {email.sentAt}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] leading-snug">
                      {email.subject}
                    </p>

                    <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed line-clamp-2">
                      {email.previewBody}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDismiss(email.id)}
                    aria-label="Zatvori email notifikaciju"
                    className="p-1 -m-1 text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F3F4F6] dark:border-[#1F2937] text-[11px]">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF] font-mono truncate">
                    Za: {email.recipient}
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    {email.actionLabel && onActionClick && (
                      <button
                        type="button"
                        onClick={() => {
                          onActionClick(email);
                          onDismiss(email.id);
                        }}
                        className="font-semibold text-[#047857] dark:text-[#34D399] hover:underline whitespace-nowrap"
                      >
                        {email.actionLabel}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setLocalPreviewEmail(email)}
                      className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] hover:underline whitespace-nowrap"
                    >
                      Prikaži e-mail
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full email preview modal */}
      {activePreviewEmail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="email-preview-title"
          className="fixed inset-0 z-50 bg-[#111827]/50 dark:bg-black/70 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl max-w-lg w-full shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                <h2
                  id="email-preview-title"
                  className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] truncate"
                >
                  E-mail poruka · {activePreviewEmail.statusTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={closePreview}
                aria-label="Zatvori pregled emaila"
                className="p-1 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 bg-[#F7F8FA] dark:bg-[#161F2E] border-b border-[#E5E7EB] dark:border-[#263244] space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[#6B7280] dark:text-[#9CA3AF] w-16 shrink-0">Od:</span>
                <span className="font-mono text-[#111827] dark:text-[#E5E7EB]">
                  {activePreviewEmail.sender}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#6B7280] dark:text-[#9CA3AF] w-16 shrink-0">Za:</span>
                <span className="font-mono text-[#111827] dark:text-[#E5E7EB]">
                  {activePreviewEmail.recipient}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-[#6B7280] dark:text-[#9CA3AF] w-16 shrink-0">Predmet:</span>
                <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  {activePreviewEmail.subject}
                </span>
              </div>
            </div>

            <div className="px-5 py-5 space-y-3 text-sm text-[#374151] dark:text-[#D1D5DB] leading-relaxed max-h-[55vh] overflow-y-auto">
              {activePreviewEmail.fullBody.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
              <p className="pt-2 text-xs text-[#6B7280] dark:text-[#9CA3AF] border-t border-[#F3F4F6] dark:border-[#1F2937]">
                Rentirajme.rs · Automatski sistem e-mail obaveštenja ({activePreviewEmail.sentAt})
              </p>
            </div>

            <div className="px-5 py-3.5 bg-[#F7F8FA] dark:bg-[#161F2E] border-t border-[#E5E7EB] dark:border-[#263244] flex items-center justify-end gap-2.5">
              {activePreviewEmail.actionLabel && onActionClick && (
                <button
                  type="button"
                  onClick={() => {
                    onActionClick(activePreviewEmail);
                    closePreview();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#047857] hover:bg-[#065F46] dark:bg-[#059669] dark:hover:bg-[#047857] rounded-lg transition-colors whitespace-nowrap"
                >
                  {activePreviewEmail.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={closePreview}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
              >
                Zatvori pregled
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
