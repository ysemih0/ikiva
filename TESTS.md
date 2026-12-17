# Kontrol sonuçları · 13 Aralık 2026

Node 24.24.0. npm test 12 test geçti. npx --no-install tsc --noEmit ve npm run build başarılı. JavaScript modüllerinde tip kontrolü sınırlı. Yerel Wrangler D1 iki migration dosyasını kabul etti.

| Kontrol | Yöntem ve sonuç |
| --- | --- |
| Ölçüm | Ters 24 madde, tam ve eksik ölçek, sabit değerler geçti |
| Eşleştirme | 500 tekrarlanabilir sentetik çiftte simetri ve aralık geçti. Sert koşul, yaş, şehir, partner tercihi, tolerans ve tek yönlü uç örnek geçti |
| Hesap | Sentetik kimlik, yaş, geçersiz ayarlar, saklama, revizyon çakışması, misafirden yalnız yanıt aktarımı geçti |
| Sosyal | Tek taraflı gönderim reddi, çift beğeni, geçmiş, okunmamış, yinelenen mesaj, üçüncü kişinin reddi, şikâyet, askı, geri açma, engel, silme geçti |
| Rıza | Tek kullanımlı davet, ikinci onay, iptal, görünürlük, 46 profil ve araştırma kaydını silme geçti |
| Operasyon | Davet sınırı ve kuramsal kapasite eşikleri geçti. Sağlayıcı kotasına ulaşılmadı |
| Görsel | Masaüstü ve 390×810 çerçeve, açık/koyu tema, kayıt, sayfa yenileme, devam ve hedef formu örnekleri kontrol edildi |

Sunucu testleri gerçek SQL şemasına ve service işlevine gider. Adaptör bellek içi SQLite, batch testte ardışık. Uzak D1, rollback, OAuth giriş/çıkış, canlı iki hesaplı tarayıcı, gerçek telefon, zamanlanmış takip, yük ve sızma testleri kapsam dışı. Son misafir taşıma değişikliği sunucu testi ve build ile kontrol edildi. Bunlar psikometrik geçerlik kanıtı değildir.

## 1.1 Cloudflare

npm test 12/12. npm run build Vite ve Worker dry-run başarılı. Yerel D1 + gerçek HTTP ile scripts/check-local.mjs iki hesap, yanlış pilot kodu, yanlış şifre, oturum iptali, kayıt, profil düzenleme, karşılıklı beğeni, tek yönlü mesaj reddi, WebSocket, artımlı sohbet, engel ve hesap silme geçti. Canlıya üç migration uygulandı. Otomatik HTTP istemcisi 403/1010 aldı. Gerçek Chrome'da ana sayfa ve yeni kayıt ekranı açıldı. Canlı sentetik hesap oluşturulmadı. Sunucu yük testi yapılmadı. Önceki bölümdeki Sites kontrolleri 1.0 içindir.

## Pages
npm run build:pages ardından npm run dev:pages çalıştırın. Boş yerel D1 ve .dev.vars ile başka terminalde node scripts/check-local.mjs çalıştırın. Üretimde test hesabı açmayın. 13. test yanlış Origin, eksik bağ ve Pages önizleme adreslerinin kapalı olduğunu doğrular. Yerel entegrasyon iki Worker ve bağımsız geçici D1 üzerinde geçti.

13 Aralık 2026 · Pages üretiminde Chrome ana sayfa ve cihazda test seçeneğini gösterdi. Oturumsuz POST /api me isteği beklenen 401 yanıtını verdi. Canlı hesap oluşturulmadı. Üyelik ve sohbet akışları yalnızca yerelde sınandı.

1.3 yerel Pages → Worker → geçici D1 testinde eski sürüm doğrulayıcı biçimi birim test edildi. Kayıt izni eksik ve imza geçersiz istekler reddedildi. İki hesapta kayıt, oturum, moderasyon yetki reddi, karşılıklı beğeni, WebSocket, sohbet, rapor, engel, kurtarma anahtarının ikinci kez reddi, önceki oturum ve parola iptali, rotasyon ve silme geçti. Hız sınırını değiştirmeden mükerrer olumsuz istekler çıkarıldı.

Cloudflare izole testinde ilk sentetik kullanıcı adındaki tire reddedildi, sonraki koşuda SQLite satır sayacı indeksleri de saydı. Test adaptörü SELECT changes() ile düzeltildi. Sonuç iki başarılı kayıt ve giriş, keşif, karşılıksız ileti gönderme reddi, karşılıklı beğeni, mesaj gönderme ve okuma, engel ve silme. Bu kontrol iki gerçek tarayıcı veya üretim D1 kontrolü değildir. scripts/qa-worker.mjs yalnız geçici ve üretimden bağımsız deneme içindir. Şema ve zaman sınırı test ortamından verilir.

Yerelde yalnız geçici D1 ile scripts/check-admin.mjs çalıştırmak için QA_NONCE değişkenine rastgele 32 bayt hex değer, yerel Worker MODERATOR_HASH değerine bu metnin SHA-256 hex özetini verin. API Worker tek başına 127.0.0.1:8791 üzerinde olmalı. Yetkisiz kayıt, onaylı kurulum, ikinci kayıt reddi, oturum ve rol ayrımı doğrulandı.
1.3.1 · 18 test, npm run build ve npm run build:pages, yerel iki hesap ve check-admin geçti. Kayıt daveti için izinsiz üretim, çakışan ad, tekrar kullanım ve silme sonrası tekrar deneme test edildi.
1.3.2 · npm run build ardından node scripts/check-registration.mjs ile gerçek kökeni taklit eden izole Worker ve boş D1 üzerinde bildirimsiz kayıt ve küçük yaş reddedildi. Davetsiz kullanıcı gizli, yetkisiz üye olarak kaydoldu. Test sistemi Wrangler içindeki Miniflare v5 seçenek dönüştürücüsünü kullanır.
## Mobil arayüz · mobil-arayuz dalı

npm test 14/14 (yaşla kayıt, reşit olmayan ret, profil silinince oturumun kalkması eklendi). npm run build geçti. Yerel D1 + wrangler dev üzerinde check-local.mjs PILOT_CODE dolu ve boş iki modda geçti: yaşla kayıt, 17 yaş reddi, misafir profili, misafirin keşfi, claim, ikinci claim reddi, hesapla tekrar giriş. 0003 migration dolu yerel D1'de denendi. 390×844 headless Chrome ile sentetik profillerle tam akış ve ekran görüntüleri kontrol edildi. Gerçek telefon, Safari ve uzak D1 denenmedi.

## CI/CD

tests/ci.test.mjs: canlı yapılandırma üretimi (yer tutucu veya geçersiz UUID reddi, kaynak dosya değişmez), şema kapısı, workflow dosyalarında `pull_request_target` ve secret yazdırma yok, dağıtımın cloudflare dalına, concurrency ve environment'a bağlı olduğu, deploy.yml'de migration olmadığı. scripts/smoke.mjs sahte yerel sunucuya karşı denendi. Gerçek GitHub Actions çalıştırması, Cloudflare token izinleri ve canlı duman testi henüz çalıştırılmadı, kullanıcı kurulumunu bekliyor.

## Reveal fotoğrafı

npm test 15/15: biçim reddi (PNG, bozuk base64), eşleşmeden önce reveal reddi, tek taraflı fotoğrafta kapalı kalma, 10 dakikadan önce kapalı ve sonra iki yönde açık, üçüncü kişinin erişim ve şikâyet reddi, fotoğraf şikâyetinin moderasyonda görülmesi ve kaldırılması, hesap silinince fotoğrafın silinmesi. Tarayıcıda yerel D1 ile tam akış denendi. Gerçek telefon kamerası, büyük HEIC dosyaları ve uzak D1 denenmedi.

### Mobil web kontrolü

Yerel .dev.vars ve npm run db:local sonrasında npm run build:pages ve ardından Bash ile
`npm run dev:pages -- --persist-to "$PWD/.wrangler/state"` çalıştır. Aynı yerel D1 dizinini kullan.
127.0.0.1:8791 üzerinde 320×568 ve 390×844 dokunmatik görünümde ana eylemin kaydırmadan görünmesini, misafir formunu, 40 soru boyunca yatay taşma olmamasını ve sonuçların görünmesini denetle. Yatay 844×390 görünümde de düğmelere erişilebilmeli. Üretimde sentetik hesap açma.

### Ekran ve etkileşim regresyonu · 17 Aralık 2026

`npm run build:pages` ardından `python3 scripts/qa-responsive.py`. İsteğe bağlı Playwright kurulumu: `python3 -m pip install playwright` ve `python3 -m playwright install chromium webkit`. WebKit/iPhone görünümü için `python3 scripts/qa-responsive.py --engine webkit`. Betik yalnız 127.0.0.1:8791 adresinde, kendisinin açtığı geçici SQLite ve sentetik profillerle çalışır; bu port boş olmalıdır. WebKit ayrıca yerel 8792 portunu ve OpenSSL ile oluşturulan geçici HTTPS sertifikasını kullanır. Üretim hesabı ve tarayıcı profili kullanmaz.

Masaüstü ve tablet dahil altı boyut; dil seçimi, giriş ve değerlendirme kaydırması, tüm keşif ayarlarına ve onay düğmelerine erişim, ayrı görünürlük onayı, profil taslağı, yeniden boyutlandırma, gerçek yerel sohbet ve iki taraflı davet kontrol edilir. Küçültülmüş sohbet görünümü klavye etkisini yaklaşık olarak sınar; iOS/Android sistem klavyesi, çentik ve işletim sistemi ana ekran kurulumu için fiziksel cihaz gerekir.
