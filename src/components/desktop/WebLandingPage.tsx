import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Download,
  Globe,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Moon,
  Navigation,
  Phone,
  QrCode,
  Route,
  Search,
  ShieldCheck,
  Smartphone,
  Store,
  Sun,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import { WorkLifeLogo69 } from '../ui/WorkLifeLogo69.tsx';
import heroBakuBg from '../../assets/desktop/hero-baku.jpg';
import portalEmployerBg from '../../assets/desktop/portal-employer.jpg';
import portalWorkerBg from '../../assets/desktop/portal-worker.jpg';
import portalMarketBg from '../../assets/desktop/portal-market.jpg';
import portalDeliveryBg from '../../assets/desktop/portal-delivery.jpg';
import portalCompanyBg from '../../assets/desktop/portal-company.jpg';
import {
  AZERBAIJAN_REGIONS,
  type AzerbaijanRegion,
  type LanguageCode,
  type PortalId,
} from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { useTheme } from '../../core/theme.tsx';

export type ActivePortalId = Exclude<PortalId, 'company'>;

interface WebLandingPageProps {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onDemoSignIn: (portal: ActivePortalId) => Promise<void> | void;
  onOpenSimulator?: () => void;
}

type RegionFilter = 'all' | 'baku_absheron' | 'karabakh' | 'nakhchivan' | 'regions';

const BAKU_ABSHERON_IDS = new Set(['baku', 'sumqayit', 'xirdalan']);
const KARABAKH_IDS = new Set([
  'shusha',
  'khankandi',
  'aghdam',
  'fuzuli',
  'zangilan',
  'lachin',
  'kalbajar',
]);
const NAKHCHIVAN_IDS = new Set(['nakhchivan']);

function getRegionName(region: AzerbaijanRegion, locale: LanguageCode): string {
  if (locale === 'tr') return region.nameTr;
  if (locale === 'ru') return region.nameRu;
  if (locale === 'en') return region.nameEn;
  return region.nameAz;
}

function getRegionGroup(id: string): Exclude<RegionFilter, 'all'> {
  if (BAKU_ABSHERON_IDS.has(id)) return 'baku_absheron';
  if (KARABAKH_IDS.has(id)) return 'karabakh';
  if (NAKHCHIVAN_IDS.has(id)) return 'nakhchivan';
  return 'regions';
}

const COPY: Record<
  LanguageCode,
  {
    navAbout: string;
    navPortals: string;
    navServices: string;
    navRegions: string;
    navApk: string;
    navContact: string;
    loginBtn: string;
    registerBtn: string;
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    demoHeading: string;
    demoEmployer: string;
    demoWorker: string;
    demoMarket: string;
    demoDelivery: string;
    aboutBadge: string;
    aboutTitle: string;
    aboutSubtitle: string;
    aboutIntroTitle: string;
    aboutIntroBody: string;
    aboutHighlights: Array<{ title: string; desc: string }>;
    howTitle: string;
    howStepActiveLabel: string;
    howTryDemoPrefix: string;
    flowTitle: string;
    flowSubtitle: string;
    flowSteps: Array<{ title: string; desc: string; detail: string; role: ActivePortalId }>;
    metrics: Array<{ value: string; label: string }>;
    portalsTitle: string;
    portalsSubtitle: string;
    comingSoon: string;
    transparencyTitle: string;
    transparencyDesc: string;
    servicesTitle: string;
    servicesSubtitle: string;
    services: Array<{ title: string; desc: string }>;
    regionsTitle: string;
    regionsSubtitle: string;
    regionsSearchPlaceholder: string;
    regionsCountSuffix: string;
    regionFilters: Record<RegionFilter, string>;
    regionsEmpty: string;
    apkBadge: string;
    apkTitle: string;
    apkSubtitle: string;
    apkFeatures: string[];
    apkOpenWeb: string;
    apkSimBtn: string;
    contactTitle: string;
    contactSubtitle: string;
    contactEmailLabel: string;
    contactPhoneLabel: string;
    footerNote: string;
    portalCards: Record<PortalId, { title: string; desc: string; points: string[] }>;
  }
> = {
  az: {
    navAbout: 'Haqqında',
    navPortals: 'Portallar',
    navServices: 'Xidmətlər',
    navRegions: '40 Şəhər',
    navApk: 'Android APK',
    navContact: 'Əlaqə',
    loginBtn: 'Daxil Ol',
    registerBtn: 'Qeydiyyat',
    heroBadge: 'WorkLife v49 · Rəsmi Kompüter və Mobil Platforma',
    heroTitle: 'Azərbaycanın Vahid Xidmət, Usta, Market və Kuryer Ekosistemi',
    heroSubtitle:
      'İşsahibi, usta, tikinti marketi və kuryerləri tək canlı xəritə, real avtomobil marşrutu (OSRM), PIN/QR təhvil və real-vaxt sinxronizasiya ilə birləşdirən etibarlı platforma.',
    ctaPrimary: 'Tətbiqə Daxil Ol',
    ctaSecondary: 'Pulsuz Qeydiyyat',
    demoHeading: 'Bir kliklə sürətli Demo Giriş:',
    demoEmployer: 'İşsahibi Demo',
    demoWorker: 'Usta Demo',
    demoMarket: 'Market Demo',
    demoDelivery: 'Kuryer Demo',
    aboutBadge: 'Proqram Haqqında',
    aboutTitle: 'WorkLife Nədir və Necə İşləyir?',
    aboutSubtitle:
      'İlk dəfə daxil olan istifadəçilər üçün platformanın məqsədi və addım-addım iş prinsipi.',
    aboutIntroTitle: 'Bir işi başlamaqdan təhvilə qədər tək mərkəz',
    aboutIntroBody:
      'WorkLife təmir, tikinti və texniki xidmət prosesində dörd tərəfi — İşsahibi, Usta, Tikinti Marketi və Kuryeri — eyni canlı xəritə üzərində birləşdirir. Telefon axtarmağa və ya ünvan izah etməyə ehtiyac yoxdur: bütün sifarişlər, mesajlar, marşrutlar və təhvil kodları bir-biri ilə real vaxtda sinxron işləyir.',
    aboutHighlights: [
      {
        title: 'Sadə və Pulsuz Başlanğıc',
        desc: 'Qeydiyyatda VÖEN və ya FIN kod tələb olunmur. İstənilən rolu əvvəlcə Demo ilə pulsuz sınaya bilərsiniz.',
      },
      {
        title: 'Telefon və Kompüter Sinxronu',
        desc: 'Android APK və veb platforma eyni baza üzərində işləyir — bir cihazda edilən dəyişiklik dərhal digərində görünür.',
      },
      {
        title: 'PIN/QR Təhlükəsizlik və Şəffaflıq',
        desc: 'Nömrələr maska formatında (+994 XX XXX XX XX) qorunur; ödəniş, çek və Şirkətlər (B2B) gələcəkdə aktivləşəcək.',
      },
    ],
    howTitle: 'Addım-Addım İş Prinsipi (4 Mərhələ)',
    howStepActiveLabel: 'Aktiv addım',
    howTryDemoPrefix: 'Sınaq üçün aç:',
    flowTitle: 'Canlı Ekosistem Axını',
    flowSubtitle: 'Telefon (APK) və Kompüter (Veb) 100% real-vaxt sinxron',
    flowSteps: [
      {
        title: '1. İşsahibi',
        desc: 'Elan yaradır, xəritədə dəqiq yeri seçir, ustanı təsdiqləyir',
        detail: 'İşsahibi görüləcək işi qısa təsvir edib xəritədə ünvanı işarələyir. Müraciət edən ustalar arasından uyğun olanı təsdiqləyir, onun gəlişini canlı izləyir və iş bitdikdə PIN kodla təhvil alaraq rəy yazır.',
        role: 'employer',
      },
      {
        title: '2. Usta',
        desc: 'Real yol məsafəsini görür, marketlə özəl çatda mal sifariş edir',
        detail: 'Usta ətrafdakı elanları real avtomobil yolu məsafəsi ilə görür, işi qəbul edir. Lazım olan tikinti materiallarını yaxın marketlə özəl çatda siyahı halında sifariş edir və "Özüm götürəcəm" və ya "Kuryerlə göndər" seçir.',
        role: 'worker',
      },
      {
        title: '3. Market',
        desc: '4 mərhələli vahid paneldə sifarişi hazırlayıb QR ilə təhvil verir',
        detail: 'Market hər sifarişi öz izolyasiyalı qutusunda (linkedOrderId) qəbul edir, malları hazırlayır və kuryerə və ya ustaya QR təhvil sistemi ilə verir. Bütün tamamlanan sifarişlər arxivdə saxlanılır.',
        role: 'market',
      },
      {
        title: '4. Kuryer',
        desc: '5 nəqliyyat tipi, daimi QR kod və aktiv sifariş kilidi ilə çatdırır',
        detail: 'Kuryer öz nəqliyyat növünü seçir (Moto, Sedan, Miniven, Pikap, Yük maşını). Aktiv sifariş kilidi sayəsində təhvil bitənədək diqqət yalnız cari çatdırılmaya yönəlir, marketdən QR ilə alıb obyektə çatdırır.',
        role: 'delivery',
      },
    ],
    metrics: [
      { value: '40', label: 'Şəhər və rayon əhatəsi' },
      { value: '4 + 1', label: 'Aktiv və gələcək portal' },
      { value: '4 Dil', label: 'AZ · TR · RU · EN' },
      { value: '20 RBAC', label: '8 əməliyyat rolu icazəsi' },
    ],
    portalsTitle: '4 Aktiv Portal + 1 Gələcək B2B Bölmə',
    portalsSubtitle:
      'Hər bir iştirakçı üçün xüsusi iş sahəsi, canlı xəritə və izolyasiyalı sifariş axını.',
    comingSoon: 'Gələcəkdə mümkün olacaq',
    transparencyTitle: 'Şəffaflıq və Cari Status',
    transparencyDesc:
      'Ödəniş üsulları, qaimə/çeklər, abunəliklər və Şirkətlər (B2B) bölməsi hazırda kilidlidir — "Gələcəkdə mümkün olacaq". Qeydiyyatda VÖEN və FIN kod tələb olunmur.',
    servicesTitle: 'Canlı Xəritə və İdarəetmə İnfrastrukturu',
    servicesSubtitle:
      'Kompüterdə Split-View xəritə və əməliyyat paneli ilə bütün prosesi yan-yana idarə edin.',
    services: [
      {
        title: 'OSRM Real Avtomobil Marşrutu',
        desc: 'Həqiqi yol məsafəsi, çatma vaxtı (ETA) və oflayn Bakı/Azərbaycan vektor xəritəsi.',
      },
      {
        title: 'CRDT Real-Vaxt Sinxronizasiya',
        desc: 'Android APK və kompüter veb versiyası eyni canlı baza və API üzərindən dərhal yenilənir.',
      },
      {
        title: '360° İdarəetmə və Audit Jurnalı',
        desc: 'Admin, Super Admin və 8 ixtisaslaşmış əməliyyat rolu üçün 20 RBAC icazəsi və tam nəzarət.',
      },
      {
        title: 'Təhlükəsiz Əlaqə və PIN / QR',
        desc: 'Telefon nömrələri maska formatında (+994 XX XXX XX XX) qorunur; iş və mal təhvili PIN/QR ilə edilir.',
      },
    ],
    regionsTitle: 'Azərbaycanın 40 Şəhər və Rayonu',
    regionsSubtitle:
      'Bakı, Naxçıvan MR, regionlar və Qarabağ / Şərqi Zəngəzur daxil olmaqla vahid xəritə əhatəsi.',
    regionsSearchPlaceholder: 'Şəhər və ya rayon axtar...',
    regionsCountSuffix: 'şəhər və rayon',
    regionFilters: {
      all: 'Hamısı',
      baku_absheron: 'Bakı & Abşeron',
      karabakh: 'Qarabağ & Ş. Zəngəzur',
      nakhchivan: 'Naxçıvan MR',
      regions: 'Regionlar',
    },
    regionsEmpty: 'Axtarışa uyğun şəhər və ya rayon tapılmadı.',
    apkBadge: 'Mobil Tətbiq · Android',
    apkTitle: 'WorkLife Android APK (v49) ilə Hər Yerdə Bağlı Qalın',
    apkSubtitle:
      'Sahədə çalışan usta, market və kuryerlər üçün mobil APK, ofis və evdən idarəetmə üçün isə tam geniş ekranlı kompüter veb platforması.',
    apkFeatures: [
      'Telefon (APK) və Kompüter (Sayt) arasında 100% canlı sinxronizasiya',
      'Oflayn Bakı / Azərbaycan xəritəsi və GPS marşrut dəstəyi',
      'Biometrik giriş, sistem bildirişləri və QR skan dəstəyi',
    ],
    apkOpenWeb: 'Veb Platformaya Başla',
    apkSimBtn: '4-Cihaz Simulyator Rejimi',
    contactTitle: 'Rəsmi Əlaqə və Dəstək',
    contactSubtitle:
      'Tərəfdaşlıq, texniki dəstək və rəsmi müraciətlər üçün bizimlə əlaqə saxlayın.',
    contactEmailLabel: 'Rəsmi E-poçt',
    contactPhoneLabel: 'Nümunə Əlaqə Formatı',
    footerNote: 'WorkLife Platforması · Bütün hüquqlar qorunur · v3.0 / v49',
    portalCards: {
      employer: {
        title: 'İşsahibi Portalı',
        desc: 'Usta tapmaq, işi canlı izləmək və təhlükəsiz təhvil almaq üçün mərkəz.',
        points: [
          'Elan yaratma və xəritədə dəqiq ünvan seçimi',
          'Usta seçimi, təsdiqi və canlı yol izləmə',
          'PIN ilə iş təhvili, rəy və reytinq',
        ],
      },
      worker: {
        title: 'Usta Portalı',
        desc: 'Peşəkar xidmətləri göstərmək və materialları rahat sifariş etmək üçün.',
        points: [
          'Çoxseçimli bacarıqlar və iş təcrübəsi (il)',
          'Real avtomobil yolu ilə ev yiyəsi və market məsafəsi',
          'Qorunan "Özüm götürəcəm / Kuryerlə göndər" seçimi',
        ],
      },
      market: {
        title: 'Market Portalı',
        desc: 'Tikinti və təmir materialları mağazaları üçün izolyasiyalı sifariş idarəsi.',
        points: [
          'Çoxseçimli mal kateqoriyaları və şəkil/mətnli reklam',
          'Xəritədə daimi görünmə və linkedOrderId izolyasiyası',
          '4 mərhələli vahid panel, QR təhvil və arxiv',
        ],
      },
      delivery: {
        title: 'Kuryer Portalı',
        desc: 'Fərdi və yük daşıma kuryerləri üçün sürətli və nizamlı çatdırılma sistemi.',
        points: [
          '5 nəqliyyat tipi: Moto, Sedan, Miniven, Pikap, Yük maşını',
          'Daimi QR kod və marketlə təhlükəsiz təhvil',
          'Aktiv sifariş kilidi — təhvil bitənədək tam fokus',
        ],
      },
      company: {
        title: 'Şirkətlər / B2B & Karqo Donanma',
        desc: 'Korporativ obyektlər, tender, e-qaimə və korporativ işçi heyəti idarəçiliyi.',
        points: [
          'Tender, e-qaimə və korporativ heyət modulu',
          'Gələcəkdə aktiv ediləcək',
        ],
      },
    },
  },
  tr: {
    navAbout: 'Hakkında',
    navPortals: 'Portallar',
    navServices: 'Hizmetler',
    navRegions: '40 Şehir',
    navApk: 'Android APK',
    navContact: 'İletişim',
    loginBtn: 'Giriş Yap',
    registerBtn: 'Kayıt Ol',
    heroBadge: 'WorkLife v49 · Resmi Web ve Mobil Platform',
    heroTitle: 'Azerbaycan’ın Birleşik Hizmet, Usta, Market ve Kurye Ekosistemi',
    heroSubtitle:
      'İşveren, usta, yapı market ve kuryeleri tek canlı harita, gerçek sürüş rotası (OSRM), PIN/QR teslimat ve gerçek zamanlı senkronizasyonla birleştirir.',
    ctaPrimary: 'Platforma Giriş Yap',
    ctaSecondary: 'Ücretsiz Kayıt',
    demoHeading: 'Tek tıkla hızlı Demo Giriş:',
    demoEmployer: 'İşveren Demo',
    demoWorker: 'Usta Demo',
    demoMarket: 'Market Demo',
    demoDelivery: 'Kurye Demo',
    aboutBadge: 'Program Hakkında',
    aboutTitle: 'WorkLife Nedir ve Nasıl Çalışır?',
    aboutSubtitle:
      'İlk kez gelen kullanıcılar için platformun amacı ve adım adım çalışma mantığı.',
    aboutIntroTitle: 'İşin başlangıcından teslimine kadar tek merkez',
    aboutIntroBody:
      'WorkLife tadilat, inşaat ve teknik hizmet süreçlerinde dört tarafı — İşveren, Usta, Yapı Market ve Kurye — aynı canlı haritada buluşturur. Siparişler, mesajlar, rotalar ve teslimat kodları gerçek zamanlı senkronize çalışır.',
    aboutHighlights: [
      {
        title: 'Kolay ve Ücretsiz Başlangıç',
        desc: 'Kayıtta vergi no veya FIN zorunlu değildir. Her rolü önce Demo ile ücretsiz deneyebilirsiniz.',
      },
      {
        title: 'Telefon ve Bilgisayar Senkronu',
        desc: 'Android APK ve web sürümü aynı veritabanını paylaşır — bir cihazdaki işlem anında diğerinde görünür.',
      },
      {
        title: 'PIN/QR Güvenlik ve Şeffaflık',
        desc: 'Numaralar maskeli (+994 XX XXX XX XX) korunur; ödeme, fiş ve Şirketler (B2B) gelecekte açılacaktır.',
      },
    ],
    howTitle: 'Adım Adım Çalışma Prensibi (4 Aşama)',
    howStepActiveLabel: 'Aktif adım',
    howTryDemoPrefix: 'Denemek için aç:',
    flowTitle: 'Canlı Ekosistem Akışı',
    flowSubtitle: 'Telefon (APK) ve Bilgisayar (Web) %100 gerçek zamanlı senkron',
    flowSteps: [
      {
        title: '1. İşveren',
        desc: 'İlan oluşturur, haritada konum seçer, ustayı onaylar',
        detail: 'İşveren yapılacak işi tanımlayıp haritada adresi seçer. Başvuran ustalar arasından onay verir, gelişini canlı izler ve iş bitince PIN koduyla teslim alarak yorum bırakır.',
        role: 'employer',
      },
      {
        title: '2. Usta',
        desc: 'Gerçek yol mesafesini görür, marketten özel sohbette malzeme ister',
        detail: 'Usta yakındaki ilanları gerçek sürüş mesafesiyle görür. Gerekli malzemeleri özel sohbette marketten ister ve "Kendim alacağım" veya "Kuryeyle gönder" seçeneğini işaretler.',
        role: 'worker',
      },
      {
        title: '3. Market',
        desc: '4 aşamalı birleşik panelde siparişi hazırlayıp QR ile teslim eder',
        detail: 'Market her siparişi izole kartta (linkedOrderId) yönetir, hazırlar ve QR doğrulamayla teslim eder. Tamamlanan tüm siparişler arşivde saklanır.',
        role: 'market',
      },
      {
        title: '4. Kurye',
        desc: '5 araç tipi, kalıcı QR kod ve aktif sipariş kilidiyle teslimat yapar',
        detail: 'Kurye araç tipini seçer (Moto, Sedan, Miniven, Pikap, Kamyon). Aktif sipariş kilidi sayesinde teslimat bitene kadar tüm odak mevcut çağrıdadır.',
        role: 'delivery',
      },
    ],
    metrics: [
      { value: '40', label: 'Şehir ve ilçe kapsamı' },
      { value: '4 + 1', label: 'Aktif ve gelecek portal' },
      { value: '4 Dil', label: 'AZ · TR · RU · EN' },
      { value: '20 RBAC', label: '8 operasyon rolü izni' },
    ],
    portalsTitle: '4 Aktif Portal + 1 Gelecek B2B Bölümü',
    portalsSubtitle: 'Her katılımcı için özel çalışma alanı, canlı harita ve izole sipariş akışı.',
    comingSoon: 'Gelecekte mümkün olacak',
    transparencyTitle: 'Şeffaflık ve Güncel Durum',
    transparencyDesc:
      'Ödeme yöntemleri, fatura/fişler, abonelikler ve Şirketler (B2B) bölümü şu anda kilitlidir — "Gelecekte mümkün olacak". Kayıtta vergi no/FIN zorunlu değildir.',
    servicesTitle: 'Canlı Harita ve Yönetim Altyapısı',
    servicesSubtitle: 'Bilgisayarda Split-View harita ve operasyon paneliyle yan yana yönetin.',
    services: [
      { title: 'OSRM Gerçek Araç Rotası', desc: 'Gerçek yol mesafesi, varış süresi (ETA) ve çevrimdışı vektör harita.' },
      { title: 'CRDT Gerçek Zamanlı Senkron', desc: 'Android APK ve bilgisayar web sürümü aynı canlı veri ve API üzerinde çalışır.' },
      { title: '360° Yönetim ve Denetim', desc: 'Admin, Super Admin ve 8 rol için 20 RBAC izni ve tam denetim günlüğü.' },
      { title: 'Güvenli İletişim ve PIN / QR', desc: 'Telefon numaraları maskeli (+994 XX XXX XX XX) korunur; teslimat PIN/QR ile yapılır.' },
    ],
    regionsTitle: 'Azerbaycan’ın 40 Şehir ve İlçesi',
    regionsSubtitle: 'Bakü, Nahçıvan, bölgeler ve Karabağ / Doğu Zengezur dahil tek harita kapsamı.',
    regionsSearchPlaceholder: 'Şehir veya ilçe ara...',
    regionsCountSuffix: 'şehir ve ilçe',
    regionFilters: {
      all: 'Tümü',
      baku_absheron: 'Bakü & Abşeron',
      karabakh: 'Karabağ & D. Zengezur',
      nakhchivan: 'Nahçıvan ÖC',
      regions: 'Bölgeler',
    },
    regionsEmpty: 'Aramaya uygun şehir veya ilçe bulunamadı.',
    apkBadge: 'Mobil Uygulama · Android',
    apkTitle: 'WorkLife Android APK (v49) ile Her Yerde Bağlı Kalın',
    apkSubtitle: 'Saha çalışanları için mobil APK, ofis yönetimi için geniş ekranlı masaüstü web platformu.',
    apkFeatures: [
      'Telefon (APK) ve Bilgisayar (Web) arasında %100 canlı senkronizasyon',
      'Çevrimdışı Bakü / Azerbaycan haritası ve GPS rota desteği',
      'Biyometrik giriş, sistem bildirimleri ve QR tarama desteği',
    ],
    apkOpenWeb: 'Web Platformuna Başla',
    apkSimBtn: '4 Cihaz Simülatör Modu',
    contactTitle: 'Resmi İletişim ve Destek',
    contactSubtitle: 'İş birlikleri, teknik destek ve resmi talepler için bize ulaşın.',
    contactEmailLabel: 'Resmi E-posta',
    contactPhoneLabel: 'Örnek Telefon Formatı',
    footerNote: 'WorkLife Platformu · Tüm hakları saklıdır · v3.0 / v49',
    portalCards: {
      employer: {
        title: 'İşveren Portalı',
        desc: 'Usta bulmak, işi canlı takip etmek ve güvenle teslim almak için.',
        points: ['İlan oluşturma ve haritada kesin konum', 'Usta seçimi, onayı ve canlı takip', 'PIN ile teslimat, yorum ve puan'],
      },
      worker: {
        title: 'Usta Portalı',
        desc: 'Hizmet vermek ve malzemeleri kolayca sipariş etmek için.',
        points: ['Çoklu beceri seçimi ve deneyim (yıl)', 'Gerçek yol mesafesi ve market mesafesi', 'Korumalı teslimat yöntemi seçimi'],
      },
      market: {
        title: 'Market Portalı',
        desc: 'Yapı marketleri için izole ve düzenli sipariş yönetimi.',
        points: ['Çoklu kategori ve reklam yönetimi', 'Haritada kalıcı görünüm ve linkedOrderId', '4 aşamalı birleşik panel, QR ve arşiv'],
      },
      delivery: {
        title: 'Kurye Portalı',
        desc: 'Hızlı ve güvenli teslimat için kurye yönetim alanı.',
        points: ['5 araç tipi: Moto, Sedan, Miniven, Pikap, Kamyon', 'Kalıcı QR kod ile güvenli teslim', 'Aktif sipariş kilidiyle tam odak'],
      },
      company: {
        title: 'Şirketler / B2B',
        desc: 'Kurumsal tesisler ve çok şubeli yönetim modülü.',
        points: ['Hazırlık aşamasındadır', 'Gelecekte mümkün olacak'],
      },
    },
  },
  ru: {
    navAbout: 'О платформе',
    navPortals: 'Порталы',
    navServices: 'Услуги',
    navRegions: '40 городов',
    navApk: 'Android APK',
    navContact: 'Контакты',
    loginBtn: 'Войти',
    registerBtn: 'Регистрация',
    heroBadge: 'WorkLife v49 · Официальная веб- и мобильная платформа',
    heroTitle: 'Единая экосистема услуг, мастеров, маркетов и курьеров Азербайджана',
    heroSubtitle:
      'Объединяет заказчиков, мастеров, строительные маркеты и курьеров на одной живой карте с маршрутами OSRM, передачей по PIN/QR и синхронизацией в реальном времени.',
    ctaPrimary: 'Войти в систему',
    ctaSecondary: 'Бесплатная регистрация',
    demoHeading: 'Быстрый демо-вход в один клик:',
    demoEmployer: 'Демо Заказчик',
    demoWorker: 'Демо Мастер',
    demoMarket: 'Демо Маркет',
    demoDelivery: 'Демо Курьер',
    aboutBadge: 'О программе',
    aboutTitle: 'Что такое WorkLife и как это работает?',
    aboutSubtitle:
      'Понятный обзор платформы и пошаговый принцип работы для новых пользователей.',
    aboutIntroTitle: 'Единый центр от заявки до завершения работы',
    aboutIntroBody:
      'WorkLife объединяет четыре стороны ремонта и сервиса — Заказчика, Мастера, Строительный маркет и Курьера — на одной живой карте. Заказы, чаты, маршруты и коды передачи синхронизируются в реальном времени.',
    aboutHighlights: [
      {
        title: 'Простой и бесплатный старт',
        desc: 'ИНН и FIN при регистрации не требуются. Любую роль можно сначала бесплатно попробовать в Демо.',
      },
      {
        title: 'Синхронизация ПК и телефона',
        desc: 'Android APK и веб-сайт работают на единой базе — изменения видны мгновенно на обоих устройствах.',
      },
      {
        title: 'Безопасность PIN/QR и прозрачность',
        desc: 'Номера скрыты (+994 XX XXX XX XX); оплата, чеки и Компании (B2B) будут открыты в будущих обновлениях.',
      },
    ],
    howTitle: 'Пошаговый принцип работы (4 этапа)',
    howStepActiveLabel: 'Активный этап',
    howTryDemoPrefix: 'Открыть демо:',
    flowTitle: 'Живой поток экосистемы',
    flowSubtitle: 'Телефон (APK) и компьютер (Веб) синхронизированы на 100%',
    flowSteps: [
      {
        title: '1. Заказчик',
        desc: 'Создаёт заявку, выбирает адрес на карте и утверждает мастера',
        detail: 'Заказчик описывает задачу и указывает точку на карте. Выбирает подходящего мастера, отслеживает дорогу в реальном времени и принимает работу по PIN-коду.',
        role: 'employer',
      },
      {
        title: '2. Мастер',
        desc: 'Видит реальное расстояние и заказывает материалы в чате маркета',
        detail: 'Мастер видит реальное дорожное расстояние до объекта, принимает заказ и заказывает материалы напрямую в маркете с выбором самовывоза или курьера.',
        role: 'worker',
      },
      {
        title: '3. Маркет',
        desc: 'Управляет заказом в 4 этапа и передаёт по QR-коду',
        detail: 'Маркет ведёт каждый заказ в изолированной карточке (linkedOrderId), комплектует товар и передаёт по QR-коду с сохранением истории в архиве.',
        role: 'market',
      },
      {
        title: '4. Курьер',
        desc: '5 типов транспорта, постоянный QR и блокировка активного заказа',
        detail: 'Курьер выбирает транспорт (Moto, Sedan, Minivan, Pickup, Truck). Блокировка активного заказа удерживает фокус на текущей доставке до завершения.',
        role: 'delivery',
      },
    ],
    metrics: [
      { value: '40', label: 'Городов и районов' },
      { value: '4 + 1', label: 'Активные и будущие порталы' },
      { value: '4 языка', label: 'AZ · TR · RU · EN' },
      { value: '20 RBAC', label: 'Прав для 8 ролей' },
    ],
    portalsTitle: '4 активных портала + 1 будущий B2B-модуль',
    portalsSubtitle: 'Отдельное рабочее пространство, живая карта и изолированные заказы для каждой роли.',
    comingSoon: 'Будет доступно в будущем',
    transparencyTitle: 'Прозрачность и текущий статус',
    transparencyDesc:
      'Способы оплаты, чеки/накладные, подписки и раздел Компании (B2B) сейчас заблокированы — «Будет доступно в будущем». ИНН и FIN при регистрации не требуются.',
    servicesTitle: 'Живая карта и инфраструктура управления',
    servicesSubtitle: 'На компьютере карта и операции открыты рядом в режиме Split-View.',
    services: [
      { title: 'Маршруты OSRM', desc: 'Реальное дорожное расстояние, ETA и офлайн-карта Баку и Азербайджана.' },
      { title: 'Синхронизация CRDT', desc: 'Android APK и веб-версия работают на единой базе данных и API.' },
      { title: '360° управление и аудит', desc: 'Админ, Супер Админ и 8 ролей с 20 правами RBAC и журналом аудита.' },
      { title: 'Безопасность и PIN / QR', desc: 'Маскированный формат (+994 XX XXX XX XX); сдача работ и товара по PIN/QR.' },
    ],
    regionsTitle: '40 городов и районов Азербайджана',
    regionsSubtitle: 'Баку, Нахчыван, регионы, Карабах и Восточный Зангезур.',
    regionsSearchPlaceholder: 'Поиск города или района...',
    regionsCountSuffix: 'городов и районов',
    regionFilters: {
      all: 'Все',
      baku_absheron: 'Баку и Абшерон',
      karabakh: 'Карабах и В. Зангезур',
      nakhchivan: 'Нахчыванская АР',
      regions: 'Регионы',
    },
    regionsEmpty: 'Подходящие города или районы не найдены.',
    apkBadge: 'Мобильное приложение · Android',
    apkTitle: 'WorkLife Android APK (v49) всегда под рукой',
    apkSubtitle: 'Мобильное приложение для работы на объекте и полноэкранная веб-платформа для компьютера.',
    apkFeatures: [
      'Полная синхронизация между телефоном (APK) и компьютером (Веб)',
      'Офлайн-карта Баку / Азербайджана и GPS-маршруты',
      'Биометрия, системные уведомления и сканирование QR',
    ],
    apkOpenWeb: 'Открыть веб-платформу',
    apkSimBtn: 'Режим 4-устройств симулятора',
    contactTitle: 'Официальные контакты',
    contactSubtitle: 'По вопросам партнёрства и технической поддержки пишите нам.',
    contactEmailLabel: 'Официальная почта',
    contactPhoneLabel: 'Формат телефона',
    footerNote: 'Платформа WorkLife · Все права защищены · v3.0 / v49',
    portalCards: {
      employer: {
        title: 'Портал Заказчика',
        desc: 'Поиск мастеров, отслеживание на карте и приёмка работ.',
        points: ['Создание заявки с точным адресом', 'Выбор мастера и живое отслеживание', 'Приёмка по PIN и отзывы'],
      },
      worker: {
        title: 'Портал Мастера',
        desc: 'Выполнение заказов и заказ материалов напрямую из маркета.',
        points: ['Мультивыбор навыков и стаж', 'Реальный маршрут до объекта и маркета', 'Защищённый выбор доставки'],
      },
      market: {
        title: 'Портал Маркета',
        desc: 'Изолированное управление строительными заказами.',
        points: ['Категории товаров и реклама', 'Постоянное отображение и linkedOrderId', 'Единая 4-этапная панель, QR и архив'],
      },
      delivery: {
        title: 'Портал Курьера',
        desc: 'Упорядоченная доставка товаров с объекта и из маркета.',
        points: ['5 типов транспорта: Moto, Sedan, Minivan, Pickup, Truck', 'Постоянный QR-код', 'Блокировка активного заказа'],
      },
      company: {
        title: 'Компании / B2B',
        desc: 'Корпоративные объекты и управление филиалами.',
        points: ['В разработке', 'Будет доступно в будущем'],
      },
    },
  },
  en: {
    navAbout: 'About',
    navPortals: 'Portals',
    navServices: 'Services',
    navRegions: '40 Cities',
    navApk: 'Android APK',
    navContact: 'Contact',
    loginBtn: 'Sign In',
    registerBtn: 'Register',
    heroBadge: 'WorkLife v49 · Official Desktop & Mobile Platform',
    heroTitle: 'Azerbaijan’s Unified Service, Craftsman, Market & Courier Ecosystem',
    heroSubtitle:
      'Connects employers, craftsmen, hardware markets, and couriers with a live map, real driving routes (OSRM), PIN/QR handover, and real-time sync.',
    ctaPrimary: 'Open Platform',
    ctaSecondary: 'Free Registration',
    demoHeading: 'One-click instant Demo Sign-In:',
    demoEmployer: 'Employer Demo',
    demoWorker: 'Worker Demo',
    demoMarket: 'Market Demo',
    demoDelivery: 'Courier Demo',
    aboutBadge: 'About the Platform',
    aboutTitle: 'What Is WorkLife & How Does It Work?',
    aboutSubtitle:
      'A plain-language overview and step-by-step guide so every newcomer immediately understands the flow.',
    aboutIntroTitle: 'One unified hub from job posting to verified handover',
    aboutIntroBody:
      'WorkLife brings all four sides of repair and construction services — Employer, Craftsman, Hardware Market, and Courier — onto one live map. Orders, private chats, driving routes, and handover codes stay synced in real time.',
    aboutHighlights: [
      {
        title: 'Simple & Free to Start',
        desc: 'No Tax ID or FIN code is required during registration. Preview any role instantly using Demo mode.',
      },
      {
        title: 'Phone & Desktop Real-Time Sync',
        desc: 'Android APK and Desktop Web share the exact same live state — updates appear across devices immediately.',
      },
      {
        title: 'PIN/QR Safety & Transparency',
        desc: 'Phone numbers stay masked (+994 XX XXX XX XX); payments, receipts, and Companies (B2B) unlock in future releases.',
      },
    ],
    howTitle: 'Step-by-Step Workflow (4 Stages)',
    howStepActiveLabel: 'Active step',
    howTryDemoPrefix: 'Try live demo:',
    flowTitle: 'Live Ecosystem Flow',
    flowSubtitle: 'Phone (APK) and Desktop (Web) synced in real time',
    flowSteps: [
      {
        title: '1. Employer',
        desc: 'Creates job, picks exact pin on map, approves craftsman',
        detail: 'The employer describes the work and pins the exact location on the map, approves an applicant, tracks arrival live, and confirms completion with a PIN code.',
        role: 'employer',
      },
      {
        title: '2. Craftsman',
        desc: 'Checks real driving distance and orders materials in private chat',
        detail: 'The craftsman checks real OSRM road distances, accepts the job, and sends material lists directly to nearby markets with pickup or courier options.',
        role: 'worker',
      },
      {
        title: '3. Market',
        desc: 'Manages order in 4 isolated stages and hands over via QR',
        detail: 'The market handles every order in its own isolated pipeline (linkedOrderId), prepares supplies, and verifies handover via QR code with archive history.',
        role: 'market',
      },
      {
        title: '4. Courier',
        desc: '5 vehicle types, permanent QR code, and active-order lock',
        detail: 'The courier chooses a vehicle (Moto, Sedan, Minivan, Pickup, Truck). Active-order lock keeps focus solely on the current delivery until completed.',
        role: 'delivery',
      },
    ],
    metrics: [
      { value: '40', label: 'Cities & districts' },
      { value: '4 + 1', label: 'Active & upcoming portals' },
      { value: '4 Lang', label: 'AZ · TR · RU · EN' },
      { value: '20 RBAC', label: 'Permissions across 8 roles' },
    ],
    portalsTitle: '4 Active Portals + 1 Upcoming B2B Module',
    portalsSubtitle: 'Dedicated workspace, live map, and isolated order flows for every participant.',
    comingSoon: 'Available in the future',
    transparencyTitle: 'Transparency & Current Status',
    transparencyDesc:
      'Payments, receipts/invoices, subscriptions, and Companies (B2B) are locked — "Available in the future". Tax ID / FIN are not required during registration.',
    servicesTitle: 'Live Map & Control Infrastructure',
    servicesSubtitle: 'Work side-by-side on desktop with Split-View map and operations.',
    services: [
      { title: 'OSRM Real Driving Routes', desc: 'Accurate road distances, ETA, and offline Baku/Azerbaijan vector map.' },
      { title: 'CRDT Real-Time Sync', desc: 'Android APK and Desktop Web share the exact same live state and API.' },
      { title: '360° Admin & Audit Ledger', desc: 'Admin, Super Admin, and 8 specialized roles with 20 RBAC permissions.' },
      { title: 'Safe Contact & PIN / QR', desc: 'Phone format masked (+994 XX XXX XX XX); handovers verified via PIN/QR.' },
    ],
    regionsTitle: '40 Cities & Districts of Azerbaijan',
    regionsSubtitle: 'Baku, Nakhchivan, regions, and Karabakh / East Zangazur coverage.',
    regionsSearchPlaceholder: 'Search city or district...',
    regionsCountSuffix: 'cities & districts',
    regionFilters: {
      all: 'All',
      baku_absheron: 'Baku & Absheron',
      karabakh: 'Karabakh & E. Zangazur',
      nakhchivan: 'Nakhchivan AR',
      regions: 'Regions',
    },
    regionsEmpty: 'No matching cities or districts found.',
    apkBadge: 'Mobile App · Android',
    apkTitle: 'Stay Connected Anywhere with WorkLife Android APK (v49)',
    apkSubtitle: 'Mobile APK for field operations and a wide-screen desktop web platform for full control.',
    apkFeatures: [
      'Real-time sync between Phone (APK) and Desktop (Web)',
      'Offline Baku / Azerbaijan vector map and GPS routing',
      'Biometric login, native notifications, and QR scanning',
    ],
    apkOpenWeb: 'Launch Web Platform',
    apkSimBtn: '4-Device Simulator Mode',
    contactTitle: 'Official Contact & Support',
    contactSubtitle: 'Reach out for partnerships, technical support, and official inquiries.',
    contactEmailLabel: 'Official Email',
    contactPhoneLabel: 'Sample Phone Format',
    footerNote: 'WorkLife Platform · All rights reserved · v3.0 / v49',
    portalCards: {
      employer: {
        title: 'Employer Portal',
        desc: 'Find craftsmen, track live arrivals, and confirm completion.',
        points: ['Job posting with exact map pin', 'Craftsman approval & live tracking', 'PIN handover & verified reviews'],
      },
      worker: {
        title: 'Craftsman Portal',
        desc: 'Accept jobs and order materials directly from markets.',
        points: ['Multi-select skills & experience (yrs)', 'Real road distance to job & market', 'Protected pickup / courier toggle'],
      },
      market: {
        title: 'Market Portal',
        desc: 'Isolated order pipeline for hardware & building supply stores.',
        points: ['Multi-select categories & ads', 'Permanent map presence & linkedOrderId', 'Unified 4-stage panel, QR & archive'],
      },
      delivery: {
        title: 'Courier Portal',
        desc: 'Structured delivery workflow for goods & materials.',
        points: ['5 vehicles: Moto, Sedan, Minivan, Pickup, Truck', 'Permanent QR handover code', 'Active-order lock for full focus'],
      },
      company: {
        title: 'Companies / B2B',
        desc: 'Corporate sites, tenders, and multi-branch management.',
        points: ['Currently in preparation', 'Available in the future'],
      },
    },
  },
};

const PORTAL_META: Array<{
  id: PortalId;
  icon: typeof BriefcaseBusiness;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  hoverBorder: string;
  badgeBg: string;
  art: string;
}> = [
  {
    id: 'employer',
    icon: BriefcaseBusiness,
    accentBg: 'bg-[#0B1F3A]/8 dark:bg-sky-500/15',
    accentText: 'text-[#0B1F3A] dark:text-sky-300',
    accentBorder: 'border-[#0B1F3A]/20 dark:border-sky-500/35',
    hoverBorder: 'hover:border-sky-500/60',
    badgeBg: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30',
    art: portalEmployerBg,
  },
  {
    id: 'worker',
    icon: Wrench,
    accentBg: 'bg-[#0D9488]/10 dark:bg-teal-500/15',
    accentText: 'text-[#0D9488] dark:text-teal-300',
    accentBorder: 'border-[#0D9488]/30 dark:border-teal-500/35',
    hoverBorder: 'hover:border-teal-500/60',
    badgeBg: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/30',
    art: portalWorkerBg,
  },
  {
    id: 'market',
    icon: Store,
    accentBg: 'bg-[#D97706]/10 dark:bg-amber-500/15',
    accentText: 'text-[#D97706] dark:text-amber-300',
    accentBorder: 'border-[#D97706]/30 dark:border-amber-500/35',
    hoverBorder: 'hover:border-amber-500/60',
    badgeBg: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
    art: portalMarketBg,
  },
  {
    id: 'delivery',
    icon: Truck,
    accentBg: 'bg-cyan-500/10 dark:bg-cyan-500/15',
    accentText: 'text-cyan-700 dark:text-cyan-300',
    accentBorder: 'border-cyan-500/30 dark:border-cyan-500/35',
    hoverBorder: 'hover:border-cyan-500/60',
    badgeBg: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    art: portalDeliveryBg,
  },
  {
    id: 'company',
    icon: Building2,
    accentBg: 'bg-slate-200/70 dark:bg-slate-800',
    accentText: 'text-slate-500 dark:text-slate-400',
    accentBorder: 'border-slate-300 dark:border-slate-700',
    hoverBorder: '',
    badgeBg: 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-400/30',
    art: portalCompanyBg,
  },
];

function renderHeroHeadline(locale: LanguageCode) {
  if (locale === 'en') {
    return (
      <>
        Azerbaijan’s{' '}
        <span className="text-[#2DD4BF]">Unified Service,</span>{' '}
        Craftsman, Market &amp; Courier{' '}
        <span className="text-[#2DD4BF]">Ecosystem</span>
      </>
    );
  }
  if (locale === 'ru') {
    return (
      <>
        Единая{' '}
        <span className="text-[#2DD4BF]">экосистема услуг,</span>{' '}
        мастеров, маркетов и курьеров{' '}
        <span className="text-[#2DD4BF]">Азербайджана</span>
      </>
    );
  }
  if (locale === 'tr') {
    return (
      <>
        Azerbaycan’ın{' '}
        <span className="text-[#2DD4BF]">Birleşik Hizmet,</span>{' '}
        Usta, Market ve Kurye{' '}
        <span className="text-[#2DD4BF]">Ekosistemi</span>
      </>
    );
  }
  return (
    <>
      Azərbaycanın{' '}
      <span className="text-[#2DD4BF]">Vahid Xidmət,</span>{' '}
      Usta, Market və Kuryer{' '}
      <span className="text-[#2DD4BF]">Ekosistemi</span>
    </>
  );
}

const LANGS: LanguageCode[] = ['az', 'tr', 'ru', 'en'];

export function WebLandingPage({
  onOpenLogin,
  onOpenRegister,
  onDemoSignIn,
  onOpenSimulator,
}: WebLandingPageProps) {
  const { locale, setLocale } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const copy = COPY[locale] ?? COPY.az;

  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [regionQuery, setRegionQuery] = useState('');
  const [busyDemo, setBusyDemo] = useState<ActivePortalId | null>(null);
  const [activeFlowStep, setActiveFlowStep] = useState(0);
  const [isFlowPaused, setIsFlowPaused] = useState(false);

  useEffect(() => {
    if (isFlowPaused) return;
    const id = window.setInterval(() => {
      setActiveFlowStep((prev) => (prev + 1) % 4);
    }, 4000);
    return () => window.clearInterval(id);
  }, [isFlowPaused]);

  const filteredRegions = useMemo(() => {
    const q = regionQuery.trim().toLowerCase();
    return AZERBAIJAN_REGIONS.filter((region) => {
      if (regionFilter !== 'all' && getRegionGroup(region.id) !== regionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        region.nameAz.toLowerCase().includes(q) ||
        region.nameTr.toLowerCase().includes(q) ||
        region.nameRu.toLowerCase().includes(q) ||
        region.nameEn.toLowerCase().includes(q)
      );
    });
  }, [regionFilter, regionQuery]);

  const handleDemo = async (portal: ActivePortalId) => {
    setBusyDemo(portal);
    try {
      await onDemoSignIn(portal);
    } finally {
      setBusyDemo(null);
    }
  };

  return (
    <div
      data-testid="web-landing-page"
      className="min-h-screen w-full bg-[#E8EEF5] dark:bg-[#07111F] text-slate-900 dark:text-slate-100 wl-desktop-shell wl-desktop-blueprint-bg overflow-x-hidden"
    >
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-[#07111F]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 shrink-0 no-underline">
            <WorkLifeLogo69 className="w-8 h-8" />
            <div className="leading-tight">
              <span className="block font-display text-lg font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
                WorkLife{' '}
                <span className="text-[#0D9488] dark:text-[#2DD4BF] text-sm font-bold">v4.9</span>
              </span>
              <span className="block text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Web Platform
              </span>
            </div>
          </a>

          <nav
            aria-label="Landing navigation"
            className="hidden lg:flex items-center gap-6 text-xs font-bold text-slate-600 dark:text-slate-300"
          >
            <a href="#about" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors">
              {copy.navAbout}
            </a>
            <a href="#portals" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors">
              {copy.navPortals}
            </a>
            <a href="#services" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors">
              {copy.navServices}
            </a>
            <a href="#regions" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors">
              {copy.navRegions}
            </a>
            <a href="#apk" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors">
              {copy.navApk}
            </a>
            <a href="#contact" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors">
              {copy.navContact}
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div
              data-testid="landing-lang-switcher"
              className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0D1829] p-0.5"
            >
              {LANGS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  className={`!min-w-0 !min-h-8 px-2 rounded-lg text-[10.5px] font-extrabold uppercase cursor-pointer transition-colors ${
                    locale === code
                      ? 'bg-[#0B1F3A] text-white dark:bg-[#0D9488]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="landing-theme-btn"
              onClick={toggleTheme}
              aria-label="Tema"
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0D1829] text-slate-700 dark:text-amber-300 flex items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-white/10"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              data-testid="landing-login-btn"
              onClick={onOpenLogin}
              className={`px-4 h-9 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors ${
                theme === 'dark'
                  ? 'border-slate-700/90 bg-[#101C2F] hover:border-teal-400/70 text-white'
                  : 'border-[#0B1F3A]/20 bg-white hover:bg-slate-100 text-[#0B1F3A]'
              }`}
            >
              {copy.loginBtn}
            </button>

            <button
              type="button"
              data-testid="landing-register-btn"
              onClick={onOpenRegister}
              className="px-4 h-9 rounded-xl bg-gradient-to-r from-[#0EA597] to-[#10B981] hover:brightness-105 text-white text-xs font-extrabold cursor-pointer transition-all"
            >
              {copy.registerBtn}
            </button>
          </div>
        </div>
      </header>

      {/* Atmospheric Full-Bleed Baku Twilight Hero (Zero right-side info box) */}
      <section
        id="top"
        className="relative bg-[#07111F] text-white border-b border-slate-800/80 overflow-hidden"
      >
        {/* Full-bleed Baku Flame Towers twilight backdrop with subtle Ken Burns drift & living teal network */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none overflow-hidden">
          <img
            src={heroBakuBg}
            alt=""
            className="w-full h-full object-cover object-right-bottom opacity-90 wl-hero-drift"
          />
          {/* Drifting ambient teal aurora glow behind Flame Towers */}
          <div
            className="absolute right-[10%] top-[8%] w-[420px] h-[420px] rounded-full blur-[96px] wl-aurora-float"
            style={{
              background:
                'radial-gradient(circle, rgba(20,184,166,0.28) 0%, rgba(14,165,233,0.12) 45%, transparent 72%)',
            }}
          />
          {/* Animated live constellation arcs & pulsing nodes across Baku skyline */}
          <svg
            data-testid="landing-hero-animated-network"
            viewBox="0 0 1440 600"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
            className="hidden sm:block absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id="wlHeroArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0" />
                <stop offset="50%" stopColor="#2DD4BF" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.1" />
              </linearGradient>
            </defs>
            {/* Base subtle hairline routes */}
            <g stroke="rgba(45,212,191,0.16)" strokeWidth="1.2">
              <path d="M740 190 Q910 85 1090 165" />
              <path d="M845 315 Q1020 145 1235 190" />
              <path d="M980 265 Q1145 105 1340 225" />
              <path d="M790 420 Q1050 280 1295 360" />
            </g>
            {/* Animated traveling luminous pulses */}
            <g stroke="url(#wlHeroArcGrad)" strokeWidth="2.1" strokeLinecap="round">
              <path d="M740 190 Q910 85 1090 165" className="wl-arc-flow" />
              <path d="M845 315 Q1020 145 1235 190" className="wl-arc-flow-slow" />
              <path d="M980 265 Q1145 105 1340 225" className="wl-arc-flow-delay" />
              <path d="M790 420 Q1050 280 1295 360" className="wl-arc-flow" />
            </g>
            {/* Gently pulsing beacon nodes */}
            <circle cx="1090" cy="165" r="3.5" fill="#2DD4BF" className="wl-node-beacon" />
            <circle cx="1235" cy="190" r="4" fill="#38BDF8" className="wl-node-beacon" style={{ animationDelay: '0.8s' }} />
            <circle cx="1340" cy="225" r="3" fill="#2DD4BF" className="wl-node-beacon" style={{ animationDelay: '1.6s' }} />
            <circle cx="845" cy="315" r="3.5" fill="#F59E0B" className="wl-node-beacon" style={{ animationDelay: '1.1s' }} />
            <circle cx="980" cy="265" r="3" fill="#2DD4BF" className="wl-node-beacon" style={{ animationDelay: '0.4s' }} />
            <circle cx="1295" cy="360" r="3.2" fill="#2DD4BF" className="wl-node-beacon" style={{ animationDelay: '2s' }} />
            {/* Radar ripple rings on two anchor points */}
            <circle cx="1090" cy="165" r="10" stroke="#2DD4BF" strokeWidth="1.2" opacity="0.55" className="wl-radar-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            <circle cx="1235" cy="190" r="12" stroke="#38BDF8" strokeWidth="1.2" opacity="0.45" className="wl-radar-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center', animationDelay: '1.1s' }} />
          </svg>
          {/* Left-to-right seamless dark navy fade so left copy stays razor sharp */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #07111F 0%, rgba(7,17,31,0.96) 36%, rgba(7,17,31,0.72) 56%, rgba(7,17,31,0.18) 82%, rgba(7,17,31,0.28) 100%)',
            }}
          />
          {/* Soft top & bottom fade into the page */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(7,17,31,0.45) 0%, transparent 25%, transparent 78%, rgba(7,17,31,0.92) 100%)',
            }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-16 sm:py-20 lg:py-28 min-h-[540px] lg:min-h-[600px] flex items-center">
          <div className="w-full max-w-[660px] space-y-6">
            {/* Brand + Official Platform Pill */}
            <div className="flex flex-wrap items-center gap-3 wl-fade-in-up">
              <div className="inline-flex items-center gap-2">
                <WorkLifeLogo69 className="w-7 h-7" />
                <span className="font-display text-sm font-extrabold tracking-tight text-white">
                  WorkLife <span className="text-[#2DD4BF]">v4.9</span>
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/15 backdrop-blur-sm text-slate-200 text-[11px] font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <ShieldCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>
                  {locale === 'en'
                    ? 'Official Desktop & Mobile Platform'
                    : locale === 'ru'
                      ? 'Официальная веб- и мобильная платформа'
                      : locale === 'tr'
                        ? 'Resmi Web ve Mobil Platform'
                        : 'Rəsmi Kompüter və Mobil Platforma'}
                </span>
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl xl:text-[52px] font-extrabold leading-[1.09] tracking-tight text-white wl-fade-in-up wl-delay-1">
              {renderHeroHeadline(locale)}
            </h1>

            <p className="text-sm sm:text-[15.5px] text-slate-300/95 leading-relaxed max-w-xl wl-fade-in-up wl-delay-1">
              {copy.heroSubtitle}
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1 wl-fade-in-up wl-delay-2">
              <button
                type="button"
                data-testid="landing-hero-login-btn"
                onClick={onOpenLogin}
                className="px-6 h-12 rounded-xl bg-gradient-to-r from-[#0EA597] via-[#0D9488] to-[#10B981] hover:brightness-110 text-white text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer transition-all shadow-lg shadow-teal-950/50"
              >
                <span>{copy.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-testid="landing-hero-register-btn"
                onClick={onOpenRegister}
                className="px-6 h-12 rounded-xl bg-[#0F1C2F]/85 hover:bg-[#162742] border border-slate-600/70 hover:border-teal-400/60 backdrop-blur-sm text-white text-sm font-extrabold cursor-pointer transition-colors"
              >
                {copy.ctaSecondary}
              </button>
            </div>

            {/* Subtle Divider + 4-Across Demo Buttons */}
            <div className="pt-6 border-t border-white/12 space-y-3 max-w-[630px] wl-fade-in-up wl-delay-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {copy.demoHeading}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: 'employer', label: copy.demoEmployer, icon: BriefcaseBusiness, cls: 'hover:border-sky-400/80 hover:bg-sky-500/15' },
                    { id: 'worker', label: copy.demoWorker, icon: Wrench, cls: 'hover:border-[#2DD4BF]/80 hover:bg-[#0D9488]/20' },
                    { id: 'market', label: copy.demoMarket, icon: Store, cls: 'hover:border-amber-400/80 hover:bg-[#D97706]/20' },
                    { id: 'delivery', label: copy.demoDelivery, icon: Truck, cls: 'hover:border-cyan-400/80 hover:bg-cyan-500/15' },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`landing-demo-${item.id}`}
                      disabled={busyDemo !== null}
                      onClick={() => void handleDemo(item.id)}
                      className={`px-3 h-11 rounded-xl bg-[#101C2F]/80 border border-slate-700/85 backdrop-blur-sm text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60 ${item.cls}`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 text-slate-300" />
                      <span className="truncate">{busyDemo === item.id ? '...' : item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Executive Key Metrics Strip */}
      <section className="w-full border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#0B1525]/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {copy.metrics.map((m) => (
            <div
              key={m.label}
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#101A2B]/80"
            >
              <span className="font-display text-xl sm:text-2xl font-extrabold text-[#0D9488] dark:text-[#2DD4BF] shrink-0">
                {m.value}
              </span>
              <span className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 leading-tight">
                {m.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* About WorkLife & Interactive Step-by-Step Guide for Newcomers */}
      <section
        id="about"
        data-testid="landing-about-section"
        className="w-full border-b border-slate-200 dark:border-slate-800/80 bg-white/60 dark:bg-[#081322]/90"
      >
        <div className="max-w-7xl mx-auto px-6 py-16 space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0D9488]/10 border border-[#0D9488]/30 text-[#0D9488] dark:text-[#2DD4BF] text-[11px] font-extrabold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{copy.aboutBadge}</span>
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] dark:text-white">
              {copy.aboutTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              {copy.aboutSubtitle}
            </p>
          </div>

          {/* Overview + 3 Plain-Language Highlights */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#101A2B] p-6 sm:p-7 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0B1F3A] dark:text-white">
                  {copy.aboutIntroTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {copy.aboutIntroBody}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {(['employer', 'worker', 'market', 'delivery'] as const).map((r) => (
                  <span
                    key={r}
                    className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-slate-100 dark:bg-[#152238] border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200"
                  >
                    {r === 'employer'
                      ? copy.demoEmployer
                      : r === 'worker'
                        ? copy.demoWorker
                        : r === 'market'
                          ? copy.demoMarket
                          : copy.demoDelivery}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {copy.aboutHighlights.map((item, idx) => {
                const icons = [CheckCircle2, Smartphone, ShieldCheck];
                const accents = [
                  'bg-teal-500/12 border-teal-500/30 text-teal-600 dark:text-[#2DD4BF]',
                  'bg-sky-500/12 border-sky-500/30 text-sky-600 dark:text-sky-300',
                  'bg-amber-500/12 border-amber-500/30 text-amber-600 dark:text-amber-300',
                ];
                const Icon = icons[idx] ?? ShieldCheck;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-slate-50/80 dark:bg-[#101A2B]/85 p-4 flex items-start gap-3"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${accents[idx] ?? accents[0]}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-display text-sm font-extrabold text-[#0B1F3A] dark:text-white">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Animated 4-Step Pipeline */}
          <div
            data-testid="landing-how-it-works-steps"
            onMouseEnter={() => setIsFlowPaused(true)}
            onMouseLeave={() => setIsFlowPaused(false)}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base sm:text-lg font-extrabold text-[#0B1F3A] dark:text-white">
                {copy.howTitle}
              </h3>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-[#0D9488] dark:bg-[#2DD4BF] animate-pulse" />
                <span>{copy.flowSubtitle}</span>
              </span>
            </div>

            {/* Animated Connector Track */}
            <div className="hidden lg:block relative h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="absolute inset-y-0 left-0 w-1/4 rounded-full bg-gradient-to-r from-transparent via-[#2DD4BF] to-transparent wl-beam-slide" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {copy.flowSteps.map((step, idx) => {
                const icons = [BriefcaseBusiness, Wrench, Store, Truck];
                const Icon = icons[idx] ?? BriefcaseBusiness;
                const isActive = activeFlowStep === idx;
                return (
                  <button
                    key={step.title}
                    type="button"
                    data-testid={`landing-how-step-${idx}`}
                    aria-pressed={isActive}
                    onClick={() => setActiveFlowStep(idx)}
                    className={`text-left rounded-2xl border p-4 space-y-2.5 cursor-pointer transition-all duration-300 ${
                      isActive
                        ? 'bg-white dark:bg-[#132238] border-[#0D9488] dark:border-[#2DD4BF] ring-1 ring-teal-500/35 shadow-lg shadow-teal-950/15 dark:shadow-teal-950/40 -translate-y-0.5'
                        : 'bg-slate-50/80 dark:bg-[#0D1726] border-slate-200 dark:border-slate-800/90 hover:border-teal-500/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-[#0D9488] text-white border-[#0D9488]'
                            : 'bg-white dark:bg-[#122036] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded-full bg-teal-500/15 border border-teal-500/35 text-teal-700 dark:text-[#2DD4BF] text-[9.5px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] animate-pulse" />
                          <span>{copy.howStepActiveLabel}</span>
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="font-display text-sm font-extrabold text-[#0B1F3A] dark:text-white">
                        {step.title}
                      </p>
                      <p className="text-[11.5px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Step Live Detail Strip */}
            {(() => {
              const current = copy.flowSteps[activeFlowStep] ?? copy.flowSteps[0];
              if (!current) return null;
              return (
                <div
                  key={activeFlowStep}
                  data-testid="landing-how-active-detail"
                  className="wl-fade-in-up rounded-2xl border border-[#0D9488]/35 bg-teal-50/70 dark:bg-[#0F1F33] px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-3xl">
                    <p className="font-display text-sm font-extrabold text-[#0B1F3A] dark:text-[#2DD4BF]">
                      {current.title}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {current.detail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDemo(current.role)}
                    className="h-10 px-4 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <span>
                      {copy.howTryDemoPrefix}{' '}
                      {current.role === 'employer'
                        ? copy.demoEmployer
                        : current.role === 'worker'
                          ? copy.demoWorker
                          : current.role === 'market'
                            ? copy.demoMarket
                            : copy.demoDelivery}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* 4+1 Portals Section with Bespoke Refined Semi-Transparent Illustrations */}
      <section id="portals" className="max-w-7xl mx-auto px-6 py-16 space-y-8">
        <div className="max-w-2xl space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0D9488]/10 border border-[#0D9488]/30 text-[#0D9488] dark:text-[#2DD4BF] text-[11px] font-extrabold uppercase tracking-wider">
            {copy.navPortals}
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] dark:text-white">
            {copy.portalsTitle}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
            {copy.portalsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PORTAL_META.map((meta) => {
            const Icon = meta.icon;
            const info = copy.portalCards[meta.id];
            const isLocked = meta.id === 'company';
            return (
              <div
                key={meta.id}
                data-testid={`landing-portal-${meta.id}`}
                aria-disabled={isLocked ? 'true' : undefined}
                className={`group relative overflow-hidden rounded-2xl border p-6 flex flex-col justify-between gap-5 transition-all duration-300 ${
                  isLocked
                    ? 'md:col-span-2 bg-slate-100/90 dark:bg-[#0D1626]/90 border-dashed border-slate-300 dark:border-slate-700/80 opacity-90'
                    : `bg-white dark:bg-[#101A2B] border-slate-200 dark:border-slate-800/90 hover:-translate-y-0.5 ${meta.hoverBorder}`
                }`}
              >
                {/* Right-side Bespoke Blueprint Illustration with refined semi-transparent depth */}
                <img
                  src={meta.art}
                  alt=""
                  aria-hidden="true"
                  className={`pointer-events-none select-none hidden sm:block absolute right-0 top-0 h-full object-cover object-right transition-all duration-500 ease-out ${
                    isLocked
                      ? 'w-[36%] opacity-15 dark:opacity-28'
                      : 'w-[48%] opacity-20 dark:opacity-40 group-hover:scale-105 group-hover:opacity-30 dark:group-hover:opacity-55'
                  }`}
                  style={{
                    maskImage:
                      'linear-gradient(to left, rgba(0,0,0,0.95) 22%, rgba(0,0,0,0.5) 58%, rgba(0,0,0,0) 100%)',
                    WebkitMaskImage:
                      'linear-gradient(to left, rgba(0,0,0,0.95) 22%, rgba(0,0,0,0.5) 58%, rgba(0,0,0,0) 100%)',
                  }}
                />
                {/* Soft left-edge scrim keeping card copy crisp over art in both light & dark mode */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none hidden sm:block absolute inset-0 bg-gradient-to-r from-white via-white/85 to-transparent dark:from-[#101A2B] dark:via-[#101A2B]/80 dark:to-transparent"
                />

                <div className="relative z-10 space-y-3 max-w-[85%]">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${meta.accentBg} ${meta.accentText} ${meta.accentBorder}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    {isLocked && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700/70 text-amber-800 dark:text-amber-300 text-[10.5px] font-extrabold inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        <span>{copy.comingSoon}</span>
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#0B1F3A] dark:text-white">
                      {info.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {info.desc}
                    </p>
                  </div>

                  <ul className={`space-y-1.5 pt-1 ${isLocked ? 'sm:flex sm:items-center sm:gap-5 sm:space-y-0' : ''}`}>
                    {info.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                      >
                        {isLocked ? (
                          <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
                        )}
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {!isLocked && (
                  <div className="relative z-10 flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleDemo(meta.id as ActivePortalId)}
                      className={`h-9 px-4 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors hover:brightness-110 ${meta.badgeBg}`}
                    >
                      <span>Demo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Transparency Banner (No Demo Monetary Figures) */}
        <div
          data-testid="landing-transparency-banner"
          className="rounded-2xl border border-[#D97706]/35 bg-amber-50/80 dark:bg-amber-950/25 p-5 flex flex-col sm:flex-row sm:items-center gap-4"
        >
          <div className="w-10 h-10 rounded-xl bg-[#D97706]/15 border border-[#D97706]/35 text-[#D97706] dark:text-amber-300 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm font-extrabold text-amber-950 dark:text-amber-200">
              {copy.transparencyTitle}
            </h3>
            <p className="text-xs sm:text-sm text-amber-900/90 dark:text-amber-100/80 mt-0.5 leading-relaxed">
              {copy.transparencyDesc}
            </p>
          </div>
        </div>
      </section>

      {/* Services & Live Map Infrastructure */}
      <section
        id="services"
        className="w-full bg-white/80 dark:bg-[#0B1525]/85 border-y border-slate-200 dark:border-slate-800/80"
      >
        <div className="max-w-7xl mx-auto px-6 py-16 space-y-8">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-700 dark:text-sky-300 text-[11px] font-extrabold uppercase tracking-wider">
              {copy.navServices}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] dark:text-white">
              {copy.servicesTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              {copy.servicesSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {copy.services.map((svc, idx) => {
              const icons = [Route, Navigation, Users, QrCode];
              const accents = [
                'bg-teal-500/12 border-teal-500/30 text-teal-600 dark:text-[#2DD4BF]',
                'bg-sky-500/12 border-sky-500/30 text-sky-600 dark:text-sky-300',
                'bg-indigo-500/12 border-indigo-500/30 text-indigo-600 dark:text-indigo-300',
                'bg-amber-500/12 border-amber-500/30 text-amber-600 dark:text-amber-300',
              ];
              const Icon = icons[idx] ?? KeyRound;
              return (
                <div
                  key={svc.title}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-[#F8FAFC] dark:bg-[#101A2B] p-5 space-y-3 hover:border-teal-500/40 transition-colors"
                >
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${accents[idx] ?? accents[0]}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-base font-extrabold text-[#0B1F3A] dark:text-white">
                    {svc.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {svc.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 40 Regions Coverage Section */}
      <section id="regions" className="max-w-7xl mx-auto px-6 py-16 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0D9488]/10 border border-[#0D9488]/30 text-[#0D9488] dark:text-[#2DD4BF] text-xs font-extrabold">
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {AZERBAIJAN_REGIONS.length} {copy.regionsCountSuffix}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] dark:text-white">
              {copy.regionsTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              {copy.regionsSubtitle}
            </p>
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              data-testid="landing-regions-search"
              value={regionQuery}
              onChange={(e) => setRegionQuery(e.target.value)}
              placeholder={copy.regionsSearchPlaceholder}
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#101A2B] text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-500/70"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'baku_absheron', 'karabakh', 'nakhchivan', 'regions'] as RegionFilter[]).map(
            (key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRegionFilter(key)}
                className={`px-3.5 h-9 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  regionFilter === key
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] dark:bg-[#0D9488] dark:border-[#0D9488]'
                    : 'bg-white dark:bg-[#101A2B] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#0D9488]'
                }`}
              >
                {copy.regionFilters[key]}
              </button>
            )
          )}
        </div>

        {filteredRegions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-6">{copy.regionsEmpty}</p>
        ) : (
          <div
            data-testid="landing-regions-grid"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5"
          >
            {filteredRegions.map((region) => (
              <div
                key={region.id}
                data-testid={`landing-region-${region.id}`}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#101A2B] hover:border-teal-500/40 transition-colors flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <MapPin className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                <span className="truncate">{getRegionName(region, locale)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Android APK Download Section */}
      <section id="apk" className="max-w-7xl mx-auto px-6 pb-16">
        <div
          data-testid="landing-apk-section"
          className="relative overflow-hidden rounded-3xl bg-[#0B1728] text-white border border-slate-700/80 p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_auto] gap-8 items-center"
        >
          <div
            aria-hidden="true"
            className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-teal-500/15 blur-3xl pointer-events-none"
          />
          <div className="relative z-10 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D97706]/20 border border-[#D97706]/40 text-[#F59E0B] text-xs font-extrabold">
              <Smartphone className="w-3.5 h-3.5" />
              <span>{copy.apkBadge}</span>
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              {copy.apkTitle}
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">{copy.apkSubtitle}</p>
            <ul className="space-y-2 pt-1">
              {copy.apkFeatures.map((feat) => (
                <li key={feat} className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 flex flex-col gap-3 min-w-[240px]">
            <button
              type="button"
              onClick={onOpenLogin}
              className="w-full h-12 px-5 rounded-xl bg-gradient-to-r from-[#0EA597] to-[#10B981] hover:brightness-110 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Download className="w-4 h-4" />
              <span>{copy.apkOpenWeb}</span>
            </button>
            <a
              href="mailto:worklife.information@gmail.com?subject=WorkLife%20Android%20APK%20v49"
              className="w-full h-11 px-5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors no-underline"
            >
              <Smartphone className="w-4 h-4 text-[#F59E0B]" />
              <span>WorkLife-v49-debug.apk (10.65 MB)</span>
            </a>
            <div
              data-testid="landing-apk-sha256"
              className="px-3 py-2 rounded-xl bg-slate-950/70 border border-white/10 space-y-0.5"
            >
              <span className="block text-[9.5px] font-bold uppercase tracking-wider text-teal-300">
                SHA-256 (v49 Doğrulama)
              </span>
              <span className="block font-mono text-[9.5px] text-slate-300 break-all leading-tight">
                5029233091D8B62958C4EFA340CB5AAF455C3FD4B04876A70CB2B5C1A2FB5CD1
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled
                aria-disabled="true"
                data-locked="true"
                data-testid="landing-store-googleplay-locked"
                className="p-2.5 rounded-xl border border-amber-400/40 bg-white/5 text-left opacity-80 cursor-not-allowed flex flex-col gap-0.5"
              >
                <span className="flex items-center justify-between gap-1 text-[11px] font-extrabold text-white">
                  <span>Google Play</span>
                  <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                </span>
                <span className="text-[9.5px] font-bold text-amber-300 leading-tight">
                  {locale === 'en'
                    ? 'Will be activated in future'
                    : locale === 'ru'
                      ? 'Будет активировано в будущем'
                      : locale === 'tr'
                        ? 'Gelecekte aktif edilecek'
                        : 'Gələcəkdə aktiv ediləcək'}
                </span>
              </button>
              <button
                type="button"
                disabled
                aria-disabled="true"
                data-locked="true"
                data-testid="landing-store-appstore-locked"
                className="p-2.5 rounded-xl border border-amber-400/40 bg-white/5 text-left opacity-80 cursor-not-allowed flex flex-col gap-0.5"
              >
                <span className="flex items-center justify-between gap-1 text-[11px] font-extrabold text-white">
                  <span>iOS App Store</span>
                  <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                </span>
                <span className="text-[9.5px] font-bold text-amber-300 leading-tight">
                  {locale === 'en'
                    ? 'Will be activated in future'
                    : locale === 'ru'
                      ? 'Будет активировано в будущем'
                      : locale === 'tr'
                        ? 'Gelecekte aktif edilecek'
                        : 'Gələcəkdə aktiv ediləcək'}
                </span>
              </button>
            </div>
            {onOpenSimulator && (
              <button
                type="button"
                data-testid="landing-open-simulator-btn"
                onClick={onOpenSimulator}
                className="w-full h-10 px-4 rounded-xl border border-white/15 bg-transparent hover:bg-white/10 text-slate-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{copy.apkSimBtn}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Contact & Footer */}
      <footer
        id="contact"
        className="w-full bg-white dark:bg-[#050C17] border-t border-slate-200 dark:border-slate-800/80"
      >
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <WorkLifeLogo69 className="w-8 h-8" />
              <span className="font-display text-base font-extrabold text-[#0B1F3A] dark:text-white">
                {copy.contactTitle}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md">
              {copy.contactSubtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 text-xs">
            <a
              data-testid="landing-contact-email"
              href="mailto:worklife.information@gmail.com"
              className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#101A2B] flex items-center gap-2.5 text-[#0B1F3A] dark:text-white hover:border-[#0D9488] transition-colors no-underline"
            >
              <Mail className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
              <div>
                <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                  {copy.contactEmailLabel}
                </span>
                <span className="font-mono font-bold">worklife.information@gmail.com</span>
              </div>
            </a>

            <div className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#101A2B] flex items-center gap-2.5 text-[#0B1F3A] dark:text-white">
              <Phone className="w-4 h-4 text-[#D97706] shrink-0" />
              <div>
                <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                  {copy.contactPhoneLabel}
                </span>
                <span className="font-mono font-bold">+994 XX XXX XX XX</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200/80 dark:border-slate-800/80 py-4 px-6">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>{copy.footerNote}</span>
            <span className="font-mono">AZ · TR · RU · EN</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
