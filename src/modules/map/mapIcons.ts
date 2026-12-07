import L from 'leaflet';
import { escapeHtml } from '../../core/security.ts';

export function createUserDotIcon(): L.DivIcon {
  return L.divIcon({
    className: 'wl-user-dot',
    html: `
      <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
        <span class="wl-radar-ring" style="position:absolute;inset:0;border-radius:9999px;background:rgba(13,148,136,0.34);"></span>
        <span style="width:13px;height:13px;border-radius:9999px;background:#0D9488;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(15,23,42,0.35);"></span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function createEmployerJobPinIcon(
  jobNumber: number,
  price: number,
  currencySymbol: string,
  priceLabel?: string
): L.DivIcon {
  const safePrice = escapeHtml(priceLabel ?? `${price} ${currencySymbol}`);
  return L.divIcon({
    className: 'wl-emp-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:9999px;background:#4F46E5;color:#fff;font-weight:800;font-size:11px;border:1.5px solid #fff;box-shadow:0 4px 12px rgba(79,70,229,0.45);white-space:nowrap;">#${jobNumber} · ${safePrice}</div>`,
    iconSize: [96, 28],
    iconAnchor: [48, 14],
  });
}

export function createApprovedWorkerPinIcon(
  workerName: string,
  jobNumber: number,
  arrived: boolean
): L.DivIcon {
  const shortName = escapeHtml((workerName || 'Usta').split(' ')[0]);
  const bg = arrived ? '#059669' : '#0D9488';
  const badge = arrived ? 'Çatdı' : `#${jobNumber}`;
  return L.divIcon({
    className: 'wl-approved-worker-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:9999px;background:${bg};color:#fff;font-weight:800;font-size:11px;border:2px solid #FEF08A;box-shadow:0 4px 12px rgba(13,148,136,0.45);white-space:nowrap;">🔧 ${shortName} · ${badge}</div>`,
    iconSize: [130, 28],
    iconAnchor: [65, 14],
  });
}

export function createWorkerJobPinIcon(params: {
  isCancelled: boolean;
  isSelected: boolean;
  isAssignedToMe: boolean;
  isCrewJob: boolean;
  approvedCount: number;
  requiredCount: number;
  price: number;
  currencySymbol: string;
  priceLabel?: string;
  urgent: boolean;
}): L.DivIcon {
  const bg = params.isCancelled
    ? '#E11D48'
    : params.isSelected
      ? '#0F172A'
      : params.isAssignedToMe
        ? '#0D9488'
        : '#FFFFFF';
  const fg = params.isCancelled || params.isSelected || params.isAssignedToMe ? '#FFFFFF' : '#0F172A';
  const border = params.isCancelled
    ? '#FDA4AF'
    : params.isSelected
      ? '#14B8A6'
      : params.isAssignedToMe
        ? '#99F6E4'
        : '#CBD5E1';
  const dotColor = params.urgent ? '#EF4444' : '#0D9488';

  const basePriceLabel = params.priceLabel ?? `${params.price} ${params.currencySymbol}`;
  const labelText = params.isCancelled
    ? 'Elan ləğv edildi'
    : params.isCrewJob && params.requiredCount > 1
      ? `👥 ${params.approvedCount}/${params.requiredCount} · ${basePriceLabel}`
      : basePriceLabel;

  return L.divIcon({
    className: 'wl-job-pin',
    html: `
      <div style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:9999px;background:${bg};color:${fg};border:1.5px solid ${border};font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;box-shadow:0 4px 12px rgba(15,23,42,0.22);white-space:nowrap;">
        <span style="width:6px;height:6px;border-radius:9999px;background:${params.isCancelled ? '#FFFFFF' : dotColor};flex-shrink:0;"></span>
        <span>${escapeHtml(labelText)}</span>
      </div>
    `,
    iconSize: [params.isCancelled ? 120 : params.isCrewJob ? 105 : 74, 28],
    iconAnchor: [params.isCancelled ? 60 : 37, 14],
  });
}

export function createStorePinIcon(params: {
  name: string;
  badgeText?: string;
  promoTitle?: string;
  isSelected?: boolean;
  isDimmed?: boolean;
}): L.DivIcon {
  const hasPromo = Boolean(params.badgeText);
  const bg = hasPromo ? '#D97706' : params.isSelected ? '#0F172A' : '#334155';
  const border = params.isSelected ? '#FDE047' : '#FFFFFF';
  const shortName = escapeHtml(params.name.split(' ')[0]);
  const safeBadge = params.badgeText ? escapeHtml(params.badgeText) : '';
  const safePromo = params.promoTitle ? escapeHtml(params.promoTitle) : '';
  const opacity = params.isDimmed ? 'opacity:0.45;' : '';
  const scale = params.isSelected ? 'transform:scale(1.08);' : '';

  return L.divIcon({
    className: hasPromo ? 'wl-market-promo-pin' : 'wl-market-store-pin',
    html: `<div style="display:inline-flex;flex-direction:column;align-items:center;gap:2px;${scale}${opacity}">
      <div style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:9999px;background:${bg};color:#fff;font-size:10.5px;font-weight:800;border:2px solid ${border};box-shadow:0 4px 12px rgba(15,23,42,0.3);white-space:nowrap;">
        <span>🏪 ${shortName}</span>
        ${safeBadge ? `<span style="padding:1px 5px;border-radius:9999px;background:#FEF3C7;color:#92400E;font-size:9px;">${safeBadge}</span>` : ''}
      </div>
      ${safePromo ? `<div style="max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 6px;border-radius:6px;background:rgba(15,23,42,0.85);color:#FDE68A;font-size:9px;font-weight:700;">${safePromo}</div>` : ''}
    </div>`,
    iconSize: [140, 40],
    iconAnchor: [70, 20],
  });
}

export function createStandbyCourierPinIcon(name: string, plate: string): L.DivIcon {
  const safeShort = escapeHtml(name.split(' ')[0]);
  const safePlate = escapeHtml(plate);
  return L.divIcon({
    className: 'wl-standby-courier-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:9999px;background:#0284C7;color:#FFFFFF;font-size:10.5px;font-weight:800;border:2px solid #FEF08A;box-shadow:0 4px 12px rgba(2,132,199,0.45);white-space:nowrap;">🚚 ${safeShort} · ${safePlate}</div>`,
    iconSize: [148, 28],
    iconAnchor: [74, 14],
  });
}

export function createWorkerOrderPinIcon(params: {
  workerName: string;
  jobNumber: number;
  status: string;
  isSelected: boolean;
}): L.DivIcon {
  const bg = params.isSelected
    ? '#0F172A'
    : params.status === 'dispatched'
      ? '#0D9488'
      : params.status === 'employer_approved'
        ? '#4F46E5'
        : '#E11D48';
  const border = params.isSelected ? '#FDE047' : '#FFFFFF';
  const safeShort = escapeHtml(params.workerName.split(' ')[0]);

  return L.divIcon({
    className:
      params.status === 'requested'
        ? 'wl-worker-order-pin wl-alert-blink'
        : 'wl-worker-order-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:9999px;background:${bg};color:#fff;font-size:10.5px;font-weight:800;border:2px solid ${border};box-shadow:0 4px 12px rgba(15,23,42,0.32);white-space:nowrap;">🔧 ${safeShort} · #${params.jobNumber}</div>`,
    iconSize: [132, 28],
    iconAnchor: [66, 14],
  });
}

export function createCourierLivePinIcon(courierName: string): L.DivIcon {
  const safeShort = escapeHtml((courierName || 'Kuryer').split(' ')[0]);
  return L.divIcon({
    className: 'wl-courier-live-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:9999px;background:#0EA5E9;color:#fff;font-size:10px;font-weight:800;border:1.5px solid #fff;box-shadow:0 4px 12px rgba(14,165,233,0.45);white-space:nowrap;">🚚 ${safeShort}</div>`,
    iconSize: [96, 26],
    iconAnchor: [48, 13],
  });
}

export function createCalloutStorePinIcon(storeName: string, highestStatus: string): L.DivIcon {
  const bg =
    highestStatus === 'en_route'
      ? '#0D9488'
      : highestStatus === 'accepted_viewing'
        ? '#EA580C'
        : '#D97706';
  const badge =
    highestStatus === 'en_route'
      ? 'Aktiv'
      : highestStatus === 'accepted_viewing'
        ? 'Seçildi'
        : 'Çağırır';
  const safeShort = escapeHtml(storeName.split(' ')[0]);

  return L.divIcon({
    className: 'wl-callout-store-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:9999px;background:${bg};color:#fff;font-size:10.5px;font-weight:800;border:2px solid #FEF08A;box-shadow:0 4px 12px rgba(217,119,6,0.45);white-space:nowrap;">🔔 ${safeShort} · ${badge}</div>`,
    iconSize: [148, 28],
    iconAnchor: [74, 14],
  });
}

export function createDeliveryEndpointPinIcon(text: string, variant: 'store' | 'worker'): L.DivIcon {
  const bg = variant === 'store' ? '#D97706' : '#0D9488';
  const safeText = escapeHtml(text);
  return L.divIcon({
    className: variant === 'store' ? 'wl-deliv-store' : 'wl-deliv-worker',
    html: `<div style="padding:4px 8px;border-radius:9999px;background:${bg};color:#fff;font-size:10.5px;font-weight:800;border:1.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.28);white-space:nowrap;">${safeText}</div>`,
    iconSize: [120, 26],
    iconAnchor: [60, 13],
  });
}

export function createEtaChipIcon(
  text: string,
  variant: 'teal' | 'amber' | 'sky' | 'indigo'
): L.DivIcon {
  const accentColor =
    variant === 'sky'
      ? '#38BDF8'
      : variant === 'indigo'
        ? '#A5B4FC'
        : '#F59E0B';
  const safeText = escapeHtml(text);

  return L.divIcon({
    className: 'wl-eta-chip',
    html: `<div style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:9999px;background:#18181B;color:#F8FAFC;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:800;border:1.5px solid #27272A;white-space:nowrap;box-shadow:0 4px 12px rgba(245,158,11,0.22);"><span style="width:6px;height:6px;border-radius:9999px;background:${accentColor};flex-shrink:0;"></span><span style="color:${accentColor};">${safeText}</span></div>`,
    iconSize: [128, 24],
    iconAnchor: [64, 12],
  });
}
