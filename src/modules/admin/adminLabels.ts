/**
 * Centralized Azerbaijani UI labels for Admin & Super Admin panels.
 * Prevents raw English internal tokens (`employer`, `assigned`, `ban_timed`, etc.) from leaking into management views.
 */

export function formatPortalLabelAz(portal?: string): string {
  switch (portal) {
    case 'employer':
      return 'İşsahibi';
    case 'worker':
      return 'Usta / İşçi';
    case 'delivery':
      return 'Kuryer';
    case 'market':
      return 'Market';
    case 'company':
      return 'Şirkət / Obyekt';
    default:
      return portal || 'Üzv';
  }
}

export function formatJobStatusAz(status?: string): string {
  switch (status) {
    case 'open':
      return 'Açıq';
    case 'assigned':
      return 'İcrada';
    case 'completed':
      return 'Tamamlandı';
    case 'cancelled':
      return 'Ləğv edilib';
    default:
      return status || 'Məlum deyil';
  }
}

export function formatOrderStatusAz(status?: string): string {
  switch (status) {
    case 'requested':
      return 'Gözləmədə';
    case 'employer_approved':
      return 'Təsdiqləndi';
    case 'dispatched':
      return 'Yoldadır';
    case 'delivered':
      return 'Təhvil verildi';
    case 'rejected':
      return 'Rədd edilib';
    default:
      return status || 'Məlum deyil';
  }
}

export function formatCalloutStatusAz(status?: string): string {
  switch (status) {
    case 'pending':
      return 'Gözləyir';
    case 'accepted_viewing':
      return 'Qəbul edildi';
    case 'en_route':
      return 'Yoldadır';
    case 'arrived':
      return 'Çatdı';
    case 'stopped':
      return 'Dayandırılıb';
    default:
      return status || 'Aktiv';
  }
}

export function formatSanctionKindAz(kind?: string): string {
  switch (kind) {
    case 'ban_timed':
      return 'Müvəqqəti Ban';
    case 'ban_permanent':
      return 'Ömürlük Ban';
    case 'warning':
      return 'Xəbərdarlıq';
    case 'complaint':
      return 'Şikayət';
    case 'deleted':
      return 'Hesab silinib';
    default:
      return kind || 'Məhdudiyyət';
  }
}

export function formatPaymentMethodAz(method?: string): string {
  switch ((method || '').toLowerCase()) {
    case 'cash':
      return 'Nağd';
    case 'card':
      return 'Kart';
    case 'escrow':
      return 'Escrow';
    case 'transfer':
      return 'Bank Köçürməsi';
    default:
      return method ? method.toUpperCase() : 'Bank / Kart';
  }
}
