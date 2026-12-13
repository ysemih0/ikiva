# İkiva 1.3 · Cloudflare

[Ana adres](https://ikiva.pages.dev) · [Eski pilot adresi](https://ikiva-pilot.semihyilmazsemih07.workers.dev) · 13 Aralık 2026. Vite, React, Workers, D1 ve Durable Objects. Tek başına çalışır. İlk Sites sürümü acfdddf commit'inde kaldı. Bu paketi Sites'a geri yüklemeyin. Gerçek kullanıcı verisi içermiyor.

## Devralma

GitHub üzerinden çalışıyorsanız daveti kabul edin. Code menüsünden depoyu klonlayın ve cloudflare dalında olduğunuzu kontrol edin. Proje dizininde npm ci, npm test ve npm run build çalıştırın. Değişiklikler için ayrı bir dal açıp cloudflare dalına pull request gönderin. Kurallar AGENTS.md içinde. PR'da CI (test ve derlemeler) çalışır. PR cloudflare dalına birleşince GitHub Actions canlı siteyi otomatik günceller, ayrıntı DEPLOYMENT.md. Yerel geliştirme için canlı sistemin pilot koduna veya Cloudflare erişimine gerek yoktur.

Git geçmişini içeren ayrı dağıtım ZIP'i ile başlıyorsanız arşivin kökünde aşağıdakileri çalıştırın. GitHub'ın Download ZIP çıktısı ikiva.bundle içermez.

```sh
git clone -b cloudflare ikiva.bundle ikiva-dev
cd ikiva-dev
git log --oneline
npm ci
npm test
npm run build
```

Node 24, npm ve Git kullanın. Önce AGENTS.md, PROGRESS.md, TODO.md okuyun. Türkçe maddeler core/tr.mjs, puanlama core/model.mjs, iş kuralları core/service.mjs içinde. SCIENTIFIC_METHOD.md, BILIM.md ve MATCHING_ALGORITHM.md bilimsel sözleşmeyi içerir. SECURITY.md ve UYUM.md açılış öncesi kontrolleri açıklar.

## Yerel çalışma

.env.example dosyasını .dev.vars olarak kopyalayın. AUTH_PEPPER için en az 32 rastgele baytın hex gösterimini, yalnız yerel deneme için kullanın. MODERATOR_ID boş kalabilir. Üretim değerlerini yerelde kullanmayın.

```sh
npm run db:local
npm run dev -- --ip 127.0.0.1 --port 8791
# İkinci terminalde ve sadece boş yerel test veritabanıyla
node scripts/check-local.mjs
```

Tarayıcı adresi http://127.0.0.1:8791 . Yerel entegrasyon testi iki sentetik kullanıcı oluşturup kaldırır. Çok hızlı yinelenen koşularda 429 alınırsa dakika penceresinin yenilenmesini bekleyin. Vite çıktısını güncellemek için dev komutunu yeniden başlatın. Şema değişikliklerini db/schema.ts üzerinde yapıp npm run db:generate çalıştırın. Uygulanmış dosyaları değiştirmeyin.

## Mevcut pilotu güncelleme (elle, olağanüstü durum)

Normal yayın GitHub Actions ile yapılır (DEPLOYMENT.md). Aşağıdaki elle yöntem yalnız Actions kullanılamadığında içindir.

```sh
npx wrangler login --device --scopes account:read user:read workers_scripts:write d1:write
npm run publish:pilot
# Hedefi doğrulayıp testleri ve build işlemini bitirdikten sonra
npm test
npm run build
npm run publish:pilot -- --deploy
```

İlk komutta doğru Cloudflare hesabını seçin. Sadece publish:pilot mevcut ikiva-pilot D1 kimliğini bulup Git dışındaki wrangler.live.json dosyasını üretir. --deploy gerçek migration ve yayın yapar. Bu komutlar mevcut Worker'ın sırlarını değiştirmez. Yalın wrangler deploy kullanmayın, wrangler.json yerel kimlik içerir. Üretim sırları Worker ayarlarında yönetilir. Veritabanı ve sırlar Git paketine dahil değildir. Başka bir hedefe geçerken bağımsız sırlar ve yeni veritabanı kurun. AUTH_PEPPER değişirse eski parolalar doğrulanamaz. Yönetici rolü için SECURITY.md okuyun.

## Pages yayını

Mevcut ikiva Pages projesi cloudflare dalını kullanıyor. Normal yayın deploy.yml ile otomatik yapılır, aşağıdaki elle komutlar yedektir. Önce yerel D1 kurulumunu tamamlayın. Yerel deneme için npm run build:pages ardından npm run dev:pages çalıştırın. Yayın komutları aşağıda.

```sh
npm test && npm run build && npm run build:pages
npx wrangler login --device --scopes account:read user:read pages:write workers_scripts:write
npm run publish:pages
```

Pages için ayrı sır gerekmez. PILOT bağlantısı mevcut ikiva-pilot Worker'ına gider. Sunucu değişiklikleri ayrıca yayımlanır. D1 yazma yetkisi Pages oturumuna dahil değildir. Eski adresi misafir yanıtları için koruyun. Tarayıcı deposu ve oturum çerezi iki adres arasında taşınmaz. Yeni adreste aynı hesapla tekrar giriş yapılır. Eski pilot kodu kullanım dışıdır.


## 1.3 açılış durumu

Cihaz testi ve genel üyelik açık. Yönetici kurulum yolu /yonetim. Form ve API aynı koşulları kullanır. Yerel kayıt http://127.0.0.1:8791 altında denenir. Açık kalan işler arasında gerçek veri sorumlusu ve başvuru kanalı, yurt dışı aktarım dayanağı, yaş doğrulama kapsamı ve aktif yönetici gerekir. Kapsama giriyorsa resmi entegrasyon henüz yok. Ortam ayarları için core/access.mjs, işletim için SECURITY.md, hukuki inceleme için UYUM.md okuyun. QA_ONLY yalnız izole test nesnesinde kullanılır. Üretim ortamında tanımlamayın.

1.3 şemayı değiştirmez. Daha önce oluşturulmuş ve hedefi kontrol edilmiş yerel wrangler.live.json varsa npm run build ardından npx wrangler deploy --config wrangler.live.json ve npm run publish:pages yeterlidir. Git deposu canlı yapılandırmayı içermez.
1.3.1 · Ana sayfadan Yönetim veya /yonetim bağlantısını açın. Panelden Üyelik daveti oluştur ile bir test daveti üretin. Ayrı bir tarayıcıda bağlantıyı açın veya /kayit alanına yapıştırın. Hesabı açan kişi şifresini kendi belirler. 1.3.2 ile genel kayıt açık.

## 1.3.2 · Açık beta

Ana adres https://ikiva.pages.dev/kayit . Yalnız bu kökende REGISTRATION=open, tanımlı MODERATOR_HASH ve AUTH_PEPPER ile genel üyelik açık. Sonraki yayınlarda wrangler.live.json yeniden üretilirse vars.REGISTRATION ayarı silinir ve açık beta varsayılan olarak kapanır. Yayından önce kontrol edin. Kapatmak için closed seçin. Yerel deneme için npm run build ardından node scripts/check-registration.mjs çalıştırın. Bu test ağda kullanıcı oluşturmaz.

## Mobil arayüz ve reveal

Bu sürüm 0003 (oturumlar profile bağlı, kayıtsız misafir) ve 0004 (reveal fotoğrafları, şikâyet türü) migration'larını içerir; yayından önce uygulanmaları gerekir. Misafir girişi genel kayıtla aynı koşula bağlıdır: REGISTRATION=open değilse misafir profili de açılamaz. Yerel denemede scripts/check-local.mjs misafir ve hesaba çevirme akışını da sınar.
