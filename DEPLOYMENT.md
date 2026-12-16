# Dağıtım (CI/CD)

Üretim dalı **cloudflare**. Bu dala giren her commit, testler ve derleme geçerse canlı siteyi (https://ikiva.pages.dev) otomatik günceller. Pages projesi Direct Upload ile oluştuğu için Git entegrasyonu yok. Yayını GitHub Actions ve Wrangler yapar. Yeni Cloudflare projesi, yeni D1 veya yeni Service Binding oluşturulmaz.

## Akış

| İş akışı         | Tetikleyici                                | Ne yapar                                                                                                                               | Sır                                                  |
| ---------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `ci.yml`         | cloudflare'e açılan PR, diğer dallara push | npm ci, depo hijyeni (sır/yerel dosya izlenmiyor mu), uygulanmış migration değişmemiş mi, npm test, npm run build, npm run build:pages | Yok                                                  |
| `deploy.yml`     | cloudflare'e push, elle                    | verify (test + iki derleme + şema kapısı) → deploy (Worker, Pages, duman testi)                                                        | `production` ortamı                                  |
| `migrate-d1.yml` | Yalnız elle                                | Bekleyen migration listesi, onay ve APPLY ile uygulama                                                                                 | `production-migrations` ortamı, gözden geçiren onayı |

Güvence ve sınırlar:

- Test veya derleme başarısızsa `deploy` işi hiç başlamaz (`needs: verify`).
- Yayın sırası: Worker (`ikiva-pilot`) → Pages (`ikiva`, `--branch cloudflare`). Pages geçidi PILOT bağlantısıyla Worker'a gittiği için sunucu önce güncellenir.
- Tek kuyruk: `concurrency: production-deploy`, `cancel-in-progress: false`. İki yayın ve migration aynı anda çalışmaz, sonraki bekler, yarıda kesilmez.
- Migration deploy.yml içinde **çalışmaz**. Şema kapısı: depodaki en yeni migration numarası, repository variable `D1_LAST_APPLIED_MIGRATION` değerinden büyükse deploy durur. Sırası: migrate-d1.yml'i onaylayıp uygula, variable'ı güncelle, Deploy'u çalıştır.
- Worker `wrangler deploy --keep-vars` ile gider. Worker sırları (AUTH_PEPPER, MODERATOR_HASH vb.) ve panelde/önceki yayında tanımlı değişkenler (REGISTRATION, CONTROLLER, CONTACT) korunur. Duman testi yayın öncesi ve sonrası `policy.open` değerini karşılaştırır, değiştiyse iş kırmızı biter.
- `wrangler.live.json` yalnız çalışma anında üretilir (scripts/ci.mjs), Git'e girmez. Gerçek D1 kimliği sır olarak tutulur.
- Eylemler yalnız `refs/heads/cloudflare` üzerinde çalışır. Çatal PR'larına sır verilmez, `pull_request_target` kullanılmaz. İş akışı izinleri `contents: read`.
- Otomatik geri alma yok. Geri dönüş aşağıda.

## Tek seferlik kurulum (hesap sahibi yapar)

### 1. Cloudflare API token'ları (iki ayrı token)

Cloudflare paneli → sağ üst profil → **My Profile** → **API Tokens** → **Create Token** → **Create Custom Token**.

**Token A, yayın (adı: `ikiva-github-deploy`)**

| Alan                | Değer                                          |
| ------------------- | ---------------------------------------------- |
| Permissions         | Account · **Workers Scripts** · Edit           |
|                     | Account · **Cloudflare Pages** · Edit          |
| Account Resources   | Include · yalnız ikiva hesabı                  |
| Zone Resources      | Gerekmez, ekleme                               |
| Client IP Filtering | Boş bırak (GitHub çalıştırıcı IP'leri değişir) |
| TTL                 | İsteğe bağlı, örn. 1 yıl                       |

**Token B, migration (adı: `ikiva-github-migrate`)**

| Alan              | Değer                         |
| ----------------- | ----------------------------- |
| Permissions       | Account · **D1** · Edit       |
| Account Resources | Include · yalnız ikiva hesabı |

Wrangler bir izin hatası verirse hata satırı eksik izni adıyla söyler. Yalnız onu ekleyin. Token'ı bir kez gösterir, kopyalayıp doğrudan GitHub'a yapıştırın. Sohbete, issue'ya veya koda yazmayın.

Gerekli kimlikler: **Account ID** (Cloudflare paneli → Workers & Pages → sağ kenar çubuğunda "Account ID") ve **D1 Database ID** (Storage & Databases → D1 → `ikiva-pilot` → UUID).

### 2. GitHub ortamları ve sırlar

Repo → **Settings** → **Environments** → **New environment**.

1. `production` oluştur. **Deployment branches and tags** → "Selected branches and tags" → `cloudflare` ekle. İsteğe bağlı: Required reviewers (tam otomatik yayın istiyorsanız boş bırakın).
   - Environment secrets: `CLOUDFLARE_API_TOKEN` = **Token A**, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_DATABASE_ID`.
2. `production-migrations` oluştur. Deployment branches → yalnız `cloudflare`. **Required reviewers** işaretle ve kendinizi ekleyin (bu onay olmadan migration çalışmamalı).
   - Environment secrets: `CLOUDFLARE_API_TOKEN` = **Token B**, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_DATABASE_ID`.

Secret'lar Settings → Environments → ortam adı → **Add environment secret** ile eklenir. Environment'ı workflow'dan önce yaratın, aksi halde GitHub onaysız, boş ortamı otomatik açar.

### 3. Repository variables

Settings → **Secrets and variables** → **Actions** → **Variables** → **New repository variable**:

| Ad                          | Değer                                                                                                                                                                                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `D1_LAST_APPLIED_MIGRATION` | Üretim D1'e uygulanmış son migration'ın dört hanesi. PROGRESS.md'ye göre 0003/0004 uygulanmamış, yani büyük olasılıkla `0002`. Emin değilseniz önce Migrate D1 → mode `list` çalıştırıp bekleyen listesine bakın, ondan sonra değeri girin. |
| `SITE_URL`                  | İsteğe bağlı. Varsayılan https://ikiva.pages.dev                                                                                                                                                                                            |

### 4. Dal koruması (önerilir)

Settings → **Branches** → **Add branch ruleset** (veya classic rule) → hedef `cloudflare` → **Require a pull request before merging**, **Require status checks to pass** (`test` işi) ve **Block force pushes**. Böylece doğrudan push ve doğrulanmamış değişiklik engellenir. Branş korumasını açmazsanız CI yine çalışır ama doğrudan push'u yalnız `deploy.yml` doğrulama işi yakalar.

### 5. İlk yayın

0003 ve 0004 üretimde henüz uygulanmadıysa (PROGRESS.md madde 30), sıra:

1. Actions → **Migrate D1** → Run workflow → branch `cloudflare`, mode `list`. Bekleyen migration'ları doğrulayın.
2. Yeniden çalıştır: mode `apply`, confirm `APPLY`. Onay isteğini verin. Log, uygulama öncesi D1 Time Travel yer imini yazar, bunu saklayın.
3. `D1_LAST_APPLIED_MIGRATION` = `0004`.
4. Actions → **Deploy** → Run workflow (veya cloudflare'e bir merge).

Dikkat: 0003 `sessions` tablosunu yeniden oluşturur (kopyala, DROP, RENAME) ve oturumları `people.owner` kaydına bağlar. 0004 `photos` tablosu ve `reports.kind` sütunu ekler. Eski Worker kodunun yeni şemayla uyumu doğrulanmadı. Migration ile yeni Worker yayını arasındaki kısa aralıkta oturum açma/kayıt hata verebilir ya da oturumlar düşebilir. Bu iki adımı arka arkaya ve düşük trafikte yapın, Time Travel yer imini saklayın.

## Günlük kullanım

1. `git switch -c <ajan>/<konu> origin/cloudflare` ile ayrı dal aç.
2. `npm ci && npm test && npm run build && npm run build:pages` yerelde geçsin.
3. Dalı it, cloudflare'e PR aç. `ci.yml` yeşil olmadan birleştirme.
4. Birleştirme → `deploy.yml` otomatik çalışır. Actions sekmesinden izleyin.
5. Şema değiştiyse: yeni migration dosyası ekle (`npm run db:generate`), PR birleşsin. Deploy şema kapısında durur. Migrate D1'i çalıştır, variable'ı güncelle, Deploy'u yeniden çalıştır.

## Geri alma

- **Worker:** `npx wrangler rollback --config wrangler.live.json` (yerel, Cloudflare girişiyle) veya Cloudflare paneli → Workers & Pages → ikiva-pilot → Deployments → önceki sürümü "Rollback". Panel yolu token gerektirmez.
- **Pages:** Cloudflare paneli → Workers & Pages → ikiva → Deployments → önceki yayın → "Rollback to this deployment".
- **Kod:** Sorunlu PR'ı git revert ile geri alıp cloudflare'e gönderin. Deploy yeniden çalışır.
- **Veritabanı:** Migration geri alınmaz. Uygulama öncesi kaydedilen Time Travel yer imi için `npx wrangler d1 time-travel restore ikiva-pilot --bookmark <yer-imi>` kullanılır. Bu, sonrasındaki tüm yazmaları da geri sarar. Yalnız kullanıcı onayıyla.

## Güvenlik notları

- Sırları loglamayın. `echo` ile secret yazdırmayın. Betikler D1 kimliğini yazdırmaz.
- Token'ı döndürmek için Cloudflare'de yenisini oluşturun, GitHub'da secret'ı güncelleyin, eskisini silin.
- Üçüncü taraf Action'lar yalnız `actions/*`. Dependabot aylık sürüm günceller. Sıkı bir SHA sabitleme isterseniz bu dosyadaki `@v4` ifadelerini commit SHA'sı ile değiştirin.
- Yönetim ve moderatör sırlarını (MODERATOR_HASH, AUTH_PEPPER) yalnız Worker ayarlarında tutun, bu iş akışlarına koymayın.
- Ücretli hizmet yok: GitHub Actions (kamu depoda ücretsiz, özel depoda ücretsiz kota), Cloudflare Free planı. Kotaya yaklaşılırsa bildirin, plan yükseltmeyin.

## Sorun giderme

| Belirti                                         | Neden                                                                                                                      |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| verify "Şema kapısı" kırmızı                    | Yeni migration var veya `D1_LAST_APPLIED_MIGRATION` tanımsız. Yukarıdaki 5. adım.                                          |
| deploy "Authentication error [code: 10000]"     | Token A izinleri veya hesap kapsamı yanlış, ya da secret yanlış ortamda.                                                   |
| `CLOUDFLARE_D1_DATABASE_ID geçerli bir D1 UUID` | Secret boş veya UUID değil.                                                                                                |
| Duman testi "Kayıt durumu değişti"              | Yayın REGISTRATION değişkenini değiştirmiş. Panelde Worker → Settings → Variables kontrol edin, gerekirse Worker rollback. |
| Duman testi 1010 uyarısı                        | Cloudflare otomatik istemciyi engelledi, API doğrulanamadı. Tarayıcıdan ana sayfa ve /kayit kontrol edin.                  |

## ikiva.com.tr geçişi

Aynı Cloudflare hesabında ikiva.com.tr alanını Free plana ekle. Varsa mevcut kayıtları ve DNSSEC durumunu kontrol et. İnetmar'da yalnız bu alanın yetkili ad sunucularını Cloudflare'in atadığı çiftle değiştir. Alan etkinleşince mevcut ikiva Pages projesinde Custom domains üzerinden ikiva.com.tr ve www.ikiva.com.tr ekle. Kök ve www için çakışan park kayıtlarını kontrol et, e-posta kayıtlarını koru. www tarayıcıda location.replace ile köke gider. TLS ve DNS sonrasında iki adreste de doğrula.

```sh
SITE_URL=https://ikiva.com.tr node scripts/smoke.mjs --expect-open=true
SITE_URL=https://ikiva.pages.dev node scripts/smoke.mjs --expect-open=true
# Tarayıcıda https://www.ikiva.com.tr/bilim açıldığında köke geçişi kontrol et
```

Yeni adres doğrulanınca Actions SITE_URL değişkeni yeni köke geçirilebilir. D1, Worker ve PILOT aynı kalır. Eski adrese zorunlu yönlendirme ekleme. Çerezler ayrı olduğu için kayıtlı kullanıcı tekrar giriş yapar. Misafir önce eski tarayıcısında kullanıcı adı ve şifre eklemeli. Sorun halinde eski adresi kullan.

## Türkiye sunucusu (VDS, 16 Aralık 2026'dan itibaren)

Canlı site ViHyper VDS'te (212.64.216.178, Ubuntu 24.04): Caddy (443, otomatik sertifika) → Node.js `server/node.mjs` (127.0.0.1:8787) → SQLite `/var/lib/ikiva/ikiva.db`. Kurulum `deploy/vds/bootstrap.sh`, ayrıntı DECISIONS.md.

- **Yayın:** `cloudflare` dalına her birleştirmede `deploy-vds.yml` (ortam `vds`, secret `VDS_SSH_KEY`, `VDS_HOST_KEY`, variable `VDS_HOST`). Sunucuda `ikiva-deploy`: yedek, migration, sembolik bağ, yeniden başlatma, sağlık kontrolü; başarısızsa önceki sürüme döner. Son beş sürüm `/srv/ikiva/releases` altında.
- **Migration:** yayında otomatik (`server/migrate.mjs`), her yayından önce şifreli yedek alınır. D1 için kurallar artık yalnız geri dönüş kopyası içindir.
- **Yedek:** her gün 02:30 UTC `/var/backups/ikiva/*.age`, 30 gün. Açmak için özel anahtar (Bitwarden): `age -d -i anahtar.txt dosya.age | gunzip > ikiva.db`. Yedekler aynı sunucuda; kendi bilgisayarına düzenli indir: `scp root@212.64.216.178:/var/backups/ikiva/*.age .`
- **Sunucu betikleri** (`/usr/local/bin/ikiva-*`) yayınla güncellenmez; değişince root olarak repodan yeniden kurulur.
- **SSH:** yalnız anahtar. CI anahtarı `deploy` kullanıcısında `restrict` ile; yenilemek için PROGRESS.md 43'teki komut, sonra iki ortamdaki `VDS_SSH_KEY` güncellenir.

### Geri dönüş (Cloudflare'e)

Cloudflare Pages, Worker ve D1 silinmedi; D1 taşıma anındaki hâlinde donduruldu. Geri dönmek için: (1) `pages/wrangler.json` içindeki `MOVED_TO` satırını kaldıran PR'ı birleştir, (2) gerekiyorsa sunucudaki güncel veriyi D1'e geri yükle (taşımadan sonra oluşan kayıtlar yalnız sunucuda), (3) Cloudflare DNS'te `ikiva.com.tr` ve `www` kayıtlarını yeniden `ikiva.pages.dev` CNAME, proxied yap.

### KVKK güncellemesi: elle sunucu adımları (PROGRESS.md 48)

Birleştirmeden önce, adres künyede görünsün diye (değer ekrana yazılmaz; `ikiva-secret` henüz bu adı tanımadığı için ilk sefer dosyaya doğrudan eklenir):

```sh
sudo sh -c 'read -r -p "Adres: " v; printf "CONTROLLER_ADDRESS=%s\n" "$v" >> /etc/ikiva/env' && sudo systemctl restart ikiva
```

Birleştirme ve otomatik yayın bittikten sonra, root olarak (yeni Caddyfile, trafik zinciri, güncel betikler):

```sh
t=$(mktemp -d) && curl -fsSL https://github.com/ysemih0/ikiva/archive/cloudflare.tar.gz | tar -xz -C $t --strip-components=1
caddy validate --config $t/deploy/vds/Caddyfile --adapter caddyfile
install -m 644 $t/deploy/vds/Caddyfile /etc/caddy/Caddyfile && systemctl reload caddy
for f in ikiva-import ikiva-secret ikiva-trafik; do install -m 750 -o root -g root $t/deploy/vds/$f /usr/local/bin/$f; done
install -m 644 $t/deploy/vds/ikiva-trafik.service $t/deploy/vds/ikiva-trafik.timer /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now ikiva-trafik.timer
rm -rf $t
ls -l /var/lib/ikiva/before-import-*.db   # varsa: shred -u /var/lib/ikiva/before-import-*.db
```

`caddy validate` hata verirse Caddyfile'ı kurma, eskisi çalışmaya devam eder. Kontrol: `systemctl list-timers ikiva-trafik.timer`, ertesi gün `sudo ikiva-trafik --verify`. Migration 0005 yayında otomatik çalışır ve öncesinde şifreli yedek alınır.

### İngilizce sayfalar: Caddyfile güncellemesi (PROGRESS.md 54)

Uygulama ve İngilizce arayüz otomatik yayınla gelir. /en, /en/science gibi adreslerin kendi başlık ve önizleme etiketleriyle sunulması için Caddyfile'daki `try_files {path} {path}.html /index.html` satırı gerekir. Bu adım yapılmazsa site yine çalışır (adresler uygulama kabuğuna düşer, dil URL'den seçilir), yalnız bağlantı önizlemeleri Türkçe kalır. Root olarak:

```sh
t=$(mktemp -d) && curl -fsSL https://github.com/ysemih0/ikiva/archive/cloudflare.tar.gz | tar -xz -C $t --strip-components=1
caddy validate --config $t/deploy/vds/Caddyfile --adapter caddyfile && install -m 644 $t/deploy/vds/Caddyfile /etc/caddy/Caddyfile && systemctl reload caddy
rm -rf $t
curl -s https://ikiva.com.tr/en/science | grep -o '<html lang="en">'
```

### Yedekten geri dönüşte silinenleri yeniden silme

Eski bir yedek geri yüklenirse, yedekten sonra silinen profiller ve geri alınan rızalar geri gelir. Geri yüklemeden önce mevcut veritabanının bir kopyasını sakla (`/root/mevcut.db`), geri yükledikten sonra:

```sh
sqlite3 /var/lib/ikiva/ikiva.db <<'SQL'
ATTACH '/root/mevcut.db' AS cur;
DELETE FROM people WHERE owner IN (SELECT owner FROM cur.erasures WHERE reason='account' AND owner IS NOT NULL);
UPDATE people SET data=json_set(json_remove(data,'$.answers."2-3"'),'$.seek',json('[]'),'$.special',json('null'))
  WHERE owner IN (SELECT e.owner FROM cur.erasures e WHERE e.reason='special-withdrawn' AND e.owner IS NOT NULL
    AND e.at > coalesce(json_extract(people.data,'$.special.at'),0));
INSERT INTO erasures(at,reason,count,owner) SELECT at,reason,count,owner FROM cur.erasures WHERE id NOT IN (SELECT id FROM erasures);
SQL
shred -u /root/mevcut.db
```

Mevcut veritabanı hiç kurtarılamıyorsa bu adım yapılamaz; o durumu ve geri yüklenen tarihi kaydet. Kayıtsız misafirler günlük temizlikte zaten yeniden silinir.
