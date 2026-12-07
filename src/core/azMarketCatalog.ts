import type { LanguageCode, PaymentMethodId } from './countryConfig.ts';

export type ProfessionId =
  | 'electrician'
  | 'plumber'
  | 'internet'
  | 'hvac'
  | 'handyman'
  | 'cleaning'
  | 'construction'
  | 'auto_service'
  | 'logistics_moving'
  | 'it_digital'
  | 'accounting_legal'
  | 'appliance_repair'
  | 'security_cctv'
  | 'horeca_catering'
  | 'education_tutor'
  | 'beauty_wellness'
  | 'gardening_agro'
  | 'event_media';

export type ProfessionSectorId = 'home_tech' | 'construction_auto' | 'business_it' | 'services_lifestyle';

export interface AzProfessionDefinition {
  id: ProfessionId;
  sector: ProfessionSectorId;
  titleKey: string;
  descKey: string;
  minSuggestedPriceAzn: number;
  supportsMaterials: boolean;
  tone: string;
}

export const AZ_PROFESSIONS_CATALOG: AzProfessionDefinition[] = [
  // Original 6 core trades (100% preserved)
  {
    id: 'electrician',
    sector: 'home_tech',
    titleKey: 'prof.electrician',
    descKey: 'prof.electrician.desc',
    minSuggestedPriceAzn: 25,
    supportsMaterials: true,
    tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
  {
    id: 'plumber',
    sector: 'home_tech',
    titleKey: 'prof.plumber',
    descKey: 'prof.plumber.desc',
    minSuggestedPriceAzn: 25,
    supportsMaterials: true,
    tone: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  },
  {
    id: 'internet',
    sector: 'home_tech',
    titleKey: 'prof.internet',
    descKey: 'prof.internet.desc',
    minSuggestedPriceAzn: 20,
    supportsMaterials: true,
    tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
  },
  {
    id: 'hvac',
    sector: 'home_tech',
    titleKey: 'prof.hvac',
    descKey: 'prof.hvac.desc',
    minSuggestedPriceAzn: 35,
    supportsMaterials: true,
    tone: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
  },
  {
    id: 'handyman',
    sector: 'home_tech',
    titleKey: 'prof.handyman',
    descKey: 'prof.handyman.desc',
    minSuggestedPriceAzn: 20,
    supportsMaterials: true,
    tone: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800',
  },
  {
    id: 'cleaning',
    sector: 'services_lifestyle',
    titleKey: 'prof.cleaning',
    descKey: 'prof.cleaning.desc',
    minSuggestedPriceAzn: 30,
    supportsMaterials: true,
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  // 12 new Azerbaijan market expansion professions
  {
    id: 'construction',
    sector: 'construction_auto',
    titleKey: 'prof.construction',
    descKey: 'prof.construction.desc',
    minSuggestedPriceAzn: 50,
    supportsMaterials: true,
    tone: 'bg-stone-100 text-stone-700 border-stone-300 dark:bg-stone-900/60 dark:text-stone-300 dark:border-stone-700',
  },
  {
    id: 'auto_service',
    sector: 'construction_auto',
    titleKey: 'prof.auto_service',
    descKey: 'prof.auto_service.desc',
    minSuggestedPriceAzn: 30,
    supportsMaterials: true,
    tone: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
  },
  {
    id: 'logistics_moving',
    sector: 'construction_auto',
    titleKey: 'prof.logistics_moving',
    descKey: 'prof.logistics_moving.desc',
    minSuggestedPriceAzn: 40,
    supportsMaterials: false,
    tone: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
  },
  {
    id: 'it_digital',
    sector: 'business_it',
    titleKey: 'prof.it_digital',
    descKey: 'prof.it_digital.desc',
    minSuggestedPriceAzn: 45,
    supportsMaterials: true,
    tone: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
  },
  {
    id: 'accounting_legal',
    sector: 'business_it',
    titleKey: 'prof.accounting_legal',
    descKey: 'prof.accounting_legal.desc',
    minSuggestedPriceAzn: 50,
    supportsMaterials: false,
    tone: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700',
  },
  {
    id: 'appliance_repair',
    sector: 'home_tech',
    titleKey: 'prof.appliance_repair',
    descKey: 'prof.appliance_repair.desc',
    minSuggestedPriceAzn: 25,
    supportsMaterials: true,
    tone: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800',
  },
  {
    id: 'security_cctv',
    sector: 'construction_auto',
    titleKey: 'prof.security_cctv',
    descKey: 'prof.security_cctv.desc',
    minSuggestedPriceAzn: 45,
    supportsMaterials: true,
    tone: 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700',
  },
  {
    id: 'horeca_catering',
    sector: 'services_lifestyle',
    titleKey: 'prof.horeca_catering',
    descKey: 'prof.horeca_catering.desc',
    minSuggestedPriceAzn: 35,
    supportsMaterials: false,
    tone: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  },
  {
    id: 'education_tutor',
    sector: 'business_it',
    titleKey: 'prof.education_tutor',
    descKey: 'prof.education_tutor.desc',
    minSuggestedPriceAzn: 20,
    supportsMaterials: false,
    tone: 'bg-lime-50 text-lime-700 border-lime-200 dark:bg-lime-950/50 dark:text-lime-300 dark:border-lime-800',
  },
  {
    id: 'beauty_wellness',
    sector: 'services_lifestyle',
    titleKey: 'prof.beauty_wellness',
    descKey: 'prof.beauty_wellness.desc',
    minSuggestedPriceAzn: 25,
    supportsMaterials: false,
    tone: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/50 dark:text-fuchsia-300 dark:border-fuchsia-800',
  },
  {
    id: 'gardening_agro',
    sector: 'services_lifestyle',
    titleKey: 'prof.gardening_agro',
    descKey: 'prof.gardening_agro.desc',
    minSuggestedPriceAzn: 30,
    supportsMaterials: true,
    tone: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800',
  },
  {
    id: 'event_media',
    sector: 'business_it',
    titleKey: 'prof.event_media',
    descKey: 'prof.event_media.desc',
    minSuggestedPriceAzn: 40,
    supportsMaterials: false,
    tone: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800',
  },
];

export interface AzCompanyCategory {
  id: string;
  label: Record<LanguageCode, string>;
  typicalTaxRegime: 'vat_18' | 'simplified_2' | 'horeca_cashless_6';
}

export const AZ_COMPANY_CATEGORIES: AzCompanyCategory[] = [
  {
    id: 'construction_engineering',
    label: {
      az: 'Tikinti, Təmir və Mühəndislik',
      tr: 'İnşaat, Tadilat ve Mühendislik',
      ru: 'Строительство, ремонт и инженерия',
      en: 'Construction & Engineering',
    },
    typicalTaxRegime: 'vat_18',
  },
  {
    id: 'ict_software',
    label: {
      az: 'İT, Proqram Təminatı və Telekom',
      tr: 'BT, Yazılım ve Telekom',
      ru: 'ИТ, ПО и телекоммуникации',
      en: 'ICT, Software & Telecom',
    },
    typicalTaxRegime: 'simplified_2',
  },
  {
    id: 'logistics_freight',
    label: {
      az: 'Logistika, Karqo və Orta Dəhliz Yükdaşıma',
      tr: 'Lojistik, Kargo ve Nakliye',
      ru: 'Логистика, карго и грузоперевозки',
      en: 'Logistics & Freight Corridor',
    },
    typicalTaxRegime: 'vat_18',
  },
  {
    id: 'retail_wholesale',
    label: {
      az: 'Pərakəndə və Topdansatış Ticarət',
      tr: 'Perakende ve Toptan Ticaret',
      ru: 'Розничная и оптовая торговля',
      en: 'Retail & Wholesale Trade',
    },
    typicalTaxRegime: 'vat_18',
  },
  {
    id: 'horeca_tourism',
    label: {
      az: 'İctimai İaşə (HoReCa) və Turizm',
      tr: 'HoReCa ve Turizm',
      ru: 'Общепит (HoReCa) и туризм',
      en: 'HoReCa & Tourism',
    },
    typicalTaxRegime: 'horeca_cashless_6',
  },
  {
    id: 'manufacturing_industry',
    label: {
      az: 'Sənaye, İstehsalat və Emal',
      tr: 'Sanayi ve Üretim',
      ru: 'Промышленность и производство',
      en: 'Industry & Manufacturing',
    },
    typicalTaxRegime: 'vat_18',
  },
  {
    id: 'finance_consulting',
    label: {
      az: 'Maliyyə, Mühasibatlıq və Konsaltinq',
      tr: 'Finans, Muhasebe ve Danışmanlık',
      ru: 'Финансы, бухгалтерия и консалтинг',
      en: 'Finance, Accounting & Consulting',
    },
    typicalTaxRegime: 'simplified_2',
  },
  {
    id: 'healthcare_clinic',
    label: {
      az: 'Səhiyyə, Klinika və Laboratoriya',
      tr: 'Sağlık, Klinik ve Laboratuvar',
      ru: 'Здравоохранение и клиники',
      en: 'Healthcare & Clinics',
    },
    typicalTaxRegime: 'vat_18',
  },
  {
    id: 'education_edtech',
    label: {
      az: 'Təhsil, Kurs və EdTech',
      tr: 'Eğitim, Kurs ve EdTech',
      ru: 'Образование, курсы и EdTech',
      en: 'Education & EdTech',
    },
    typicalTaxRegime: 'simplified_2',
  },
  {
    id: 'agriculture_agro',
    label: {
      az: 'Aqrar, Yaşıl Enerji və Bağçılıq',
      tr: 'Tarım, Yeşil Enerji ve Peyzaj',
      ru: 'Агро, зеленая энергия и садоводство',
      en: 'Agriculture & Green Energy',
    },
    typicalTaxRegime: 'simplified_2',
  },
  {
    id: 'media_events',
    label: {
      az: 'Media, Reklam və Tədbir Təşkilatı',
      tr: 'Medya, Reklam ve Etkinlik',
      ru: 'Медиа, реклама и мероприятия',
      en: 'Media, Advertising & Events',
    },
    typicalTaxRegime: 'simplified_2',
  },
  {
    id: 'security_facility',
    label: {
      az: 'Mühafizə, Təhlükəsizlik və Facility',
      tr: 'Güvenlik ve Tesis Yönetimi',
      ru: 'Охрана, безопасность и сервис зданий',
      en: 'Security & Facility Management',
    },
    typicalTaxRegime: 'vat_18',
  },
];

export interface AzPaymentRailMeta {
  id: PaymentMethodId;
  provider: string;
  settlementMode: 'instant_a2a' | 'wallet_qr' | 'card_escrow' | 'bank_api' | 'terminal' | 'cash';
  badge: string;
  supportsEscrow: boolean;
  subtitle: Record<LanguageCode, string>;
}

export const AZ_PAYMENT_RAILS: AzPaymentRailMeta[] = [
  {
    id: 'birbank',
    provider: 'Kapital Bank / Birbank',
    settlementMode: 'bank_api',
    badge: 'Birbank',
    supportsEscrow: true,
    subtitle: {
      az: 'Kapital Bank Open API, Bir Pay və Taksit/Escrow ödənişi',
      tr: 'Kapital Bank Open API, Bir Pay ve Taksit/Escrow ödeme',
      ru: 'Kapital Bank Open API, Bir Pay и Escrow-оплата',
      en: 'Kapital Bank Open API, Bir Pay & Escrow checkout',
    },
  },
  {
    id: 'abb',
    provider: 'ABB (Azərbaycan Beynəlxalq Bankı)',
    settlementMode: 'bank_api',
    badge: 'ABB',
    supportsEscrow: true,
    subtitle: {
      az: 'ABB Mobile & ABB Business API korporativ və fərdi köçürmə',
      tr: 'ABB Mobile ve ABB Business API kurumsal ve bireysel transfer',
      ru: 'ABB Mobile и ABB Business API переводы',
      en: 'ABB Mobile & ABB Business API settlement',
    },
  },
  {
    id: 'pashabank',
    provider: 'PASHA Bank',
    settlementMode: 'bank_api',
    badge: 'PASHA',
    supportsEscrow: true,
    subtitle: {
      az: 'PASHA Bank korporativ B2B qaimə və Escrow hesablaşması',
      tr: 'PASHA Bank kurumsal B2B fatura ve Escrow ödemesi',
      ru: 'PASHA Bank корпоративные счета и Escrow-расчеты',
      en: 'PASHA Bank corporate B2B invoicing & Escrow',
    },
  },
  {
    id: 'm10',
    provider: 'PashaPay m10',
    settlementMode: 'wallet_qr',
    badge: 'm10 QR',
    supportsEscrow: true,
    subtitle: {
      az: 'PashaPay m10 cüzdan və dinamik QR ilə ani ödəniş',
      tr: 'PashaPay m10 cüzdan ve dinamik QR ile anında ödeme',
      ru: 'Кошелек PashaPay m10 и мгновенная оплата по QR',
      en: 'PashaPay m10 wallet & dynamic QR instant pay',
    },
  },
  {
    id: 'million',
    provider: 'MilliÖN Terminal Şəbəkəsi',
    settlementMode: 'terminal',
    badge: 'MilliÖN',
    supportsEscrow: true,
    subtitle: {
      az: '8 rəqəmli WorkLife ID ilə MilliÖN terminallarından balans artımı',
      tr: '8 haneli WorkLife ID ile MilliÖN terminallerinden bakiye yükleme',
      ru: 'Пополнение баланса в терминалах MilliÖN по 8-значному ID',
      en: 'Balance top-up via MilliÖN kiosks with 8-digit WorkLife ID',
    },
  },
  {
    id: 'anipay',
    provider: 'AMB AniPay (AZQR / AÖS)',
    settlementMode: 'instant_a2a',
    badge: 'AZQR',
    supportsEscrow: true,
    subtitle: {
      az: 'Mərkəzi Bank AniPay 24/7 bankdan-banka ani AZQR ödənişi',
      tr: 'Merkez Bankası AniPay 7/24 bankadan bankaya anında AZQR ödemesi',
      ru: 'ЦБА AniPay 24/7 мгновенный перевод A2A и AZQR',
      en: 'Central Bank AniPay 24/7 instant A2A & AZQR rail',
    },
  },
  {
    id: 'card',
    provider: 'Visa / Mastercard Acquiring',
    settlementMode: 'card_escrow',
    badge: 'Escrow',
    supportsEscrow: true,
    subtitle: {
      az: '3D Secure bank kartı • Təhvil PIN təsdiqi ilə Escrow buraxılışı',
      tr: '3D Secure banka kartı • Teslim PIN onayı ile Escrow çözümü',
      ru: '3D Secure банковская карта • Escrow с подтверждением PIN',
      en: '3D Secure card • PIN-gated Escrow release',
    },
  },
  {
    id: 'gpay',
    provider: 'Google Pay (Android)',
    settlementMode: 'wallet_qr',
    badge: 'Android',
    supportsEscrow: true,
    subtitle: {
      az: 'Android cihazlarda 1 toxunuşla təhlükəsiz ödəniş',
      tr: 'Android cihazlarda tek dokunuşla güvenli ödeme',
      ru: 'Быстрая бесконтактная оплата на Android в 1 касание',
      en: 'One-tap Android digital checkout',
    },
  },
  {
    id: 'cash',
    provider: 'Nağd Hesablaşma',
    settlementMode: 'cash',
    badge: '10%',
    supportsEscrow: false,
    subtitle: {
      az: 'İcra sonrası nağd ödəniş • Platforma siyasət komissiyası',
      tr: 'İş sonrası nakit ödeme • Platform politika komisyonu',
      ru: 'Наличными после работы • комиссия согласно политике',
      en: 'Cash on completion • dynamic policy commission',
    },
  },
];

export type AzESignProvider = 'sima' | 'asan_imza';

export const AZ_ESIGN_METHODS: Array<{
  id: AzESignProvider;
  title: string;
  provider: string;
  desc: Record<LanguageCode, string>;
}> = [
  {
    id: 'sima',
    title: 'SİMA İmza',
    provider: 'AzInTelecom',
    desc: {
      az: 'Bulud və biometrik (üz tanıma) gücləndirilmiş elektron imza',
      tr: 'Bulut ve biyometrik (yüz tanıma) güçlendirilmiş e-imza',
      ru: 'Облачная биометрическая усиленная электронная подпись',
      en: 'Cloud & biometric reinforced digital signature',
    },
  },
  {
    id: 'asan_imza',
    title: 'ASAN İmza',
    provider: 'Mobil Operator SIM/eSIM',
    desc: {
      az: 'Azercell / Bakcell / Nar SIM əsaslı gücləndirilmiş mobil imza',
      tr: 'Azercell / Bakcell / Nar SIM tabanlı güçlendirilmiş mobil imza',
      ru: 'Усиленная мобильная подпись на базе SIM/eSIM',
      en: 'Mobile SIM/eSIM reinforced qualified signature',
    },
  },
];
