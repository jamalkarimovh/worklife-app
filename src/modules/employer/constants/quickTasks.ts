import type { LanguageCode } from '../../../core/countryConfig.ts';
import type { ProfessionId } from '../../../services/worklifeStore.ts';

export const QUICK_TASKS_BY_PROFESSION: Record<ProfessionId, Record<LanguageCode, string[]>> = {
  electrician: {
    az: ['Avtomat qoruyucu dəyişimi', '3 rozetka quraşdırılması', 'Lüstr və gizli işıq montajı'],
    ru: ['Замена автомата защиты', 'Установка 3 розеток', 'Монтаж люстры и подсветки'],
    en: ['Circuit breaker replacement', 'Install 3 wall outlets', 'Chandelier & LED mounting'],
  },
  plumber: {
    az: ['Su sızmasının aradan qaldırılması', 'Kran və sifon dəyişimi', 'Kombi xəttinin təmiri'],
    ru: ['Устранение утечки воды', 'Замена смесителя и сифона', 'Ремонт линии комби'],
    en: ['Fix water leak', 'Replace faucet and trap', 'Repair boiler water line'],
  },
  internet: {
    az: ['Wi-Fi router və gücləndirici quraşdırma', 'Cat6 kabel çəkilişi', 'Fiber modem köçürülməsi'],
    ru: ['Настройка Wi-Fi роутера', 'Прокладка кабеля Cat6', 'Перенос оптоволоконного модема'],
    en: ['Wi-Fi router & extender setup', 'Cat6 LAN cabling', 'Relocate fiber modem'],
  },
  hvac: {
    az: ['Kombi təzyiq və yuyulma', 'Kondisioner qaz vurulması', 'Kondisioner daxili blok təmizliyi'],
    ru: ['Промывка и давление комби', 'Заправка кондиционера фреоном', 'Чистка внутреннего блока'],
    en: ['Boiler flush & pressure check', 'AC refrigerant refill', 'AC indoor unit cleaning'],
  },
  handyman: {
    az: ['Qapı kilidinin dəyişdirilməsi', 'Şkaf / mebel yığılması', 'Karniz və TV asılqanı montajı'],
    ru: ['Замена дверного замка', 'Сборка шкафа и мебели', 'Монтаж карниза и ТВ-кронштейна'],
    en: ['Door lock replacement', 'Furniture assembly', 'Curtain rod & TV wall mount'],
  },
  cleaning: {
    az: ['Mənzilin ümumi təmizliyi', 'Təmir sonrası dərin təmizlik', 'Ofis otaqlarının təmizliyi'],
    ru: ['Генеральная уборка квартиры', 'Уборка после ремонта', 'Уборка офисных помещений'],
    en: ['Full apartment cleaning', 'Post-renovation deep clean', 'Office room cleaning'],
  },
  construction: {
    az: ['Alçıpan tavan və arakəsmə', 'Kafel-metlax döşənməsi', 'Divar kağızı və boya işləri'],
    ru: ['Потолок и перегородка из гипсокартона', 'Укладка плитки', 'Поклейка обоев и покраска'],
    en: ['Drywall partition & ceiling', 'Ceramic tile installation', 'Wall painting & wallpaper'],
  },
  auto_service: {
    az: ['Kompüter diaqnostikası', 'Akkumulyator və starter təmiri', 'Səyyar təkər və yağ servisi'],
    ru: ['Компьютерная диагностика', 'Ремонт генератора и стартера', 'Выездной шиномонтаж'],
    en: ['OBD diagnostics', 'Battery & starter repair', 'Mobile tire & oil service'],
  },
  logistics_moving: {
    az: ['2 otaqlı mənzilin köçürülməsi', 'Böyük mebel və texnika daşıma', 'Bakı daxili sürətli yük furqonu'],
    ru: ['Переезд 2-комнатной квартиры', 'Перевозка мебели и техники', 'Грузовой фургон по Баку'],
    en: ['2-bedroom apartment move', 'Heavy furniture transport', 'Express Baku cargo van'],
  },
  it_digital: {
    az: ['Noutbuk format və termopasta', 'Ofis server və şəbəkə sazlaması', 'POS kassa və 1C quraşdırma'],
    ru: ['Настройка ноутбука и термопаста', 'Настройка офисного сервера', 'Установка POS и 1С'],
    en: ['Laptop tune-up & OS install', 'Office server & LAN setup', 'POS & ERP configuration'],
  },
  accounting_legal: {
    az: ['Aylıq vergi və DSMF bəyannaməsi', 'ƏMAS əmək müqaviləsi rəsmiləşməsi', 'e-Qaimə və VÖEN məsləhəti'],
    ru: ['Ежемесячная отчетность НДС и ГФСЗ', 'Оформление договора в ƏMAS', 'Консультация по e-Qaimə и ВОЕН'],
    en: ['Monthly tax & DSMF filing', 'ƏMAS employment contract setup', 'e-Qaimə & VÖEN advisory'],
  },
  appliance_repair: {
    az: ['Paltaryuyan maşın qızdırıcı təmiri', 'Soyuducu qaz və termostat', 'Qabyuyan su boşaltma nasosu'],
    ru: ['Ремонт стиральной машины', 'Заправка холодильника фреоном', 'Насос посудомоечной машины'],
    en: ['Washing machine heater fix', 'Fridge thermostat & gas', 'Dishwasher drain pump'],
  },
  security_cctv: {
    az: ['4 IP kamera və NVR montajı', 'Video domofon quraşdırılması', 'Ofis giriş turniket sazlaması'],
    ru: ['Монтаж 4 IP камер и NVR', 'Установка видеодомофона', 'Настройка контроля доступа'],
    en: ['4 IP camera & NVR setup', 'Video intercom install', 'Office access control'],
  },
  horeca_catering: {
    az: ['Ofis tədbiri üçün kofe-breyk', 'Gündəlik mətbəx və aşpaz xidməti', 'Banket üçün peşəkar ofisiantlar'],
    ru: ['Кофе-брейк для офисного мероприятия', 'Услуги повара на смену', 'Официанты на банкет'],
    en: ['Corporate coffee break', 'Shift chef staffing', 'Banquet waitstaff team'],
  },
  education_tutor: {
    az: ['İngilis dili IELTS hazırlığı', 'Full-stack proqramlaşdırma dərsi', 'Riyaziyyat və məntiq hazırlığı'],
    ru: ['Подготовка к IELTS по английскому', 'Уроки программирования', 'Математика и логика'],
    en: ['IELTS English prep', 'Software coding mentorship', 'Math & logic tutoring'],
  },
  beauty_wellness: {
    az: ['Evə gələn bərbər / saç kəsimi', 'Gəlin və tədbir vizajı', 'Peşəkar manikür və baxım'],
    ru: ['Выездной парикмахер / стрижка', 'Макияж на мероприятие', 'Маникюр и уход на дому'],
    en: ['Mobile haircut & styling', 'Event makeup artist', 'At-home manicure & care'],
  },
  gardening_agro: {
    az: ['Bağ sahəsinin budanması', 'Avtomatik damcı suvarma xətti', 'Qazon döşəmə və dərmanlama'],
    ru: ['Обрезка сада и деревьев', 'Автоматический полив', 'Укладка газона и обработка'],
    en: ['Tree pruning & garden cleanup', 'Drip irrigation setup', 'Turf & pest treatment'],
  },
  event_media: {
    az: ['Şirkət tədbiri foto/video çəkilişi', 'Məhsul kataloqu və Reels montajı', 'Konfrans səs və LED ekranı'],
    ru: ['Фото и видео корпоратива', 'Съемка каталога и монтаж Reels', 'Звук и LED экран для форума'],
    en: ['Corporate event photo/video', 'Catalog shoot & Reels edit', 'Conference AV & lighting'],
  },
};

export function getQuickTasksForProfession(
  professionId: ProfessionId,
  locale: LanguageCode
): string[] {
  const byLang = QUICK_TASKS_BY_PROFESSION[professionId] ?? QUICK_TASKS_BY_PROFESSION.electrician;
  return byLang[locale] ?? byLang.az;
}
