**1.3** · Kodsuz yerel kayıt, kurtarma anahtarı, onay sürümü, yönetici kurulumu ve form kontrolleri tamam. 1.3.2 genel kayıt açık. Öncelik yönetici ilk oturumu, iki bağımsız tarayıcıda uçtan uca kontrol, itiraz hattı, hukuki kapsam ve yük testleri.

# Devralma sırası

**Çok dilli arayüz (PROGRESS 54)** · TR ve EN tam. Açık: sunucuda Caddyfile adımı (DEPLOYMENT.md "İngilizce sayfalar"), anadili İngilizce bir okurla metin ve hukuki çeviri gözden geçirmesi, TR/EN ölçüm değişmezliği (SCIENTIFIC_METHOD.md "Diller"), yurt dışı şehirler için mesafe, konuşulan diller alanı (yalnız tasarım, I18N.md), yeni dil (DE/ES/FR) için çeviri. Arama motorlarına açma kararı ayrı.


**Öncelikli (kullanıcı eylemi)** · DEPLOYMENT.md "Tek seferlik kurulum": iki Cloudflare token'ı, iki GitHub environment, secret'lar, `D1_LAST_APPLIED_MIGRATION`, dal koruması. Sonra 0003/0004 migration'ı Migrate D1 ile uygula ve ilk otomatik yayını doğrula. İlk gerçek Actions çalıştırması sonucunu PROGRESS.md'ye yaz (izin eksikleri, 1010 uyarısı, `--keep-vars` ile REGISTRATION korunması).

**Tamamlandı** · Kişisel test ve sonuçlar, kademeli kayıt, karşılıklı koşullar, deterministik endeks, sonlu keşif, beğeni, mesaj, rapor, engel, moderasyon arayüzü, karşılaştırma, dışa aktarma ve izinli sonuç kaydı. Test sınırları TESTS.md içinde.

**Bilimsel çekirdek (PR inceleme bekliyor)** · ikiva-2.0 ve temel değerlendirme canlıya alınınca: gerçek cihazda temel değerlendirme süresini ölç, Türkçe Mini-IPIP için bilişsel görüşme ve pilot psikometri (BILIM.md protokolü), modül tamamlama oranlarına bak.

**Sıradaki doğrulama** · Canlı pilotta kullanıcı adı ile giriş ve çıkışı kontrol et. Yönetici oturumunu doğrula. Yetkili ikinci test ortamında davet, sohbet, engel ve silmeyi tarayıcıdan tekrarla. Yayın erişimi değiştirilmeden önce UYUM.md ve SECURITY.md kontrollerini tamamla.

**Kamu açılışını bekletenler** · Veri sorumlusu, iletişim, yaş doğrulama kapsamı ve gerekirse e-Devlet bağlantısı, aktarım mekanizması, sağlayıcı koşulları, saklama politikası, kullanıcı güvenliği ve itiraz operasyonu. Yaş beyanı bağımsız doğrulama sağlamıyor. Marka incelemesi. Gerçek veri toplama izni yok.

**Teknik borç** · Profil formu taslağı uygulama içindeki sekme değişimlerinde korunur; yenileme ve pencereyi kapatmada kaydedilmez. Mevcut şehir düz metin, km yarıçapı yok. Hedeflerden yaş/şehir kademeli, cinsiyet seçimi kesin veya serbest. Bildirim uygulama içi, sohbet WebSocket ile ve yedek olarak 60 saniyede bir güncellenir. İlk 100 moderasyon kaydı, sayfa başına 20 etkin davet. Kota monitörü sağlayıcıya canlı bağlı değil. Testlerde sahte batch atomik değil. Erişilebilirlik, gerçek mobil cihaz ve tarayıcı çeşitliliği, mesaj saklama ve dışa aktarım sayfalaması, çevrimdışı PWA, eski sürüm yanıt geçişleri ve indekslenmiş demografik ön filtreler açık.

**Araştırma** · IPIP Türkçe uyarlama ve süre pilotu, çeviri paneli, psikometrik güvenilirlik ve değişmezlik, gizlilik eşikleri, bağımsız replikasyon. core/evaluation.mjs karşılaştırmaları çevrimdışı. Canlı kontrollü deneme, kalibrasyon ve makine öğrenmesi başlatılmadı. Büyük kullanıcı ağı olmadan doğruluk iddiası yok. Dönem formları eşleşme tarihine göre açılır, bildirim gönderilmez.

**Daha sonra** · Uygun izinlerle doğrulama, iki taraflı fotoğraf paylaşımı, arkadaşlık eşleştirmesi ve mobil istemci. Ödeme yok. İleride ayrı hak yönetimi yalnız isteğe bağlı ekler için. Temel eşleştirme ve mesajlaşma ücretsiz kalacak.

- [x] Mobil web yerleşimi ve ana ekrandan bağımsız pencereyle başlatma yapılandırması.
- [x] Türkçe ve İngilizce ana sayfada tarayıcı kurulum istemi ve cihaza özel yardım.
- [ ] Android Chrome ve iOS Safari'de fiziksel cihazla ana ekrana eklemeyi, misafir oturumunu ve klavye açık sohbeti doğrula.

- [x] ikiva.com.tr ve eski adres için güvenli geçit ve kayıt politikası.
- [ ] Yetkili DNS, Pages alan adları, TLS ve yeni adreste canlı duman testi.

- [x] 81 il için yakından uzağa keşif ve uzak eşleşme testi.
- [ ] Büyüme öncesi yakınlık sıralamasının D1 satır okuma maliyetini ölç ve gerekirse şehir indeksini ekle.

**Türkiye sunucusu sonrası** (ayrıntı PROGRESS.md 47)

- [ ] Günlük yedek zamanlayıcısını ve geri yükleme provasını doğrula.
- [ ] 20–23 Aralık civarı, onayla: Cloudflare D1, Worker ve Pages'teki eski kişisel verileri sil; deploy.yml Cloudflare işini ve migrate-d1.yml'i kaldır.
- [ ] Kullanıcı sayısı artınca sunucu dışı otomatik yedek (farklı veri merkezinde ikinci VDS, çekme modeli).
- [ ] ViHyper ile KVKK m.12 veri işleme sözleşmesi (şu an zorunlu değil, UYUM.md 16 Aralık KVKK bölümü); yaş doğrulama kapsam dışı; VERBİS muafiyeti büyüyünce yeniden değerlendir.

**Yeni nesil ürün** (PROGRESS.md 50)

- [x] Aşama 1: kişisel atlas, keşif modülleri (tr-2), bağlantı modları (romantik, arkadaşlık, entelektüel, proje), türlü davet karşılaştırması ve çok boyutlu rapor.
- [x] Aşama 2: düşünce kartları (PR, 16 Aralık). Takip: sohbet ve moderasyon ekranında tarayıcı denemesi; serbest metinde özel nitelikli veri için yalnız uyarı var, gerekirse basit anahtar sözcük uyarısı (sunucu reddetmez).
- [ ] Cloudflare `deploy.yml` işi her birleştirmede şema kapısında kırmızı; eski Cloudflare verisi silinirken iş akışıyla birlikte kaldır. Ana dalın adı (`cloudflare`) yanıltıcı; değiştirmek iş akışları, dal koruması ve belgeler için ayrı küçük iş.
- [x] Aşama 3: yeni modlarda keşif (16 Aralık, PR). Takip: havuz küçükken boş durum metni ("bu modda henüz az kişi var") ve modu açan sayısını göstermek; mod başına ayrı yaş/cinsiyet ayarı gerekirse ayır; keşif kartında romantik moda da mekanizma etiketi.
- [ ] Atlas: içgörü kurallarını gerçek cihazda okuma testiyle gözden geçir; ilgi modülünü tek ekranlı ızgaraya çevirmeyi değerlendir (16 madde tek tek).
- [ ] Yeni modül maddeleri için bilişsel görüşme ve küçük pilot (BILIM.md protokolü); mod ağırlıklarını izinli sonuçlarla sınama planı.
- [ ] Romantik modele ilgi ve mizah benzerliğinin eklenip eklenmeyeceği: ancak yeni model sürümüyle (ikiva-2.1) ve BILIM.md gerekçesiyle.
- [ ] Keşif kartında ve romantik raporda da mekanizma etiketleri (bugün yalnız yeni modlarda).

**KVKK zorunlu düzenlemeler sonrası** (PROGRESS.md 48–49)

- [ ] `CONTROLLER_ADDRESS`: kullanıcı isteğiyle boş; kullanıcı söyleyene kadar girilmeyecek. Künyede "Adres henüz girilmedi" görünüyor.
- [x] Sunucuda yeni Caddyfile ve `ikiva-trafik` zamanlayıcısı kuruldu, `before-import-*.db` silindi, `ikiva-secret` ve `ikiva-import` güncellendi.
- [ ] 17 Aralık sonrası `sudo ikiva-trafik --verify` ile zinciri kontrol et.
- [ ] deploy.yml şema kapısı 0005 nedeniyle kırmızı kalır; Cloudflare silme planında (20–23 Aralık) bu iş zaten kaldırılacak.

**KVKK ihtiyati** (zorunlu değil, sırası gelince)

- [ ] ViHyper'dan yedeklerin yeri, şifrelenmesi ve saklama süresini yazılı öğren; m.12 veri işleme eki iste.
- [ ] Yer sağlayıcı faaliyet belgesi gerekip gerekmediğini Siber Güvenlik Başkanlığına veya hukukçuya sor.
- [ ] Trafik kayıtlarına nitelikli elektronik zaman damgası (şu an günlük SHA-256 zinciri var).
- [ ] Uzun süre girilmeyen hesaplar için saklama süresi (örneğin 24 ay) ve önceden uyarı.
- [ ] Kişilik ve bağlanma sonuçları için ek koruma (özel nitelikli değil, ama hassas).
- [ ] "İkili dışı" cinsiyet seçeneği, "Fiziksel yakınlık" (4-4), alkol ve sigara cevaplarının hukuki niteliğini hukukçuya sor.
- [ ] Veritabanı diskinin şifrelenmesi (yedekler zaten şifreli).
- [ ] Şikâyet kanıtının (mesaj, fotoğraf) profil silinince kısa süre saklanması; şu an birlikte siliniyor.
- [ ] Amaç başına ayrıntılı rıza geçmişi (şu an yalnız son rıza zamanı ve sürümü).
- [ ] Türkiye'de bir yazışma adresi veya KEP adresi.
- [ ] Depo herkese açık: geçmişte kişisel veri veya sır olmadığını tara, gerekirse özel yap.
- [ ] Cloudflare DNS proxy'si gri kalmalı (turuncu olursa trafik yurt dışından geçer).
- [ ] Gerçek kullanıcı verisini yapay zekâ araçlarına ve yurt dışı geliştirme ortamlarına aktarmama kuralını AGENTS.md'ye yaz.
- [ ] BILIM.md: değerler maddeleri için "Schwartz'tan esinlenen" ifadesini her yerde koru; IPIP Türkçe kaynak notu ekle.


## Atlas ve yöntem sayfası

- [x] Ana sayfada atlas ve ortak rapor örneği, davet adımları ve dört moda özel yöntem bağlantıları.
- [ ] Gerçek telefonda davet ve yöntem sayfasını ilk kullanıcılarla dene.

- [ ] E-posta doğrulamasını kamuya açmadan önce: belgelenmiş Türkiye SMTP altyapısı ve KVKK aktarım değerlendirmesi, DNS hizalaması, yetkili Gmail/Outlook kutularında başlık + gelen kutusu deneyi. `docs/EMAIL-OPERATIONS.md`. SMTP kabulü teslim kanıtı değildir.

### E-posta doğrulaması (ertelendi)

- [ ] Kullanıcı sayısı arttığında gönderim, aydınlatma ve gerçek Gmail/Outlook teslimatı doğrulanarak yeniden değerlendir; şimdilik kullanıcı adı ve kurtarma kodu.

**Gezinme denetimi (PROGRESS 60)** · Misafir ana sayfası/geri dönüş, yarım değerlendirme, davet, şifre kurtarma ve sohbet hata/tekrar akışları sentetik Chromium testlerinde var. Kalan: fiziksel iOS Safari ve Android, özellikle sistem Geri hareketi, sanal klavye ve ekran okuyucu üzerinden kısa tur.
**Kullanılabilirlik (PROGRESS 61)** · Giriş, değerlendirme, Atlas, keşif, sohbet ve yatay PWA yardımını yerel Chromium ile doğrula. Canlıya alınınca fiziksel telefonda ilk kullanım ve ekran okuyucu kontrolü kalan ayrı iştir; deneysel ölçekleri veya bilimsel arayüz açıklamalarını değiştirmez.

**Karşılaştırma ve değerlendirme (PROGRESS 63)**

- [x] Oluşturmada paylaşım onayı, kabulde iki taraflı rapor, Atlas’tan erişim, yalnız eksik soruları açma ve isteğe bağlı beklentileri ayırma.
- [x] Ortak konuları gösteren romantik özet ve dört konuda seçimlere göre değişen, puansız senaryolar.
- [ ] Fiziksel iPhone ve Android’de uzun davet akışında klavye, ekran okuyucu ve arka plandan dönüşü kontrol et. Kullanıcılarla ortak eğilim özetinin ve senaryo sorularının anlaşılabilirliğini değerlendir.
