# Google Play Store Hazırlıq Yoxlama Siyahısı — WorkLife v3 (`jamal3`)

## 1. Android SDK & Build Konfiqurasiyası
- **Format:** Android App Bundle (`.aab`) via `.\android\gradlew.bat -p android bundleRelease`
- **Package ID (`applicationId`):** `com.worklife.app`
- **Version:** `versionCode 3`, `versionName "3.0.0"`
- **SDK Versiyaları:** `minSdkVersion 22`, `compileSdkVersion 35`, `targetSdkVersion 35` (Android 15)
- **Kod Optimallaşdırması:** R8/ProGuard `minifyEnabled true` + `shrinkResources true` (`android/app/proguard-rules.pro`)
- **16 KB Səhifə Ölçüsü Uyğunluğu:** Layihədə xüsusi `.so` C/C++ native kitabxanaları yoxdur (saf Kotlin/Java Capacitor shell + WebView); 16 KB səhifə ölçülü cihazlarla uyğundur.
- **Release İmzalama (Secretsiz):** `android/app/build.gradle` keystore məlumatlarını yalnız `WORKLIFE_KEYSTORE_FILE`, `WORKLIFE_KEYSTORE_PASSWORD`, `WORKLIFE_KEY_ALIAS`, `WORKLIFE_KEY_PASSWORD` mühit dəyişənlərindən oxuyur.

## 2. Google Play Data Safety Bəyannaməsi

| Data Kateqoriyası | Toplanma | Məqsəd | Paylaşım | Şifrələmə / İzolyasiya |
|---|---|---|---|---|
| Ad, Telefon, E-poçt | Bəli | Hesab doğrulama, qorunan əlaqə, sifariş icrası | Xeyr (yalnız təsdiqlənmiş tərəfə maskalanmış/icazəli) | PII izolyasiyalı storage + salted SHA-256 parol |
| Dəqiq / Təxmini Konum (GPS) | Bəli | Radius daxilində usta/iş uyğunlaşdırması, marşrut (OSRM/Waze/Bolt) | Xeyr | Təsdiqdən öncə ~140-230m təxmini ofset (`generateApproximateCoords`) |
| Şəkillər / Kamera | İstəyə bağlı / Kuryer məcburi | Profil fotosu, elan fotosu, kuryer nəqliyyat fotosu, QR skan | Xeyr | MIME/ölçü yoxlaması + Canvas sıxılma (SVG XSS bloklu) |
| Maliyyə & Sənəd (VÖEN / e-Qaimə / Escrow) | Bəli (B2B/Escrow) | Escrow kilid/buraxılış, VÖEN/ƏMAS/e-Qaimə dövriyyəsi | Xeyr | Tamper-evident hash-zəncirli Audit Jurnalı |

## 3. Hesab Silmə & Hüquqi Linklər
- **Tətbiq İçi Axın:** `Hesab → Gizlilik → Hesabı sil` (`PrivacyScreen.tsx` → `deleteAccount()` bütün PII və lokal hesab qeydini təmizləyir və `ACCOUNT_DELETED` audit yazısı yaradır).
- **Veb Silmə URL-i (Play Console üçün):** `/account-deletion` (`GET /account-deletion`)
- **Gizlilik və Şərtlər API-ləri:** `/api/v1/legal/privacy`, `/api/v1/legal/terms`
