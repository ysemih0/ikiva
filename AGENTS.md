# İkiva · ortak geliştirme kuralları

Bu dosya ChatGPT, Codex, Claude Code ve insan geliştiriciler için tek kural kaynağıdır. CLAUDE.md bunu içe aktarır. Önceki sohbetlere ihtiyaç duyulmaz, durum depodadır.

## 1. Çalışmaya başlamadan

1. `git fetch origin && git switch cloudflare && git pull --ff-only`. Başka bir ajanın güncel işini bilmeden eski kopyayla çalışma.
2. `git log --oneline -15` ve `git status`. Sonra sırayla oku: PROGRESS.md (son maddeler), TODO.md, PROJECT_SPEC.md, ARCHITECTURE.md, DECISIONS.md. Dağıtım için DEPLOYMENT.md, güvenlik için SECURITY.md.
3. Ürün, arayüz, ölçüm veya eşleştirme değişikliğinden önce PRODUCT_VISION.md oku. Bilimsel çekirdeği (kendini tanıma, karşılıklı ve açıklanabilir uyum, kademeli ölçüm) kaldıran veya ikincil hale getiren değişiklik, önce o belgeyi açıkça güncellemeden yapılamaz. Bilimsel veya eşleştirme değişikliğinden önce SCIENTIFIC_METHOD.md, MATCHING_ALGORITHM.md, BILIM.md oku. Hukuki kapsam için UYUM.md.
4. `npm ci && npm test` ile temiz başlangıcı doğrula. Başlangıçta kırmızıysa nedenini PROGRESS.md'ye yaz, üstüne ekleme yapma.

## 2. Dal ve PR akışı

- `cloudflare` üretim dalıdır. **Doğrudan push yok.** Her iş ayrı dalda: `<ajan-veya-ad>/<konu>` (örn. `claude/ci-deploy`, `codex/swipe-fix`).
- Dalı yerelde `npm test`, arayüz veya sunucu değişirse ayrıca `npm run build` ve `npm run build:pages` ile doğrula, sonra `cloudflare`'e PR aç. Şablon .github/pull_request_template.md.
- `ci.yml` yeşil olmadan birleştirme. Birleştirme **canlı siteyi otomatik günceller** (deploy.yml). Birleştirmeden önce etkiyi düşün.
- Tek konulu, küçük commit. Mesaj Türkçe veya İngilizce, "ne ve neden". Başkasının dalını yeniden yazma, force push yok.
- Sonuç ve açık riskleri PROGRESS.md içine yeni numaralı madde olarak ekle (geçmiş maddeleri düzenleme). Tamamlanan veya yeni işleri TODO.md'ye yansıt. Kalıcı karar varsa DECISIONS.md.

## 3. Değişmez kurallar

- Kimlik katmanını atlama. Eski Sites kimlik katmanını geri getirme. Sunucuda `owner` asla istek gövdesinden alınmaz.
- Profil gizliliğini, karşılıklı rızayı ve iki yönlü testleri koru. Mesaj içeriği model girdisi değildir.
- Üretim verisi, sır, `.env*`, `.dev.vars`, yerel veritabanı, `wrangler.live.json`, test hesabı veya kimlik bilgisi asla commit'e girmez. Sırlar günlüklere, PR metnine veya sohbete yazılmaz.
- **Uygulanmış migration dosyasını (drizzle/*.sql ve meta snapshot) değiştirme.** Şema değişikliği db/schema.ts + `npm run db:generate` ile yeni migration. CI uygulanmış dosyada değişikliği reddeder.
- Migration üretime yalnız elle başlatılan, onaylı `migrate-d1.yml` ile uygulanır. deploy.yml migration çalıştırmaz.
- Yeni ölçümde madde kimliklerini koru, model/protokol sürümünü artır, eski yanıtları sessizce yeniden yorumlama.
- Ücret doğuran hizmet, gerçek hassas veri aktarımı, geri alınamaz işlem (veri silme, D1 geri sarma, token/secret değişimi, repo ayarı) için kullanıcı onayı iste.
- Yeni Cloudflare projesi, yeni D1 veya yeni Service Binding oluşturma. Mevcutlar: Pages `ikiva`, Worker `ikiva-pilot`, D1 `ikiva-pilot`, binding `PILOT`.
- Gereksiz yeniden yazma yapma. Çalışan akışı bozmadan en küçük değişikliği yap.

## 4. Doğrulama kapıları

| Değişiklik | Zorunlu |
| --- | --- |
| Herhangi | `npm test` |
| arayüz (app/), Worker, core/, pages/ | `npm run build` ve `npm run build:pages` |
| Şema | `npm run db:generate`, yerel `npm run db:local`, yeni migration dosyası, DEPLOYMENT.md adımları |
| Hesap/oturum/rıza/moderasyon | İki yönlü ve yetkisiz erişim testleri (tests/api.test.mjs). Gerekirse scripts/check-local.mjs (yalnız boş yerel D1) |
| Dağıtım (.github/, scripts/ci.mjs, scripts/pages.mjs) | tests/ci.test.mjs, prettier, DEPLOYMENT.md güncel |

Biçim: `npx prettier --check <değişen dosyalar>`. Test edilmeyen şeyi "doğrulandı" diye yazma. Kapsam dışını açıkça belirt.

## 5. Kod haritası (özet, ayrıntı ARCHITECTURE.md)

- `app/` React arayüzü (Vite). `app/api.jsx` /api istemcisi.
- `worker/index.mjs` ikiva-pilot Worker: oturum, Origin, hız sınırı, WebSocket (Durable Object `Room`), `core/service.mjs`.
- `core/` taşınabilir iş kuralları: `tr.mjs` Türkçe madde kataloğu, `model.mjs` puanlama (ikiva-2.0), `service.mjs` iş kuralları, `access.mjs` kayıt politikası, `evaluation.mjs` çevrimdışı karşılaştırma.
- `pages/` Pages geçidi (`gateway.mjs`: /api ve /live → PILOT). `scripts/pages.mjs` Pages paketi ve yayını.
- `db/schema.ts`, `drizzle/` şema ve migration. `tests/` node:test. `.github/workflows/` CI/CD.

## 6. Devir bırakırken

Bırakmadan önce: çalışma ağacı temiz, dal itildi, PR açık veya birleşti, PROGRESS.md'ye "ne yapıldı, ne doğrulandı, ne doğrulanmadı, açık riskler, sıradaki adım" yazıldı. Sonraki ajan yalnız depoya bakarak devam edebilmeli.
