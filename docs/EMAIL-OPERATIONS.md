# İkiva hesap postası • yayına alma kontrol listesi

Bu sürüm tek başına bir e-posta sağlayıcısı, posta kutusu ya da DNS kaydı oluşturmaz. Posta altyapısı doğrulanana kadar `EMAIL_AUTH` kapalı kalır. Uygulama, profil ve mesaj veritabanı Türkiye VDS’sinde kalır. Türk sunucudan çıkış yapmak, ileti ve tüm trafik kayıtlarının Türkiye sınırlarında kalacağı anlamına gelmez.

## Göndericiyi seç

- Önce mevcut VDS/barındırma sözleşmesinde yetkili, kimlik doğrulamalı işlem postası SMTP relay’i var mı kontrol et. ViHyper’ın bir [Mail Relay ürünü](https://www.vihyper.net/kategori/mail-relay) sunması bu hesaba tanımlı olduğunu kanıtlamaz. Kullanılabilirlik, maliyet, veri işleme yerleri, alt işleyenler, saklama, teslim raporları ve saatlik/günlük kotaları yazılı doğrula. Satın alma ve dış hesap açma ayrı karardır. Kişisel Gmail/Outlook hesabı ya da şifresi kullanma.
- Sabit From ve SMTP zarf göndericisi: **noreply@ikiva.com.tr**. Bu kimliği relay’de doğrula; dönüş/bounce adresini, postmaster/abuse ve destek kutularını işletilebilir yap. Alıcı adresini sağlayıcının pazarlama listesine ekleme; tıklama/açılma takibi ve içerik günlüklemeyi kapat.
- Bir SMTP relay yoksa uygulamayı başka ülkedeki SaaS’a sessizce bağlama. Aynı VDS’de bağımsız gönderen MTA yönetmek; sabit IP, sağlayıcının çıkışa izin vermesi, PTR, imzalama, kuyruk, itibar, bounce ve güncellemeleri gerçekten üstlenmeyi gerektirir. Uygulamanın kendisi port 25’ten alıcı MX’lerine bağlanmaz.

## DNS, kimlik ve teslim edilebilirlik

1. Mevcut alan adındaki posta kullanan tüm kaynakları ve mevcut DNS kayıtlarını envanterle. Apex’te birden çok SPF kaydı oluşturma. Gerçek relay’in resmi mekanizmasını **mevcut tek SPF** kaydına birleştir; son politikayı ve 10 DNS sorgu sınırını gözden geçir. Sağlayıcı belgesi olmadan `include`, IP veya DKIM anahtarı uydurma.
2. Yetkili relay’de DKIM imzalamayı **ikiva.com.tr ile hizalı** etkinleştir; sağlayıcının verdiği selector ve public key/CNAME’i DNS’e koy. Mümkünse 2048 bit kullan. Private key DNS’e, uygulama kaynaklarına veya GitHub’a konmaz. Varsa eski geçerli anahtarı kaldırmadan rotasyon planla.
3. Açık DMARC politikasıyla başla: mevcut politikanın seviyesini düşürme; yeni alan adı için önce izleme, tüm kaynaklar doğrulanınca kademeli karantina/ret. Gönderenin zarf alanı ve From SPF/DKIM hizalamasını alıcı başlıklarında kontrol et. `rua` için yetkili ve denetlenen adres kullan; ayrıntılı `ruf` raporunu kişisel veri değerlendirmesi olmadan açma. MX değişikliği yalnız göndermek için kural olarak gerekmez; var olan gelen postayı bozma.
4. Doğrudan gönderen MTA varsa çıkış IP’si, PTR, ileri DNS ve EHLO adını tutarlı yap; bunları web sitesinin IP’siyle karıştırma. Relay varsa onun gerçek çıkış IP/PTR’ını doğrula. Gönderim hızı/saat/gün kotaları, reddedilen adres işlemleri ve itibar takibi sağlayıcıyla kararlaştırılmalı.
5. SPF/DKIM/DMARC yalnız DNS kaydının varlığından ibaret değildir. Son kanıt Gmail/Outlook tarafından **alınan gerçek mesajın** Authentication-Results alanında SPF, DKIM ve DMARC sonucudur. Başarılı kimlik doğrulaması tek başına gelen kutusunu garantilemez.

## VDS üzerinde güvenli yapılandırma

Üretimin ayrıcalıklı `/etc/ikiva/env` dosyasında yetkisi kısıtlı hizmet kimliği kullanılır. Hiçbir sır, test kodu, adres listesi veya SMTP ham yanıtı PR/CI logu, ekran görüntüsü ya da sohbete yazılmaz. Dosyanın sahibi root, grup hizmet grubu olmalı; genel okuma kapalı olmalı. Var olan kimlik sırlarını değiştirmeden yalnız ilgili alanları kullan:

| Alan                                              | Gereken                                                                                                                                                                           |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EMAIL_AUTH                                        | Yalnız kapılar geçilince tam olarak `on`; diğer değerler kapalı.                                                                                                                  |
| SMTP_HOST                                         | Gerçek sertifikayla eşleşen SMTP sunucusu DNS adı.                                                                                                                                |
| SMTP_PORT                                         | `465` (örtük TLS) veya `587` (zorunlu STARTTLS).                                                                                                                                  |
| SMTP_USER / SMTP_PASS                             | Bu göndericiye özel SMTP kimliği ve sır; kişisel hesap değil.                                                                                                                     |
| MAIL_PROVIDER_NOTICE_TR / MAIL_PROVIDER_NOTICE_EN | Kamuya açıklanabilir **gerçek** sağlayıcı/alıcı grubu, işleme ülkeleri ve geçerli aktarım güvencesi/hukuki çerçeve. Her dil ayrı. Sır, test değeri veya doğrulanmamış vaat yazma. |

Taşıyıcı sertifika zincirini ve sunucu adını doğrular; TLS 1.2 altına ve düz metin göndermeye izin vermez. Bu, uygulama ile ilk SMTP relay arasındaki bağlantıdır; sonraki iletim ve saklama koşulları sağlayıcıyla doğrulanmalıdır. Geçersiz/eksik ayar e-posta modunu açmaz. `verify()` yalnızca SMTP bağlantısı ve kimlik doğrulamayı sınar. Şablonlar tek alıcı, işlem amacı, kullanıcı dili ve tek kullanımlık kodla üretilir; dış görsel, bağlantı, pazarlama, kullanıcı adı, psikolojik değerlendirme, ilişki tercihi ve mesaj içermez. Posta sunucusu zorunlu olarak alıcı, gönderen, zaman ve iletinin içeriğini görebilir.

## Açılış kapıları ve geri dönüş

1. İşletmeci: veri sorumlusu/işleyen rolleri, sözleşme, saklama ve alt sağlayıcıları doğrula. Kullanıcı bir yabancı posta sağlayıcısı seçse de uluslararası alıcı tarafını değerlendir; yalnız rıza kutusunu düzenli aktarım mekanizması gibi sunma. Gerçek veri akışına uygun aydınlatmayı ve gerekiyorsa aktarım güvencesini tamamla. [KVKK m.9](https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim), [aydınlatma yükümlülüğü](https://www.kvkk.gov.tr/Icerik/2033/Aydinlatma-Yukumlulugu).
2. DB’nin üretim öncesi yedeğini ve geri yüklenebilirliğini yetkili ortamda doğrula. Uygun test ortamında yalnız test verisi kullan; gerçek kullanıcı listesini staging’e taşıma.
3. **Gerçek** yetkili test Gmail ve Outlook kutularında (her birinde ayrı deneme) kayıt ve şifre yenileme kodu iste. Kutunun sahibi ol veya açık izin al. Kurum/kişilerden tahminî adres oluşturma. Doğrulama/kurtarma işlemini tamamla; eski/ikinci kullanımı reddedilmeli. Gelen kutusu/spam, gecikme, From, alıcı tarafındaki SPF/DKIM/DMARC/geçerli hizalama ve TLS gözlemini yalnız özetle kaydet. Test kimliği ve postaları güvenli biçimde kaldır. Sent/250/verify veya yerel yakalama, Gmail/Outlook’a teslim kanıtı değildir.
4. İzole denemede geliştirme sırasında **hiçbir dış posta göndermeyen**, yalnız süreç içinde enjekte edilen taşıyıcı kullanılır. Üretim ortamı değişkeniyle OTP görebilen bir test kapısı yoktur. Public üretim açılmadan önce sağlanmış SMTP kimliğiyle erişimi sınırlı özel staging’den gerçek teslim testi yapılabilir; OAuth gerekmez.
5. İki sağlayıcıdan da doğrulanmış teslim, çalışan uygulama testleri, bildirim metni, yedek ve kontrol edilen dönüş planından sonra kapıyı aç. Gerçek yenileme için çalışan bir geri yükleme planı olmadan eski kurtarma sistemine geçildiği varsayılmamalı. İlk günlerde başarı/ret/gecikme, yoğunluk ve kotayı **toplu sayılarla** izle; SMTP debug ve ham mesaj kaydını açma. Bounce/ret oranı veya teslim gecikmesi artarsa yeni gönderimleri durdur, yeni kayıt trafiği almadan önce sağlayıcı sorununu gider. Şemayı geri almak için veri silme.

Kaynak: [Nodemailer SMTP](https://nodemailer.com/smtp), [Gmail gönderen koşulları](https://support.google.com/a/answer/81126), [Outlook Postmaster](https://sendersupport.olc.protection.outlook.com/pm/policies.aspx).


### Doğrulanmış e-posta (VDS, migration 0009)

`0009_verified_email.sql` yalnız `account_mail` ve `mail_codes` tablolarını/indekslerini ekler; mevcut kişileri, parolaları ve oturumları yeniden yazmaz. VDS dağıtımı yedek aldığı ve migration başarılı olduğu sürece normal biçimde ilerler; migration tek işlemde yürür. Cloudflare D1'e yeni kimlik verisi taşımayın. VDS kendi `/etc/ikiva/env` ayarlarını korur. `EMAIL_AUTH` varsayılan kapalıdır, tek başına kod yayını e-posta göndermez; e-posta özelliği kullanıma hazır sayılmaz. DNS, Türkiye veri akışı, TLS, test kutuları, sağlayıcı bilgisi, geri dönüş ve kontrollü açılış: bu belgenin yukarıdaki işletim adımları.

`AUTH_PEPPER` hesap parolalarının yanında e-posta arama anahtarını da türetir. Bu sır normal dağıtımlarda değiştirilmemeli; erişimi kontrollü olarak, veritabanı yedeğinden ayrı ve şifreli yedeklenmelidir. Değişiklik/kayıp sadece e-posta değil eski girişleri de etkiler: adresin kendisi saklanmadığı için tüm adres özetlerini çevrimdışı yeniden hesaplamak mümkün değildir. Planlı anahtar değişiminde sürümlü çift anahtar doğrulaması ve kullanıcıyla yeniden doğrulama tasarlayın. Gönderim kapalıysa mevcut e-posta/kullanıcı adı ile giriş çalışır, e-posta kurtarma bekler. Önceki sürüme dönmek yeni doğrulanmış hesapların kurtarılmasını geri getirmez; şemayı silmeyin.
