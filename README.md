# İkiva

Ücretsiz öz değerlendirme, iki kişilik karşılaştırma ve fotoğrafsız tanışma. **Sahibine özel pilot**. Kurgusal veri kullanın. Kamuya açılış koşulları UYUM.md ve TODO.md içinde. Sertifikalı psikolojik test veya klinik hizmet değildir.

## Hızlı başlangıç

Bu arşivdeki kaynakları doğrudan açabilirsiniz. Geçmişi korumak için arşivi açtığınız klasörde şu komutları kullanın. Git sunucusu ve sohbet geçmişi gerekmez.

```sh
git clone ikiva.bundle ikiva-dev
cd ikiva-dev
git status
git log --oneline
```

Önce AGENTS.md → PROGRESS.md → TODO.md. Node 24, npm, Git ve bash gerekir. Kilit dosyası yanında vendor/ klasörünü de koruyun.

```sh
npm ci
npm test
npx --no-install tsc --noEmit
npm run build
# Yeni yerel veritabanı için yalnızca ilk seferde
for f in drizzle/*.sql
do
  node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file "$f" || exit 1
done
npm run dev
```

Mevcut veritabanına sadece bekleyen migration dosyasını uygulayın. npm run db:generate yeni şema farkını üretir. PLATFORM.md yerel çalıştırıcı ayrıntılarını verir. Taşınabilir geliştirme profilinde yalnız döngü adresine bağlı simülasyon oturumu desteklenir. Yönetilen önizlemede OAuth yok. Üretim kimliğini yalnız Sites katmanı sağlar. Yerel sunucuyu dışarı açmayın. Harici kimliğe ihtiyaç duymayan hesap, sohbet ve eşleşme testleri bellek içi SQLite kullanır.

## Ürünü deneme

1. Ücretsiz teste başla ile bu cihazı seçin. Bir ifade işaretleyin, sayfayı yenileyin, Panelim üzerinden devam edin. 50 ifadeyi tamamlayınca anonim kartı indirin.
2. Tam özellikler için yeni hesap seçin. Misafir yanıtlarını aktarmak isteğe bağlı. Profil, Ayarlar ve Davet menülerine bakın.
3. Yaşam hedeflerinde ilişki amacını, ayarlarda şehri seçin. Keşfi açıp kaydedin. İlk hesap boş havuz görecektir. Gerçek davet ve mesaj için siteye erişebilen ikinci bir hesap gerekir. Özel yayında yoktur.
4. Testler ve algoritma için TESTS.md, SCIENTIFIC_METHOD.md, BILIM.md, MATCHING_ALGORITHM.md okuyun. Güvenlik için SECURITY.md kullanın.

## Yayın

İlk hedef https://ikiva.semihyilmazsemih07.chatgpt.site/ . Proje ve DB bağları .openai/hosting.json içinde. Sites üzerinde mevcut projeyi açın, Git değişikliklerini eşleyin, doğrulanmış üretim çıktısını yeni sürüm olarak kaydedip özel yayınlayın. D1 migration dosyaları yayın sırasında sırayla uygulanır. Ortam değişkeni örneği .env.example. Moderatör atanana kadar panel kapalıdır. Yeni bir projede eski kimliği veya sitemap adresini kullanmayın. Git push tek başına dağıtım garantisi vermez.

Sağlayıcı değişikliğinde core/ modüllerini ve SQL sözleşmesini koruyun. app/api/route.ts içindeki kimlik ve DB adaptörünü değiştirin, giriş/çıkış URL'lerini uyarlayın. Yerel testlerdeki sahte kimliği üretime taşımayın. Çalışan sürümü kopyalamak hesap verilerini taşımaz. Gerçek verinin başka yere aktarılması ayrıca onay gerektirir.
