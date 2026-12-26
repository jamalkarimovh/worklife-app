import L from 'leaflet';
import { escapeHtml } from '../../core/security.ts';

export function createUserDotIcon(headingDeg = 0): L.DivIcon {
  const safeDeg = Number.isFinite(headingDeg) ? headingDeg : 0;
  const normalizedDeg = ((safeDeg % 360) + 360) % 360;
  return L.divIcon({
    className: 'wl-user-dot wl-user-nav-arrow',
    html: `
      <div class="wl-nav-arrow-wrap" data-heading="${Math.round(normalizedDeg)}" style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;transform:rotate(${safeDeg}deg);transition:transform 80ms linear;will-change:transform;">
        <span class="wl-radar-ring" style="position:absolute;inset:4px;border-radius:9999px;background:rgba(14,165,233,0.28);"></span>
        <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true" style="position:relative;z-index:2;filter:drop-shadow(0 3px 6px rgba(15,23,42,0.55));">
          <defs>
            <linearGradient id="wlArrowBeam" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.48"/>
              <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
            </linearGradient>
            <linearGradient id="wlArrowFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#38BDF8"/>
              <stop offset="100%" stop-color="#0284C7"/>
            </linearGradient>
          </defs>
          <path d="M22 22 L10 3 L34 3 Z" fill="url(#wlArrowBeam)"/>
          <circle cx="22" cy="23" r="14" fill="rgba(15,23,42,0.72)" stroke="#FFFFFF" stroke-width="2"/>
          <path d="M22 10 L31 30 L22 25.5 L13 30 Z" fill="url(#wlArrowFill)" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
        </svg>
      </div>
    `,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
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
    html: `<div style="display:inline-flex;flex-direction:column;align-items:center;pointer-events:auto;">
      <div style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 4px;border-radius:9999px;background:#4F46E5;color:#fff;font-weight:800;font-size:11px;border:2px solid #fff;box-shadow:0 4px 12px rgba(79,70,229,0.45);white-space:nowrap;">
        <span style="width:20px;height:20px;border-radius:9999px;background:#FFFFFF;color:#4F46E5;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/></svg>
        </span>
        <span>#${jobNumber} · ${safePrice}</span>
      </div>
      <span style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid #4F46E5;margin-top:-1px;"></span>
    </div>`,
    iconSize: [120, 34],
    iconAnchor: [60, 33],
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
        : params.urgent
          ? '#B91C1C'
          : '#0F766E';
  const fg = '#FFFFFF';
  const border = params.isCancelled
    ? '#FDA4AF'
    : params.isSelected
      ? '#FACC15'
      : params.isAssignedToMe
        ? '#99F6E4'
        : '#FFFFFF';
  const iconBg = '#FFFFFF';
  const iconFg = params.isCancelled
    ? '#E11D48'
    : params.isSelected
      ? '#0F172A'
      : params.urgent
        ? '#B91C1C'
        : '#0F766E';

  const basePriceLabel = params.priceLabel ?? `${params.price} ${params.currencySymbol}`;
  const labelText = params.isCancelled
    ? 'Elan ləğv edildi'
    : params.isCrewJob && params.requiredCount > 1
      ? `👥 ${params.approvedCount}/${params.requiredCount} · ${basePriceLabel}`
      : basePriceLabel;

  return L.divIcon({
    className: 'wl-job-pin',
    html: `
      <div style="display:inline-flex;flex-direction:column;align-items:center;pointer-events:auto;">
        <div style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 4px;border-radius:9999px;background:${bg};color:${fg};border:2px solid ${border};font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:800;box-shadow:0 4px 12px rgba(15,23,42,0.34);white-space:nowrap;">
          <span style="width:20px;height:20px;border-radius:9999px;background:${iconBg};color:${iconFg};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
          </span>
          <span>${escapeHtml(labelText)}</span>
        </div>
        <span style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid ${bg};margin-top:-1px;"></span>
      </div>
    `,
    iconSize: [params.isCancelled ? 132 : params.isCrewJob ? 124 : 98, 34],
    iconAnchor: [params.isCancelled ? 66 : 49, 33],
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
  const bg = hasPromo ? '#D97706' : params.isSelected ? '#0F172A' : '#B45309';
  const border = params.isSelected ? '#FDE047' : '#FFFFFF';
  const shortName = escapeHtml((params.name || 'Market').split(' ')[0]);
  const safeBadge = params.badgeText ? escapeHtml(params.badgeText) : '';
  const safePromo = params.promoTitle ? escapeHtml(params.promoTitle) : '';
  const opacity = params.isDimmed ? 'opacity:0.45;' : '';
  const scale = params.isSelected ? 'transform:scale(1.08);' : '';

  return L.divIcon({
    className: hasPromo ? 'wl-market-promo-pin' : 'wl-market-store-pin',
    html: `<div style="display:inline-flex;flex-direction:column;align-items:center;gap:1px;${scale}${opacity}pointer-events:auto;">
      <div style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 4px;border-radius:9999px;background:${bg};color:#fff;font-size:10.5px;font-weight:800;border:2px solid ${border};box-shadow:0 4px 12px rgba(180,83,9,0.42);white-space:nowrap;">
        <span style="width:20px;height:20px;border-radius:9999px;background:#FEF3C7;color:#92400E;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M9.5 20v-5h5v5"/></svg>
        </span>
        <span>${shortName}</span>
        ${safeBadge ? `<span style="padding:1px 5px;border-radius:9999px;background:#FEF3C7;color:#92400E;font-size:9px;">${safeBadge}</span>` : ''}
      </div>
      <span style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid ${bg};margin-top:-1px;"></span>
      ${safePromo ? `<div style="max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 6px;border-radius:6px;background:rgba(15,23,42,0.88);color:#FDE68A;font-size:9px;font-weight:700;">${safePromo}</div>` : ''}
    </div>`,
    iconSize: [144, 44],
    iconAnchor: [72, 34],
  });
}

export function createStandbyCourierPinIcon(name: string, plate: string): L.DivIcon {
  const safeShort = escapeHtml((name || 'Kuryer').split(' ')[0]);
  const safePlate = escapeHtml(plate || '');
  return L.divIcon({
    className: 'wl-standby-courier-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:9999px;background:#0284C7;color:#FFFFFF;font-size:10.5px;font-weight:800;border:2px solid #FEF08A;box-shadow:0 4px 12px rgba(2,132,199,0.45);white-space:nowrap;">🚚 ${safeShort}${safePlate ? ` · ${safePlate}` : ''}</div>`,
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
  const safeShort = escapeHtml((params.workerName || 'Usta').split(' ')[0]);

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

export function createCalloutStorePinIcon(
  storeName: string,
  highestStatus: string,
  vehicleLabel?: string
): L.DivIcon {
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
  const safeVehicle = vehicleLabel ? escapeHtml(vehicleLabel) : '';

  return L.divIcon({
    className: 'wl-callout-store-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:9999px;background:${bg};color:#fff;font-size:10.5px;font-weight:800;border:2px solid #FEF08A;box-shadow:0 4px 12px rgba(217,119,6,0.45);white-space:nowrap;">🔔 ${safeShort} · ${safeVehicle || badge}</div>`,
    iconSize: [safeVehicle ? 168 : 148, 28],
    iconAnchor: [safeVehicle ? 84 : 74, 14],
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
