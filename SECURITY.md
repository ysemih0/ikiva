# Cloudflare pilot güvenliği

Ana sayfa, yöntem ve gizlilik herkese açık. PILOT_CODE sırrı tanımlıyken yeni misafir profili ve hesap açmak kodu ister. Sır silinirse kayıt herkese açılır; bu, kamu açılışı kararıdır ve UYUM.md kontrollerinden sonra verilmelidir. Kod tek kullanımlık değil. Kodu yayınlamayın. Döndürmek için Worker ayarlarındaki PILOT_CODE sırrını değiştirin. Eski hesaplar etkilenmez.

Misafir profili kullanıcı adı ve şifre olmadan, yalnız oturum çereziyle bağlı bir people satırıdır. credentials satırı yoktur. Oturum süresi dolan ve hesaba çevrilmemiş misafirler bir saatten eski olmak koşuluyla yeni profil açılırken 50'şerli gruplar hâlinde mesaj, eşleşme ve şikâyetleriyle birlikte silinir. claim işlemi mevcut misafir oturumuna kullanıcı adı ve doğrulayıcı ekler, satır taşımaz. Bir IP özeti saatte en fazla 60 yeni profil açabilir; mobil operatör NAT'ı nedeniyle sınır geniş tutuldu ve insan doğrulaması değildir. Çerezi silinen misafir, oturumu bitene kadar keşifte görünmeye devam edebilir. Hiçbir sırrı depoya veya sohbet metnine yazmayın.

Kullanıcı adı 4–26 ASCII harf, rakam, alt çizgi. İstemci 8–128 karakterlik şifreden hesap adına ve sunucu sırrına bağlı tuzla 600 bin turlu PBKDF2-SHA256 türetir. Sunucu bu değeri ayrıca HMAC-SHA256 ile doğrular. Ağdaki türev parola eşdeğeridir, kayda veya günlüklere girmemelidir. Şifre uzunluğu istemci kuralıdır. Şifre kurtarma yok. AUTH_PEPPER üretim parolaları için kritik olduğundan plansız değiştirmeyin. D1'de yalnız özeti tutulan rastgele oturum anahtarı Secure, HttpOnly ve SameSite=Strict çerezi kullanır. Oturum 30 günlük ve kullanıldıkça uzar (yarısı dolunca yenilenir), hesapta en fazla 4 eşzamanlı oturum. Oturumlar 0003 migration ile people.owner üzerine bağlı, profil silinince kalkar. Oturum kapatma etkin anahtarı, hesap silme ilişkili tüm oturumları kaldırır. Her API çağrısında Origin ve oturum kontrolü. Görünür profil ve eşleşmeler SQL satır filtrelerinden geçer. D1 yerel PostgreSQL RLS sağlamaz.

Cloudflare konum başına IP üzerinden 150 istek/dk, giriş uçlarında ayrıca IP ve kullanıcı adı için 15 deneme/dk sınırı. Uygulama katmanında dakika başına 15 gönderim, 15 beğeni, 4 rapor, 4 davet, 5 kabul, 100 kayıt. İnsan doğrulaması değildir. WebSocket yalnız yenileme sinyali gönderir. Her veri okuması için oturum ve çiftin izni yeniden denetlenir. Bağlantısı açık kalan eski oturum, erişim kapansa dahi bağlantı kesilene kadar yenileme sinyali alabilir.

## Moderasyon

1. Kendi pilot hesabını oluşturun. Ayarlar → Verilerimi indir içindeki siteUserId değerini yalnız sunucu tarafında MODERATOR_ID gizli değişkenine atayın. İlk üye otomatik yönetici değildir. Dışa aktarımı paylaşmayın.
2. Oturumu yenileyin. Ayarlar → Moderasyon kısmından ilk 100 açık şikâyeti inceleyin. Sadece şikâyet metni, durumu ve zamanı gösterilir. Askıya alma, kaldırma ve kapama işlemleri sınırlıdır.
3. Operatörün veritabanına teknik erişimi ayrıdır. Mesajlar uçtan uca şifreli değildir. Profil, cevaplar ve mesajlar D1'de uygulama katmanında açık metindir. Hesap silinince bağlantılı mesaj ve şikâyetler de silinir. Sağlayıcı yedekleri ve hukuki saklama bağımsız değerlendirilmelidir.

Küçük alt gruplardan ve art arda değiştirilen tercihlerden özel cevap tahmini mümkün. Yaygın kullanımdan önce sorgu sınırlarını, küçük grup gizliliğini, bağımsız denetimi, yaş ve itiraz sürecini, yedekleri ve kaldırma prosedürünü tamamlayın. Kullanıcı hesabı verilerini, özel yanıtları ve mesajları izleme sistemlerine göndermeyin.

## Reveal fotoğrafı

photos tablosu kişi başına bir JPEG data URL tutar (en çok 400 bin karakter, `data:image/jpeg;base64,/9j/` önekiyle doğrulanır). reveal işlemi her çağrıda iki yönlü beğeniyi, engeli, 10 dakikalık süreyi ve iki fotoğrafın varlığını denetler; koşul sağlanmazsa veri dönmez. Fotoğraf isteği dakikada 10 ile sınırlı ve 450 KB'a kadar gövdeye izin veren tek işlemdir. Profil silinince fotoğraf da silinir. Fotoğraf şikâyetinde moderatör yalnız şikâyet edilen kişinin fotoğrafını açabilir.
