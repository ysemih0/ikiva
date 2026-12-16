# İkiva ürün vizyonu

Bu belge ürünün kimliğidir. Tasarım, özellik veya metin değişikliği buradaki çekirdeği sessizce kaldıramaz ya da ikincil hale getiremez. Çekirdeği değiştiren bir öneri önce bu belgeyi açıkça günceller ve gerekçesini DECISIONS.md'ye yazar.

## İkiva nedir

Kişilik, temel değerler, karşılıklı beklentiler ve ilişki ihtiyaçları üzerinden insanları tanıştıran, ücretsiz ve Türkçe bir uyum platformu. İnsan önce kendini tanır, sonra karşısındakiyle nerede örtüştüğünü ve nerede farklı olduğunu açıkça görür.

16 Aralık 2026'dan itibaren kapsam romantik eşleşmenin ötesine genişledi: kişisel atlas (kendini keşfetme), dört bağlantı modu (romantik, arkadaşlık, entelektüel, birlikte üretmek) ve davetle karşılıklı uyum raporu. Yeni insan aramayan biri de atlası ve tanıdıklarıyla karşılaştırmayı kullanabilir. Çekirdek ilkeler aşağıda aynen geçerli.

## İkiva ne değildir

- Kişilik testi eklenmiş bir kaydırma uygulaması değildir. Fotoğraf, beğeni ve sohbet var ama keşfin merkezinde uyum analizi durur.
- Bir ilişkinin tutacağını bilen bir kâhin değildir. Endeks beyanların karşılıklı örtüşmesidir, başarı olasılığı değildir.
- İnsanları "daha iyi partner" diye sıralamaz. Popülerlik, beğenilme sayısı veya kişilik puanı görünürlüğü etkilemez.
- Etkileşim süresini veya mesaj sayısını büyütmek için tasarlanmaz. Sonsuz akış, sürükle-at refleksi ve sahte aciliyet yok.

## Ürünün çekirdeği

1. **Kendini tanıma.** Temel değerlendirme (yaklaşık 5 dakika, 40 madde) bittiği anda kişi kendi kişilik profilini, değer önceliklerini ve ilişkide aradıklarını görür. Bu değer flört etmeyen biri için de vardır. Kişisel atlas bunu isteğe bağlı modüllerle (düşünme tarzı, ilgi, mizah, yaşam amaçları, üretim tarzı, duygular, temel ihtiyaçlar) genişletir; yalnız skor değil, boyutlar arası ilişki ve kanıt düzeyi etiketli içgörü gösterir.
2. **Karşılıklı ve açıklanabilir uyum.** Her öneri "neden önerildi", "konuşmaya değer farklar" ve "henüz bilinmiyor" başlıklarıyla gelir. Tek taraflı uyum yüksek sonuç vermez.
3. **Kademeli derinleşme.** Ek modüller isteğe bağlıdır, her biri ne kazandırdığını söyler. Eksik modül cezalandırılmaz: veri kapsamı ve uyum ayrı kavramlardır.
4. **Bilimsel dürüstlük.** Kanıt düzeyi BILIM.md'de, sabitler MATCHING_ALGORITHM.md'de. Doğrulanmamış norm, yüzdelik, makine öğrenmesi veya başarı oranı yok.

## Psikometrik strateji

- Geçerliği yayımlanmış, açık lisanslı ölçekleri tercih et. Kişilikte IPIP (kamu malı): temel değerlendirmede Mini-IPIP, tam profilde 50 maddelik IPIP Big Five. Kısa form keyfi bir kısaltma değil, ayrıca doğrulanmış yayımlanmış formdur.
- Lisansı ticari kullanım için teyit edilmeyen ölçeklerin (PVQ, ECR, ECR-S) metnini kopyalama. Değer ve yakınlık maddeleri uygulamaya özgü deneyseldir ve öyle etiketlenir.
- Türkçe metinler yerel geçerlik çalışmasından geçmedi. Bu yapılana kadar yüzdelik veya norm gösterme.
- Madde kimliklerini (`grup-dizin`) koru. Model veya ölçüm değişince sürümü artır, eski yanıtları sessizce yeniden yorumlama.
- Soru sayısını artırmak başarı değildir. Yeni madde ancak eşleşmeye veya kişisel analize ölçülebilir bilgi katıyorsa eklenir.

- Keşif modülleri (tr-2, 7–13. gruplar) uygulamaya özgü deneysel maddelerdir; ilham aldıkları yapı belirtilir, yayımlanmış ölçek metni kopyalanmaz. Kısa ve isteğe bağlıdır; hiçbir modül zorunlu değildir.
- Her içgörü kanıt düzeyini taşır: "Araştırma" (yayımlanmış grup bulgusu), "Kuram" (yerleşik kuramdan çıkarım), "İkiva yorumu" (doğrulanmamış). Doğrulanmamış bir kural araştırma bulgusu gibi sunulmaz.
- Duygular, temel ihtiyaçlar, bağlanma ve kişilik puanları yalnız kişiye görünür; hiçbir uyum hesabına ve karşılaştırma raporuna girmez. Din ve siyasi görüş sorulmaz.

## Bağlantı modları

- Romantik mod ikiva-2.0'dır. Diğer modlar onun kopyası değildir: arkadaşlıkta ilgi, mizah, sosyal ritim ve değer benzerliği; entelektüel modda fikir ayrılığına karşılıklı açıklık, düşünme keyfi, merak ve ortak alanlar; projede rol tamamlayıcılığı, zaman ve tempo benzerliği.
- Her boyut mekanizmasını söyler (benzerlik, tamamlayıcılık, karşılıklı koşul, karşılıklı beklenti). Rapor tek sayıyla başlamaz; buluşturan noktalar, tamamlayan yönler ve konuşmaya değer farklar öne çıkar.
- Ağırlıklar `core/modes.mjs` içinde tek yerde, sürümlüdür ve izinli gerçek veriyle yeniden ayarlanabilir.
- Karşılaştırmalı özet (ortak ilgi, roller) yalnız iki tarafın onayladığı davette görünür.

## Eşleştirmenin mantığı

- Kesin şartlar (cinsiyet tercihi, kesin yaş/şehir, "kesin şart" işaretli beklentiler) iki yönde filtredir, puan değildir.
- Ayrı mekanizmalar: değer önceliklerinin benzerliği, ilişki beklentileri, karşılıklı ihtiyaç-sunum uyumu, iletişim, entelektüel paylaşım, yaşam tarzı. Her biri iki yönde hesaplanır, harmonik ortalamayla birleşir.
- Kişilik ve bağlanma puanları eşleşme endeksine girmez: benzerliğin ek katkısı çok küçük, bireysel etkileri kullanmak insanları sıralamak olur. Kişisel analizde kalırlar.
- Ağırlıklar başlangıç hipotezidir. Gelecekte yalnız rızalı, kullanıcıları ayıran ve ön kayıtlı sınamayla güncellenir (BILIM.md protokolü).

## Kullanıcı deneyimi ilkeleri

- Kısa onboarding, anında kişisel geri bildirim, açık ilerleme, yarıda bırakıp devam edebilme.
- Kartlarda fotoğraf yok; fotoğraf karşılıklı eşleşmeden sonra açılır.
- Karar bilinçli bir buton basışıdır; sürükleme jesti yok.
- Başkalarının ham cevapları, kişilik ve yakınlık puanları gösterilmez. Kartta kişi yalnız kendi beklentilerinin karşılanıp karşılanmadığını madde düzeyinde, karşı tarafın beklentilerini kategori düzeyinde görür.
- Paylaşılabilir kişisel kart ve karşılıklı onaylı arkadaş/partner/proje karşılaştırması organik büyümenin yoludur.
- Atlas ana sekmedir: sonuçlar anket çıktısı gibi değil, keşfedilen bir harita gibi sunulur. "Daha çok" daha iyi olmayan boyutlar dolgu çubuğuyla değil iki uçlu konumla gösterilir.
- Ücretsiz. Reklam ve veri satışı yok.
