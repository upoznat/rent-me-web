import { EquipmentItem } from '../types/rental';
import { formatRsd } from '../data/mockMarketplace';
import { getListingBasePrice } from './categoryPriceTrends';
import {
  DEFAULT_EMAIL_SENDER,
  EmailNotification,
} from './emailNotifications';

export interface PriceAlertSubscription {
  id: string;
  equipmentId: string;
  equipmentTitle: string;
  targetPriceRsd: number;
  baselinePriceRsd: number;
  unitLabel: string;
  email: string;
  createdAt: string;
  triggeredAt?: string;
  triggeredPriceRsd?: number;
}

const PRICE_ALERTS_STORAGE_KEY = 'rentirajme_price_alerts_v1';

export function getPriceAlertUnitLabel(item: EquipmentItem): string {
  const section = item.section ?? 'iznajmljivanje';
  if (section === 'kupovina_prodaja') return '';
  if (section === 'usluge') return item.servicePricingLabel || 'po dolasku';
  return '/ dan';
}

export function loadPriceAlerts(): PriceAlertSubscription[] {
  try {
    const raw = localStorage.getItem(PRICE_ALERTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is PriceAlertSubscription =>
        Boolean(entry) &&
        typeof entry.id === 'string' &&
        typeof entry.equipmentId === 'string' &&
        typeof entry.targetPriceRsd === 'number' &&
        entry.targetPriceRsd > 0
    );
  } catch {
    return [];
  }
}

export function savePriceAlerts(alerts: PriceAlertSubscription[]): void {
  try {
    localStorage.setItem(PRICE_ALERTS_STORAGE_KEY, JSON.stringify(alerts));
  } catch {
    // Ignore storage quota errors
  }
}

function formatSentTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function buildPriceAlertEmailNotification(
  alert: PriceAlertSubscription,
  item: EquipmentItem,
  newPriceRsd: number,
  isSimulation = false
): EmailNotification {
  const unitSuffix = alert.unitLabel ? ` ${alert.unitLabel}` : '';
  const savingsRsd = Math.max(0, alert.baselinePriceRsd - newPriceRsd);
  const savingsPct =
    alert.baselinePriceRsd > 0
      ? Math.round((savingsRsd / alert.baselinePriceRsd) * 100)
      : 0;
  const currentBase = getListingBasePrice(item);

  return {
    id: `email-price-alert-${Date.now()}-${item.id}`,
    orderId: `PA-${item.id.toUpperCase()}`,
    status: 'price_alert',
    sender: DEFAULT_EMAIL_SENDER,
    recipient: alert.email,
    statusTitle: isSimulation ? 'Probno obaveštenje o padu cene' : 'Pad cene oglasa',
    subject: `Cena je pala: „${item.title}” sada je ${formatRsd(newPriceRsd)}${unitSuffix}`,
    previewBody: `Oglas koji pratite pao je ispod vaše ciljne cene od ${formatRsd(alert.targetPriceRsd)}${unitSuffix}${
      savingsRsd > 0 ? ` (ušteda ${formatRsd(savingsRsd)} / -${savingsPct}%)` : ''
    }.`,
    fullBody: [
      `Poštovani,`,
      `Cena oglasa „${item.title}” (${item.city}) za koji ste aktivirali Price Alert upravo je pala na ${formatRsd(newPriceRsd)}${unitSuffix}, što ispunjava vaš postavljeni prag od ≤ ${formatRsd(alert.targetPriceRsd)}${unitSuffix}.`,
      `• Cena u trenutku prijave: ${formatRsd(alert.baselinePriceRsd)}${unitSuffix}`,
      `• Vaša ciljna cena: ≤ ${formatRsd(alert.targetPriceRsd)}${unitSuffix}`,
      `• Nova cena oglasa: ${formatRsd(newPriceRsd)}${unitSuffix}${
        savingsRsd > 0 ? ` (niže za ${formatRsd(savingsRsd)}, odnosno -${savingsPct}%)` : ''
      }`,
      isSimulation
        ? `Napomena: Ovo je probni prikaz e-mail obaveštenja (aktuelna cena u katalogu je ${formatRsd(currentBase)}${unitSuffix}). Pravo obaveštenje se šalje automatski čim oglašivač spusti cenu oglasa na ili ispod vašeg praga.`
        : `Kliknite ispod da odmah otvorite oglas i direktno kontaktirate oglašivača bez posrednika.`,
    ],
    sentAt: formatSentTime(),
    equipmentIds: [item.id],
    actionLabel: 'Otvori oglas',
  };
}
