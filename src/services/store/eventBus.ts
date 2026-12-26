import { storageRemove } from '../../core/storage.ts';

export const WORKLIFE_STATE_EVENT = 'worklife-state-changed';

export const JOBS_KEY = 'worklife_jobs_v3';
export const PERSISTENT_COMPLETED_JOBS_KEY = 'worklife_persistent_completed_jobs_v1';
export const DELETED_JOB_IDS_KEY = 'worklife_deleted_job_ids_v1';
export const MARKET_ORDERS_KEY = 'worklife_market_orders_v1';
export const MARKET_BLOCKED_WORKERS_KEY = 'worklife_market_blocked_workers_v1';
export const MARKET_PROMOS_KEY = 'worklife_market_promos_v1';
export const MARKET_CUSTOM_PRODUCTS_KEY = 'worklife_market_custom_products_v1';
export const MARKET_CUSTOM_STORES_KEY = 'worklife_market_custom_stores_v1';
export const WALLET_KEY = 'worklife_wallet_v1';
export const COURIER_QR_KEY = 'worklife_active_courier_qr_v1';
export const COURIER_CALLOUTS_KEY = 'worklife_courier_callouts_v1';
export const SUPPORT_CHAT_KEY = 'worklife_support_chat_v1';
export const SUGGESTIONS_KEY = 'worklife_user_suggestions_v1';
export const CHAT_THREADS_KEY = 'worklife_job_chat_threads_v3';
export const PERSONAL_MESSAGES_KEY = 'worklife_personal_messages_v4';
export const COMPANIES_KEY = 'worklife_companies_v3';
export const VACANCIES_KEY = 'worklife_vacancies_v3';
export const INVOICES_KEY = 'worklife_invoices_v3';
export const EMAS_CONTRACTS_KEY = 'worklife_emas_contracts_v3';
export const SMETAS_KEY = 'worklife_smetas_v3';
export const ACCOUNTING_LEDGER_KEY = 'worklife_accounting_ledger_v3';

export function notifyStateChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(WORKLIFE_STATE_EVENT));
  }
}

export function subscribeWorkLifeState(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(WORKLIFE_STATE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(WORKLIFE_STATE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

/**
 * Resets transient demo workspace state while preserving user accounts, theme, locale, and IDs.
 */
export function resetDemoWorkspaceState(): void {
  [
    JOBS_KEY,
    DELETED_JOB_IDS_KEY,
    MARKET_ORDERS_KEY,
    MARKET_PROMOS_KEY,
    MARKET_CUSTOM_PRODUCTS_KEY,
    WALLET_KEY,
    COURIER_CALLOUTS_KEY,
    COURIER_QR_KEY,
    SUPPORT_CHAT_KEY,
    SUGGESTIONS_KEY,
    CHAT_THREADS_KEY,
    COMPANIES_KEY,
    VACANCIES_KEY,
    INVOICES_KEY,
    EMAS_CONTRACTS_KEY,
    SMETAS_KEY,
    ACCOUNTING_LEDGER_KEY,
    'worklife_read_notif_ids_v1',
  ].forEach(storageRemove);
  notifyStateChange();
}
