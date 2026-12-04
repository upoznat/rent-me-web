export type EmailNotificationKind = 'availability_reminder' | 'price_alert';

export interface EmailNotification {
  id: string;
  orderId: string;
  status: EmailNotificationKind;
  sender: string;
  recipient: string;
  statusTitle: string;
  subject: string;
  previewBody: string;
  fullBody: string[];
  sentAt: string;
  equipmentIds?: string[];
  actionLabel?: string;
}

export const DEFAULT_EMAIL_RECIPIENT = 'korisnik@rentirajme.rs';
export const DEFAULT_EMAIL_SENDER = 'obavestenja@rentirajme.rs';
