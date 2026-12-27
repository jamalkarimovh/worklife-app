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
  | 'sub_profile'
  // Scroll Controls
  | 'btn_panel_scroll_up'
  | 'btn_panel_scroll_down'
  | 'btn_queue_scroll'
  | 'btn_chat_scroll'
  // Live Call & Composer Extras
  | 'btn_call_mute'
  | 'btn_call_end'
  | 'btn_attach_template'
  // Sub-Module Action Buttons
  | 'btn_sip_dial'
  | 'btn_dispatch_urgent_toggle'
  | 'btn_callout_complete'
  | 'btn_callout_delete'
  | 'btn_escalation_resolve'
  | 'btn_receipt_reissue'
  | 'btn_dispute_save'
  | 'btn_task_add'
  | 'btn_task_toggle'
  | 'btn_task_delete'
  | 'btn_template_add'
  | 'btn_template_insert'
  | 'btn_template_delete'
  | 'btn_tech_report_error'
  | 'btn_tech_clear_errors'
  | 'btn_tech_maint_toggle'
  | 'btn_tech_error_resolve'
  | 'btn_map_pin_close'
  | 'btn_hierarchy_card'
  // Modals & Modal Submit Buttons
  | 'modal_new_ticket'
  | 'btn_modal_create_ticket'
  | 'modal_dispatch'
  | 'btn_modal_dispatch_submit'
  | 'modal_assign_worker'
  | 'btn_modal_assign_submit'
  | 'modal_dispatchers'
  // Settings & Themes + Real Leaflet Map Controls
  | 'settings_themes'
  | 'settings_profile_shift'
  | 'settings_workflow'
  | 'settings_security'
  | 'settings_permissions'
  | 'btn_settings_save_shift'
  | 'btn_settings_test_alert'
  | 'btn_settings_reset'
  | 'btn_map_zoom_in'
  | 'btn_map_zoom_out'
  | 'btn_map_recenter'
  | 'btn_map_style'
  | 'btn_map_filter_jobs'
  | 'btn_map_filter_couriers'
  | 'btn_map_filter_markets'
  | 'btn_map_city_jump'
  // Pro Ops Command Hub, Upgraded Map & Chat Features
  | 'nav_command_hub'
  | 'hub_tab_sla_crisis'
  | 'hub_tab_shift_reports'
  | 'hub_tab_team_sop'
  | 'hub_tab_safety_future'
  | 'btn_map_chain_route'
  | 'btn_map_heatmap'
  | 'btn_map_sos'
  | 'btn_map_quick_assign'
  | 'btn_map_region_select'
  | 'btn_chat_360'
  | 'btn_chat_tags'
  | 'btn_chat_internal_note'
  | 'btn_chat_attach_photo'
  | 'btn_chat_translate'
  | 'btn_chat_transfer'
  | 'btn_chat_merge'
  | 'btn_chat_multi_tabs'
  | 'btn_call_disposition'
  | 'btn_csv_export'
  | 'btn_shift_handover'
  | 'btn_callback_schedule'
  | 'btn_regional_broadcast'
  | 'btn_pin_qr_assist'
  | 'btn_emergency_swap'
  | 'btn_vehicle_upgrade'
  | 'btn_sos_trigger'
  | 'btn_spam_report_admin'
  | 'btn_review_dispute'
  | 'btn_team_chat_send'
  | 'btn_future_locked';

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
    usageExample: 'Hər icazənin sol üstündəki ? işarəsini basaraq onun ətraflı təsvirini oxuya bilərsiniz.',
  },

  // SCROLL CONTROLS
  btn_panel_scroll_up: {
    title: 'Paneli Yuxarı Sürüşdür',
    badge: 'Sürüşmə İdarəetməsi',
    accentHex: A,
    whatItDoes: 'Operator Panelinin əsas iş sahəsini yuxarıya — KPI kartları və başlıq hissəsinə doğru sürüşdürür.',
    usageExample: 'Aşağıdakı koordinasiya blokundan tez yuxarı qayıtmaq üçün klikləyin (siçan təkəri də işləyir).',
  },
  btn_panel_scroll_down: {
    title: 'Paneli Aşağı Sürüşdür',
    badge: 'Sürüşmə İdarəetməsi',
    accentHex: A,
    whatItDoes: 'Operator Panelinin əsas iş sahəsini aşağıya — İdarə Heyəti və Dispetçer blokuna doğru sürüşdürür.',
    usageExample: 'Müraciət sayı artdıqda aşağıdakı bölmələrə sürətli keçmək üçün klikləyin.',
  },
  btn_queue_scroll: {
    title: 'Növbə Siyahısını Sürüşdür',
    badge: 'Sürüşmə İdarəetməsi',
    accentHex: A,
    whatItDoes: 'Canlı Dəstək & Problem Növbəsi kartlarını yuxarı/aşağı və ya sağa/sola hərəkət etdirir.',
    usageExample: 'Çoxsaylı müraciət olduqda ox düymələri və ya siçan təkəri ilə rahat baxın.',
  },
  btn_chat_scroll: {
    title: 'Yazışma Sahəsini Sürüşdür',
    badge: 'Sürüşmə İdarəetməsi',
    accentHex: A,
    whatItDoes: 'Aktiv Dəstək & Rabitə Pəncərəsindəki mesaj tarixçəsini yuxarı/aşağı və ya sağa/sola sürüşdürür.',
    usageExample: 'Uzun söhbətlərdə köhnə mesajlara qayıtmaq üçün ox düymələri və ya siçan təkərini işlədin.',
  },

  // LIVE CALL & COMPOSER EXTRAS
  btn_call_mute: {
    title: 'Mikrofonu Səssiz Et / Aç',
    badge: 'SIP Zəng',
    accentHex: A,
    whatItDoes: 'Aktiv səsli zəng zamanı mikrofonunuzu müvəqqəti söndürür və ya yenidən açır.',
    usageExample: 'Dispetçerlə dəqiqləşdirmə apararkən qarşı tərəf eşitməsin deyə səssizə alın.',
  },
  btn_call_end: {
    title: 'SIP Zəngi Bitir',
    badge: 'SIP Zəng',
    accentHex: A,
    whatItDoes: 'Aktiv səsli SIP zəngi sonlandırır və zəng müddətini avtomatik tarixçəyə yazır.',
    usageExample: 'Danışıq bitdikdən sonra basın; biletə sistem qeydi əlavə olunacaq.',
  },
  btn_attach_template: {
    title: 'Şablon Əlavə Et',
    badge: 'Çat Aləti',
    accentHex: A,
    whatItDoes: 'Hazır cavab şablonları zolağını açır və seçdiyiniz mətni yazı sahəsinə yerləşdirir.',
    usageExample: 'Standart cavabı bir kliklə mesaja əlavə etmək üçün basın.',
  },

  // SUB-MODULE ACTION BUTTONS
  btn_sip_dial: {
    title: 'SIP Zəng Başlat',
    badge: 'SIP Telefon',
    accentHex: A,
    whatItDoes: 'Daxil edilmiş ad və nömrə üzrə brauzerdən canlı SIP zəng başladır.',
    usageExample: 'Nömrəni yazıb düyməni basın; aktiv zəng yuxarıda taymerlə görünəcək.',
  },
  btn_dispatch_urgent_toggle: {
    title: 'Təcili Filtr Keçidi',
    badge: 'Dispetçer',
    accentHex: A,
    whatItDoes: 'İş elanları siyahısını yalnız “Təcili” olanlar və ya hamısı arasında dəyişir.',
    usageExample: 'Kritik çağırışları tez ayırmaq üçün aktivləşdirin.',
  },
  btn_callout_complete: {
    title: 'Çağırışı Tamamla',
    badge: 'Kuryer',
    accentHex: A,
    whatItDoes: 'Aktiv kuryer çağırışını saxlayır və tamamlanmış statusuna keçirir.',
    usageExample: 'Kuryer bağlamanı təhvil verdikdən sonra klikləyin.',
  },
  btn_callout_delete: {
    title: 'Çağırışı Sil',
    badge: 'Kuryer',
    accentHex: A,
    whatItDoes: 'Səhv və ya ləğv olunmuş kuryer çağırışını siyahıdan silir.',
    usageExample: 'Təkrarlanan və ya ləğv edilən çağırışı təmizləmək üçün istifadə edin.',
  },
  btn_escalation_resolve: {
    title: 'Eskalasiyanı Həll Et',
    badge: 'Nəzarət',
    accentHex: A,
    whatItDoes: 'Rəhbərliyə ötürülmüş aktiv eskalasiyanı həll edilmiş kimi bağlayır.',
    usageExample: 'Növbə Rəhbəri və ya COO məsələni həll etdikdən sonra basın.',
  },
  btn_receipt_reissue: {
    title: 'Qaiməni Yenidən Yarat',
    badge: 'Qaimə',
    accentHex: A,
    whatItDoes: 'Çatışmayan və ya xətalı qaimə sənədini yenidən generasiya edib hesaba göndərir.',
    usageExample: 'İstifadəçi qaiməni almadığını bildirdikdə bərpa etmək üçün klikləyin.',
  },
  btn_dispute_save: {
    title: 'Mübahisə Qərarını Saxla',
    badge: 'Arbitraj',
    accentHex: A,
    whatItDoes: 'Mübahisəli sifariş üzrə verilən rəsmi qərarı daimi qeydiyyata alır.',
    usageExample: 'Hədəf №-sini, qərar növünü və qısa əsaslandırmanı yazıb saxlayın.',
  },
  btn_task_add: {
    title: 'Tapşırıq Əlavə Et',
    badge: 'Növbə',
    accentHex: A,
    whatItDoes: 'Gündəlik operator tapşırıqları siyahısına yeni bənd əlavə edir.',
    usageExample: 'Növbə ərzində unutmaq istəmədiyiniz vacib yoxlamanı qeyd edin.',
  },
  btn_task_toggle: {
    title: 'Tapşırığı Tamamla / Aç',
    badge: 'Növbə',
    accentHex: A,
    whatItDoes: 'Tapşırığı icra edilmiş kimi işarələyir və ya yenidən açıq vəziyyətə qaytarır.',
    usageExample: 'İşi bitirdikdən sonra üzərinə klikləyib işarələyin.',
  },
  btn_task_delete: {
    title: 'Tapşırığı Sil',
    badge: 'Növbə',
    accentHex: A,
    whatItDoes: 'Seçilmiş tapşırığı siyahıdan birdəfəlik silir.',
    usageExample: 'Artıq lazım olmayan qeydi silmək üçün basın.',
  },
  btn_template_add: {
    title: 'Yeni Şablon Yarat',
    badge: 'Şablonlar',
    accentHex: A,
    whatItDoes: 'Yeni hazır cavab şablonunu başlıq, kateqoriya və mətnlə yaddaşda saxlayır.',
    usageExample: 'Tez-tez yazdığınız cavabı bir dəfə yaradaraq bütün növbədə istifadə edin.',
  },
  btn_template_insert: {
    title: 'Şablonu Çata Əlavə Et',
    badge: 'Şablonlar',
    accentHex: A,
    whatItDoes: 'Şablon mətnini birbaşa Baş Panelin çat yazı sahəsinə köçürür.',
    usageExample: 'Mətni seçib göndərməzdən əvvəl istədiyiniz kimi düzəliş edə bilərsiniz.',
  },
  btn_template_delete: {
    title: 'Şablonu Sil',
    badge: 'Şablonlar',
    accentHex: A,
    whatItDoes: 'İstifadə olunmayan hazır cavab şablonunu siyahıdan silir.',
    usageExample: 'Köhnəlmiş cavab şablonunu çıxarmaq üçün basın.',
  },
  btn_tech_report_error: {
    title: 'Texniki Xəta Bildir',
    badge: 'Telemetriya',
    accentHex: A,
    whatItDoes: 'Texniki Dəstək eskalasiyası yaradır və problemi sistem xəta jurnalına yazır.',
    usageExample: 'Xəritə, çat və ya sinxronizasiya problemi olduqda dərhal bildirin.',
  },
  btn_tech_clear_errors: {
    title: 'Həll Edilmiş Xətaları Təmizlə',
    badge: 'Telemetriya',
    accentHex: A,
    whatItDoes: 'Artıq həll olunmuş xəta qeydlərini siyahıdan təmizləyir.',
    usageExample: 'Jurnalı səliqəli saxlamaq üçün həll edilmiş qeydləri təmizləyin.',
  },
  btn_tech_maint_toggle: {
    title: 'Texniki Baxım Rejimi Keçidi',
    badge: 'Telemetriya',
    accentHex: A,
    whatItDoes: 'İstifadəçilər üçün texniki baxım elan bannerini aktivləşdirir və ya söndürür.',
    usageExample: 'Planlı yenilənmə zamanı xəbərdarlıq göstərmək üçün aktiv edin.',
  },
  btn_tech_error_resolve: {
    title: 'Xətanı Həll Edilmiş Et',
    badge: 'Telemetriya',
    accentHex: A,
    whatItDoes: 'Açıq sistem xətasını həll edilmiş kimi işarələyir.',
    usageExample: 'Problem aradan qalxdıqdan sonra bu düymə ilə bağlayın.',
  },
  btn_map_pin_close: {
    title: 'Xəritə Məlumatını Bağla',
    badge: 'Xəritə',
    accentHex: A,
    whatItDoes: 'Seçilmiş radar nöqtəsinin alt məlumat kartını bağlayır.',
    usageExample: 'Xəritəyə tam baxmaq üçün kartı gizlədin.',
  },
  btn_hierarchy_card: {
    title: 'Növbə Heyəti Kartı',
    badge: 'İdarə Strukturu',
    accentHex: A,
    whatItDoes: 'Rəhbərlik və ya operator heyəti üzvünün canlı statusunu göstərir.',
    usageExample: 'Kliklədikdə bütün dispetçer və operatorların tam siyahısı açılır.',
  },

  // MODALS & MODAL SUBMIT BUTTONS
  modal_new_ticket: {
    title: 'Yeni Müraciət Pəncərəsi',
    badge: 'Modal',
    accentHex: A,
    whatItDoes: 'İstifadəçi, usta, market və ya kuryerdən gələn yeni müraciəti sistemdə rəsmi bilet kimi açır.',
    usageExample: 'Ad, rol, kateqoriya, kanal və mövzunu doldurub “Müraciəti Yarat” düyməsini basın.',
  },
  btn_modal_create_ticket: {
    title: 'Müraciəti Yarat',
    badge: 'Modal Düyməsi',
    accentHex: A,
    whatItDoes: 'Daxil etdiyiniz məlumatlarla yeni dəstək biletini yaradır və canlı növbəyə əlavə edir.',
    usageExample: 'Yaradıldıqdan sonra bilet avtomatik sağ çat pəncərəsində açılır.',
  },
  modal_dispatch: {
    title: 'Sifariş Yönləndirmə Pəncərəsi',
    badge: 'Modal',
    accentHex: A,
    whatItDoes: 'Seçilmiş market material sifarişinin statusunu dəyişib növbəti mərhələyə yönləndirir.',
    usageExample: 'Sifarişi və yeni statusu seçib təsdiqləyin.',
  },
  btn_modal_dispatch_submit: {
    title: 'Sifarişi Yenilə & Yönləndir',
    badge: 'Modal Düyməsi',
    accentHex: A,
    whatItDoes: 'Seçilmiş sifarişin yeni statusunu bütün cihazlarda dərhal sinxronlaşdırır.',
    usageExample: 'Aktiv biletə yönləndirmə haqqında sistem qeydi də yazılır.',
  },
  modal_assign_worker: {
    title: 'Usta Təyinatı Pəncərəsi',
    badge: 'Modal',
    accentHex: A,
    whatItDoes: 'Açıq iş elanına qeydiyyatlı ustanı birbaşa təyin etmək üçün açılır.',
    usageExample: 'Üst siyahıdan elanı, alt siyahıdan isə ustanı seçin.',
  },
  btn_modal_assign_submit: {
    title: 'Ustanı Təyin Et & Sinxronlaşdır',
    badge: 'Modal Düyməsi',
    accentHex: A,
    whatItDoes: 'Ustanı elana təsdiqləyir və həm işsahibi, həm usta ekranına dərhal göndərir.',
    usageExample: 'Təcili hallarda elanı gözlətmədən icraya ötürün.',
  },
  modal_dispatchers: {
    title: 'Bütün Dispetçerlər & Operatorlar',
    badge: 'Modal',
    accentHex: A,
    whatItDoes: 'Sistemdə qeydiyyatlı olan bütün operator və dəstək heyətini növbə saatları ilə göstərir.',
    usageExample: 'Aktiv həmkarların icra sayını və statusunu buradan izləyin.',
  },

  // SETTINGS & THEMES + REAL LEAFLET MAP CONTROLS
  settings_themes: {
    title: '4 Fərqli Rəng & Dizayn Teması',
    badge: 'Görünüş',
    accentHex: A,
    whatItDoes:
      'Operator Panelinin rəng palitrasını, kart səthlərini, kənar xətlərini, künclərin yuvarlaqlığını və sürüşmə çubuqlarını canlı dəyişir.',
    usageExample: 'Dərin Dəniz, Zümrüd Nordik, Kral Obsidyan və ya İlıq Gündüz mövzularından birini seçin — seçim yadda saxlanılır.',
  },
  settings_profile_shift: {
    title: 'Profil & Növbə Tənzimləmələri',
    badge: 'Hesab',
    accentHex: A,
    whatItDoes:
      'Operatorun hesab məlumatlarını, icra sayını, iş növbəsi saatlarını və növbə daxili qeydini redaktə edib yadda saxlamağa imkan verir.',
    usageExample: 'Növbə vaxtı dəyişdikdə (məs: 10:00–19:00) yeni saatı yazıb “Yadda Saxla” düyməsini basın.',
  },
  settings_workflow: {
    title: 'SIP Telefon, Bildiriş & İş Axını Ayarları',
    badge: 'Ayarlar',
    accentHex: A,
    whatItDoes:
      'Səsli bildirişlər, masaüstü xəbərdarlıqlar, SIP avtomatik cavab, mikrofon həssaslığı və növbənin avto-qəbul rejimini tənzimləyir.',
    usageExample: 'Zənglərin səsli siqnalını yoxlamaq üçün “Test Bildirişi Göndər” düyməsini basın.',
  },
  settings_security: {
    title: 'Təhlükəsizlik & Sessiya İdarəetməsi',
    badge: 'Təhlükəsizlik',
    accentHex: A,
    whatItDoes:
      'Bulud sinxronizasiyasını yeniləmək, bütün operator görünüş ayarlarını standarta qaytarmaq və sessiyadan təhlükəsiz çıxmaq üçündür.',
    usageExample: 'Növbəni bitirərkən əvvəlcə sinxronlaşdırın, sonra “Təhlükəsiz Çıxış” edin.',
  },
  settings_permissions: {
    title: 'Vəzifə Səlahiyyətlərim (RBAC)',
    badge: 'İcazələr',
    accentHex: A,
    whatItDoes:
      'Admin və ya Super Admin tərəfindən bu operator hesabına verilmiş 20 icazənin hansının açıq və ya bağlı olduğunu göstərir.',
    usageExample: 'Əlavə bölmə lazım olduqda Super Adminə müraciət edib müvafiq icazəni açdırın.',
  },
  btn_settings_save_shift: {
    title: 'Növbə & Qeydi Yadda Saxla',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes: 'Daxil etdiyiniz növbə saatlarını və şəxsi növbə qeydini dərhal yaddaşda saxlayır.',
    usageExample: 'Yenilədikdən sonra üst başlıq və profil kartında yeni növbə dərhal görünəcək.',
  },
  btn_settings_test_alert: {
    title: 'Test Bildirişi Göndər',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes: 'Bildiriş və səs ayarlarınızın düzgün işlədiyini yoxlamaq üçün nümunə xəbərdarlıq göstərir.',
    usageExample: 'Növbəyə başlamazdan əvvəl səs və bildiriş kanalını yoxlayın.',
  },
  btn_settings_reset: {
    title: 'Ayarları Sıfırla',
    badge: 'Düymə',
    accentHex: A,
    whatItDoes: 'Tema, sıxlıq, bildiriş və SIP ayarlarını standart ilkin vəziyyətə qaytarır.',
    usageExample: 'Görünüşü təmiz başlamaq istədikdə klikləyin.',
  },
  btn_map_zoom_in: {
    title: 'Xəritəni Yaxınlaşdır (+)',
    badge: 'Xəritə',
    accentHex: A,
    whatItDoes: 'Küçələri, ünvanları və yaxın nöqtələri daha ətraflı görmək üçün xəritəni böyüdür.',
    usageExample: 'Təcili elanın yerləşdiyi binanı dəqiq görmək üçün basın.',
  },
  btn_map_zoom_out: {
    title: 'Xəritəni Uzaqlaşdır (-)',
    badge: 'Xəritə',
    accentHex: A,
    whatItDoes: 'Daha geniş ərazi və regionları görmək üçün xəritəni kiçildir.',
    usageExample: 'Bakıdan digər şəhərlərə ümumi baxış üçün istifadə edin.',
  },
  btn_map_recenter: {
    title: 'Xəritəni Mərkəzləşdir',
    badge: 'Xəritə',
    accentHex: A,
    whatItDoes: 'Xəritə görünüşünü aktiv nöqtələrə və ya Bakı mərkəzinə qaytarır.',
    usageExample: 'Xəritəni uzaqlaşdırıb itirdikdə dərhal mərkəzə dönün.',
  },
  btn_map_style: {
    title: 'Xəritə Üslubu (Tünd / Gündüz)',
    badge: 'Xəritə',
    accentHex: A,
    whatItDoes: 'İnteraktiv xəritənin küçə təbəqəsini tünd gecə və ya açıq gündüz görünüşünə keçirir.',
    usageExample: 'Gündüz ofis işığında “Gündüz Xəritə” daha aydın oxunur.',
  },
  btn_map_filter_jobs: {
    title: 'Elanlar Təbəqəsi',
    badge: 'Xəritə Filtri',
    accentHex: A,
    whatItDoes: 'Xəritədə açıq və təcili iş elanlarının nişanlarını göstərir və ya gizlədir.',
    usageExample: 'Yalnız kuryerləri izləmək üçün bu filtri söndürün.',
  },
  btn_map_filter_couriers: {
    title: 'Kuryerlər Təbəqəsi',
    badge: 'Xəritə Filtri',
    accentHex: A,
    whatItDoes: 'Xəritədə aktiv kuryer çağırışlarının yerini göstərir və ya gizlədir.',
    usageExample: 'Hansı kuryerin hansı marketə yaxın olduğunu yoxlamaq üçün açıq saxlayın.',
  },
  btn_map_filter_markets: {
    title: 'Marketlər Təbəqəsi',
    badge: 'Xəritə Filtri',
    accentHex: A,
    whatItDoes: 'Xəritədə tikinti marketlərinin daimi nöqtələrini göstərir və ya gizlədir.',
    usageExample: 'Material sifarişi üçün ən yaxın marketi tapın.',
  },
  btn_map_city_jump: {
    title: 'Şəhərə Sürətli Keçid',
    badge: 'Xəritə',
    accentHex: A,
    whatItDoes: 'Xəritəni seçilmiş Azərbaycan şəhərinə bir kliklə yönəldir.',
    usageExample: 'Regionlardan (Gəncə, Sumqayıt, Şuşa, Naxçıvan) gələn çağırışları dərhal açın.',
  },
  nav_command_hub: {
    title: 'Əməliyyat Mərkəzi & Növbə',
    badge: 'PRO Mərkəz',
    accentHex: A,
    whatItDoes:
      'SLA/gecikmə radarını, yedək usta əvəzləməsini, CSV hesabatlarını, 40 region bildirişlərini, komanda çatını, SOP kitabçasını və SOS nəzarətini birləşdirir.',
    usageExample: 'Böhran vəziyyətlərində və ya növbə təhvil-təslimində bu bölmədən istifadə edin.',
  },
  hub_tab_sla_crisis: {
    title: 'SLA & Böhran Zənciri',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Gecikən sifarişləri, yüklü marketləri, ağır yük/nəqliyyat uyğunsuzluğunu və yedək usta əvəzləməsini idarə edir.',
    usageExample: 'Usta gecikirsə eyni elan ID-si üzərində dərhal yedək usta təyin edin.',
  },
  hub_tab_shift_reports: {
    title: 'Növbə, Hesabat & Region',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Gündəlik CSV hesabatı, növbə təhvil-təslimi, geri zəng taymerləri, 40 şəhər bildirişi və QR/PIN dəstəyini əhatə edir.',
    usageExample: 'Növbə bitəndə CSV yükləyin və təhvil-təslim qeydini növbəti operatora ötürün.',
  },
  hub_tab_team_sop: {
    title: 'Komanda Çatı & SOP',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'Operatorlararası daxili yazışma kanalını və 6 standart hərəkət ssenarisini (SOP Playbook) açır.',
    usageExample: 'Çətin halda hazır SOP addımlarını izləyib cavab mətnini şablona köçürün.',
  },
  hub_tab_safety_future: {
    title: 'Təhlükəsizlik, SOS & Gələcək',
    badge: 'Alt Bölmə',
    accentHex: A,
    whatItDoes: 'SOS siqnallarını, şübhəli aktivlik/spam radarını, rəy mübahisələrini və gələcək kilidli modulları göstərir.',
    usageExample: 'Təcili SOS siqnalı gəldikdə xəritədə açıb dərhal reaksiya verin.',
  },
  btn_map_chain_route: {
    title: 'Canlı Zəncir Marşrutu',
    badge: 'Xəritə',
    accentHex: A,
    whatItDoes: 'Xəritədə Market → Kuryer → İşsahibi / Usta arasındakı real avtomobil yolu marşrutunu çəkir.',
    usageExample: 'Bağlamanın hazırda hansı küçədən keçdiyini görmək üçün aktivləşdirin.',
  },
  btn_map_heatmap: {
    title: 'Tələbat İstilik Xəritəsi',
    badge: 'Analitika',
    accentHex: A,
    whatItDoes: '40 şəhər/rayon üzrə aktiv sifariş və kuryer sıxlığını rəngli zonalarla göstərir.',
    usageExample: 'Hansı bölgədə tələbatın yüksək olduğunu tez müəyyənləşdirin.',
  },
  btn_map_sos: {
    title: 'SOS Siqnalları Təbəqəsi',
    badge: 'Təhlükəsizlik',
    accentHex: A,
    whatItDoes: 'Aktiv SOS / təcili yardım siqnallarının canlı GPS nöqtələrini xəritədə göstərir.',
    usageExample: 'Qırmızı SOS nişanına klikləyib təcili müdaxilə edin.',
  },
  btn_map_quick_assign: {
    title: 'Xəritədən Birbaşa Təyinat',
    badge: 'Dispetçer',
    accentHex: A,
    whatItDoes: 'Açıq və ya gecikən elana ən yaxın boş ustanı yol məsafəsi (km/ETA) ilə bir kliklə təyin edir.',
    usageExample: 'Xəritədə sarı/qırmızı elan markerinə klikləyib siyahıdan uyğun ustanı seçin.',
  },
  btn_map_region_select: {
    title: '40 Şəhər / Rayon Seçimi',
    badge: 'Xəritə',
    accentHex: A,
    whatItDoes: 'Bakı, regionlar, Naxçıvan MR və Qarabağ/Şərqi Zəngəzur daxil 40 şəhərə ani keçid imkanı verir.',
    usageExample: 'Siyahıdan istənilən rayonu seçərək xəritəni ora yönəldin.',
  },
  btn_chat_360: {
    title: 'Çat İçi 360° Sürətli Kart',
    badge: 'Çat Aləti',
    accentHex: A,
    whatItDoes: 'Yazışmadan çıxmadan qarşı tərəfin son sifarişlərini, telefon maskasını, PIN/QR vəziyyətini və əvvəlki müraciətlərini açır.',
    usageExample: 'Cavab yazmazdan əvvəl istifadəçinin son əməliyyatlarını sürətli yoxlayın.',
  },
  btn_chat_tags: {
    title: 'Bilet Etiketləri',
    badge: 'Təsnifat',
    accentHex: A,
    whatItDoes: '#gecikmə, #ünvan, #material, #təcili, #qaimə kimi etiketləri biletə vurub/çıxarır.',
    usageExample: 'Eyni problemli müraciətləri tez qruplaşdırmaq üçün etiket seçin.',
  },
  btn_chat_internal_note: {
    title: 'Daxili Gizli Qeyd (Sarı)',
    badge: 'Yalnız Heyət',
    accentHex: A,
    whatItDoes: 'Müştəri və ustanın heç vaxt görmədiyi, yalnız operator və rəhbərlik üçün saxlanan sarı qeydləri əlavə edir.',
    usageExample: 'Daxili araşdırma və ya növbəti növbəyə xəbərdarlıq yazmaq üçün aktivləşdirin.',
  },
  btn_chat_attach_photo: {
    title: 'Şəkil Sübutu Əlavə Et',
    badge: 'Çat Aləti',
    accentHex: A,
    whatItDoes: 'Təmir yeri və ya material fotosunu biletin sübut qalereyasına əlavə edir.',
    usageExample: 'Yanlış material və ya mübahisəli işlərdə foto sübutu saxlayın.',
  },
  btn_chat_translate: {
    title: '4 Dilli Çat Tərcüməçisi',
    badge: 'AZ / TR / RU / EN',
    accentHex: A,
    whatItDoes: 'Son mesajı və ya cavab mətnini AZ, TR, RU, EN dillərinə oflayn ifadə lüğəti ilə tərcümə edir.',
    usageExample: 'Başqa dildə yazan istifadəçiyə öz dilində aydın cavab hazırlayın.',
  },
  btn_chat_transfer: {
    title: 'Başqa Operatora Ötür',
    badge: 'Çat Aləti',
    accentHex: A,
    whatItDoes: 'Aktiv müraciəti digər növbə operatoruna/dispetçerə yönləndirir və audit jurnalına yazır.',
    usageExample: 'Növbə dəyişərkən və ya ixtisaslı dispetçerə ehtiyac olduqda istifadə edin.',
  },
  btn_chat_merge: {
    title: 'Təkrar Bileti Birləşdir',
    badge: 'Çat Aləti',
    accentHex: A,
    whatItDoes: 'Eyni sifarişə aid ikinci bileti seçilmiş əsas biletin içərisinə köçürərək təkrarı aradan qaldırır.',
    usageExample: 'İstifadəçi eyni problemi iki dəfə açdıqda birini digərinə birləşdirin.',
  },
  btn_chat_multi_tabs: {
    title: 'Çox-Tablı Paralel Çat',
    badge: 'Sürət',
    accentHex: A,
    whatItDoes: 'Eyni anda 4-ə qədər aktiv söhbəti yuxarıda tab şəklində açıq saxlayıb ani keçid edir.',
    usageExample: 'Paralel olaraq həm usta, həm də işsahibi ilə danışmaq üçün tablardan keçin.',
  },
  btn_call_disposition: {
    title: 'Zəng Nəticə Kodu',
    badge: 'SIP Zəng',
    accentHex: A,
    whatItDoes: 'Bitmiş zəngə rəsmi nəticə (Həll olundu, Cavab vermədi, 10 dəq geri zəng, Eskalasiya) təyin edir.',
    usageExample: '“10 dəq geri zəng” seçdikdə avtomatik geri zəng xatırlatması yaranır.',
  },
  btn_csv_export: {
    title: 'CSV Gündəlik Hesabat',
    badge: 'Hesabat',
    accentHex: A,
    whatItDoes: 'Operatorun növbə KPI, bilet, SIP zəng və tapşırıq statistikasını UTF-8 CSV faylı kimi yükləyir.',
    usageExample: 'Növbə sonunda hesabatı Excel-də açmaq üçün yükləyin.',
  },
  btn_shift_handover: {
    title: 'Növbə Təhvil-Təslimi',
    badge: 'Növbə',
    accentHex: A,
    whatItDoes: 'Açıq təcili işləri qeydlərlə növbəti növbəyə rəsmi ötürür və qəbul təsdiqini izləyir.',
    usageExample: 'Növbəni bitirməzdən əvvəl açıq qalan kritik nömrələri qeyd edib göndərin.',
  },
  btn_callback_schedule: {
    title: 'Geri Zəng Taymeri',
    badge: 'Rabitə',
    accentHex: A,
    whatItDoes: 'Müəyyən dəqiqədən sonra edilməli olan geri zəngi siyahıya salır və bitəndə bağlayır.',
    usageExample: 'Cavab verməyən usta üçün 10 dəqiqəlik xatırlatma yaradın.',
  },
  btn_regional_broadcast: {
    title: '40 Region Operativ Bildiriş',
    badge: 'Kütləvi Xəbər',
    accentHex: A,
    whatItDoes: 'Seçilmiş şəhər/rayondakı usta, kuryer, market və işsahiblərinə hava/yol xəbərdarlığı göndərir.',
    usageExample: 'Güclü külək və ya yol təmiri zamanı həmin rayonu seçib xəbərdarlıq yayın.',
  },
  btn_pin_qr_assist: {
    title: 'QR / PIN Təhvil Dəstəyi',
    badge: 'Auditli Dəstək',
    accentHex: A,
    whatItDoes: 'Təhvil kodunda çətinlik olduqda Audit Jurnalına yazılan rəsmi yoxlama/yeniləmə sorğusu yaradır.',
    usageExample: 'Kodu təsdiqləməkdə ilişən tərəf üçün istinad kodu generasiya edin.',
  },
  btn_emergency_swap: {
    title: 'Təcili Yedək Usta Əvəzləmə',
    badge: 'Böhran',
    accentHex: A,
    whatItDoes: 'Elan nömrəsini və orderId-ni sıfırlamadan gecikən ustanı boş yedək usta ilə əvəz edir.',
    usageExample: 'Yolda ləğv edən ustanın əvəzinə dərhal yeni ustanı qoşun.',
  },
  btn_vehicle_upgrade: {
    title: 'Nəqliyyat Kateqoriyası Yeniləmə',
    badge: 'Logistika',
    accentHex: A,
    whatItDoes: 'Ağır material sifarişində uyğunsuz nəqliyyatı (Moto/Sedan) Pikap və ya Yük maşınına yüksəldir.',
    usageExample: 'Sement/armatur sifarişi Moto-ya düşdükdə dərhal Pikapa dəyişin.',
  },
  btn_sos_trigger: {
    title: 'SOS / Təcili Yardım Monitoru',
    badge: 'Təhlükəsizlik',
    accentHex: A,
    whatItDoes: 'Təcili yardım siqnalını yüksək prioritetlə qeydə alır, xəritədə göstərir və müdaxilə statusunu izləyir.',
    usageExample: 'Hadisə zamanı siqnalı qəbul edib “Müdahilə Et” və sonra “Həll Et” basın.',
  },
  btn_spam_report_admin: {
    title: 'Admin / Super Admin-ə Bildir',
    badge: 'Keyfiyyət',
    accentHex: A,
    whatItDoes: 'Şübhəli və ya spam aktivlikli hesabı bir kliklə rəsmi yoxlama məktubu ilə rəhbərliyə göndərir.',
    usageExample: 'Ardıcıl elan ləğv edən hesabları yoxlamaya təqdim edin.',
  },
  btn_review_dispute: {
    title: 'Rəy Mübahisəsi Yoxlayıcısı',
    badge: 'Keyfiyyət',
    accentHex: A,
    whatItDoes: 'Qiymətləndirilmiş sifarişin rəyini və tarixçəsini yoxlayıb rəhbərliyə təsdiqə göndərir.',
    usageExample: 'Ədalətsiz rəy şikayətini sənədləşdirilmiş şəkildə ötürün.',
  },
  btn_team_chat_send: {
    title: 'Daxili Komanda Çatı',
    badge: 'Heyət',
    accentHex: A,
    whatItDoes: 'Növbə operatorları, dispetçerlər və rəhbərlik arasında sürətli daxili yazışma aparır.',
    usageExample: 'Kanal seçib (Növbə / Dispetçer / Rəhbərlik) komanda üzvləri ilə koordinasiya edin.',
  },
  btn_future_locked: {
    title: 'Gələcək Mərhələ Modulu',
    badge: 'Kilidli',
    accentHex: A,
    whatItDoes: 'Pilotdan sonra xarici provayder inteqrasiyası tələb edən modulları (VoIP/Asterisk, AI köməkçi) şəffaf şəkildə göstərir.',
    usageExample: 'Bu funksiyalar gələcək mərhələdə rəsmi API qoşulduqdan sonra aktiv ediləcək.',
  },
};
