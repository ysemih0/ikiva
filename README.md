# İkiva 1.2 · Cloudflare

[Ana adres](https://ikiva.pages.dev) · [Eski pilot adresi](https://ikiva-pilot.semihyilmazsemih07.workers.dev) · 13 Aralık 2026. Vite, React, Workers, D1 ve Durable Objects. Tek başına çalışır. İlk Sites sürümü acfdddf commit'inde kaldı. Bu paketi Sites'a geri yüklemeyin. Gerçek kullanıcı verisi içermiyor.

## Devralma

GitHub üzerinden çalışıyorsanız daveti kabul edin. Code menüsünden depoyu klonlayın ve cloudflare dalında olduğunuzu kontrol edin. Proje dizininde npm ci, npm test ve npm run build çalıştırın. Değişiklikler için ayrı bir dal açıp cloudflare dalına pull request gönderin. GitHub'a kod göndermek canlı siteyi otomatik güncellemez. Yerel geliştirme için canlı sistemin pilot koduna veya Cloudflare erişimine gerek yoktur.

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

.env.example dosyasını .dev.vars olarak kopyalayın. AUTH_PEPPER için en az 32 rastgele baytın hex gösterimini kullanın. PILOT_CODE en az 16 rastgele karakter olursa yeni profil açmak kodu ister; boş bırakılırsa kayıt açıktır. check-local.mjs iki modu da sınar. MODERATOR_ID boş kalabilir. Üretim değerlerini yerelde kullanmayın.

```sh
npm run db:local
npm run dev -- --ip 127.0.0.1 --port 8791
# İkinci terminalde ve sadece boş yerel test veritabanıyla
node scripts/check-local.mjs
```

Tarayıcı adresi http://127.0.0.1:8791 . Yerel entegrasyon testi iki sentetik kullanıcı oluşturup kaldırır. Çok hızlı yinelenen koşularda 429 alınırsa dakika penceresinin yenilenmesini bekleyin. Vite çıktısını güncellemek için dev komutunu yeniden başlatın. Şema değişikliklerini db/schema.ts üzerinde yapıp npm run db:generate çalıştırın. Uygulanmış dosyaları değiştirmeyin.

## Mevcut pilotu güncelleme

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

Mevcut ikiva Pages projesi cloudflare dalını kullanıyor. Önce yerel D1 kurulumunu tamamlayın. Yerel deneme için npm run build:pages ardından npm run dev:pages çalıştırın. Yayın komutları aşağıda.

```sh
npm test && npm run build && npm run build:pages
npx wrangler login --device --scopes account:read user:read pages:write workers_scripts:write
npm run publish:pages
```

Pages için ayrı sır gerekmez. PILOT bağlantısı mevcut ikiva-pilot Worker'ına gider. Sunucu değişiklikleri ayrıca yayımlanır. D1 yazma yetkisi Pages oturumuna dahil değildir. Eski adresi misafir yanıtları için koruyun. Tarayıcı deposu ve oturum çerezi iki adres arasında taşınmaz. Yeni adreste aynı hesapla tekrar giriş yapılır. Pilot kodunu paylaşmayın.

Açık kayıt · Kod bu sürümde yalnız PILOT_CODE sırrı varsa ister. Üretimde sırrı silmek kaydı herkese açar ve geri alınması mevcut profilleri etkilemez. Bu adımdan önce PROGRESS.md içindeki açık riskleri ve UYUM.md kontrollerini tamamlayın. Yeni sürüm 0003 migration içerir; publish:pilot -- --deploy onu uygular.
