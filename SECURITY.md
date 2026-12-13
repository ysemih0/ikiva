# Cloudflare pilot güvenliği

Ana sayfa, yöntem, gizlilik ve cihaz testi herkese açık. Kayıt yalnız PILOT_CODE ile. Herkese açık kayda hazır değildir. Kod tek kullanımlık değil, erişim sahibi yeni hesap açabilir. Kodu yayınlamayın. Döndürmek için Worker ayarlarındaki PILOT_CODE sırrını değiştirin. Eski hesaplar etkilenmez. Hiçbir sırrı depoya veya sohbet metnine yazmayın.

Kullanıcı adı 4–26 ASCII harf, rakam, alt çizgi. İstemci 12–128 karakterlik şifreden hesap adına ve sunucu sırrına bağlı tuzla 600 bin turlu PBKDF2-SHA256 türetir. Sunucu bu değeri ayrıca HMAC-SHA256 ile doğrular. Ağdaki türev parola eşdeğeridir, kayda veya günlüklere girmemelidir. Şifre uzunluğu istemci kuralıdır. Şifre kurtarma yok. AUTH_PEPPER üretim parolaları için kritik olduğundan plansız değiştirmeyin. D1'de yalnız özeti tutulan rastgele oturum anahtarı Secure, HttpOnly ve SameSite=Strict çerezi kullanır. Oturum 7 günlük, en fazla 4 eşzamanlı oturum. Oturum kapatma etkin anahtarı, hesap silme ilişkili tüm oturumları kaldırır. Her API çağrısında Origin ve oturum kontrolü. Görünür profil ve eşleşmeler SQL satır filtrelerinden geçer. D1 yerel PostgreSQL RLS sağlamaz.

Cloudflare konum başına IP üzerinden 150 istek/dk, giriş uçlarında ayrıca IP ve kullanıcı adı için 15 deneme/dk sınırı. Uygulama katmanında dakika başına 15 gönderim, 15 beğeni, 4 rapor, 4 davet, 5 kabul, 100 kayıt. İnsan doğrulaması değildir. WebSocket yalnız yenileme sinyali gönderir. Her veri okuması için oturum ve çiftin izni yeniden denetlenir. Bağlantısı açık kalan eski oturum, erişim kapansa dahi bağlantı kesilene kadar yenileme sinyali alabilir.

## Moderasyon

1. Kendi pilot hesabını oluşturun. Ayarlar → Verilerimi indir içindeki siteUserId değerini yalnız sunucu tarafında MODERATOR_ID gizli değişkenine atayın. İlk üye otomatik yönetici değildir. Dışa aktarımı paylaşmayın.
2. Oturumu yenileyin. Ayarlar → Moderasyon kısmından ilk 100 açık şikâyeti inceleyin. Sadece şikâyet metni, durumu ve zamanı gösterilir. Askıya alma, kaldırma ve kapama işlemleri sınırlıdır.
3. Operatörün veritabanına teknik erişimi ayrıdır. Mesajlar uçtan uca şifreli değildir. Profil, cevaplar ve mesajlar D1'de uygulama katmanında açık metindir. Hesap silinince bağlantılı mesaj ve şikâyetler de silinir. Sağlayıcı yedekleri ve hukuki saklama bağımsız değerlendirilmelidir.

Küçük alt gruplardan ve art arda değiştirilen tercihlerden özel cevap tahmini mümkün. Yaygın kullanımdan önce sorgu sınırlarını, küçük grup gizliliğini, bağımsız denetimi, yaş ve itiraz sürecini, yedekleri ve kaldırma prosedürünü tamamlayın. Kullanıcı hesabı verilerini, özel yanıtları ve mesajları izleme sistemlerine göndermeyin.
