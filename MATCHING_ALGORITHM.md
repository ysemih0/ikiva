# ikiva-2.0

core/model.mjs tek kaynak. Ürün çerçevesi PRODUCT_VISION.md, kanıt düzeyleri BILIM.md.

**Kesin şartlar.** İki yönde, puandan önce: cinsiyet tercihi, önemi "kesin" olan yaş ve şehir, önemi 3 olan her beklenti. Bilinmeyen kesin koşul geçmez. Davet karşılaştırmasında demografik filtre uygulanmaz, hedef çatışması `conflict` olarak bildirilir. Sert koşullar puan eklemez.

**Kategoriler (ağırlık).** Temel değerler 15 (madde 1-0..1-9), ilişki beklentileri 25 (2-_, ayrıca esnek yaş ve şehir), karşılıklı ihtiyaçlar 20 (4-1, 4-2, 4-4, 4-5, 4-8, 4-9, 4-10, 4-11), iletişim 10 (4-0, 4-3, 4-6, 4-7), entelektüel paylaşım 15 (3-_), yaşam tarzı 15 (5-\*). Toplam 100. Ağırlıklar deneysel tasarım kararıdır, tahmin edilmiş etki değildir. 1.0'daki "ilişki ihtiyaçları 25, zihinsel paylaşım 20" bölünerek ihtiyaç ve iletişim ayrı mekanizma oldu; toplam beklenti/ihtiyaç payı korunurken entelektüel paylaşım 5 puan azaldı (doğrudan kanıt en zayıf alan).

**Kişilik ve bağlanma sıfır.** Grup 0 ve 6 hiçbir kategoride yok. Test: kişilik yanıtları değişince sonuç bayt düzeyinde aynı kalır.

**Puan.** Değerlerde merkezlenmiş kosinüs (1+cos)/2, iki yönde aynı. Diğerlerinde A'nın beklentisi (want, önem w, tolerans tol) B'nin kendi yanıtıyla karşılaştırılır ve tersi ayrı yön olur. Kategorik eşitlik 0/1, sıralıda 1−max(0,|x−want|−tol)/4, yaşta aralık dışındaki her yıl 0,1 kayıp. Önem 1 → 1, önem 2 → 3 ağırlık. Kategori kapsamı iki yöndeki (bilinen önem / istenen önem) × min(1, bilinen madde/min(4, madde sayısı)) değerlerinin küçüğü. Etkin ağırlık = kapsam × kategori ağırlığı. Toplamı 30 altındaysa genel endeks gizli. Genel endeks yönlü ortalamaların harmonik ortalaması. Kategori puanı iki yönün harmonik ortalaması; `sides` iki yönü ayrı verir.

**Açıklama.** `notes` yalnız A'nın kendi beklentilerini listeler: `{key, cat, fit, w}`. B'nin beklenti maddeleri hiç dönmez, B'nin tarafı yalnız kategori düzeyinde (`sides[1]`). `shared`, iki kişinin kendi ortalamalarının üstündeki ilk üç değerin kesişimi. `own`, A'nın o kategoride yanıtı olup olmadığı: "henüz bilinmiyor" mesajının hangi tarafın eksik olduğunu söylemesi için. Arayüz eşikleri: örtüşme ≥ 0,75, fark < 0,5, güçlü kategori ≥ 75.

**Kişilik puanı (profil).** Bir alanın 10 IPIP maddesi tamamsa 50 maddelik form, değilse o alanın 4 Mini-IPIP maddesi tamamsa kısa form (`forms` 50 veya 20). Kısmi diğer maddeler ortalamaya karışmaz.

**Sınırlar.** Kapsam güven aralığı veya geçerlik değildir. Her iki yönde bilgi olmayan kategoriler yok sayıldığı için eksik veri seçilimi mümkündür. Hiçbir gerçek sonuç üzerinde başarı testi yapılmadı. Çevrimdışı karşılaştırma core/evaluation.mjs, ileriye dönük sınama BILIM.md.
