# Güvenlik ve moderasyon

Özel pilotta yalnızca kurgusal bilgiler. Sites kimlik başlıkları yalnız doğrulanmış sınırdan gelmeli. Dışarıdan erişilebilir ayrı Worker adresi açmayın. app/api/route.ts yalnız JSON POST ve özel başlık kabul eder. Kullanıcı kimliği gövdeden okunmaz. Kullanıcı başına dakika penceresinde 15 mesaj, 15 beğeni, 4 şikâyet, 4 davet, 5 kabul, 100 kayıt ve diğerleri için ortak 100 istek sınırı uygulanır. Aynı alıcıya 30 saniyede aynı mesaj tekrarlanamaz. Bu önlemler organize sahte hesapları engellemez.

## Yetki

1. Proje sahibinin yalnız kendi hesabıyla profil oluşturması gerekir. Ayarlar → Verilerimi indir çıktısındaki siteUserId değerini alın. JSON özel veri içerir. Depoya koymayın. Kopyayı güvenli saklayın veya kaldırın.
2. Sites sunucu ortamına MODERATOR_ID olarak bu değeri atayın. .env.example boş kalır. Sunucuyu güncelleyin. İlk kayıt olana otomatik yetki verilmez.
3. Ayarlar → Moderasyon içinde açık şikâyetleri okuyun. Açıklama, kayıt zamanı ve durum görünür. Moderatör hesabı askıya alabilir, askıyı kaldırabilir veya kaydı kapatabilir. Diğer açık askı kararları korunur. API özel konuşmaları veya cevapları listelemez. Veritabanı yöneticisinin teknik erişimi ayrı tutulmalı.
4. Acil durumda sosyal erişimi kapatın, kapsamı belirleyin, izinleri kaldırın, kişisel veri içermeyen olay kaydı tutun ve UYUM.md bildirim adımlarını değerlendirin.

SQL değerleri bağlı parametre. Dinamik tablo isimleri sabit sunucu listesi. React metni kaçışlar. Oturum yönetimi barındırma katmanında. Kişisel ekranların ayrı HTML URL'si yok. API no-store ve noindex. Profil kayıtlarında rev çakışması eski sekmenin ezmesini önler. Ham veriler D1'de uygulama katmanında açık metin. E2E yok. Hesabı silme işlemi üretim tablolarında iki taraflı mesaj ve raporları da siler. Bu davranış hukuki saklama yükümlülükleri ve kötüye kullanım delilleri bakımından değerlendirilmelidir. Sağlayıcı yedeklerinin süresi ayrı. Önceki izinlerin tarihi tam denetim kaydı olarak tutulmuyor.

## Pilot riskleri

Küçük alt boyutlar, ardışık tercih değişiklikleri veya sert koşullar bir cevabın tahminini kolaylaştırabilir. Kamu açılışında en az grup büyüklüğü ve sorgu değişimi sınırı ekleyin. Uçtan uca yetki testi, yük ve yarış testleri, erişim günlüklerinin minimizasyonu, hesap kurtarma, askıya itiraz, taciz/çocuk güvenliği müdahalesi ve profesyonel güvenlik denetimi gerekli. Tarayıcı modu ortak cihazda kullanılmamalı. İzinleri, sahibine özel görünürlüğü ve önizleme/prod ayrımını koruyun.
