import { AlertTriangle, Megaphone, MessageSquareHeart, Star, ThumbsDown } from 'lucide-react';
import type {
  ChurnDropoffSummary,
  JobListing,
  MaterialOrder,
  RatingFeedbackSummary,
  UserSuggestion,
  WorkerReviewItem,
} from '../../services/worklifeStore.ts';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import { MARKETING_HELP_CATALOG, type MarketingHelpKey } from './marketingHelpCatalog.ts';

function HelpIcon({
  k,
  className = 'top-0.5 left-1',
}: {
  k: MarketingHelpKey;
  className?: string;
}) {
  return (
    <AdminInfoHelpButton
      content={MARKETING_HELP_CATALOG[k]}
      testId={`mkt-help-${k}`}
      size="micro"
      tone="white"
      className={`absolute z-10 ${className}`}
    />
  );
}

const TARGET_LABEL: Record<UserSuggestion['target'], string> = {
  system: 'Sistem',
  board: 'İdarə Heyəti',
  operator: 'Operator',
};

interface MarketingFeedbackAndChurnSectionProps {
  jobs: JobListing[];
  orders: MaterialOrder[];
  reviews: WorkerReviewItem[];
  suggestions: UserSuggestion[];
  churn: ChurnDropoffSummary;
  feedback: RatingFeedbackSummary;
  onLaunchRecoveryCampaign: (title: string, body: string, role: string) => void;
}

export function MarketingFeedbackAndChurnSection({
  jobs,
  orders,
  reviews,
  suggestions,
  churn,
  feedback,
  onLaunchRecoveryCampaign,
}: MarketingFeedbackAndChurnSectionProps) {
  const openUnassigned = jobs.filter((j) => j.status === 'open' && !j.selectedWorkerId).slice(0, 6);
  const cancelledOrRejectedCount = churn.cancelledJobs + churn.rejectedOrders;
  const rejectedOrdersList = orders.filter((o) => o.status === 'rejected').slice(0, 5);

  return (
    <section data-testid="mkt-module-feedback" className="space-y-3">
      {/* 1. Churn / Drop-off Analysis */}
      <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-3">
        <HelpIcon k="mkt_churn_summary" className="top-1.5 left-1.5" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
              Ləğv &amp; Qırılma (İtki) Analizi
            </h2>
            <p className="text-[10.5px] text-slate-400">
              Ustasız gözləyən açıq elanlar, ləğv edilən işlər və imtina edilən market sifarişləri
            </p>
          </div>
          <div className="relative inline-block">
            <button
              type="button"
              data-testid="mkt-churn-recover-btn"
              onClick={() =>
                onLaunchRecoveryCampaign(
                  'Təcili Usta & Sifariş Geri Qazanma Kampaniyası',
                  `Hazırda ${churn.openUnassignedJobs} açıq elan usta gözləyir (${cancelledOrRejectedCount} ləğv/imtina qeydə alınıb). Təcili sifarişləri qəbul edib reytinqinizi yüksəldin.`,
                  'worker'
                )
              }
              className="!min-w-0 h-8 pl-4 pr-3 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5" />
              Geri Qazanma Kampaniyası Yarat
            </button>
            <HelpIcon k="mkt_churn_recover_btn" className="top-0.5 left-1" />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548]">
            <p className="text-[10px] font-bold text-slate-400">Ustasız açıq elan</p>
            <p className="text-xl font-black text-[#38BDF8] tabular-nums mt-0.5">
              {churn.openUnassignedJobs}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548]">
            <p className="text-[10px] font-bold text-slate-400">Ləğv edilən elan</p>
            <p className="text-xl font-black text-[#EF4444] tabular-nums mt-0.5">
              {churn.cancelledJobs}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548]">
            <p className="text-[10px] font-bold text-slate-400">İmtina market sifarişi</p>
            <p className="text-xl font-black text-[#F59E0B] tabular-nums mt-0.5">
              {churn.rejectedOrders}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548]">
            <p className="text-[10px] font-bold text-slate-400">Ümumi itki faizi (%)</p>
            <p className="text-xl font-black text-[#FCA5A5] tabular-nums mt-0.5">
              {churn.dropoffRatePct}%
            </p>
          </div>
        </div>

        {(openUnassigned.length > 0 || rejectedOrdersList.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 pt-1">
            <div className="p-3 rounded-xl bg-[#0B1622] border border-[#172C3D] space-y-1.5">
              <p className="text-[10.5px] font-bold text-slate-300">
                Usta gözləyən elanlar ({openUnassigned.length})
              </p>
              {openUnassigned.length === 0 ? (
                <p className="text-[10px] text-slate-500">Hazırda ustasız elan yoxdur.</p>
              ) : (
                <div className="space-y-1 max-h-[140px] overflow-auto wl-desktop-scroll">
                  {openUnassigned.map((j) => (
                    <div
                      key={j.id}
                      className="flex items-center justify-between gap-2 text-[10.5px] px-2 py-1 rounded-lg bg-[#101E2B]"
                    >
                      <span className="text-white font-semibold truncate">{j.title}</span>
                      <span className="text-[#38BDF8] text-[9.5px] shrink-0">
                        {j.exactAddressNote || 'Bakı'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 rounded-xl bg-[#0B1622] border border-[#172C3D] space-y-1.5">
              <p className="text-[10.5px] font-bold text-slate-300 inline-flex items-center gap-1">
                <ThumbsDown className="w-3 h-3 text-[#FCA5A5]" />
                İmtina edilən market sifarişləri ({rejectedOrdersList.length})
              </p>
              {rejectedOrdersList.length === 0 ? (
                <p className="text-[10px] text-slate-500">İmtina edilən sifariş yoxdur.</p>
              ) : (
                <div className="space-y-1 max-h-[140px] overflow-auto wl-desktop-scroll">
                  {rejectedOrdersList.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between gap-2 text-[10.5px] px-2 py-1 rounded-lg bg-[#101E2B]"
                    >
                      <span className="text-white font-semibold truncate">{o.storeName}</span>
                      <span className="text-[#FCA5A5] text-[9.5px] truncate max-w-[160px]">
                        {o.rejectionReason || 'İmtina edildi'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Reviews & Suggestions Split */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {/* Customer Rating & Recent Reviews */}
        <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-3">
          <HelpIcon k="mkt_reviews_summary" className="top-1.5 left-1.5" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
              <Star className="w-4 h-4 text-[#F59E0B]" />
              Müştəri Reytinqi &amp; Son Rəylər
            </h3>
            <div className="flex items-center gap-2 text-[10px] font-bold">
              <span className="px-2 py-0.5 rounded-full bg-[#2A200E] text-[#FCD34D]">
                Orta: {feedback.avgRating.toFixed(1)} ★
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#0B2E26] text-[#34D399]">
                5★ payı: {feedback.fiveStarSharePct}%
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#152838] text-slate-200">
                Cəmi: {feedback.totalReviews}
              </span>
            </div>
          </div>

          <div className="space-y-2 max-h-[280px] overflow-auto wl-desktop-scroll">
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-400">Hələ tamamlanmış iş rəyi daxil edilməyib.</p>
            ) : (
              reviews.slice(0, 15).map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold text-white truncate">
                      {r.workerName} · <span className="text-slate-400 font-normal">{r.jobTitle}</span>
                    </p>
                    <span className="text-[10.5px] font-black text-[#FCD34D] shrink-0">
                      {r.stars.toFixed(0)} ★
                    </span>
                  </div>
                  {r.comment && <p className="text-[10.5px] text-slate-300">{r.comment}</p>}
                  <p className="text-[9.5px] text-slate-500">
                    İşsahibi: {r.employerName} · {(r.ratedAtIso || '').slice(0, 10)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* User Suggestions & Complaints */}
        <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-3">
          <HelpIcon k="mkt_suggestions_list" className="top-1.5 left-1.5" />
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
              <MessageSquareHeart className="w-4 h-4 text-[#38BDF8]" />
              İstifadəçi Təklifləri &amp; Şikayətlər ({suggestions.length})
            </h3>
          </div>

          <div className="space-y-2 max-h-[280px] overflow-auto wl-desktop-scroll">
            {suggestions.length === 0 ? (
              <p className="text-xs text-slate-400">Hələ istifadəçi təklifi və ya şikayəti yoxdur.</p>
            ) : (
              suggestions.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548] flex items-start justify-between gap-2"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-[#0E2B33] text-[#38BDF8] text-[9px] font-bold">
                        {TARGET_LABEL[s.target] ?? 'Sistem'}
                      </span>
                      <span className="text-[9.5px] text-slate-500">{s.time}</span>
                    </div>
                    <p className="text-[11px] text-slate-200 break-words">{s.text}</p>
                  </div>
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      data-testid={`mkt-suggestion-campaign-${s.id}`}
                      onClick={() =>
                        onLaunchRecoveryCampaign(
                          'İstifadəçi Təklifinə Əsasən Yenilik',
                          s.text,
                          'all'
                        )
                      }
                      className="!min-w-0 h-7 pl-4 pr-2.5 rounded-lg bg-[#0E2B33] border border-[#14B8A6] text-[#2DD4BF] text-[9.5px] font-bold cursor-pointer"
                    >
                      Kampaniya
                    </button>
                    <HelpIcon k="mkt_suggestion_campaign_btn" className="top-0.5 left-1" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
