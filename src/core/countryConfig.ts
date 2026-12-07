export type LanguageCode = 'az' | 'tr' | 'ru' | 'en';

export type PortalId = 'employer' | 'worker' | 'market' | 'delivery' | 'company';

export type PaymentMethodId =
  | 'cash'
  | 'card'
  | 'm10'
  | 'gpay'
  | 'birbank'
  | 'abb'
  | 'pashabank'
  | 'million'
  | 'anipay';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface AzerbaijanRegion {
  id: string;
  nameAz: string;
  nameTr: string;
  nameRu: string;
  nameEn: string;
  coords: Coordinates;
}

export const AZERBAIJAN_BOUNDS = {
  minLat: 38.35,
  maxLat: 41.95,
  minLng: 44.75,
  maxLng: 50.65,
} as const;

export const AZERBAIJAN_REGIONS: AzerbaijanRegion[] = [
  { id: 'baku', nameAz: 'Bakı', nameTr: 'Bakü', nameRu: 'Баку', nameEn: 'Baku', coords: { lat: 40.4093, lng: 49.8671 } },
  { id: 'sumqayit', nameAz: 'Sumqayıt', nameTr: 'Sumgayıt', nameRu: 'Сумгайыт', nameEn: 'Sumgait', coords: { lat: 40.5855, lng: 49.6317 } },
  { id: 'xirdalan', nameAz: 'Xırdalan (Abşeron)', nameTr: 'Hırdalan (Abşeron)', nameRu: 'Хырдалан (Абшерон)', nameEn: 'Khirdalan', coords: { lat: 40.4539, lng: 49.7406 } },
  { id: 'ganja', nameAz: 'Gəncə', nameTr: 'Gence', nameRu: 'Гянджа', nameEn: 'Ganja', coords: { lat: 40.6828, lng: 46.3606 } },
  { id: 'mingachevir', nameAz: 'Mingəçevir', nameTr: 'Mingeçevir', nameRu: 'Мингячевир', nameEn: 'Mingachevir', coords: { lat: 40.7703, lng: 47.0489 } },
  { id: 'shirvan', nameAz: 'Şirvan', nameTr: 'Şirvan', nameRu: 'Ширван', nameEn: 'Shirvan', coords: { lat: 39.9378, lng: 48.929 } },
  { id: 'nakhchivan', nameAz: 'Naxçıvan', nameTr: 'Nahçıvan', nameRu: 'Нахчыван', nameEn: 'Nakhchivan', coords: { lat: 39.2089, lng: 45.4122 } },
  { id: 'lankaran', nameAz: 'Lənkəran', nameTr: 'Lenkeran', nameRu: 'Ленкорань', nameEn: 'Lankaran', coords: { lat: 38.7536, lng: 48.8511 } },
  { id: 'shaki', nameAz: 'Şəki', nameTr: 'Şeki', nameRu: 'Шеки', nameEn: 'Shaki', coords: { lat: 41.1919, lng: 47.1706 } },
  { id: 'quba', nameAz: 'Quba', nameTr: 'Kuba', nameRu: 'Губа', nameEn: 'Quba', coords: { lat: 41.3611, lng: 48.5136 } },
  { id: 'qusar', nameAz: 'Qusar', nameTr: 'Kusar', nameRu: 'Гусар', nameEn: 'Qusar', coords: { lat: 41.4275, lng: 48.4302 } },
  { id: 'khachmaz', nameAz: 'Xaçmaz', nameTr: 'Haçmaz', nameRu: 'Хачмаз', nameEn: 'Khachmaz', coords: { lat: 41.4635, lng: 48.806 } },
  { id: 'shamakhi', nameAz: 'Şamaxı', nameTr: 'Şamahı', nameRu: 'Шемаха', nameEn: 'Shamakhi', coords: { lat: 40.6314, lng: 48.6414 } },
  { id: 'gabala', nameAz: 'Qəbələ', nameTr: 'Kebele', nameRu: 'Габала', nameEn: 'Gabala', coords: { lat: 40.9814, lng: 47.8458 } },
  { id: 'ismayilli', nameAz: 'İsmayıllı', nameTr: 'İsmayıllı', nameRu: 'Исмаиллы', nameEn: 'Ismayilli', coords: { lat: 40.7886, lng: 48.1519 } },
  { id: 'zaqatala', nameAz: 'Zaqatala', nameTr: 'Zakatala', nameRu: 'Загатала', nameEn: 'Zaqatala', coords: { lat: 41.6336, lng: 46.6439 } },
  { id: 'yevlakh', nameAz: 'Yevlax', nameTr: 'Yevlah', nameRu: 'Евлах', nameEn: 'Yevlakh', coords: { lat: 40.6183, lng: 47.15 } },
  { id: 'barda', nameAz: 'Bərdə', nameTr: 'Berde', nameRu: 'Барда', nameEn: 'Barda', coords: { lat: 40.3744, lng: 47.1267 } },
  { id: 'shusha', nameAz: 'Şuşa', nameTr: 'Şuşa', nameRu: 'Шуша', nameEn: 'Shusha', coords: { lat: 39.7601, lng: 46.7499 } },
  { id: 'khankandi', nameAz: 'Xankəndi', nameTr: 'Hankendi', nameRu: 'Ханкенди', nameEn: 'Khankandi', coords: { lat: 39.8177, lng: 46.7528 } },
  { id: 'aghdam', nameAz: 'Ağdam', nameTr: 'Ağdam', nameRu: 'Агдам', nameEn: 'Aghdam', coords: { lat: 39.991, lng: 46.9274 } },
  { id: 'fuzuli', nameAz: 'Füzuli', nameTr: 'Fuzuli', nameRu: 'Физули', nameEn: 'Fuzuli', coords: { lat: 39.6009, lng: 47.1439 } },
  { id: 'zangilan', nameAz: 'Zəngilan', nameTr: 'Zengilan', nameRu: 'Зангилан', nameEn: 'Zangilan', coords: { lat: 39.0837, lng: 46.6525 } },
  { id: 'lachin', nameAz: 'Laçın', nameTr: 'Laçın', nameRu: 'Лачин', nameEn: 'Lachin', coords: { lat: 39.6383, lng: 46.5461 } },
  { id: 'kalbajar', nameAz: 'Kəlbəcər', nameTr: 'Kelbecer', nameRu: 'Кельбаджар', nameEn: 'Kalbajar', coords: { lat: 40.1024, lng: 46.0365 } },
  { id: 'qazakh', nameAz: 'Qazax', nameTr: 'Kazah', nameRu: 'Газах', nameEn: 'Qazakh', coords: { lat: 41.0925, lng: 45.3656 } },
  { id: 'tovuz', nameAz: 'Tovuz', nameTr: 'Tovuz', nameRu: 'Товуз', nameEn: 'Tovuz', coords: { lat: 40.9922, lng: 45.6283 } },
  { id: 'shamkir', nameAz: 'Şəmkir', nameTr: 'Şemkir', nameRu: 'Шамкир', nameEn: 'Shamkir', coords: { lat: 40.8298, lng: 46.0178 } },
  { id: 'goychay', nameAz: 'Göyçay', nameTr: 'Gökçay', nameRu: 'Гёйчай', nameEn: 'Goychay', coords: { lat: 40.6531, lng: 47.7406 } },
  { id: 'sabirabad', nameAz: 'Sabirabad', nameTr: 'Sabirabad', nameRu: 'Сабирабад', nameEn: 'Sabirabad', coords: { lat: 40.0086, lng: 48.4775 } },
  { id: 'salyan', nameAz: 'Salyan', nameTr: 'Salyan', nameRu: 'Сальян', nameEn: 'Salyan', coords: { lat: 39.5962, lng: 48.9848 } },
  { id: 'masalli', nameAz: 'Masallı', nameTr: 'Masallı', nameRu: 'Масаллы', nameEn: 'Masalli', coords: { lat: 39.0353, lng: 48.6654 } },
  { id: 'astara', nameAz: 'Astara', nameTr: 'Astara', nameRu: 'Астара', nameEn: 'Astara', coords: { lat: 38.4561, lng: 48.875 } },
  { id: 'qax', nameAz: 'Qax', nameTr: 'Kah', nameRu: 'Гах', nameEn: 'Qakh', coords: { lat: 41.4183, lng: 46.9204 } },
  { id: 'oghuz', nameAz: 'Oğuz', nameTr: 'Oğuz', nameRu: 'Огуз', nameEn: 'Oghuz', coords: { lat: 41.0714, lng: 47.4653 } },
  { id: 'beylagan', nameAz: 'Beyləqan', nameTr: 'Beylegan', nameRu: 'Бейлаган', nameEn: 'Beylagan', coords: { lat: 39.7756, lng: 47.6186 } },
  { id: 'jalilabad', nameAz: 'Cəlilabad', nameTr: 'Celilabad', nameRu: 'Джалилабад', nameEn: 'Jalilabad', coords: { lat: 39.2096, lng: 48.4919 } },
  { id: 'kurdamir', nameAz: 'Kürdəmir', nameTr: 'Kürdemir', nameRu: 'Кюрдамир', nameEn: 'Kurdamir', coords: { lat: 40.3453, lng: 48.1509 } },
  { id: 'ucar', nameAz: 'Ucar', nameTr: 'Ucar', nameRu: 'Уджар', nameEn: 'Ujar', coords: { lat: 40.519, lng: 47.6542 } },
  { id: 'aghjabadi', nameAz: 'Ağcabədi', nameTr: 'Ağcabedi', nameRu: 'Агджабеди', nameEn: 'Aghjabadi', coords: { lat: 40.0502, lng: 47.4594 } },
];

export function isWithinAzerbaijan(coords: Coordinates): boolean {
  return (
    coords.lat >= AZERBAIJAN_BOUNDS.minLat &&
    coords.lat <= AZERBAIJAN_BOUNDS.maxLat &&
    coords.lng >= AZERBAIJAN_BOUNDS.minLng &&
    coords.lng <= AZERBAIJAN_BOUNDS.maxLng
  );
}

export function findNearestAzRegion(coords: Coordinates): AzerbaijanRegion {
  let best = AZERBAIJAN_REGIONS[0];
  let bestDistSq = Infinity;
  for (const reg of AZERBAIJAN_REGIONS) {
    const dLat = reg.coords.lat - coords.lat;
    const dLng = reg.coords.lng - coords.lng;
    const sq = dLat * dLat + dLng * dLng;
    if (sq < bestDistSq) {
      bestDistSq = sq;
      best = reg;
    }
  }
  return best;
}

export interface TransitCorridorTemplate {
  number: string;
  type: 'bus' | 'metro';
  corridor: Record<LanguageCode, string>;
}

export interface CountryConfig {
  code: string;
  name: Record<LanguageCode, string>;
  currency: string;
  currencySymbol: string;
  defaultLanguage: LanguageCode;
  supportedLanguages: LanguageCode[];
  phonePrefix: string;
  phonePlaceholder: string;
  timezone: string;
  distanceUnit: 'km' | 'mi';
  taxIdLabel: string;
  defaultCenter: Coordinates;
  active: boolean;
  supportedPayments: PaymentMethodId[];
  commissionRatePercent: number;
  transitSets: TransitCorridorTemplate[][];
}

export interface WorkerPackageLimits {
  radiusKm: number;
  maxProfessions: number;
  maxPortfolioImages: number;
  priorityBoost: boolean;
}

export interface FeatureFlags {
  employerModule: boolean;
  workerModule: boolean;
  marketModule: boolean;
  paymentsModule: boolean;
  companyB2BModule: boolean;
  escrowPinProtection: boolean;
  maskedContactProxy: boolean;
  workLifeProHooks: boolean;
  bigEyeControlPlaneHooks: boolean;
  aiSupervisionHooks: boolean;
  offlineSyncQueue: boolean;
  realtimeJobChat: boolean;
}

export const COUNTRIES: Record<string, CountryConfig> = {
  AZ: {
    code: 'AZ',
    name: {
      az: 'Azərbaycan',
      tr: 'Azerbaycan',
      ru: 'Азербайджан',
      en: 'Azerbaijan',
    },
    currency: 'AZN',
    currencySymbol: '₼',
    defaultLanguage: 'az',
    supportedLanguages: ['az', 'tr', 'ru', 'en'],
    phonePrefix: '+994',
    phonePlaceholder: '50 555 12 34',
    timezone: 'Asia/Baku',
    distanceUnit: 'km',
    taxIdLabel: 'VÖEN',
    defaultCenter: { lat: 40.4093, lng: 49.8671 }, // Bakı mərkəzi
    active: true,
    supportedPayments: [
      'birbank',
      'abb',
      'pashabank',
      'm10',
      'million',
      'anipay',
      'card',
      'gpay',
      'cash',
    ],
    commissionRatePercent: 10,
    transitSets: [
      [
        {
          number: '65',
          type: 'bus',
          corridor: {
            az: 'Elmlər Akademiyası → Nərimanov',
            tr: 'Elmler Akademisi → Nerimanov',
            ru: 'Эльмляр Академиясы → Нариманов',
            en: 'Elmlar Academy → Narimanov',
          },
        },
        {
          number: '88',
          type: 'bus',
          corridor: {
            az: '28 May m/st → Azadlıq pr.',
            tr: '28 Mayıs Metro → Azadlık Cd.',
            ru: 'м/ст 28 Мая → пр. Азадлыг',
            en: '28 May Metro → Azadlig Ave',
          },
        },
        {
          number: 'M1',
          type: 'metro',
          corridor: {
            az: 'Gənclik / N. Nərimanov m/st',
            tr: 'Gençlik / N. Nerimanov Metro',
            ru: 'м/ст Гянджлик / Н. Нариманов',
            en: 'Ganjlik / N. Narimanov Metro',
          },
        },
      ],
      [
        {
          number: '2',
          type: 'bus',
          corridor: {
            az: '28 May m/st → Xətai / Ağ Şəhər',
            tr: '28 Mayıs Metro → Hatai / Ak Şehir',
            ru: 'м/ст 28 Мая → Хатаи / Белый город',
            en: '28 May Metro → Khatai / White City',
          },
        },
        {
          number: '14',
          type: 'bus',
          corridor: {
            az: 'Gənclik m/st → H. Əliyev pr.',
            tr: 'Gençlik Metro → H. Aliyev Cd.',
            ru: 'м/ст Гянджлик → пр. Г. Алиева',
            en: 'Ganjlik Metro → H. Aliyev Ave',
          },
        },
        {
          number: 'M2',
          type: 'metro',
          corridor: {
            az: 'Nizami / Elmlər Akademiyası m/st',
            tr: 'Nizami / Elmler Akademisi Metro',
            ru: 'м/ст Низами / Эльмляр Академиясы',
            en: 'Nizami / Elmlar Academy Metro',
          },
        },
      ],
      [
        {
          number: '13',
          type: 'bus',
          corridor: {
            az: 'Nizami m/st → Yasamal / İnşaatçılar',
            tr: 'Nizami Metro → Yasamal / İnşaatçılar',
            ru: 'м/ст Низами → Ясамал / Иншаатчылар',
            en: 'Nizami Metro → Yasamal / Inshaatchilar',
          },
        },
        {
          number: '205',
          type: 'bus',
          corridor: {
            az: 'Koroğlu m/st → Babək pr.',
            tr: 'Köroğlu Metro → Babek Cd.',
            ru: 'м/ст Короглу → пр. Бабека',
            en: 'Koroglu Metro → Babek Ave',
          },
        },
        {
          number: 'M1',
          type: 'metro',
          corridor: {
            az: '28 May / Xətai m/st',
            tr: '28 Mayıs / Hatai Metro',
            ru: 'м/ст 28 Мая / Хатаи',
            en: '28 May / Khatai Metro',
          },
        },
      ],
    ],
  },
  // Ready slot for future international expansion without touching UI/domain code
  TR: {
    code: 'TR',
    name: { az: 'Türkiyə', tr: 'Türkiye', ru: 'Турция', en: 'Turkey' },
    currency: 'TRY',
    currencySymbol: '₺',
    defaultLanguage: 'tr',
    supportedLanguages: ['az', 'tr', 'ru', 'en'],
    phonePrefix: '+90',
    phonePlaceholder: '532 555 12 34',
    timezone: 'Europe/Istanbul',
    distanceUnit: 'km',
    taxIdLabel: 'VKN',
    defaultCenter: { lat: 41.0082, lng: 28.9784 },
    active: false,
    supportedPayments: ['cash', 'card', 'gpay'],
    commissionRatePercent: 12,
    transitSets: [],
  },
};

export type SubscriptionTierId = 'standart' | 'pro' | 'ultra';

export interface SubscriptionTierConfig {
  id: SubscriptionTierId;
  title: string;
  priceAzn: number;
  radiusKm: number;
  isFullCity: boolean;
  maxOwnedPortals: number;
  maxProfessions: number;
  maxPortfolioImages: number;
  priorityBoost: boolean;
  features: string[];
}

export const SUBSCRIPTION_TIERS: Record<SubscriptionTierId, SubscriptionTierConfig> = {
  standart: {
    id: 'standart',
    title: 'Standart',
    priceAzn: 0,
    radiusKm: 3,
    isFullCity: false,
    maxOwnedPortals: 1,
    maxProfessions: 2,
    maxPortfolioImages: 6,
    priorityBoost: false,
    features: [
      'Yalnız 1 aktiv bölmə (İşsahibi, Usta və ya Çatdırılma)',
      '3 km axtarış və xəritə radiusu',
      'Maksimum 2 peşə seçimi',
      '6 portfolio şəkli',
    ],
  },
  pro: {
    id: 'pro',
    title: 'PRO',
    priceAzn: 19,
    radiusKm: 15,
    isFullCity: false,
    maxOwnedPortals: 2,
    maxProfessions: 5,
    maxPortfolioImages: 16,
    priorityBoost: true,
    features: [
      '2 aktiv bölməyə sahib olmaq və aralarında keçid',
      '15 km genişləndirilmiş xəritə radiusu',
      'Maksimum 5 peşə seçimi',
      '16 portfolio şəkli və öncəlikli görünüş',
    ],
  },
  ultra: {
    id: 'ultra',
    title: 'ULTRA',
    priceAzn: 39,
    radiusKm: 600, // Bütün Azərbaycan ərazisi
    isFullCity: true,
    maxOwnedPortals: 5,
    maxProfessions: 18,
    maxPortfolioImages: 30,
    priorityBoost: true,
    features: [
      'Bütün bölmələri (İşsahibi, Usta, Çatdırılma, Market, Şirkət B2B) aktivləşdirmə',
      'Bütün Azərbaycan (600 km) limitsiz xəritə radiusu',
      'Maksimum 18 peşə və 30 portfolio şəkli',
      'VIP axtarış və elanlarda maksimum prioritet',
    ],
  },
};

export interface RoleSubscriptionTierConfig {
  id: SubscriptionTierId;
  title: string;
  priceAzn: number;
  dailyOrderLimit: number | null; // null = limitsiz
  features: string[];
}

export const MARKET_SUBSCRIPTION_TIERS: Record<SubscriptionTierId, RoleSubscriptionTierConfig> = {
  standart: {
    id: 'standart',
    title: 'Market Standart',
    priceAzn: 0,
    dailyOrderLimit: 5,
    features: [
      'Gün ərzində maksimum 5 sifariş qəbulu və mal satışı',
      'Standart məhsul kataloqu və qiymət vitrini',
      '1 kuryer çağırışı dəstəyi',
    ],
  },
  pro: {
    id: 'pro',
    title: 'Market PRO',
    priceAzn: 29,
    dailyOrderLimit: 25,
    features: [
      'Gün ərzində 25-ə qədər sifariş qəbulu və mal satışı',
      'Endirim aksiyaları və xəritədə önə çıxma',
      'Öz kuryer heyəti və çoxsaylı kuryer çağırışı',
    ],
  },
  ultra: {
    id: 'ultra',
    title: 'Market ULTRA',
    priceAzn: 59,
    dailyOrderLimit: null,
    features: [
      'Gün ərzində limitsiz sifariş qəbulu və mal satışı',
      'Xəritədə VIP market nişanı və maksimum görünüş',
      'Prioritetli kuryer yönləndirməsi və analitika',
    ],
  },
};

export const COURIER_SUBSCRIPTION_TIERS: Record<SubscriptionTierId, RoleSubscriptionTierConfig> = {
  standart: {
    id: 'standart',
    title: 'Kuryer Standart',
    priceAzn: 0,
    dailyOrderLimit: 4,
    features: [
      'Gün ərzində maksimum 4 sifariş/çağırış qəbulu',
      'Avtomatik nəqliyyat yolu və Waze keçidi',
      'Standart çatdırılma komissiyası',
    ],
  },
  pro: {
    id: 'pro',
    title: 'Kuryer PRO',
    priceAzn: 15,
    dailyOrderLimit: 15,
    features: [
      'Gün ərzində 15-ə qədər sifariş/çağırış qəbulu',
      'Market çağırışlarında öncəlikli bildiriş',
      'Genişləndirilmiş şəhərdaxili marşrut dəstəyi',
    ],
  },
  ultra: {
    id: 'ultra',
    title: 'Kuryer ULTRA',
    priceAzn: 35,
    dailyOrderLimit: null,
    features: [
      'Gün ərzində limitsiz sifariş və çağırış qəbulu',
      'VIP kuryer statusu və sıfır gözləmə prioriteti',
      'Bütün market sifarişlərinə birbaşa çıxış',
    ],
  },
};

export const RATING_WEIGHTS = {
  reviewsAndStars: 35,
  completionRate: 20,
  onTimeArrival: 15,
  responseSpeed: 10,
  complaintsPenalty: 10,
  documentVerification: 10,
} as const;

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  employerModule: true,
  workerModule: true,
  marketModule: true,
  paymentsModule: true,
  companyB2BModule: true,
  escrowPinProtection: true,
  maskedContactProxy: true,
  workLifeProHooks: true,
  bigEyeControlPlaneHooks: true,
  aiSupervisionHooks: true,
  offlineSyncQueue: true,
  realtimeJobChat: true,
};

export function getActiveCountry(code = 'AZ'): CountryConfig {
  return COUNTRIES[code] || COUNTRIES.AZ;
}

export function formatCurrency(amount: number, countryCode = 'AZ'): string {
  const country = getActiveCountry(countryCode);
  return `${amount} ${country.currencySymbol}`;
}
