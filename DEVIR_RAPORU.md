# İkiva · Devir Raporu (13 Aralık 2026)

Bu rapor, "otomatik deployment kurulumu" oturumunu başka bir AI ajanının veya geliştiricinin sohbet geçmişine ihtiyaç duymadan devralması için yazıldı. Kalıcı proje kuralları AGENTS.md, ayrıntılı kurulum DEPLOYMENT.md, tarihçe PROGRESS.md (madde 32) içindedir. Bu rapor onların özeti ve oturumun durumudur.

## 1. Özet

- **Görev:** Mevcut Cloudflare Pages (Direct Upload) + Worker + D1 yapısını bozmadan, `cloudflare` dalına giren değişikliklerin canlı siteyi (https://ikiva.pages.dev) otomatik güncellemesi için GitHub Actions + Wrangler CI/CD kurmak. Ajanlar arası devir belgelerini düzenlemek.
- **Sonuç:** Kod ve belgeler yazıldı, test edildi, `claude/intelligent-cori-h5vo6g` dalına push edildi (commit `321d048`). `ci.yml` bu dalda gerçek GitHub'da başarıyla çalıştı. **Yayını açacak kullanıcı kurulumu (Cloudflare token'ları, GitHub environment/secret'lar, migration) henüz yapılmadı.** PR açılmadı, `cloudflare` dalına birleştirme yapılmadı, canlı sisteme dokunulmadı.

> **Güncelleme:** Rapor yazıldıktan sonra aynı dala başka bir katkıcı "masaüstü düzeni" commit'i (231543a: app/site.jsx, app/swipe.jsx, app/globals.css) ve bir merge (23b7550) ekledi, CI/CD girişini PROGRESS.md'de 32. madde yaptı. Bu değişiklikler benim tarafımdan birleştirildi, 24/24 test ve derlemeler geçti. Aşağıdaki "madde 32" referansları artık 32.

## 2. Doğrulanan mevcut durum (depo ve yapılandırma)

| Konu | Bulgu |
| --- | --- |
| Üretim dalı | `cloudflare` (başlangıç commit 545da11, uzak ile aynı) |
| Frontend | Vite + React 19, çıktı `dist` → `scripts/pages.mjs` ile `pages/dist` (`_worker.js` = `pages/gateway.mjs`, `_routes.json`) |
| Pages | Proje `ikiva`, Direct Upload, `wrangler pages deploy --project-name ikiva --branch cloudflare`, çalışma dizini `pages/` (`pages/wrangler.json`, `env.production.services` PILOT → `ikiva-pilot`) |
| Backend | Worker `ikiva-pilot` (`wrangler.json`, `worker/index.mjs`, `core/service.mjs`), Durable Object `Room`, 3 hız sınırlayıcı |
| D1 | `ikiva-pilot`, binding `DB`. `wrangler.json` yer tutucu UUID (`0000…`) taşır. Gerçek kimlik Git dışında |
| Gateway | `/api`, `/live` yalnız Origin `https://ikiva.pages.dev` (veya yerel 127.0.0.1:8791) iken `PILOT`'a gider, önizleme adresleri 403 |
| Testler | Başlangıçta 21/21, şimdi 24/24 (`tests/ci.test.mjs` eklendi). `npm run build`, `npm run build:pages` geçiyor |
| Node | `engines >=22.13`, CI Node 24 kullanır (README'ye uygun). Sandbox Node 22.23 ile test edildi |
| Migration'lar | drizzle/0000–0004. PROGRESS madde 30'a göre **0003 ve 0004 üretim D1'e uygulanmadı** |

Canlı Cloudflare hesabına ve canlı siteye bu oturumdan erişim olmadı. Yukarıdaki canlı sistem bilgileri kodun ve belgelerin tutarlılığından doğrulandı, canlıdan değil.

## 3. Yapılan değişiklikler (commit 321d048, tümü yeni veya belge)

Uygulama kodu, şema, migration ve bilimsel model **değişmedi**.

### Yeni dosyalar

- `.github/workflows/ci.yml` · PR (→ cloudflare) ve cloudflare dışı dallara push. npm ci, depo hijyeni (izlenen `.env*`, `.dev.vars`, `wrangler.live.json`, `*.pem`, `*.bundle` yasak), PR'da uygulanmış `drizzle/*.sql` ve `meta/*_snapshot.json` değişikliğini reddetme, `npm test`, `npm run build`, `npm run build:pages`.
- `.github/workflows/deploy.yml` · `push` (cloudflare) ve `workflow_dispatch`. İşler:
  - `verify`: test, iki derleme, **şema kapısı** (`vars.D1_LAST_APPLIED_MIGRATION`).
  - `deploy` (`environment: production`, `needs: verify`): build, `scripts/ci.mjs live-config`, yayın öncesi duman testi (`--print-open`), `npx wrangler deploy --config wrangler.live.json --keep-vars`, `node scripts/pages.mjs --deploy`, 10 sn bekleme, duman testi (`--expect-open=<önce>`).
  - `concurrency: production-deploy` (cancel-in-progress false), yalnız `refs/heads/cloudflare`, izin `contents: read`.
- `.github/workflows/migrate-d1.yml` · Yalnız `workflow_dispatch` (girdiler: `mode` list|apply, `confirm`). `environment: production-migrations` (required reviewer ile onay). `list` her zaman, `apply` yalnız `mode=apply` ve `confirm=APPLY` iken. Uygulama öncesi `d1 time-travel info` ile yer imi yazar. Aynı concurrency grubu. Sonunda `D1_LAST_APPLIED_MIGRATION` için yapılacağı yazar.
- `.github/dependabot.yml` (aylık github-actions, hedef cloudflare), `.github/pull_request_template.md`.
- `scripts/ci.mjs` · `live-config` (wrangler.json'dan `wrangler.live.json` üretir, UUID doğrular, yer tutucuyu reddeder), `schema-gate` (en yeni migration ≤ beyan edilen mi).
- `scripts/smoke.mjs` · Ana sayfa 200 ve `id="root"`, `POST /api {op:"policy"}` → `open` boolean, oturumsuz `me` → 401, `--expect-open` ile kayıt durumu kayması denetimi. Cloudflare 403/1010 bot engelini uyarı sayar.
- `tests/ci.test.mjs` · live-config, şema kapısı, workflow dosyalarının güvenlik kalıpları (pull_request_target yok, secret echo yok, cloudflare dalı/concurrency/environment, deploy'da `migrations apply` yok).
- `DEPLOYMENT.md` · akış, güvence, tek seferlik kurulum (token alanları, environment, secret, variable, dal koruması), ilk yayın sırası, günlük kullanım, geri alma, sorun giderme.
- `CLAUDE.md` · `@AGENTS.md` içe aktarır, Claude'a özel kısa notlar.

### Güncellenen dosyalar

`AGENTS.md` (tüm ajanlar için ortak kurallar: başlangıç, dal/PR akışı, değişmez kurallar, doğrulama kapıları, kod haritası, devir), `README.md` (otomatik yayına işaret, elle yöntem yedek), `ARCHITECTURE.md` (CI/CD paragrafı), `DECISIONS.md`, `SECURITY.md` (token ve CI bölümü), `TESTS.md`, `TODO.md` (öncelikli kullanıcı eylemi), `PROGRESS.md` (madde 32).

## 4. Teknik kararlar ve gerekçeleri

1. **GitHub Actions + Wrangler**, çünkü Direct Upload Pages projesi Git entegrasyonuna geçirilemez. Yeni proje, D1 veya binding oluşturulmadı.
2. **Sıra Worker → Pages.** Pages geçidi PILOT ile Worker'a gider, sunucu önce güncellenir.
3. **Migration deploy'dan ayrı.** Migration geri alınamaz, 0003 `sessions` tablosunu kopyala/DROP/RENAME ile yeniden oluşturur. Bu yüzden elle başlatılan, ayrı environment onayı gerektiren iş akışı. Şema kapısı, bekleyen migration varken kodun yayımlanmasını durdurur (`D1_LAST_APPLIED_MIGRATION` elle güncellenir, çünkü `GITHUB_TOKEN` variable yazamaz).
4. **İki token (minimum yetki):** A (Workers Scripts Edit + Cloudflare Pages Edit) yayın, B (D1 Edit) yalnız migration environment'ında. Yayın token'ı veritabanına yazamaz.
5. **`--keep-vars`**: `wrangler.json`'da `vars` yok. Üretimde `REGISTRATION=open`, `CONTROLLER`, `CONTACT` önceki yayınlardan geliyor. Bayrak olmazsa yayın bunları silip açık betayı kapatırdı (README zaten bu riski anlatıyor). Sırlar (AUTH_PEPPER, MODERATOR_HASH) zaten korunur. Duman testi `open` değerini önce/sonra karşılaştırır.
6. **Canlı yapılandırma çalışma anında üretilir**, Git'e girmez. Gerçek D1 UUID ve hesap kimliği environment secret.
7. **Üçüncü taraf Action yok** (yalnız `actions/checkout@v4`, `actions/setup-node@v4`). SHA sabitlenmedi, Dependabot aylık günceller.
8. **Otomatik geri alma yok** (D1 şeması ve Worker sürümü birlikte geri sarılamaz). Geri alma DEPLOYMENT.md'de.
9. `pull_request_target` kullanılmaz, çatal PR'larına sır verilmez.

## 5. Doğrulamalar

| Ne | Sonuç |
| --- | --- |
| `npm test` | 24/24 geçti |
| `npm run build`, `npm run build:pages` | Geçti |
| `wrangler deploy --dry-run --config wrangler.live.json --keep-vars` (sahte UUID) | Geçti |
| `scripts/ci.mjs` live-config ve schema-gate | Yerelde denendi (0003<0004 durdurur, 0004 geçirir) |
| `scripts/smoke.mjs` | Sahte yerel sunucuya karşı denendi (kayma yakalandı) |
| `ci.yml` | **Gerçek GitHub'da `claude/intelligent-cori-h5vo6g` push'unda başarılı** |
| `deploy.yml`, `migrate-d1.yml` | **Hiç çalışmadı** |
| YAML sözdizimi | Python ile ayrıştırıldı |

## 6. Karşılaşılan sorunlar

- **Push 403:** Claude GitHub App `ysemih0/ikiva` için yetkili değildi. `add_repo` (push) "already_present" döndü ama 403 sürdü. Çözüm: kullanıcı https://github.com/apps/claude/installations/select_target üzerinden erişim verdi, push başarılı oldu.
- **Bilgisayar/Chrome erişimi kurulamadı:** `list_computer_folders` ilk başta boş. Kullanıcı Remote Control'e `Claude` klasörünü ekledi. Liste `cannot_be_used` içinde `LAPTOP-HMMLL7T3` makinesi için `Claude`, `hesapdefteri`, `.sites-checkout` klasörlerini `not_available` ile gösterdi (olası nedenler: eski Windows uygulaması, bulut oturumlarına komut izni yok). Chrome aracı (`mcp__claude-in-chrome__*`) bu oturumda yoktu. Sonuç: bu oturum GitHub/Cloudflare arayüzlerine giremedi.
- **Dahili düzeltmeler:** PROGRESS.md eki ilk denemede yanlış dosyada (TODO.md'de) işaret aradığı için başarısız oldu, düzeltildi. Migration uyumluluğu hakkında yanlış bir iddiayı (0003/0004 "eski kodla uyumlu") SQL'i okuyarak geri çektim. Gerçek: 0003 yeniden oluşturma yapar, eski kodun yeni şemayla uyumu doğrulanmadı.

## 7. Açık riskler / doğrulanmayanlar

1. Hiçbir deploy/migrate workflow'u gerçek ortamda çalışmadı. Token izin kümesi dokümantasyona dayanıyor, ilk çalıştırmada eksik izin çıkabilir (hata satırı izni adıyla söyler).
2. `--keep-vars`'ın üretimde REGISTRATION, CONTROLLER, CONTACT'ı koruduğu teyit edilmedi. İlk yayında duman testi `open` kaymasıyla yakalar, o durumda Worker Rollback.
3. CI'dan ilk Pages yayını denenmedi (`pages.mjs` ve `pages/wrangler.json` değişmedi).
4. Üretim D1'deki gerçek son migration bilinmiyor (0002 varsayıldı). Migrate D1 `list` ile doğrulanmalı.
5. 0003 ve eski/yeni Worker arasında kısa süreli oturum/kayıt hatası olabilir. Migration ve Deploy'u arka arkaya, düşük trafikte yapın.
6. Duman testi Cloudflare 1010 bot engeline takılabilir, uyarı verir ve API doğrulanmaz.
7. Dal koruması ve environment'lar kurulmadı. Kurulana kadar `cloudflare`'e doğrudan push mümkün.
8. Önceki oturumlardan gelen proje riskleri geçerli: fotoğraflar D1'de data URL, yapay zekâ fotoğrafı tespiti yok, hukuki/KVKK kapsamı açık (UYUM.md, PROGRESS madde 30).

## 8. Kalan görevler (sırayla)

Ayrıntılı ekran/alan yönergesi DEPLOYMENT.md "Tek seferlik kurulum" içindedir.

1. **Cloudflare token'ları:** Token A `ikiva-github-deploy` (Account · Workers Scripts · Edit + Cloudflare Pages · Edit), Token B `ikiva-github-migrate` (Account · D1 · Edit). İkisinde Account Resources yalnız ikiva hesabı.
2. **GitHub environment'ları:** `production` (branch yalnız `cloudflare`, secret'lar `CLOUDFLARE_API_TOKEN`=A, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_DATABASE_ID`), `production-migrations` (aynı adlar, token=B, required reviewer = sahip). Önce environment, sonra workflow.
3. **Variable:** `D1_LAST_APPLIED_MIGRATION` (büyük olasılıkla `0002`, `list` ile teyit).
4. **Dal koruması:** `cloudflare` için PR zorunlu, `test` check zorunlu, force push kapalı.
5. **PR:** `claude/intelligent-cori-h5vo6g` → `cloudflare` (şablonu doldur, CI yeşil). **Birleştirme canlı deploy'u tetikler.** Ayar eksikse deploy şema kapısında güvenle durur.
6. **Migrate D1:** önce `list`, sonra kullanıcı onayıyla `apply` + `APPLY` (Time Travel yer imini sakla), ardından `D1_LAST_APPLIED_MIGRATION=0004`.
7. **Deploy** (Actions → Deploy veya cloudflare'e merge), duman testi yeşil olmalı, tarayıcıda ana sayfa ve `/kayit` kontrol (hesap açma).
8. Sonucu PROGRESS.md'ye yeni madde olarak PR ile yaz (izin eksikleri, `--keep-vars` sonucu, 1010 uyarısı, ilk Pages yayını). İsteğe bağlı: Action SHA sabitleme.
9. Uzun vadeli açık işler için TODO.md ve PROGRESS madde 30'a bakın.

## 9. Kurallar (özet, tam metin AGENTS.md)

- `cloudflare` doğrudan push yok, ayrı dal + PR, `npm test` (+ `npm run build`, `npm run build:pages`).
- Sır, `.env*`, `wrangler.live.json`, üretim verisi, test hesabı commit'e girmez. Uygulanmış migration değişmez.
- Ücret, geri alınamaz işlem (merge, migration apply, D1 geri sarma, token değişimi), hassas veri için kullanıcı onayı.
- Yeni Cloudflare projesi/D1/binding oluşturma. Kimlik katmanını atlama, eski Sites kimliğini geri getirme.
- Bu oturumun commit trailer'ları: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` ve `Claude-Session` satırı.

## 10. Kullanıcı ve ortam notları

- Kullanıcı Türkçe konuşur, "ne gerekiyorsa sen yap, uğraşamam" dedi, GitHub ve Cloudflare hesapları kendi tarayıcısında açık.
- Kullanıcının bilgisayarı: `LAPTOP-HMMLL7T3` (Windows). Remote Control listesinde `Claude`, `hesapdefteri`, `.sites-checkout`. Bulut oturumuna sunulmuyor.
- Önerilen yol: masaüstü uygulamasında `Claude` klasörüyle, Chrome erişimi olan **bilgisayarda çalışan yeni bir oturum** açıp 8. bölümdeki görevleri yaptırmak. Kullanıcıya bunun için ayrıntılı bir prompt verildi (repo klonla, DEPLOYMENT.md'yi izle, merge/migration/token adımlarında onay iste, sırları yazdırma).
