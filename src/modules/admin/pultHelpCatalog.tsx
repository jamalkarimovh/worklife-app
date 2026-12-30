import { AdminInfoHelpButton, type AdminHelpModalContent } from './AdminInfoHelpButton.tsx';

export type PultHelpKey =
  | 'fab_design_toggle'
  | 'fab_collapse'
  | 'pult_drag_header'
  | 'pult_switch_admin_user'
  | 'pult_auth_preview'
  | 'pult_browse_select_mode'
  | 'pult_compare_before_after'
  | 'pult_minimize'
  | 'pult_pixel_step'
  | 'pult_move_mode'
  | 'pult_dpad_arrows'
  | 'pult_dpad_ok'
  | 'pult_undo'
  | 'pult_redo'
  | 'pult_copy'
  | 'pult_paste'
  | 'pult_pick_hold'
  | 'pult_add_quick'
  | 'pult_remove_hide'
  | 'pult_create_button'
  | 'pult_create_section'
  | 'pult_create_widget'
  | 'pult_blueprint_undo'
  | 'pult_copy_plan'
  | 'pult_edit_style'
  | 'pult_exact_clone'
  | 'pult_save_as_template'
  | 'pult_order_prev_next'
  | 'pult_cycle_size'
  | 'pult_reset_offset'
  | 'pult_group_mode'
  | 'pult_opacity'
  | 'pult_auto_align'
  | 'pult_hidden_drawer'
  | 'pult_reset_zone'
  | 'pult_grid_toggle'
  | 'pult_snap_toggle'
  | 'pult_viewport_sim'
  | 'pult_layers_panel'
  | 'pult_templates_panel'
  | 'pult_snapshots_panel'
  | 'pult_ai_commander'
  | 'pult_shortcuts_help'
  | 'pult_cancel'
  | 'pult_confirm_mine'
  | 'pult_confirm_all'
  // Style Editor Help Keys
  | 'style_copy'
  | 'style_paste'
  | 'style_reset'
  | 'style_shape'
  | 'style_dimensions'
  | 'style_colors_eyedropper'
  | 'style_border'
  | 'style_typography'
  | 'style_opacity_shadow'
  | 'style_3d_anim'
  | 'style_live_badge'
  // Blueprint Modal & Super Drawers Help Keys
  | 'bp_live_action'
  | 'bp_visibility_roles'
  | 'bp_anchor_responsive'
  | 'bp_widget_datasource'
  | 'bp_icon_catalog'
  | 'layers_zindex'
  | 'layers_align_distribute'
  | 'templates_broadcast'
  | 'snapshots_archive_sync'
  | 'ai_prompt_execute';

export const PULT_HELP_CATALOG: Record<PultHelpKey, AdminHelpModalContent> = {
  fab_design_toggle: {
    title: 'Dizayn Pultunu Aç / Bağla',
    badge: 'Əsas Pult',
    accentHex: '#FACC15',
    whatItDoes:
      'İstənilən ekranda üzən Dizayn Pultunu aktivləşdirir ki, mövcud düymələrin yerini, ölçüsünü, rəngini dəyişə və ya yeni canlı düymə, bölmə və vidjetlər yarada biləsiniz.',
    usageExample:
      'Admin və ya Operator panelində "Dizayn" düyməsinə toxunun, istədiyiniz kartı seçib redaktə edin və sonda "Təsdiqlə" vurun.',
  },
  fab_collapse: {
    title: 'Üzən Düyməni Kənara Yığ',
    badge: 'Görünüş',
    accentHex: '#38BDF8',
    whatItDoes:
      'Üzən Dizayn düyməsini ekranın sol və ya sağ kənarına kiçik ox şəklində gizlədir ki, iş zamanı ekranda yer tutmasın.',
    usageExample:
      'Cədvəllərlə işləyərkən ox işarəsinə basıb düyməni kənara yığın, lazım olduqda yenidən toxunub açın.',
  },
  pult_drag_header: {
    title: 'Pultu Ekranda Sürüşdür',
    badge: 'Hərəkət',
    accentHex: '#FACC15',
    whatItDoes:
      'Pult pəncərəsini ekranın istənilən küncünə sürüşdürüb yerləşdirməyə imkan verir ki, altdakı düymələrin üzərini örtməsin.',
    usageExample:
      '"SÜRÜŞDÜR · PULT" başlığından siçan və ya barmaqla tutub ekranın sol tərəfinə çəkin.',
  },
  pult_switch_admin_user: {
    title: 'Admin ↔ Tətbiq Görünüşü Keçidi',
    badge: 'Ekran Keçidi',
    accentHex: '#38BDF8',
    whatItDoes:
      'Pultu bağlamadan birbaşa Admin panelindən istifadəçi tətbiqinə (İşsahibi, Usta, Market, Kuryer) keçid edir və ya geri qaytarır.',
    usageExample:
      '"Tətbiqə Bax →" düyməsinə basıb Əsas Səhifədəki portal kartlarının yerini və görünüşünü tənzimləyin.',
  },
  pult_auth_preview: {
    title: 'Qeydiyyat Ekranı Dizaynı',
    badge: 'Giriş Ekranı',
    accentHex: '#818CF8',
    whatItDoes:
      'Hesabdan çıxmadan Qeydiyyat və Giriş ekranını Pult rejimində açır ki, oradakı düymələri və bölmələri dizayn edə biləsiniz.',
    usageExample:
      '"Qeydiyyat" düyməsinə basıb giriş səhifəsinə xüsusi elan banneri və ya kömək düyməsi əlavə edin.',
  },
  pult_browse_select_mode: {
    title: 'Seç ✓ / Gəz ✓ Rejimi',
    badge: 'Rejim',
    accentHex: '#10B981',
    whatItDoes:
      '"Seç ✓" rejimində toxunduğunuz düymələr redaktə üçün seçilir; "Gəz ✓" rejiminə keçdikdə isə Pult açıq qala-qala düymələri normal işlədib başqa bölmələrə keçə bilirsiniz.',
    usageExample:
      'Bir düyməni "Tut" ilə qaldırın, "Gəz ✓" ilə Maliyyə bölməsinə keçin və orada "Yapışdır" vurun.',
  },
  pult_compare_before_after: {
    title: 'Əvvəl / Sonra Canlı Müqayisə',
    badge: 'Super Özəllik',
    accentHex: '#F59E0B',
    whatItDoes:
      'Etdiyiniz bütün Pult dəyişikliklərini və əlavə vidjetləri müvəqqəti gizlədərək ekranın orijinal (standart) halı ilə indiki dizaynını anında müqayisə edir.',
    usageExample:
      '"Müqayisə" düyməsinə bir dəfə basıb əvvəlki vəziyyətə baxın, yenidən basıb yeni dizaynınıza qayıdın.',
  },
  pult_minimize: {
    title: 'Pultu Kiçilt / Genişləndir',
    badge: 'Yığcam Rejim',
    accentHex: '#94A3B8',
    whatItDoes:
      'Pult açıq qalmaq şərti ilə onun daxili düymələrini yığır ki, bütün ekranı tam aydın görə biləsiniz.',
    usageExample:
      'Böyük cədvəl üzərində bölmə ölçüsünü yoxlayarkən yuxarı oxa basıb Pultu yığın.',
  },
  pult_pixel_step: {
    title: 'Piksel Addımı (8px / 24px / 48px)',
    badge: 'Dəqiqlik',
    accentHex: '#38BDF8',
    whatItDoes:
      'Ox düymələrinə hər basdıqda seçilmiş obyektin neçə piksel sürüşəcəyini təyin edir (klaviaturada Ox = 1px, Shift+Ox = 8px).',
    usageExample:
      'Uzaq məsafəyə daşımaq üçün "48px", zərgər dəqiqliyi ilə hizalamaq üçün "8px" seçin.',
  },
  pult_move_mode: {
    title: 'Hərəkət Üsulu: Piksel / Sıra',
    badge: 'Hərəkət',
    accentHex: '#A855F7',
    whatItDoes:
      '"Piksel" rejimi elementi sərbəst koordinatlarla istənilən istiqamətə sürüşdürür; "Sıra" rejimi isə yan-yana kartların ardıcıllıq növbəsini dəyişir.',
    usageExample:
      'Menyu düymələrinin növbəsini dəyişmək üçün "Sıra", düyməni sərbəst küncə çəkmək üçün "Piksel" seçin.',
  },
  pult_dpad_arrows: {
    title: '4 İstiqamətli Hərəkət Oxları (D-Pad)',
    badge: 'İdarəetmə',
    accentHex: '#38BDF8',
    whatItDoes:
      'Seçilmiş düyməni, bölməni, vidjeti və ya çoxlu qrupu yuxarı, aşağı, sola və sağa dəqiq addımlarla hərəkət etdirir.',
    usageExample:
      'Yaratdığınız "WL-BTN-01" düyməsini seçin və sağ/yuxarı oxlarla başlıq sətirinə yerləşdirin.',
  },
  pult_dpad_ok: {
    title: 'OK — Sürətli Yadda Saxla',
    badge: 'Təsdiq',
    accentHex: '#10B981',
    whatItDoes:
      'Cari düzülüş və dizayn dəyişikliklərini hesabınız üçün dərhal yadda saxlayıb Pult rejimini tamamlayır.',
    usageExample:
      'Düymələri istədiyiniz yerə çəkdikdən sonra mərkəzdəki "OK" düyməsinə toxunun.',
  },
  pult_undo: {
    title: 'Geri Al (Ctrl+Z)',
    badge: 'Tarixçə',
    accentHex: '#94A3B8',
    whatItDoes:
      'Pultda etdiyiniz son yer, ölçü və ya gizlətmə dəyişikliyini bir addım əvvəlki vəziyyətə qaytarır.',
    usageExample:
      'Səhvən başqa kartı sürüşdürdükdə "Geri" (və ya klaviaturada Ctrl+Z) basın.',
  },
  pult_redo: {
    title: 'İrəli Qaytar (Ctrl+Y)',
    badge: 'Tarixçə',
    accentHex: '#94A3B8',
    whatItDoes:
      '"Geri" ilə ləğv etdiyiniz addımı yenidən bərpa edir.',
    usageExample:
      'Geri aldığınız düzülüşü yenidən tətbiq etmək üçün "İrəli" düyməsinə toxunun.',
  },
  pult_copy: {
    title: 'Düyməni Kopyala',
    badge: 'Bufer',
    accentHex: '#38BDF8',
    whatItDoes:
      'Seçilmiş mövcud sistem düyməsinin funksiyasını və adını kopyalayır (orijinal düymə öz yerində qalır).',
    usageExample:
      '"Maliyyə Paneli" düyməsini seçib "Kopyala" basın, sonra Əsas İcmalda "Yapışdır" vuraraq qısayol yaradın.',
  },
  pult_paste: {
    title: 'Kopyalanmış Düyməni Yapışdır',
    badge: 'Bufer',
    accentHex: '#10B981',
    whatItDoes:
      'Kopyalanmış düyməni cari açıq ekrana canlı işlək qısayol düyməsi kimi əlavə edir.',
    usageExample:
      'Kopyaladığınız düyməni başqa panelə keçib "Yapışdır" ilə ekrana əlavə edin.',
  },
  pult_pick_hold: {
    title: 'Tut & Başqa Bölməyə Daşı',
    badge: 'Köçürmə',
    accentHex: '#FACC15',
    whatItDoes:
      'Seçilmiş düyməni orijinal yerindən havaya qaldırır, başqa səhifəyə keçib orada "Yapışdır" vurmaqla yerini tam dəyişir.',
    usageExample:
      'Menyudakı bir düyməni seçib "Tut" basın, əsas ekrana keçib "Yapışdır" vurun.',
  },
  pult_add_quick: {
    title: '+ Artır (Hazır Sistem Qısayolları)',
    badge: 'Qısayol',
    accentHex: '#10B981',
    whatItDoes:
      'Xəritə, Bildirişlər, Üzvlər, Maliyyə, Elanlar və Temalar kimi hazır sistem keçid düymələrini cari ekrana əlavə edir.',
    usageExample:
      '"Artır" basıb siyahıdan "+ Xəritə" seçərək cari ekrana sürətli xəritə keçidi qoyun.',
  },
  pult_remove_hide: {
    title: '- Azalt / Gizlət (Delete)',
    badge: 'Gizlətmə',
    accentHex: '#EF4444',
    whatItDoes:
      'Seçilmiş elementi ekrandan gizlədir (silinmir — istənilən vaxt "Gizli" siyahısından geri qaytarıla bilər) və ya əlavə edilmiş qısayolu silir.',
    usageExample:
      'İstifadə etmədiyiniz kartı seçib "Azalt" vuraraq ekranı sadələşdirin.',
  },
  pult_create_button: {
    title: 'Düymə Yarat (6 Növ + Canlı Funksiya)',
    badge: 'Konstruktor',
    accentHex: '#10B981',
    whatItDoes:
      'Cari ekranda unikal kodlu (WL-BTN-01...) yeni düymə yaradır; ona həm gələcək təlimat yaza, həm də dərhal canlı funksiya (panel keçidi, modal, ixrac, EX- mübadilə) bağlaya bilərsiniz.',
    usageExample:
      '"Düymə Yarat" → "Əsas Düymə" seçin, adını "Təcili SOC Keçid" qoyub canlı funksiyasını SOC panelinə bağlayın.',
  },
  pult_create_section: {
    title: 'Bölmə Yarat (Məlumat & Konteyner)',
    badge: 'Konstruktor',
    accentHex: '#D4AF37',
    whatItDoes:
      'Cari ekranda ölçüsü kənarlardan böyüdülüb-kiçildilə bilən yeni bölmə bloku (WL-SEC-01...) yaradır.',
    usageExample:
      'Operator panelində "Bölmə Yarat" basıb növbə qaydalarını və ya yeni cədvəl planını içərisinə yazın.',
  },
  pult_create_widget: {
    title: 'Canlı Vidjet Yarat (6 Yeni Super Komponent)',
    badge: 'Super Özəllik',
    accentHex: '#38BDF8',
    whatItDoes:
      'Sistem bazasına birbaşa qoşulan Canlı KPI Sayğacı, Mini Spidometr, Axtarış Xanası, Mini Cədvəl, Elan Banneri və ya Növbə Saatı vidjeti yaradır.',
    usageExample:
      '"Vidjet +" düyməsinə basıb "Canlı KPI Kartı" seçin və mənbə olaraq "Onlayn İstifadəçilər" və ya "SOC Təhdidləri" qoşun.',
  },
  pult_blueprint_undo: {
    title: 'Konstruktor Addımını Geri Al',
    badge: 'Konstruktor',
    accentHex: '#94A3B8',
    whatItDoes:
      'Yaratdığınız və ya dəyişdiyiniz konstruktor düymə/bölmə/vidjet əməliyyatını bir addım geri qaytarır.',
    usageExample:
      'Vidjeti səhvən sildikdə dərhal konstruktor daxilindəki "Geri Al" düyməsinə basın.',
  },
  pult_copy_plan: {
    title: 'Ekran Konstruktor Planını Kopyala',
    badge: 'Sənədləşmə',
    accentHex: '#38BDF8',
    whatItDoes:
      'Cari ekranda yaratdığınız bütün düymə, bölmə və vidjetlərin koordinatlarını, ölçülərini və təlimatlarını hazır cədvəl/mətn planı kimi buferə kopyalayır.',
    usageExample:
      'Yeni bölmələri düzüb təlimatlarını yazdıqdan sonra "Planı Kopyala" basıb birbaşa çata yapışdırın.',
  },
  pult_edit_style: {
    title: 'Redaktə Et (Tam Stil, 3D, Animasiya & Nişan)',
    badge: 'Vizual Redaktor',
    accentHex: '#D4AF37',
    whatItDoes:
      'Seçilmiş düymə və ya bölmənin formasını, ölçüsünü, rəngini (Rəng Pipeti ilə), çərçivəsini, 3D Titan relyefini, hover animasiyasını və canlı bildiriş nişanını dəyişir.',
    usageExample:
      'Hər hansı düyməyə toxunub "Redaktə Et" açın, "Titan 3D" relyefi və küncünə qırmızı "CANLI" nişanı əlavə edin.',
  },
  pult_exact_clone: {
    title: 'Birebir Düzəlt (Avtomatik Görünüş Klonu)',
    badge: 'Klonlama',
    accentHex: '#10B981',
    whatItDoes:
      'Toxunduğunuz istənilən mövcud düymənin rəngini, şriftini, çərçivəsini və formasını piksel-piksel oxuyub eyni dizaynda yeni müstəqil konstruktor düyməsi yaradır.',
    usageExample:
      'Bəyəndiyiniz yaşıl-qızılı bir düyməni seçib "Birebir Düzəlt" vurun — eyni görünüşdə yeni düymə dərhal hazır olacaq.',
  },
  pult_save_as_template: {
    title: 'Şablon Kimi Yadda Saxla',
    badge: 'Super Özəllik',
    accentHex: '#A855F7',
    whatItDoes:
      'Seçilmiş və bəzədilmiş elementi "Mənim Şablonlarım" qalereyasına əlavə edir ki, istənilən başqa ekranda 1 kliklə yenidən istifadə edə biləsiniz.',
    usageExample:
      'Hazırladığınız 3D qızılı düyməni "Şablon +" ilə yadda saxlayıb HR və Maliyyə panellərinə də əlavə edin.',
  },
  pult_order_prev_next: {
    title: 'Önə / Sonra (Sıra Dəyişdirmə)',
    badge: 'Ardıcıllıq',
    accentHex: '#38BDF8',
    whatItDoes:
      'Eyni sətirdə və ya menyuda yerləşən qonşu düymələr arasında seçilmiş elementin sırasını əvvələ və ya axıra keçirir.',
    usageExample:
      'Sol menyuda "Təhlükəsizlik" bölməsini seçib "Önə" basaraq siyahının yuxarısına qaldırın.',
  },
  pult_cycle_size: {
    title: 'Ölçü Rejimi (Kiçik / Orta / Geniş)',
    badge: 'Ölçü',
    accentHex: '#A855F7',
    whatItDoes:
      'Seçilmiş sistem kartının və ya yapışdırılmış düymənin ölçüsünü Kiçik, Orta və Geniş variantları arasında dəyişir.',
    usageExample:
      'Əsas göstərici kartını seçib "Geniş" edərək iki sütun enində vurğulayın.',
  },
  pult_reset_offset: {
    title: 'Yer Sürüşməsini Sıfırla',
    badge: 'Bərpa',
    accentHex: '#F97316',
    whatItDoes:
      'Seçilmiş obyektin piksel sürüşməsini ləğv edib öz standart başlanğıc yerinə qaytarır.',
    usageExample:
      'Çox uzağa sürüşdürdüyünüz düyməni seçib "Sıfırla" vurun.',
  },
  pult_group_mode: {
    title: 'Qrup Seçimi & Birlikdə İdarə',
    badge: 'Çoxlu Seçim',
    accentHex: '#FACC15',
    whatItDoes:
      'Eyni anda bir neçə düymə və kartı seçərək hamısını birlikdə sürüşdürməyə və ya bərabər hizalamağa imkan verir.',
    usageExample:
      '"Qrup" rejimini açıb 4 KPI kartına növbə ilə toxunun və oxlarla hamısını eyni anda 16px aşağı endirin.',
  },
  pult_opacity: {
    title: 'Sürətli Şəffaflıq Dəyişdirici',
    badge: 'Görünüş',
    accentHex: '#38BDF8',
    whatItDoes:
      'Seçilmiş elementin şəffaflığını 100%, 75%, 50% və 35% səviyyələri arasında dövr etdirir.',
    usageExample:
      'İkinci dərəcəli məlumat blokunu seçib şəffaflığını 75%-ə endirərək əsas düymələri ön plana çıxarın.',
  },
  pult_auto_align: {
    title: 'Avto-Nizamla (16px Tor Hizalaması)',
    badge: 'Səliqə',
    accentHex: '#10B981',
    whatItDoes:
      'Seçilmiş bölmədəki bütün sürüşdürülmüş elementləri avtomatik olaraq 16 piksellik səliqəli simmetrik tora düzür.',
    usageExample:
      'Əllə sürüklədiyiniz kartları tək kliklə xətt üzrə düzmək üçün "Nizamla" basın.',
  },
  pult_hidden_drawer: {
    title: 'Gizlədilmiş Elementlər Siyahısı',
    badge: 'Bərpa',
    accentHex: '#38BDF8',
    whatItDoes:
      'Əvvəllər gizlətdiyiniz bütün düymə və bölmələrin siyahısını göstərir; üzərinə toxunmaqla onları yenidən ekrana qaytarır.',
    usageExample:
      '"Gizli (1)" düyməsinə basıb gizlətdiyiniz kartı tək toxunuşla geri qaytarın.',
  },
  pult_reset_zone: {
    title: 'Cari Bölməni Sıfırla',
    badge: 'Bərpa',
    accentHex: '#F97316',
    whatItDoes:
      'Yalnız seçilmiş bölmənin daxilindəki bütün dəyişiklikləri sıfırlayıb digər ekranlara toxunmadan zavod düzülüşünə qaytarır.',
    usageExample:
      'Yalnız üst menyu sətirini əvvəlki halına qaytarmaq üçün oradan bir düymə seçib "Bölmə Sıfırla" vurun.',
  },
  pult_grid_toggle: {
    title: 'Piksel Toru & Xətkeş (Grid / Ruler)',
    badge: 'Super Özəllik',
    accentHex: '#38BDF8',
    whatItDoes:
      'Ekranın üzərinə 16px-lik memarlıq toru və üst/sol piksel xətkeşi çəkir ki, bütün düymə və bölmələri millimetr dəqiqliyi ilə yerləşdirəsiniz.',
    usageExample:
      '"Tor" düyməsini aktiv edib iki bölməni eyni üfüqi xətt (məsələn, Y=160px) üzrə hizalayın.',
  },
  pult_snap_toggle: {
    title: 'Ağıllı Maqnit Yapışma (Smart Snap Guides)',
    badge: 'Super Özəllik',
    accentHex: '#10B981',
    whatItDoes:
      'Elementi sürüşdürərkən digər obyektlərin kənarına və ya ekranın mərkəzinə yaxınlaşdıqda avtomatik maqnit kimi yapışdırır və lazer xətləri ilə piksel məsafəsini göstərir.',
    usageExample:
      '"Maqnit" açıq ikən yeni düyməni mövcud düymənin yanına çəkin — firuzəyi hizalama xətti görünəcək.',
  },
  pult_viewport_sim: {
    title: 'Cihaz Önizləməsi (Masaüstü / Planşet / Mobil)',
    badge: 'Super Özəllik',
    accentHex: '#A855F7',
    whatItDoes:
      'Yaratdığınız elementlərin Masaüstü, Planşet (768px) və Mobil (390px) ekran çərçivəsində necə göründüyünü və lövbərləndiyini canlı göstərir.',
    usageExample:
      '"Cihaz" düyməsinə basaraq "Mobil 390px" çərçivəsini yoxlayın və kənara çıxan elementlərə Sağ-Üst lövbər verin.',
  },
  pult_layers_panel: {
    title: 'Qatlar Meneceri & Hizalama (Layers / Z-Index)',
    badge: 'Super Özəllik',
    accentHex: '#38BDF8',
    whatItDoes:
      'Cari ekrandakı bütün konstruktor elementlərini ağac şəklində göstərir, Önə/Arxaya (Z-Index) qat sırasını dəyişir, kilidləyir, gizlədir və toplu hizalayır.',
    usageExample:
      'Bir düymə bölmənin arxasında qalıbsa, "Qatlar" panelini açıb həmin düymə üçün "Önə +" vurun.',
  },
  pult_templates_panel: {
    title: 'Şablon Kitabxanası & Panellərə Yayma',
    badge: 'Super Özəllik',
    accentHex: '#D4AF37',
    whatItDoes:
      'Yadda saxladığınız xüsusi komponentləri və hazır premium şablonları göstərir; seçilən şablonu 1 kliklə cari ekrana və ya digər 9 vəzifə panelinə yayır.',
    usageExample:
      '"Şablonlar" panelini açıb "Təcili SOC Eskalasiya" şablonunu həm Operator, həm də HR panelinə bir kliklə göndərin.',
  },
  pult_snapshots_panel: {
    title: 'Versiyalar (Time-Machine) & Arxiv Sinxronu',
    badge: 'Super Özəllik',
    accentHex: '#10B981',
    whatItDoes:
      'Bütün Pult düzülüşünü və yaradılan vidjetləri adlandırılmış versiya kimi yadda saxlayır, Admin Arxivinə sinxronlaşdırır, JSON kimi ixrac/idxal edir və 1 kliklə bərpa edir.',
    usageExample:
      'Böyük dəyişiklikdən əvvəl "Versiyalar" açıb "Əsas Dizayn v1" adı ilə nüsxə saxlayın ki, istənilən an geri qayıda biləsiniz.',
  },
  pult_ai_commander: {
    title: 'AI Pult Komandiri (Təbii Dillə Dizayn)',
    badge: 'Süni İntellekt',
    accentHex: '#F59E0B',
    whatItDoes:
      'Azərbaycan dilində yazdığınız cümləni analiz edərək uyğun növdə, rəngdə, 3D üslubda, mövqedə və canlı funksiyada düymə və ya canlı vidjeti avtomatik yaradır.',
    usageExample:
      '"AI" açıb yazın: "Sağ üstdə qızılı 3D Maliyyə Hesabatı düyməsi yarat və Maliyyə panelinə bağla" → "Yarat" basın.',
  },
  pult_shortcuts_help: {
    title: 'Peşəkar Klaviatura Qısayolları',
    badge: 'Sürətli İş',
    accentHex: '#38BDF8',
    whatItDoes:
      'Pult açıq ikən klaviatura ilə sürətli dizayn əmrlərini göstərir: Oxlar (1px), Shift+Oxlar (8px), Ctrl+Z/Y (Geri/İrəli), Ctrl+D (Dublikat), Delete (Sil), Alt (Məsafə ölçüsü).',
    usageExample:
      'Elementi seçib Shift+Sağ ox ilə 8px sürüşdürün, Ctrl+D ilə dublikatını yaradın.',
  },
  pult_cancel: {
    title: 'Ləğv Et (Dəyişiklikləri Saxlama)',
    badge: 'Çıxış',
    accentHex: '#EF4444',
    whatItDoes:
      'Cari sessiyada etdiyiniz təsdiqlənməmiş düzülüş dəyişikliklərini ləğv edir və Pultu bağlayır.',
    usageExample:
      'Sadəcə sınaq məqsədilə yerləri dəyişmisinizsə, yadda saxlamadan çıxmaq üçün "Ləğv et" vurun.',
  },
  pult_confirm_mine: {
    title: 'Təsdiqlə (Cari Hesab Üçün Saxla)',
    badge: 'Yadda Saxla',
    accentHex: '#10B981',
    whatItDoes:
      'Etdiyiniz bütün Pult dəyişikliklərini aktiv hesabınız üçün daimi yadda saxlayır və Audit Jurnalına qeyd edir.',
    usageExample:
      'Öz iş masanızı fərdiləşdirdikdən sonra yaşıl "Təsdiqlə" düyməsinə toxunun.',
  },
  pult_confirm_all: {
    title: 'Hər Kəs Üçün Təsdiqlə (Qlobal Yayım)',
    badge: 'Qlobal Təsdiq',
    accentHex: '#FACC15',
    whatItDoes:
      'Hazırladığınız ekran düzülüşünü bütün idarə heyəti və uyğun səlahiyyətli istifadəçilər üçün vahid standart olaraq yayımlayır.',
    usageExample:
      'Operator və ya əsas panel dizaynını tamamlayıb bütün komandada eyni görünməsi üçün "Hər kəs üçün təsdiqlə" basın.',
  },
  // Style Editor Help
  style_copy: {
    title: 'Stili Kopyala',
    badge: 'Redaktə Et',
    accentHex: '#38BDF8',
    whatItDoes: 'Seçilmiş elementin bütün rəng, 3D, çərçivə, şrift və animasiya ayarlarını buferə kopyalayır.',
    usageExample: 'Bəzədiyiniz düymədə "Kopyala" basıb digər 5 düyməyə "Yapışdır" ilə eyni dizaynı verin.',
  },
  style_paste: {
    title: 'Stili Yapışdır',
    badge: 'Redaktə Et',
    accentHex: '#10B981',
    whatItDoes: 'Əvvəl kopyalanmış vizual üslubu hazırda seçilmiş düymə və ya bölməyə anında tətbiq edir.',
    usageExample: 'İkinci düyməyə toxunub "Yapışdır" vuraraq bir kliklə eyni görünüşə gətirin.',
  },
  style_reset: {
    title: 'Standart Görünüşə Qaytar',
    badge: 'Redaktə Et',
    accentHex: '#EF4444',
    whatItDoes: 'Elementə verilmiş bütün xüsusi rəng, ölçü və 3D effektlərini silərək zavod görünüşünə qaytarır.',
    usageExample: 'Rəng sınağını bəyənmədikdə "Standart" vurub ilkin vəziyyətə qaytarın.',
  },
  style_shape: {
    title: 'Görünüş Forması & Künc Radiusu',
    badge: 'Forma',
    accentHex: '#D4AF37',
    whatItDoes: 'Elementin künclərini Kəskin (0px), Yumşaq, Kart, Pill (kapsul), Dairəvi və ya Şüşə formasına salır.',
    usageExample: ' Filtr düymələri üçün "Pill", böyük məlumat blokları üçün "Kart" və ya "Şüşə" seçin.',
  },
  style_dimensions: {
    title: 'Ölçü (En / Hündürlük), Miqyas & Boşluq',
    badge: 'Ölçülər',
    accentHex: '#10B981',
    whatItDoes: 'Elementin dəqiq piksel enini, hündürlüyünü, böyütmə faizini (75%–150%) və daxili kənar boşluğunu (padding) tənzimləyir.',
    usageExample: 'Əsas əməliyyat düyməsinin enini 200px, hündürlüyünü 44px və miqyasını 105% təyin edin.',
  },
  style_colors_eyedropper: {
    title: 'Rənglər, Qradient & Canlı Rəng Pipeti',
    badge: 'Rəng Mühərriki',
    accentHex: '#F59E0B',
    whatItDoes: 'Arxa fon, 2-rəngli qradient və mətn rəngini dəyişir; "Pipet" düyməsi ilə ekrandakı istənilən kartın rəngini toxunaraq götürür.',
    usageExample: '"Pipet" düyməsinə basıb loqonun və ya başqa düymənin üzərinə klikləyərək onun dəqiq HEX rəngini kopyalayın.',
  },
  style_border: {
    title: 'Çərçivə Qalınlığı, Rəngi & Xətt Üslubu',
    badge: 'Çərçivə',
    accentHex: '#D4AF37',
    whatItDoes: 'Çərçivəni 0–6px arası qalınlaşdırır, rəngini dəyişir və Düz, Kəsik (dashed) və ya Nöqtəli (dotted) edir.',
    usageExample: 'Vacib bölmə üçün 2px qalınlığında Qızılı (#D4AF37) düz çərçivə seçin.',
  },
  style_typography: {
    title: 'Yazı, Şrift Ölçüsü, Qalınlıq & Hizalama',
    badge: 'Tipoqrafiya',
    accentHex: '#38BDF8',
    whatItDoes: 'Mətnin ölçüsünü (9–24px), qalınlığını (Normal, Qalın, Ekstra), sol/mərkəz/sağ düzülüşünü və görünən başlığını dəyişir.',
    usageExample: 'Başlıq düymələri üçün 13px ölçü, "Ekstra" qalınlıq və mərkəz hizalama seçin.',
  },
  style_opacity_shadow: {
    title: 'Şəffaflıq, Kölgə & Şüşə Bulanıqlığı',
    badge: 'Effekt',
    accentHex: '#10B981',
    whatItDoes: 'Elementin şəffaflığını, parıltılı kölgəsini (Qızılı, Zümrüd, Yumşaq) və arxa plan şüşə bulanıqlığını (Blur px) idarə edir.',
    usageExample: 'Qaranlıq fonda premium görünüş üçün "Qızılı" parıltı və 12px Şüşə Blur aktiv edin.',
  },
  style_3d_anim: {
    title: '3D Relyef & Hərəkət Animasiyaları',
    badge: 'Super Özəllik',
    accentHex: '#FACC15',
    whatItDoes: 'Elementə Titan 3D qabarıqlığı, Kristal kənar və ya Dərin Basılma relyefi, üstəlik siçan gəldikdə Yüksəlmə, Nəbz və ya Parıltı animasiyası verir.',
    usageExample: 'Təcili çağırış düyməsinə "Titan 3D" relyefi və "Nəbz (Pulse)" animasiyası əlavə edin.',
  },
  style_live_badge: {
    title: 'Canlı Künc Nişanı (Sayğac / CANLI Etiketi)',
    badge: 'Super Özəllik',
    accentHex: '#EF4444',
    whatItDoes: 'Düymə və ya bölmənin sağ üst küncünə diqqətçəkən bildiriş sayğacı (məs. "4", "YENİ", "CANLI") və nəbz işığı əlavə edir.',
    usageExample: 'Nişan xanasına "CANLI" yazıb Yaşıl rəng və "Nəbz" seçərək aktiv indikator qoşun.',
  },
  // Blueprint Modal & Super Drawers Help
  bp_live_action: {
    title: 'Canlı Funksiya Bağlama (Kodsuz İşlək Düymə)',
    badge: 'Super Özəllik',
    accentHex: '#10B981',
    whatItDoes:
      'Yaratdığınız düymə və ya vidjetə basıldıqda dərhal icra olunacaq real əməliyyatı təyin edir: Panelə keçid, Xüsusi Modal pəncərə, İdarə Heyətinə EX- tapşırıq göndərmə, CSV/JSON hesabat ixracı və ya xarici link.',
    usageExample:
      '"Funksiya Növü" olaraq "Vəzifə Panelinə Keçid" → "Təhlükəsizlik (SOC)" seçib yadda saxlayın; düymə dərhal canlı işləyəcək.',
  },
  bp_visibility_roles: {
    title: 'Görünürlük Səlahiyyəti (Kimlər Görə Bilər?)',
    badge: 'Təhlükəsizlik',
    accentHex: '#F59E0B',
    whatItDoes:
      'Yaradılan elementin hamıya, yalnız özünüzə (Qaralama/Test), yalnız Admin/SuperAdmin-ə, yaxud seçilmiş vəzifə sahiblərinə görünməsini tənzimləyir.',
    usageExample:
      'Yeni bölmə üzərində işləyərkən "Yalnız Mən (Qaralama)" seçin, hazır olduqda "Bütün İdarə Heyəti" edin.',
  },
  bp_anchor_responsive: {
    title: 'Ekran Lövbəri & Mobil Uyğunlaşma',
    badge: 'Responsiv',
    accentHex: '#38BDF8',
    whatItDoes:
      'Fərqli ekran ölçülərində elementin Sol-Üst, Sağ-Üst, Sağ-Alt, Mərkəz və ya Tam Eninə yapışmasını və mobil ekranda görünüb-görünməməsini idarə edir.',
    usageExample:
      'Sağ küncə qoyduğunuz düymə üçün "Sağ-Üst Lövbər" seçin ki, kiçik noutbuk ekranında da həmişə sağ küncdə qalsın.',
  },
  bp_widget_datasource: {
    title: 'Canlı Məlumat Mənbəyi (Baza Sinxronu)',
    badge: 'Canlı Vidjet',
    accentHex: '#10B981',
    whatItDoes:
      'KPI Sayğacı, Mini Spidometr və Mini Cədvəl vidjetlərinin hansı real sistem göstəricisini (Onlayn İstifadəçilər, Aktiv Elanlar, Sifarişlər, SOC Təhdidləri, Dövriyyə) canlı oxuyacağını təyin edir.',
    usageExample:
      'KPI kartı üçün "SOC Təhlükə & İnsidentlər" seçin — rəqəm sistemlə sinxron avtomatik yenilənəcək.',
  },
  bp_icon_catalog: {
    title: 'Genişləndirilmiş Axtarışlı İkon Kataloqu',
    badge: 'İkonlar',
    accentHex: '#D4AF37',
    whatItDoes:
      '40-dan çox kateqoriyalı peşəkar ikonu adla axtarıb seçməyə və ikonun mətnə nəzərən yerini (Sol, Sağ, Üst, Yalnız İkon) dəyişməyə imkan verir.',
    usageExample:
      'Axtarışa "qalxan" və ya "pul" yazıb uyğun ikonu tək kliklə düyməyə əlavə edin.',
  },
  layers_zindex: {
    title: 'Qat Sırası (Z-Index: Önə / Arxaya)',
    badge: 'Qatlar',
    accentHex: '#38BDF8',
    whatItDoes:
      'Üst-üstə düşən elementlərdən hansının üstdə, hansının arxa planda görünəcəyini tənzimləyir.',
    usageExample:
      'Bölmənin üzərinə yerləşdirdiyiniz düymənin görünməsi üçün düymənin qat dəyərini "+5 Önə" qaldırın.',
  },
  layers_align_distribute: {
    title: 'Toplu Hizalama & Bərabər Paylama',
    badge: 'Qatlar',
    accentHex: '#10B981',
    whatItDoes:
      'Ekrandakı elementləri Sol, Mərkəz, Sağ, Üst, Alt xətt üzrə düzləndirir və ya aralarındakı məsafəni bərabər bölür.',
    usageExample:
      '3 KPI kartı yaradıb "Üfüqi Bərabər Payla" basaraq aralarındakı məsafəni simmetrik edin.',
  },
  templates_broadcast: {
    title: 'Şablonu Digər Vəzifə Panellərinə Yay',
    badge: 'Şablonlar',
    accentHex: '#A855F7',
    whatItDoes:
      'Seçilmiş hazır komponenti tək kliklə Operator, HR, Maliyyə, SOC, Direktor və ya Admin İcmal panellərinə eyni vaxtda kopyalayır.',
    usageExample:
      '"Təcili Dəstək" şablonunun qarşısında hədəf paneli seçib "Göndər" vurun.',
  },
  snapshots_archive_sync: {
    title: 'Versiya Saxla, Bərpa Et & Arxivə Göndər',
    badge: 'Time-Machine',
    accentHex: '#10B981',
    whatItDoes:
      'Cari dizaynı adlandırılmış versiya kimi saxlayır, eyni anda Admin Arxiv bölməsinə (PULT-SNAP kodu ilə) yazır və JSON faylı kimi endirməyə imkan verir.',
    usageExample:
      '"Bayram Dizaynı" adı yazıb "Saxla & Arxivlə" basın; istədiyiniz vaxt "Bərpa Et" ilə həmin versiyaya qayıdın.',
  },
  ai_prompt_execute: {
    title: 'AI Komandiri İşə Sal',
    badge: 'AI Dizayn',
    accentHex: '#F59E0B',
    whatItDoes:
      'Yazdığınız təbii dil əmrindən obyektin növünü, başlığını, rəngini, 3D effektini, ekran küncünü və canlı funksiyasını çıxarıb dərhal ekranda yaradır.',
    usageExample:
      'Hazır nümunə çiplərindən birinə toxunun və ya öz əmrinizi yazıb "AI ilə Yarat" düyməsinə basın.',
  },
};

export function PultHelpBadge({
  helpKey,
  className = '',
  testId,
}: {
  helpKey: PultHelpKey;
  className?: string;
  testId?: string;
}) {
  return (
    <AdminInfoHelpButton
      content={PULT_HELP_CATALOG[helpKey]}
      testId={testId || `pult-help-${helpKey}`}
      tone="white"
      size="micro"
      className={`opacity-85 hover:opacity-100 ${className}`}
    />
  );
}
