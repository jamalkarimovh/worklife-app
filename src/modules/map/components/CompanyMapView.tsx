import { Building2, Lock } from 'lucide-react';

export function CompanyMapView({
  renderMapCanvas,
  onShowToast,
}: {
  renderMapCanvas?: () => React.ReactNode;
  onShowToast?: (msg: string) => void;
}) {
  void renderMapCanvas;
  void onShowToast;

  return (
    <div className="p-4">
      <div
        data-testid="company-coming-soon-notice"
        className="p-5 rounded-2xl bg-slate-50 dark:bg-[#1E293B] border-2 border-dashed border-amber-300 dark:border-amber-700 text-center space-y-2.5"
      >
        <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
          <Building2 className="w-6 h-6" />
        </div>
        <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10.5px] font-extrabold">
          <Lock className="w-3 h-3" />
          <span>Gələcəkdə mümkün olacaq</span>
        </div>
        <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
          Şirkətlər (B2B) Bölməsi Hazırlıq Mərhələsindədir
        </h2>
        <p className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-relaxed">
          Bu bölmə gələcək BigEye idarə heyəti və Süni İntellekt nəzarəti ilə birlikdə
          aktivləşdiriləcək. Hazırda İşverən, İşçi (Usta), Marketlər və Kuryer bölmələri tam
          gücü ilə aktivdir.
        </p>
      </div>
    </div>
  );
}
