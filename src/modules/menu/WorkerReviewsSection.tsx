import { useEffect, useMemo, useState } from 'react';
import { Check, MessageSquareQuote, Pencil, Search, Star, UserRound, X } from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import {
  loadAllWorkerReviews,
  loadProtectedCompletedJobs,
  rateCompletedJobWorker,
  subscribeWorkLifeState,
  type JobListing,
} from '../../services/worklifeStore.ts';
import { EmptyState } from '../../shared/components/EmptyState.tsx';
import { CompletedJobsRatingSection } from '../employer/components/CompletedJobsRatingSection.tsx';

interface WorkerReviewsSectionProps {
  activePortal?: PortalId;
  currentUid?: string;
  completedJobs?: JobListing[];
  onRateWorker?: (jobId: string, stars: number, comment: string, workerId?: string) => void;
  onShowToast?: (msg: string) => void;
}

export function WorkerReviewsSection({
  activePortal,
  currentUid,
  completedJobs,
  onRateWorker,
  onShowToast,
}: WorkerReviewsSectionProps = {}) {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [storeVersion, setStoreVersion] = useState(0);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editStars, setEditStars] = useState(5);
  const [editComment, setEditComment] = useState('');
  const [reviewDirectionFilter, setReviewDirectionFilter] = useState<'all' | 'received' | 'given'>(
    'all'
  );

  useEffect(() => {
    return subscribeWorkLifeState(() => setStoreVersion((v) => v + 1));
  }, []);

  const allReviews = useMemo(() => {
    void storeVersion;
    return loadAllWorkerReviews();
  }, [storeVersion]);

  // Item #9: Unrated completed jobs for Employer appear strictly inside Menyu -> Rəylər
  const employerCompletedJobs = useMemo(() => {
    void storeVersion;
    if (activePortal !== 'employer') return [];
    const source = completedJobs && completedJobs.length > 0
      ? completedJobs
      : loadProtectedCompletedJobs();
    return source.filter(
      (j) => j.status === 'completed' && (!currentUid || j.employerId === currentUid)
    );
  }, [activePortal, completedJobs, currentUid, storeVersion]);

  const unratedEmployerJobs = useMemo(
    () => employerCompletedJobs.filter((j) => !j.workerRatingGiven),
    [employerCompletedJobs]
  );

  const receivedCount = useMemo(
    () => (currentUid ? allReviews.filter((r) => r.workerId === currentUid).length : 0),
    [allReviews, currentUid]
  );

  const givenCount = useMemo(
    () => (currentUid ? allReviews.filter((r) => r.employerId === currentUid).length : 0),
    [allReviews, currentUid]
  );

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allReviews.filter((r) => {
      if (currentUid && reviewDirectionFilter === 'received' && r.workerId !== currentUid) {
        return false;
      }
      if (currentUid && reviewDirectionFilter === 'given' && r.employerId !== currentUid) {
        return false;
      }
      if (!q) return true;
      return (
        r.workerName.toLowerCase().includes(q) ||
        r.employerName.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q) ||
        r.jobTitle.toLowerCase().includes(q) ||
        String(r.jobNumber).includes(q)
      );
    });
  }, [allReviews, currentUid, reviewDirectionFilter, searchQuery]);

  const averageStars = useMemo(() => {
    if (filteredReviews.length === 0) return 0;
    const sum = filteredReviews.reduce((acc, r) => acc + r.stars, 0);
    return Number((sum / filteredReviews.length).toFixed(1));
  }, [filteredReviews]);

  const handleSaveRating = (jobId: string, stars: number, comment: string, workerId?: string) => {
    if (onRateWorker) {
      onRateWorker(jobId, stars, comment, workerId);
    } else {
      rateCompletedJobWorker(jobId, currentUid || 'employer', stars, comment, workerId);
    }
    setStoreVersion((v) => v + 1);
  };

  return (
    <div data-testid="worker-reviews-section" className="space-y-3">
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50/60 dark:from-amber-950/40 dark:to-slate-900 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
            <MessageSquareQuote className="w-4.5 h-4.5 text-amber-600 shrink-0" />
            <span>Rəylər</span>
          </h1>
          <p className="text-[11px] text-slate-600 dark:text-slate-300">
            Bütün ustalar haqqında iş sahiblərinin yazdığı real rəylər və qiymətləndirmələr
          </p>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-700 text-center shrink-0">
          <p className="text-xs font-extrabold text-amber-600 dark:text-amber-300 inline-flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{averageStars.toFixed(1)}</span>
          </p>
          <p className="text-[9.5px] font-bold text-slate-500">{filteredReviews.length} rəy</p>
        </div>
      </div>

      {/* Item #9: Employer rates completed jobs directly inside Menyu -> Rəylər */}
      {activePortal === 'employer' && unratedEmployerJobs.length > 0 && (
        <div data-testid="menu-reviews-employer-rating-box">
          <CompletedJobsRatingSection
            completedJobs={unratedEmployerJobs}
            onRateWorker={(jobId, stars, comment, workerId) => {
              handleSaveRating(jobId, stars, comment, workerId);
              onShowToast?.(`Ustaya ${stars}/5 ulduz və rəy verildi!`);
            }}
          />
        </div>
      )}

      {currentUid && (
        <div
          data-testid="reviews-direction-tabs"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            data-testid="reviews-filter-all"
            onClick={() => setReviewDirectionFilter('all')}
            className={`!min-w-0 min-h-8 px-3 rounded-xl text-[11px] font-extrabold border cursor-pointer transition-colors ${
              reviewDirectionFilter === 'all'
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            Hamısı ({allReviews.length})
          </button>
          <button
            type="button"
            data-testid="reviews-filter-received"
            onClick={() => setReviewDirectionFilter('received')}
            className={`!min-w-0 min-h-8 px-3 rounded-xl text-[11px] font-extrabold border cursor-pointer transition-colors ${
              reviewDirectionFilter === 'received'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            Aldığım rəylər ({receivedCount})
          </button>
          <button
            type="button"
            data-testid="reviews-filter-given"
            onClick={() => setReviewDirectionFilter('given')}
            className={`!min-w-0 min-h-8 px-3 rounded-xl text-[11px] font-extrabold border cursor-pointer transition-colors ${
              reviewDirectionFilter === 'given'
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            Verdiyim rəylər ({givenCount})
          </button>
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          data-testid="reviews-search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Usta adı, elan nömrəsi və ya rəy axtar..."
          className="w-full min-h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
        />
      </div>

      {filteredReviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote className="w-5 h-5" />}
          title="Hələ rəy yoxdur"
          description="Tamamlanmış işlərdən sonra iş sahiblərinin yazdığı bütün usta rəyləri burada görünəcək."
        />
      ) : (
        <div data-testid="worker-reviews-list" className="space-y-2.5">
          {filteredReviews.map((rev) => {
            const canEmployerEdit =
              activePortal === 'employer' &&
              (!currentUid || !rev.employerId || rev.employerId === currentUid);
            const isEditing = editingReviewId === rev.id;

            return (
              <article
                key={rev.id}
                data-testid={`worker-review-card-${rev.id}`}
                className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                      <UserRound className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span className="truncate">{rev.workerName}</span>
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      #{rev.jobNumber} · {t(`prof.${rev.professionId}`)} · {rev.jobTitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-extrabold inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{rev.stars}/5</span>
                    </span>
                    {/* Item #11: Employer can edit/update their worker review anytime */}
                    {canEmployerEdit && !isEditing && (
                      <button
                        type="button"
                        data-testid={`edit-review-btn-${rev.id}`}
                        onClick={() => {
                          setEditingReviewId(rev.id);
                          setEditStars(rev.stars);
                          setEditComment(rev.comment);
                        }}
                        className="min-h-7 px-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Düzəliş et</span>
                      </button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div
                    data-testid={`edit-review-form-${rev.id}`}
                    className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        Ulduz qiymətini yeniləyin:
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((st) => (
                          <button
                            key={st}
                            type="button"
                            data-testid={`edit-review-star-${st}`}
                            aria-label={`${st} ulduz`}
                            onClick={() => setEditStars(st)}
                            className="min-w-7 min-h-7 flex items-center justify-center cursor-pointer"
                          >
                            <Star
                              className={`w-4.5 h-4.5 ${
                                st <= editStars
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      maxLength={180}
                      data-testid={`edit-review-comment-${rev.id}`}
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                      placeholder="Rəyinizi yeniləyin..."
                      className="w-full p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500 resize-none"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        data-testid={`edit-review-save-${rev.id}`}
                        onClick={() => {
                          handleSaveRating(rev.jobId, editStars, editComment, rev.workerId);
                          setEditingReviewId(null);
                          onShowToast?.('Rəyiniz və ulduz qiymətiniz yeniləndi!');
                        }}
                        className="flex-1 min-h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Yadda saxla</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`edit-review-cancel-${rev.id}`}
                        onClick={() => setEditingReviewId(null)}
                        className="min-h-8 px-3 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Ləğv et</span>
                      </button>
                    </div>
                  </div>
                ) : rev.comment ? (
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800">
                    “{rev.comment}”
                  </p>
                ) : (
                  <p className="text-[11px] italic text-slate-400">
                    İş sahibi yalnız ulduz qiyməti verib.
                  </p>
                )}

                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                  <span>İş sahibi: {rev.employerName}</span>
                  <span className="font-mono">
                    {new Date(rev.ratedAtIso).toLocaleDateString()}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
