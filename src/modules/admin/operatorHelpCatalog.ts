import type { AdminHelpModalContent } from './AdminInfoHelpButton.tsx';

export type OperatorHelpKey =
  // Zone 1 — Left Sidebar
  | 'sidebar_profile'
  | 'nav_panel'
  | 'nav_support_chats'
  | 'nav_sip_calls'
  | 'nav_dispatch'
  | 'nav_tickets'
  | 'nav_worker_issues'
  | 'nav_customer_queries'
  | 'nav_receipt_issues'
  | 'nav_disputed_orders'
  | 'nav_live_map'
  | 'nav_daily_tasks'
  | 'nav_templates'
  | 'nav_profile'
  | 'nav_signout'
  // Zone 2 — Top Header
  | 'header_search'
  | 'header_urgent'
  | 'header_refresh'
  | 'header_sip_status'
  // Zone 3 — KPI Cards
  | 'kpi_calls'
  | 'kpi_tickets'
  | 'kpi_orders'
  | 'kpi_completed'
  // Zone 4 — Queue & Active Chat
  | 'section_queue'
  | 'btn_new_ticket'
  | 'filter_all'
  | 'filter_calls'
  | 'filter_chats'
  | 'filter_workers'
  | 'filter_billing'
  | 'btn_ticket_reply'
  | 'btn_ticket_call'
  | 'btn_ticket_accept'
  | 'section_chat'
  | 'btn_sip_call'
  | 'btn_chat_dispatch'
  | 'btn_resolve_ticket'
  | 'btn_quick_replies'
  | 'btn_format_bold'
  | 'btn_format_italic'
  | 'btn_send_chat'
  // Zone 5 — Management & Coordination
  | 'section_coordination'
  | 'coord_hierarchy'
  | 'coord_escalation'
  | 'coord_quick_actions'
  | 'btn_escalate_shift'
  | 'btn_escalate_coo'
  | 'btn_escalate_tech'
  | 'btn_dispatch_order'
  | 'btn_assign_worker'
  | 'btn_check_receipt'
  | 'btn_urgent_calls'
  | 'btn_dispatchers_group'
  // Sub-Module Views
  | 'sub_sip_calls'
  | 'sub_dispatch'
  | 'sub_tickets'
  | 'sub_worker_issues'
  | 'sub_customer_queries'
  | 'sub_receipt_issues'
  | 'sub_disputed_orders'
  | 'sub_live_map'
  | 'sub_daily_tasks'
  | 'sub_templates'
  | 'sub_telemetry'
  | 'sub_profile';

const A = '#F59E0B';

export const OPERATOR_HELP_CATALOG: Record<OperatorHelpKey, AdminHelpModalContent> = {
  // ZONE 1 — LEFT SIDEBAR
  sidebar_profile: {
    title: 'Operator Profil Kartı',
    badge: 'Sol Menyu',
    accentHex: A,
    whatItDoes:
      'Hazırda sistemə daxil olmuş operatorun adını, loqinini, iş növbəsi saatlarını və canlı onlayn statusunu göstərir.',
    usageExample: 'Növbənin düzgün aktiv olduğunu və hesabınızın canlı rejimdə işlədiyini buradan təsdiqləyin.',
  },
  nav_panel: {
    title: 'Baş Panel',
    badge: 'Əsas Bölmə',
    accentHex: A,
    whatItDoes:
      'Bütün əsas göstəriciləri (KPI), canlı müraciət növbəsini, aktiv çat pəncərəsini və koordinasiya blokunu tək ekranda açır.',
    usageExample: 'Gündəlik növbə zamanı əsas iş ekranı kimi istifadə edin və digər bölmələrdən bura qayıdın.',
  },
  nav_support_chats: {
    title: 'Canlı Çatlar',
    badge: 'Əməliyyat',
    accentHex: A,
    whatItDoes:
      'İşsahibləri, ustalar, marketlər və kuryerlərlə real-vaxt rejimində gedən bütün dəstək yazışmalarını geniş görünüşdə açır.',
    usageExample: 'Birdən çox müraciətə eyni anda ardıcıl cavab vermək üçün bu bölməyə keçin.',
  },
  nav_sip_calls: {
    title: 'Zənglər & SIP Telefon',
    badge: 'Rabitə',
    accentHex: A,
    whatItDoes:
      'Brauzerdən birbaşa səsli SIP zəng başlatmaq, aktiv zəngi bitirmək və bütün gələn/gedən zəng tarixçəsinə baxmaq üçündür.',
    usageExample: 'Təcili gecikmə olduqda nömrəni daxil edib usta və ya işsahibi ilə səsli əlaqə saxlayın.',
  },
  nav_dispatch: {
    title: 'Sifarişlər & Dispetçer',
    badge: 'Dispetçer',
    accentHex: A,
    whatItDoes:
      'Aktiv iş elanlarını, kuryer çağırışlarını və market material sifarişlərini izləmək, statusu yeniləmək və təyinat aparmaq bölməsidir.',
    usageExample: 'Gecikən sifarişin statusunu “Yoldadır” olaraq yeniləyin və ya kuryer çağırışını tamamlayın.',
  },
  nav_tickets: {
    title: 'Müraciətlər & Biletlər',
    badge: 'Nəzarət',
    accentHex: A,
    whatItDoes:
      'Bütün açıq, gözləmədə, qəbul edilmiş və həll olunmuş müraciət biletlərini, həmçinin aktiv eskalasiyaları bir siyahıda göstərir.',
    usageExample: 'Status filtrləri ilə həll olunmamış biletləri seçib nəzarətdə saxlayın.',
  },
  nav_worker_issues: {
    title: 'Usta Problemləri',
    badge: 'Dəstək Modulu',
    accentHex: A,
    whatItDoes:
      'Yalnız ustalardan gələn müraciətləri və qeydiyyatlı ustalar siyahısını (onlayn/oflayn statusla) cəmləşdirir.',
    usageExample: 'Usta sifarişi tapa bilmirsə və ya ünvan problemi yaşayırsa, onu buradan yoxlayıb işə təyin edin.',
  },
  nav_customer_queries: {
    title: 'Müştəri Sorğuları',
    badge: 'Dəstək Modulu',
    accentHex: A,
    whatItDoes:
      'İşsahiblərindən və marketlərdən gələn sorğuları, eləcə də istifadəçi təklif və şikayətlərini ayrıca göstərir.',
    usageExample: 'Müştərinin yazdığı şikayətə baxıb dərhal rəsmi cavab və ya yönləndirmə verin.',
  },
  nav_receipt_issues: {
    title: 'Sorunlu Qaimələr',
    badge: 'Dəstək Modulu',
    accentHex: A,
    whatItDoes:
      'Çatışmayan və ya göndərilməmiş qaimələri avtomatik aşkarlayır və bir kliklə yenidən yaradıb göndərməyə imkan verir.',
    usageExample: 'Qaimə şikayəti daxil olduqda siyahıdan müvafiq əməliyyatı tapıb “Qaiməni Yenidən Yarat” düyməsini basın.',
  },
  nav_disputed_orders: {
    title: 'Mübahisəli Sifarişlər',
    badge: 'Dəstək Modulu',
    accentHex: A,
    whatItDoes:
      'İşsahibi və usta arasında yaranan mübahisələr üzrə rəsmi araşdırma qərarını qeydiyyata almaq və tarixçəni görmək üçündür.',
    usageExample: 'Hər iki tərəflə danışdıqdan sonra “Razılıq əldə olundu” və ya uyğun qərarı qeyd edin.',
  },
  nav_live_map: {
    title: 'Canlı Xəritə (Dispetçer)',
    badge: 'Xəritə',
    accentHex: A,
    whatItDoes:
      'Açıq elanları, təcili çağırışları, aktiv kuryerləri və marketləri Bakı / Azərbaycan radarında koordinatları ilə canlı göstərir.',
    usageExample: 'Təcili çağırışa ən yaxın kuryeri və ya marketi müəyyən etmək üçün nöqtələrin üzərinə klikləyin.',
  },
  nav_daily_tasks: {
    title: 'Gündəlik Tapşırıqlar',
    badge: 'Növbə',
    accentHex: A,
    whatItDoes:
      'Operatorun öz növbəsi ərzində icra etməli olduğu işlərin və təcili yoxlamaların siyahısını saxlayır.',
    usageExample: '“Növbə sonu hesabatını yoxla” kimi qeyd əlavə edib icra etdikdən sonra işarələyin.',
  },
  nav_templates: {
    title: 'Şablonlar & Sürətli Cavablar',
    badge: 'Sürət',
    accentHex: A,
    whatItDoes:
      'Tez-tez istifadə olunan hazır cavab mətnlərini yaratmaq, silmək və birbaşa çat pəncərəsinə köçürmək üçündür.',
    usageExample: 'Gecikmə və ya kuryer təsdiqi üçün standart cavab yaradıb vaxt itirmədən göndərin.',
  },
  nav_profile: {
    title: 'Ayarlar & Profil',
    badge: 'Hesab',
    accentHex: A,
    whatItDoes:
      'Operatorun şəxsi hesab məlumatlarını, icra sayını və Admin tərəfindən verilmiş 20 RBAC icazəsini göstərir.',
    usageExample: 'Hansı bölmələrdə əməliyyat hüququnuzun açıq olduğunu buradan yoxlayın.',
  },
  nav_signout: {
    title: 'Çıxış',
    badge: 'Təhlükəsizlik',
    accentHex: A,
    whatItDoes:
      'Operator sessiyasını təhlükəsiz şəkildə bağlayır və sizi giriş ekranına qaytarır.',
    usageExample: 'Növbəniz bitdikdə və ya kompüterdən uzaqlaşdıqda mütləq çıxış edin.',
  },

  // ZONE 2 — TOP HEADER
  header_search: {
    title: 'Qlobal Axtarış Çubuğu',
    badge: 'Üst Panel',
    accentHex: A,
    whatItDoes:
      'Ad, telefon, bilet nömrəsi (#), sifariş kodu və ya elan mövzusu üzrə növbəni və alt bölmələri canlı süzgəcdən keçirir.',
    usageExample: 'Məsələn, “#5021” və ya “santexnik” yazaraq lazımi müraciəti dərhal tapın.',
  },
  header_urgent: {
    title: 'Təcili Sayğacı',
    badge: 'Xəbərdarlıq',
    accentHex: A,
    whatItDoes:
      'Təcili elanların, aktiv kuryer çağırışlarının, təcili biletlərin və açıq eskalasiyaların cəmini göstərir.',
    usageExample: 'Üzərinə kliklədikdə birbaşa təcili filtrli Dispetçer ekranı açılır.',
  },
  header_refresh: {
    title: 'Yenilə (Bulud Sinxronizasiyası)',
    badge: 'Sinxron',
    accentHex: A,
    whatItDoes:
      'Ekran məlumatlarını yeniləyir və bulud serveri ilə canlı sinxronizasiyanı məcburi işə salır.',
    usageExample: 'Şəbəkə zəiflədikdən sonra ən son müraciət və sifarişləri gətirmək üçün basın.',
  },
  header_sip_status: {
    title: 'Səsli Zəng (SIP) Statusu',
    badge: 'Rabitə',
    accentHex: A,
    whatItDoes:
      'Operatorun səsli SIP zəng xəttini “Aktiv” və ya “Fasilə” rejiminə keçirir.',
    usageExample: 'Qısa fasilə zamanı klikləyib “Fasilə” edin, qayıtdıqda yenidən aktivləşdirin.',
  },

  // ZONE 3 — KPI CARDS
  kpi_calls: {
    title: 'Gələn Zənglər (SIP)',
    badge: 'KPI Göstəricisi',
    accentHex: A,
    whatItDoes:
      'Növbə ərzində qeydə alınmış ümumi SIP zəng sayını, növbədə gözləyənləri və cavab faizini göstərir.',
    usageExample: 'Kartın üzərinə kliklədikdə Zənglər & SIP Telefon mərkəzi açılır.',
  },
  kpi_tickets: {
    title: 'Gözləyən Müraciətlər',
    badge: 'KPI Göstəricisi',
    accentHex: A,
    whatItDoes:
      'Cavab və ya qəbul gözləyən açıq biletlərin sayını, təcili müraciətləri və orta cavab müddətini göstərir.',
    usageExample: 'Kartı açaraq gözləyən müraciətləri dərhal nəzarətə götürün.',
  },
  kpi_orders: {
    title: 'İcra Olunan Problemlər',
    badge: 'KPI Göstəricisi',
    accentHex: A,
    whatItDoes:
      'Hazırda icrada olan sifarişləri, təyin edilmiş işləri və qəbul olunmuş dəstək müraciətlərini cəmləyir.',
    usageExample: 'Mübahisəli və ya icradakı işlərin siyahısına keçmək üçün üzərinə klikləyin.',
  },
  kpi_completed: {
    title: 'Həll Olunmuş (Bugün)',
    badge: 'KPI Göstəricisi',
    accentHex: A,
    whatItDoes:
      'Tamamlanmış sifarişlərin, bitmiş işlərin və bağlanmış müraciətlərin cəmini, eləcə də məmnuniyyət faizini göstərir.',
    usageExample: 'Həll olunmuş biletlərin arxivinə baxmaq üçün bu kartı açın.',
  },

  // ZONE 4 — QUEUE & ACTIVE CHAT
  section_queue: {
    title: 'Canlı Dəstək & Problem Növbəsi',
    badge: 'Sol Panel',
    accentHex: A,
    whatItDoes:
      'İstifadəçilərdən, ustalardan və marketlərdən gələn bütün canlı müraciətləri vaxt ardıcıllığı ilə göstərir.',
    usageExample: 'İstənilən kartı seçdikdə sağ pəncərədə həmin şəxslə söhbət və əməliyyat düymələri açılır.',
  },
  btn_new_ticket: {
    title: 'Yeni Müraciət (+ Yeni)',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes:
      'Telefon və ya kənar kanaldan daxil olmuş problemi sistemdə rəsmi bilet kimi qeydiyyata alır.',
    usageExample: 'İstifadəçi sizə zəng edib problem dedikdə, adı, rolu və mövzusu ilə yeni bilet yaradın.',
  },
  filter_all: {
    title: 'Hamısı',
    badge: 'Filtr',
    accentHex: A,
    whatItDoes: 'Kanal və mövzudan asılı olmayaraq bütün aktiv və keçmiş müraciətləri göstərir.',
    usageExample: 'Ümumi növbəyə tam nəzarət etmək üçün bu filtri seçili saxlayın.',
  },
  filter_calls: {
    title: 'Zənglər',
    badge: 'Filtr',
    accentHex: A,
    whatItDoes: 'Yalnız səsli SIP zəng kanalı ilə daxil olmuş biletləri ayırır.',
    usageExample: 'Zəng nəticəsində yaranmış açıq problemləri sürətli tapmaq üçün basın.',
  },
  filter_chats: {
    title: 'Yazışmalar',
    badge: 'Filtr',
    accentHex: A,
    whatItDoes: 'Tətbiq daxilindən canlı çat yazışması ilə gələn müraciətləri göstərir.',
    usageExample: 'Oxunmamış yazılı mesajlara fokuslanmaq üçün bu filtri seçin.',
  },
  filter_workers: {
    title: 'Usta Sorğuları',
    badge: 'Filtr',
    accentHex: A,
    whatItDoes: 'Yalnız usta rolundakı istifadəçilərin göndərdiyi müraciətləri süzgəcdən keçirir.',
    usageExample: 'Ustanın ünvan, sifariş və ya material çətinliklərini tez görmək üçün klikləyin.',
  },
  filter_billing: {
    title: 'Qaimə/Ödəniş',
    badge: 'Filtr',
    accentHex: A,
    whatItDoes: 'Qaimə, çek və ödəniş mövzulu müraciətləri ayrıca siyahıya çıxarır.',
    usageExample: 'Maliyyə və ya qaimə suallarını yığcam yoxlamaq üçün seçin.',
  },
  btn_ticket_reply: {
    title: 'Cavab Yaz',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes: 'Həmin müraciəti sağ pəncərədə açır və kursoru birbaşa mesaj yazma sahəsinə fokuslayır.',
    usageExample: 'Bileti açmadan birbaşa cavab yazmağa başlamaq üçün klikləyin.',
  },
  btn_ticket_call: {
    title: 'Zəng Et',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes: 'Seçilmiş müraciət sahibinə birbaşa SIP səsli zəngi başladır və sistem qeydi əlavə edir.',
    usageExample: 'Yazışma ilə həll olunmayan təcili vəziyyətdə istifadəçi ilə canlı danışın.',
  },
  btn_ticket_accept: {
    title: 'Qəbul Et',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes:
      'Müraciəti öz üzərinizə götürür, statusunu “Qəbul edildi” edir və istifadəçiyə avtomatik təsdiq mesajı göndərir.',
    usageExample: 'Yeni daxil olan açıq biletə ilk reaksiya kimi bu düyməni basın.',
  },
  section_chat: {
    title: 'Aktiv Dəstək & Rabitə Pəncərəsi',
    badge: 'Sağ Panel',
    accentHex: A,
    whatItDoes:
      'Seçilmiş müraciət üzrə tam yazışma tarixçəsini, sistem qeydlərini və birbaşa zəng/yönləndirmə əməliyyatlarını göstərir.',
    usageExample: 'Mesajlar tətbiqdəki istifadəçi ekranı ilə real-vaxtda sinxron yenilənir.',
  },
  btn_sip_call: {
    title: 'SIP Zəng Et / Bitir',
    badge: 'Rabitə Düyməsi',
    accentHex: A,
    whatItDoes:
      'Aktiv söhbətdəki şəxsə səsli SIP zəng başladır. Zəng zamanı canlı taymer, mikrofon söndürmə və bitirmə paneli açılır.',
    usageExample: 'Təcili təsdiqləmə üçün zəng edin; bitirdikdə müddət avtomatik jurnala yazılır.',
  },
  btn_chat_dispatch: {
    title: 'Dispetçerə Yönləndir',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes:
      'Açıq iş elanı varsa usta təyinatı pəncərəsini, yoxdursa market sifariş yönləndirmə modalını açır.',
    usageExample: 'Usta gecikdikdə başqa usta təyin edib sifarişi dərhal yönləndirin.',
  },
  btn_resolve_ticket: {
    title: 'Problemi Həll Et / Yenidən Aç',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes:
      'Müraciəti “Həll edildi” statusuna keçirərək tamamlanmış siyahıya salır. Lazım olarsa yenidən aça bilərsiniz.',
    usageExample: 'İstifadəçi təsdiq etdikdən sonra bileti bağlamaq üçün basın.',
  },
  btn_quick_replies: {
    title: 'Hazır Cavablar',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes: 'Yaddaşdakı şablon mesajları açır; birini seçdikdə mətn avtomatik yazı sahəsinə düşür.',
    usageExample: 'Standart “Dispetçerlə dəqiqləşdirmə” mesajını bir kliklə yazın.',
  },
  btn_format_bold: {
    title: 'Qalın Mətn (B)',
    badge: 'Formatlama',
    accentHex: A,
    whatItDoes: 'Mesajdakı vacib sözləri və ya rəqəmləri **qalın** format işarələri ilə əhatə edir.',
    usageExample: 'Sifariş kodunu və ya vaxtı vurğulamaq üçün istifadə edin.',
  },
  btn_format_italic: {
    title: 'Kursiv Mətn (I)',
    badge: 'Formatlama',
    accentHex: A,
    whatItDoes: 'Yazılan mətni *kursiv* format işarələri ilə əhatə edərək yumşaq vurğu yaradır.',
    usageExample: 'Əlavə izah və ya qeydləri fərqləndirmək üçün basın.',
  },
  btn_send_chat: {
    title: 'Göndər',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes:
      'Yazdığınız mesajı dərhal istifadəçiyə göndərir, bulud bazasına yazır və audit jurnalında qeydiyyata alır.',
    usageExample: 'Enter düyməsi ilə də sürətli göndərə bilərsiniz.',
  },

  // ZONE 5 — MANAGEMENT & COORDINATION
  section_coordination: {
    title: 'İdarə Heyəti Kooperasiyası & Dispetçer Koordinasiyası',
    badge: 'Koordinasiya Mərkəzi',
    accentHex: A,
    whatItDoes:
      'Növbənin idarə strukturunu, rəhbərliyə eskalasiya kanallarını və sürətli dispetçer əməliyyatlarını 3 nizamlı blokda birləşdirir.',
    usageExample: 'Adi sorğuları çatla, ağır və ya gecikən problemləri isə bu blokdan rəhbərliklə koordinasiya edin.',
  },
  coord_hierarchy: {
    title: 'İdarə Strukturu & Növbə Heyəti',
    badge: 'Təşkilati Struktur',
    accentHex: A,
    whatItDoes:
      'Növbədə olan rəhbərlik səviyyəsini (1-ci pillə) və aktiv operator/dispetçer heyətini (2-ci pillə) canlı statusları ilə göstərir.',
    usageExample: 'İstənilən kartı kliklədikdə bütün növbə qrupu və icra sayları modalda açılır.',
  },
  coord_escalation: {
    title: 'İdarə Heyətinə Eskalasiya',
    badge: 'Təcili Ötürmə',
    accentHex: A,
    whatItDoes:
      'Operator səlahiyyətini aşan və ya təcili müdaxilə tələb edən halları bir kliklə uyğun rəhbərlik pilləsinə yönəldir.',
    usageExample: 'Hər eskalasiya həm rəsmi məktub/xəta qeydi yaradır, həm də aktiv biletə sistem qeydi kimi düşür.',
  },
  coord_quick_actions: {
    title: 'Sürətli Dispetçer Əməliyyatları',
    badge: 'Əməliyyat Qısa Yolları',
    accentHex: A,
    whatItDoes:
      'Operatorun növbə boyunca ən çox istifadə etdiyi 5 əsas dispetçer əməliyyatını tək səliqəli qrupda saxlayır.',
    usageExample: 'Sifariş yönləndirmə, usta təyinatı, qaimə yoxlaması və təcili çağırışlara birbaşa keçin.',
  },
  btn_escalate_shift: {
    title: 'Növbə Rəhbərinə Göndər',
    badge: 'Eskalasiya (1-ci Pillə)',
    accentHex: A,
    whatItDoes:
      'Aktiv problemi Növbə Rəhbərinə rəsmi eskalasiya edir, biletə sistem qeydi yazır və bildiriş siyahısına əlavə edir.',
    usageExample: 'Usta 20+ dəqiqə gecikdikdə və ya müştəri narazı qaldıqda Növbə Rəhbərinə ötürün.',
  },
  btn_escalate_coo: {
    title: 'COO / Əməliyyat Rəhbərinə Eskalasiya',
    badge: 'Eskalasiya (Ali Pillə)',
    accentHex: A,
    whatItDoes:
      'Ciddi qayda pozuntusu və ya kritik şikayəti birbaşa Əməliyyat Rəhbərinə (COO) rəsmi eskalasiya məktubu kimi göndərir.',
    usageExample: 'Yalnız Növbə Rəhbərinin həll edə bilmədiyi kritik hallar üçün istifadə edin.',
  },
  btn_escalate_tech: {
    title: 'Texniki Dəstəyə Bildir',
    badge: 'Telemetriya & Xəta',
    accentHex: A,
    whatItDoes:
      'Sistem sürəti, xəta jurnalı və texniki baxım rejimi bölməsini açır; texniki problem olduqda xəta qeydi yaradır.',
    usageExample: 'Xəritə donduqda və ya bildirişlər gecikdikdə texniki statusu buradan yoxlayın.',
  },
  btn_dispatch_order: {
    title: 'Sifariş Yönləndir',
    badge: 'Sürətli Əməliyyat',
    accentHex: A,
    whatItDoes:
      'Market material sifarişinin statusunu dəyişib kuryerə və ya təhvil mərhələsinə yönləndirmə pəncərəsini açır.',
    usageExample: 'Hazır bağlamanın kuryerə verildiyini təsdiqləyib “Yoldadır” statusuna keçirin.',
  },
  btn_assign_worker: {
    title: 'Usta Təyin Et',
    badge: 'Sürətli Əməliyyat',
    accentHex: A,
    whatItDoes:
      'Açıq iş elanına qeydiyyatlı ustanı birbaşa təyin edir və təsdiqləyərək hər iki tərəfə sinxronlaşdırır.',
    usageExample: 'Təcili kran və ya elektrik işinə boş olan ustanı manual təyin edin.',
  },
  btn_check_receipt: {
    title: 'Qaiməni Yoxla',
    badge: 'Sürətli Əməliyyat',
    accentHex: A,
    whatItDoes:
      'Sorunlu Qaimələr bölməsini açaraq çatışmayan və ya xətalı sənədləri dərhal yoxlamağa imkan verir.',
    usageExample: 'Ödəniş və ya qaimə şikayəti olduqda birbaşa bu düymədən keçin.',
  },
  btn_urgent_calls: {
    title: 'Təcili Çağırışlar',
    badge: 'Sürətli Əməliyyat',
    accentHex: A,
    whatItDoes: 'Dispetçer bölməsini yalnız “Təcili” filtri aktiv vəziyyətdə açır.',
    usageExample: 'Vaxt itirmədən ən yüksək prioritetli elan və çağırışları idarə edin.',
  },
  btn_dispatchers_group: {
    title: 'Dispetçer Qrupu',
    badge: 'Heyət Siyahısı',
    accentHex: A,
    whatItDoes:
      'Sistemdəki bütün dispetçer və dəstək operatorlarının loqin, növbə saatları və icra saylarını göstərir.',
    usageExample: 'Yüklü saatlarda hansı həmkarınızın aktiv olduğunu yoxlayın.',
  },

  // SUB-MODULE VIEWS
  sub_sip_calls: {
    title: 'SIP Telefon Mərkəzi',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Yeni səsli SIP zəng yığmaq və bütün tamamlanmış/aktiv zənglərin jurnalını izləmək bölməsidir.',
    usageExample: 'Sağdakı tarixçədən əvvəlki zənglərin müddətini və istiqamətini yoxlayın.',
  },
  sub_dispatch: {
    title: 'Sifarişlər & Dispetçer Nəzarəti',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Kuryer çağırışları, iş elanları və market sifarişlərini paralel idarə edən tam dispetçer ekranıdır.',
    usageExample: '“Yalnız Təcili” düyməsi ilə kritik çağırışları ayırın.',
  },
  sub_tickets: {
    title: 'Müraciətlər & Eskalasiya Tarixçəsi',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Status filtrli tam bilet siyahısını və həll gözləyən aktiv eskalasiyaları göstərir.',
    usageExample: 'Həll olunmuş eskalasiyanı “Həll et” düyməsi ilə bağlayın.',
  },
  sub_worker_issues: {
    title: 'Usta Problemləri & Kataloqu',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Usta müraciətlərini və 8-rəqəmli ID/şəhər axtarışı ilə ustalar siyahısını birləşdirir.',
    usageExample: 'Ustanı tapıb “İşə Təyin Et” düyməsi ilə açıq elana bağlayın.',
  },
  sub_customer_queries: {
    title: 'Müştəri Sorğuları & Təkliflər',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'İşsahibi/market biletlərini və tətbiqdən göndərilən təklif-şikayətləri göstərir.',
    usageExample: 'İstifadəçi təkliflərini izləyib xidmət keyfiyyətini təkmilləşdirin.',
  },
  sub_receipt_issues: {
    title: 'Sorunlu Qaimələr Diaqnostikası',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Sistemdə qaiməsi çatışmayan əməliyyatları tapır və yenidən buraxmağa imkan verir.',
    usageExample: '“Qaiməni Yenidən Yarat” düyməsini basaraq sənədi dərhal bərpa edin.',
  },
  sub_disputed_orders: {
    title: 'Mübahisəli Sifarişlər & Qərarlar',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Rəsmi arbitraj və ya razılaşma qərarlarını daimi tarixçəyə yazır.',
    usageExample: 'Sifariş №-si, qərar növü və qısa xülasə yazıb “Qərarı Saxla” düyməsini basın.',
  },
  sub_live_map: {
    title: 'Canlı Dispetçer Radarı',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Bakı və Azərbaycan üzrə açıq elanları, təcili nöqtələri, kuryerləri və marketləri üst-üstə düşmədən göstərir.',
    usageExample: 'İstənilən nöqtəyə klikləyərək dəqiq koordinat və ünvana baxın.',
  },
  sub_daily_tasks: {
    title: 'Gündəlik Növbə Tapşırıqları',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Normal və ya təcili prioritetli operator tapşırıqlarını əlavə edir, tamamlayır və silir.',
    usageExample: 'Növbə təhvilində bitməmiş işləri növbəti operatora aydın saxlayın.',
  },
  sub_templates: {
    title: 'Hazır Cavab Şablonları',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Kateqoriya üzrə tez-tez işlənən cavab mətnlərini idarə etmək üçündür.',
    usageExample: '“Çata əlavə et” düyməsi ilə şablonu birbaşa Baş Panel çatına köçürün.',
  },
  sub_telemetry: {
    title: 'Texniki Dəstək & Telemetriya',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'CPU, RAM, Ping göstəricilərini, texniki baxım rejimini və açıq xəta qeydlərini idarə edir.',
    usageExample: 'Xəta yarandıqda “Texniki Xəta Bildir” basın və ya həll olunmuşları təmizləyin.',
  },
  sub_profile: {
    title: 'Operator Profili & 20 İcazə',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Hesab məlumatlarını və RBAC üzrə açıq/bağlı olan bütün 20 vəzifə icazəsini göstərir.',
    usageExample: 'Hər icazənin sağındakı sual işarəsini basaraq onun ətraflı təsvirini oxuya bilərsiniz.',
  },
};
