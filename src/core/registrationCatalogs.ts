export interface RegistrationCatalogOption {
  id: string;
  label: string;
}

export const MARKET_PRODUCT_CATEGORIES: readonly RegistrationCatalogOption[] = [
  { id: 'tikinti', label: 'Tikinti materialları' },
  { id: 'xirdavat', label: '1001 xırdavat' },
  { id: 'hamam', label: 'Hamam aksesuarları' },
  { id: 'santexnika', label: 'Santexnika və borular' },
  { id: 'lustr', label: 'Lüstr və işıqlandırma' },
  { id: 'elektrik', label: 'Elektrik avadanlıqları' },
  { id: 'boya', label: 'Boya və laklar' },
  { id: 'kafel', label: 'Kafel, metlax və üzlük' },
  { id: 'qapi_pencere', label: 'Qapı, pəncərə və furnitura' },
  { id: 'alcipan', label: 'Alçıpan, profil və tavan' },
  { id: 'istilik', label: 'İstilik, kombi və kondisioner' },
  { id: 'aletler', label: 'Alətlər, taxta və dəmir' },
] as const;

export const WORKER_SKILL_OPTIONS: readonly RegistrationCatalogOption[] = [
  { id: 'malyar', label: 'Malyar' },
  { id: 'rengsaz', label: 'Rəngsaz' },
  { id: 'qapi_pencere_temiri', label: 'Qapı-pəncərə təmiri' },
  { id: 'benna', label: 'Bənna' },
  { id: 'santexnik', label: 'Santexnik' },
  { id: 'elektrik', label: 'Elektrik' },
  { id: 'kafel_metlax', label: 'Kafel-metlax ustası' },
  { id: 'alcipan_tavan', label: 'Alçıpan və tavan ustası' },
  { id: 'laminat_parket', label: 'Pol, laminat və parket' },
  { id: 'kombi_istilik', label: 'Kombi və istilik ustası' },
  { id: 'kondisioner', label: 'Kondisioner ustası' },
  { id: 'qaynaqci', label: 'Qaynaqçı və dəmirçi' },
  { id: 'mebel', label: 'Mebel yığımı və təmiri' },
  { id: 'suvaq_dam', label: 'Suvaqçı və dam örtüyü' },
] as const;

const MARKET_CATEGORY_MAP = new Map<string, string>(
  MARKET_PRODUCT_CATEGORIES.map((c) => [c.id, c.label])
);

const WORKER_SKILL_MAP = new Map<string, string>(
  WORKER_SKILL_OPTIONS.map((s) => [s.id, s.label])
);

export function getMarketCategoryLabel(id: string): string {
  return MARKET_CATEGORY_MAP.get(id) ?? id;
}

export function getWorkerSkillLabel(id: string): string {
  return WORKER_SKILL_MAP.get(id) ?? id;
}

export function formatMarketCategoriesSummary(ids?: readonly string[]): string {
  if (!Array.isArray(ids) || ids.length === 0) return '';
  return ids.map((id) => getMarketCategoryLabel(id)).join(', ');
}

export function formatWorkerSkillsSummary(ids?: readonly string[]): string {
  if (!Array.isArray(ids) || ids.length === 0) return '';
  return ids.map((id) => getWorkerSkillLabel(id)).join(', ');
}

export function sanitizeStringSelection(
  values: unknown,
  allowedIds?: ReadonlySet<string>,
  maxItems = 20
): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of values) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (!clean || seen.has(clean)) continue;
    if (allowedIds && !allowedIds.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}
