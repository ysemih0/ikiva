// Herkese açık sayfalar: bilimsel yöntem (app/bilim), aydınlatma metni (app/gizlilik),
// kullanım koşulları (app/kosullar) ve künye (app/kunye).
// Hukuki metinler: anlam ve kapsam Türkçe metinle aynıdır; yeni taahhüt veya başka bir
// mevzuata (ör. GDPR) uyum iddiası eklenmez. Bağlayıcı olan Türkçe metindir.
export default {
  "Uygulama veritabanı Türkiye’dedir. Alan adının DNS kaydı Cloudflare'de tutulur, sayfa istekleri ve veriler Cloudflare'den geçmez. Kaynak kodu GitHub'da tutulur ve kişisel veri içermez. Hizmet 16 Aralık 2026'ya kadar Cloudflare, Inc. altyapısında çalıştı ve o tarihe kadarki veriler Türkiye dışındaki sunucularda işlenmiş olabilir. Bu veriler Türkiye'deki sunucuya taşındı. Taşıma sırasında veritabanı kopyası şifreli bağlantıyla, yalnız aktarım süresince GitHub'ın yurt dışındaki geçici bir sunucusundan geçti ve orada saklanmadı. Eski altyapıdaki kopyalar silinecek.":
    "The application database is in Türkiye. Cloudflare hosts DNS for the domain; page requests and application data do not pass through Cloudflare. GitHub hosts the source code, which does not include personal data. Until 16 December 2026 the service ran on Cloudflare, Inc. infrastructure, so data up to that date may have been processed outside Türkiye. That data was moved to the Turkish server. During the move, the database copy passed over an encrypted connection through a temporary GitHub server outside Türkiye solely for the duration of the transfer and was not retained there. Copies on the former infrastructure are due to be deleted.",
  "Kod gönderiminde adres, tek kullanımlık kod, iletinin amacı ve teslimat bilgileri gönderim hizmeti ve seçtiğin posta kutusu sağlayıcısı tarafından işlenir. Bu bilgiler, sağlayıcıların ülkelerine ve alt işleyenlerine göre Türkiye dışında işlenebilir veya posta kutusunda ya da iletim günlüklerinde kalabilir. Psikolojik profil, test sonuçları, mesajlar ve partner tercihleri bu iletilere eklenmez. Misafir olarak e-posta vermeden devam edebilirsin.":
    "To send a code, the sending service and your chosen mailbox provider process the address, one-time code, purpose and delivery information. Depending on these providers’ countries and subprocessors, these details may be processed outside Türkiye or retained in the mailbox or delivery logs. Psychological profiles, test results, messages and partner preferences are not included. You can continue as a guest without providing an email address.",
  "E-posta doğrulaması etkin olduğunda girdiğin adres, hesap kurmak, doğrulamak ve erişimini geri kazandırmak için kullanılır (KVKK m.5/2-c). İkiva uygulama veritabanında adres yerine gizli anahtarla üretilen bir özet tutulur. Bu da kişisel veridir; diğer üyelere gösterilmez, profil silindiğinde silinir. Kodun kendisi kaydedilmez. 10 dakika sonra geçersiz olur; süre dolan kod kayıtları ve kişisel veri içerebilen geçici güvenlik sayaçları en geç bir sonraki günlük temizlikte silinir.":
    "When email verification is enabled, the address you enter is used to establish and verify your account and recover access (KVKK Article 5(2)(c)). Instead of the address, the Ikiva application database retains a keyed digest. This is still personal data; it is not shown to other members and is deleted when the profile is deleted. The code itself is not stored. It expires after ten minutes; expired code records and temporary security counters that can contain personal data are removed by the next daily cleanup.",
  "E-posta doğrulaması ve kurtarma": "Email verification and recovery",
  "Hesap: kullanıcı adı, şifre doğrulayıcısı ve oturum çerezi. Eski hesaplarda kurtarma anahtarının özeti bulunabilir. E-posta ile girişte ve e-posta koduyla şifre yenilerken şifre, şifreli bağlantıdan İkiva sunucusuna iletilir. Şifrenin kendisi kaydedilmez.":
    "Account: username, password verifier and session cookie. Older accounts may have a recovery-key digest. When signing in by email or resetting your password with an email code, the password is transmitted over an encrypted connection to the Ikiva server. The password itself is not stored.",
  // app/bilim · bilimsel yöntem
  "Kişisel atlas ve dört uyum modeli | İkiva yöntemi":
    "Personal atlas and four compatibility models | Ikiva method",
  "Beklentiler iki yönde de karşılanıyor mu?":
    "Are expectations met in both directions?",
  "Her kişinin beklentisini diğerinin kendi davranışıyla karşılaştırırız. Dereceli sorularda tolerans içindeki fark puanı azaltmaz. Kategorik ilişki hedeflerinde yanıtın istenen seçenekle aynı olmasına bakarız. Önemli tercih, esnek tercihin üç katı ağırlık taşır.":
    "We compare each person's expectations with the other person's own behavior. On graded questions, a difference within your tolerance doesn't lower the score. For categorical relationship goals, we check whether the answer matches the option wanted. An important preference carries three times the weight of a flexible one.",
  "Mesajlaşma beklentin 5, karşındakinin alışkanlığı 3 ve toleransın bir basamaksa geriye bir basamak fark kalır. Bu yönde bu maddenin puanı 75 olur.":
    "If your texting expectation is 5, the other person's habit is 3 and your tolerance is one step, one step of difference remains. In that direction, this item scores 75.",
  "Her boyutun ağırlığı, iki yönde de ne kadar veri olduğuna göre azalabilir. Önce iki ayrı ağırlıklı ortalama, sonra bunların harmonik ortalaması alınır. Yönler 90 ve 30 ise sonuç 45 olur. Böylece düşük kalan yön daha çok etkiler.":
    "Each dimension's weight can shrink depending on how much data there is in both directions. We first take two separate weighted averages, then their harmonic mean. If the directions are 90 and 30, the result is 45, so the weaker direction counts for more.",
  "Ortak ilgi ile ortak ilgisizliği nasıl ayırıyoruz?":
    "How do we tell shared interest from shared indifference?",
  "Arkadaşlıkta nelerden keyif aldığınıza ve gündelik temponuza bakarız. İlgi puanlarının her birinden 1 çıkarırız. Her konu için düşük puanları toplayıp yüksek puanların toplamına böleriz. Bu, ağırlıklı Jaccard benzerliğidir.":
    "For friendship, we look at what you enjoy and your everyday pace. We subtract 1 from every interest rating. Then we add up the lower rating for each topic and divide by the sum of the higher ratings. This is weighted Jaccard similarity.",
  "İkiniz de satranca 1 verirseniz bu ortak ilgisizlik size puan kazandırmaz. Biriniz 5, diğeriniz 3 verirse satranç paya 2, paydaya 4 ekler.":
    "If you both rate chess 1, that shared lack of interest earns you nothing. If one of you gives 5 and the other 3, chess adds 2 to the numerator and 4 to the denominator.",
  "Ortak ilgi için en az sekiz konuya ikinizin de yanıt vermesi gerekir. Ortak maddelerin hepsi iki kişide de en düşük puandaysa ilgi boyutu hesaplanmaz. Sosyal ritimde birlikte yanıtlanmış en az iki madde gerekir.":
    "Shared interests need at least eight topics answered by both of you. If every shared item is at the lowest rating for both people, the interest dimension isn't calculated. Social rhythm needs at least two items you've both answered.",
  "Fikir ayrılığına ikiniz de açık mısınız?":
    "Are you both open to disagreement?",
  "Sohbetin ortak zeminini değerlendiririz. Fikir ayrılığına açıklıkta iki kişinin düşük olan puanını kullanırız. Ortak merak alanlarında ilgi örtüşmesine bakarız. Bu model zekâyı ölçmez.":
    "We look at the common ground for conversation. For openness to disagreement, we use the lower of the two scores. For shared curiosities, we look at overlapping interests. This model doesn't measure intelligence.",
  "Birinizin açıklık puanı 5, diğerinizinki 2 ise bu boyutun puanı 25 olur. İkiniz de 2 verdiğinizde de sonuç 25’tir. Burada salt benzerlik ödüllendirilmez.":
    "If one of you scores 5 on openness and the other 2, this dimension scores 25. If you both give 2, it's still 25. Similarity alone isn't rewarded here.",
  "İki yönde de en az iki sohbet beklentisi karşılaştırılabiliyorsa toleranslı örtüşmelerin yön ortalamalarını harmonik ortalamayla birleştiririz. Aksi halde en az dört ortak yanıttan sohbet tarzı benzerliğine bakarız.":
    "If at least two conversation expectations can be compared in both directions, we combine the direction averages of the tolerance-based matches with a harmonic mean. Otherwise, we look at conversation-style similarity across at least four shared answers.",
  "İşin hangi bölümlerini üstlenebilirsiniz?":
    "Which parts of the work can you cover?",
  "Altı proje rolünün her biri için ikinizin verdiği puanlardan yüksek olanı alıp bu altı değerin ortalamasını 0–100 aralığına taşırız. Böylece ikilinin birlikte ne kadar işi kapsayabildiğine bakarız.":
    "For each of the six project roles, we take the higher of your two ratings and rescale the average of those six values to 0–100. That shows how much of the work the pair can cover together.",
  "Bir role biriniz 5, diğeriniz 2 verirse o rol tam katkı yapar. İkiniz de 5 verirseniz katkı aynıdır. İkiniz de 1 verirseniz o rol boş kalır.":
    "If one of you rates a role 5 and the other 2, that role counts in full. If you both give 5, the contribution is the same. If you both give 1, the role stays uncovered.",
  "Rol dağılımını hesaplamak için ikiniz de altı rolü yanıtlamalısınız. Zaman ve taahhüt ile çalışma temposunda ise yanıtlarınız birbirine yaklaştıkça puan artar. Bu karşılaştırma beceri sınavı değildir.":
    "To calculate role coverage, you both need to answer all six roles. For time and commitment and for working pace, the score rises as your answers get closer. This comparison isn't a skills test.",
  "Ana sayfaya dön ↗": "Back to home ↗",
  "Bilimsel yöntem": "Scientific method",
  "Uyumu nasıl <em>ölçüyoruz?</em>": "How do we <em>measure</em> fit?",
  "Aynı şeylere güldüğün biriyle çalışma tempon farklı olabilir. Bu yüzden dört bağlantı türü için farklı sorular ve ayrı hesaplar kullanıyoruz.":
    "You might laugh at the same things as someone and still work at a different pace. That's why we use different questions and separate calculations for four kinds of connection.",
  "Endeks, verdiğiniz yanıtların seçtiğiniz konuda ne kadar örtüştüğünü 0–100 arasında özetler. Örneğin 80 puan, ilişkinin %80 olasılıkla başarılı olacağı anlamına gelmez.":
    "The index summarizes, from 0 to 100, how much your answers overlap in the area you chose. A score of 80, for example, doesn't mean an 80% chance the relationship will work.",
  "Bir örnek": "An example",
  "Başlangıç ağırlıkları": "Starting weights",
  "%{0}": "{0}%",
  "Hesaplanabilen boyutların ağırlıklarını toplayarak kapsamı buluruz. Genel puan, bu boyutların ağırlıklı ortalamasıdır. Örneğin 25 ve 20 ağırlıklı iki boyutta 80 ve 60 alırsanız kapsam 45, puan ise yuvarlandığında 71 olur.":
    "Coverage is the sum of the weights of the dimensions we can calculate. The overall score is the weighted average of those dimensions. For example, if you score 80 and 60 on two dimensions weighted 25 and 20, coverage is 45 and the score rounds to 71.",
  "Kapsam eşiği {0}/100.": "Coverage threshold {0}/100.",
  "Bu eşiğin altında genel puanı göstermeyiz.":
    "Below this threshold we don't show an overall score.",
  "Keşifte kesin şartlar iki yönde filtre olarak uygulanır. Davetlerde yaş, şehir ve cinsiyet filtresi uygulanmaz.":
    "In Discover, dealbreakers act as filters in both directions. Invites don't apply age, city or gender filters.",
  "Bu modda kapsam eşiğine ulaşmayan ikililer keşifte birbirine önerilmez. Romantik tercihler hesaba katılmaz.":
    "In this mode, pairs below the coverage threshold aren't suggested to each other in Discover. Romantic preferences aren't used.",
  "Ağırlıklar ve eşikler İkiva’nın başlangıç varsayımlarıdır. Bunları gerçek ilişki sonuçlarıyla henüz doğrulamadık. Kapsam, karşılaştırmaya ne kadar bilgi girdiğini gösterir. İstatistiksel güven düzeyi vermez.":
    "The weights and thresholds are Ikiva's starting assumptions. We haven't yet validated them against real relationship outcomes. Coverage shows how much information went into a comparison; it isn't a statistical confidence level.",
  "Yanıtlarından ne çıkarıyoruz?": "What do we take from your answers?",
  "Temel değerlendirme yaklaşık beş dakika sürer. İlişki hedefleri, kişilik, değerler, ihtiyaçlar, sigara ve alkol tercihleri dahil en fazla 40 soru içerir. İlişki modeli sorusu ayrıca onayına bağlıdır. Sonradan eklediğin modüller atlasını genişletir.":
    "The core assessment takes about five minutes. It has at most 40 questions, covering relationship goals, personality, values, needs, and smoking and drinking preferences. The relationship-model question needs your separate consent. Modules you add later expand your atlas.",
  "Kişilik ve bağlanma": "Personality and attachment",
  "Big Five’ın beş boyutunu Mini-IPIP ile ölçüyoruz. Kısa formda her boyutta dört madde var. Kalan 30 maddeyi de yanıtlarsan 50 maddelik IPIP formuna geçiyoruz. Ters ifadelerde yanıtını 6’dan çıkarıyoruz. Türkçe çevirimizin yerel geçerliği sınanmadığı için toplumla kıyaslayan yüzdelikler vermiyoruz.":
    "We measure the five Big Five traits with the Mini-IPIP: four items per trait in the short form. If you also answer the remaining 30 items, we switch to the 50-item IPIP form. For reverse-keyed items, we subtract your answer from 6. In English we use the original IPIP wording. Our Turkish translation hasn't been validated locally, and we haven't tested whether scores mean the same thing across the two languages, so we don't give percentiles against a population.",
  "Evli çiftleri inceleyen Dyrenforth ve arkadaşları, iki kişinin kendi özellikleri hesaba katıldığında kişilik benzerliğinin tatmindeki değişkenliğin %0,5’inden azını açıkladığını buldu. Bu bulgu yeni tanışan iki kişinin geleceğini söylemez. Kişilik, bağlanma, duygular ve esneklik ile kişisel temel ihtiyaç puanların eşleşmede kullanılmaz. Romantik modun karşılıklı ilişki ihtiyaçları ayrı sorulardır.":
    "Studying married couples, Dyrenforth and colleagues found that once each partner's own traits were taken into account, personality similarity explained less than 0.5% of the variance in satisfaction. That finding says nothing about the future of two people who've just met. Your personality, attachment, emotions and flexibility, and personal basic-needs scores aren't used for matching. The mutual relationship needs in romantic mode are separate questions.",
  "Değerler ve öncelikler": "Values and priorities",
  "Schwartz’ın kuramından esinlenen on deneysel maddede her puandan kendi ortalamanı çıkarıyoruz. Sonra iki kişinin değer profilleri arasındaki kosinüs benzerliğini 0–100 aralığına dönüştürüyoruz. Her değere aynı puanı verdiğinde öncelik farkı oluşmaz ve bu alan hesaplanmaz.":
    "Across ten experimental items inspired by Schwartz's theory, we subtract your own average from each rating. Then we convert the cosine similarity between two people's value profiles to a 0–100 range. If you give every value the same rating, there are no priorities to compare and this area isn't calculated.",
  "İçgörülerin sınırları": "Limits of the insights",
  "Atlasındaki açıklamalar yanıtlarına göre çalışan kurallarla üretilir. Araştırma bulgularını, kuramsal açıklamaları ve sana yönelik yorumları ayrı etiketlerle gösteriyoruz. Uygulamaya özgü sorular deneysel. Sonuçlar klinik tanı veya psikolojik danışmanlık yerine geçmez.":
    "The notes in your atlas come from rules applied to your answers. We label research findings, theoretical explanations and our own interpretations separately. Ikiva's own questions are experimental. Results are not a clinical diagnosis and don't replace psychological counseling.",
  "Birlikte ne görürsünüz?": "What do you see together?",
  "Gönderen, türü seçip bağlantıyı oluşturduğunda paylaşımı onaylar. Alıcı kabul edince ortak rapor açılır. Romantik raporda aynı konuda en az üç ortak yanıt varsa ayrıca bir sohbet önerisi görebilirsiniz. Bu özet endeksi değiştirmez. Tek tek cevaplarınız paylaşılmaz. İptal ederseniz rapor ikiniz için de kapanır.":
    "The sender chooses a mode and agrees to share when creating the link. The report opens when the recipient accepts. Romantic reports can also suggest a conversation when you both answer at least three questions on a topic. This summary does not change the index. Individual answers stay private. Cancelling closes the report for both of you.",
  "Keşifte her mod ayrı açılır. Mesafe, adayların gösterim sırasını etkiler. Düşünce kartları sohbet başlatmak içindir ve puana girmez.":
    "Each mode is turned on separately in Discover. Distance affects the order people are shown in. Thought cards are for starting conversations and don't affect any score.",
  Kaynaklar: "Sources",
  "Bu çalışmalar ölçüm ve tasarım tercihlerimize yön verdi. İkiva’nın eşleştirme modellerinin başarısını doğrudan sınamıyorlar.":
    "These studies shaped our measurement and design choices. They don't directly test how well Ikiva's matching models work.",
  "IPIP · özgün maddeler ve anahtar": "IPIP · original items and key",
  "Schwartz · temel değerler": "Schwartz · basic human values",
  "Dyrenforth ve arkadaşları · kişilik benzerliği":
    "Dyrenforth et al. · personality similarity",
  "Joel ve arkadaşları · ilk çekim": "Joel et al. · initial attraction",
  "Joel ve arkadaşları · mevcut çiftler": "Joel et al. · established couples",
  "Donnellan ve arkadaşları · Mini-IPIP": "Donnellan et al. · Mini-IPIP",
  "Mini-IPIP · anahtar": "Mini-IPIP · scoring key",
  "Eastwick ve arkadaşları · ideal partner tercihleri":
    "Eastwick et al. · ideal partner preferences",
  "Leikas ve arkadaşları · değer ve kişilik benzerliği":
    "Leikas et al. · value and personality similarity",
  "İkiva’ya dön": "Back to Ikiva",

  // app/kunye · künye
  "{0} henüz girilmedi": "{0} not provided yet",
  "Veri sorumlusu ve içerik sağlayıcı: {0}":
    "Data controller and content provider: {0}",
  "Ad soyad": "Full name",
  "Adres: {0}": "Address: {0}",
  Adres: "Address",
  "İletişim: {0}": "Contact: {0}",
  "İletişim adresi": "Contact address",
  "Bu metnin çevirisi kolaylık için sunulur. Türkçe metinle fark olursa Türkçe metin geçerlidir.":
    "This translation is provided for convenience. If it differs from the Turkish text, the Turkish text prevails.",

  // app/gizlilik · aydınlatma metni
  "Gizlilik | İkiva": "Privacy | Ikiva",
  "Kayıtsız profil": "Profile without an account",
  "30 gün kullanılmayınca günlük temizlikte silinir.":
    "Deleted in the daily cleanup after 30 days without use.",
  "Hesap, profil ve cevaplar": "Account, profile and answers",
  "Profilini silene kadar.": "Until you delete your profile.",
  "Mesajlar, eşleşmeler, şikâyetler": "Messages, matches, reports",
  "Taraflardan biri profilini silince birlikte silinir.":
    "Deleted together when either person deletes their profile.",
  "Araştırma kayıtları": "Research records",
  "İznini geri alınca veya profilini silince.":
    "When you withdraw permission or delete your profile.",
  "Hassas tercihler": "Sensitive preferences",
  "Açık rızanı geri alınca hemen silinir.":
    "Deleted immediately when you withdraw your explicit consent.",
  "Erişim (trafik) kayıtları": "Access (traffic) logs",
  "1 yıl, sonra silinir.": "1 year, then deleted.",
  "KVKK başvuruları": "KVKK requests",
  "Yanıtlandıktan 1 yıl sonra silinir.":
    "Deleted 1 year after they're answered.",
  "İmha kayıtları": "Deletion records",
  "Ne zaman ve neden silindiği 3 yıl tutulur. Hangi profil olduğu 35 gün sonra silinir. İçerik tutulmaz.":
    "When and why something was deleted is kept for 3 years. Which profile it was is deleted after 35 days. No content is kept.",
  "Şifreli günlük yedekler": "Encrypted daily backups",
  "30 gün, sonra silinir.": "30 days, then deleted.",
  "Hesabı ve profili oluşturmak, uyum analizini yapmak, keşifte uygun kişileri göstermek, eşleşme ve mesajlaşmayı sağlamak: <b>sözleşmenin kurulması ve ifası için gerekli olması (KVKK m.5/2-c)</b>. Sözleşme, kayıtta kabul ettiğin <a>Kullanım Koşullarıdır</a>.":
    "Creating your account and profile, running the compatibility analysis, showing suitable people in Discover, and enabling matches and messaging: <b>necessary for the formation and performance of a contract (KVKK Art. 5/2-c)</b>. The contract is the <a>Terms of Use</a> you accept when signing up.",
  "Görmek istediğin cinsiyet ve ilişki modeli cevabın (cinsel hayata ilişkin özel nitelikli veri sayılabilir): <b>açık rızan (KVKK m.6/3)</b>. Rıza isteğe bağlıdır, vermezsen bu iki tercih boş kalır ve hizmetin geri kalanı aynen çalışır. Rızanı profilinden istediğin an geri alabilirsin, o zaman bu cevaplar silinir.":
    "The gender you want to see and your relationship-model answer (which may count as special category data about sex life): <b>your explicit consent (KVKK Art. 6/3)</b>. Consent is optional. If you don't give it, these two preferences stay empty and the rest of the service works the same. You can withdraw consent from your profile at any time, and these answers are then deleted.",
  "Araştırmaya katılım (öneri sırası, puanlar, buluşma ve iletişim değerlendirmeleri): <b>açık rızan (KVKK m.5/1)</b>. Profilinden kapatınca ilgili kayıtlar silinir.":
    "Taking part in research (suggestion order, scores, date and communication ratings): <b>your explicit consent (KVKK Art. 5/1)</b>. When you turn it off in your profile, the related records are deleted.",
  "Kötüye kullanımı önlemek, şikâyetleri incelemek, hız sınırı ve güvenlik: <b>temel hak ve özgürlüklerine zarar vermemek kaydıyla meşru menfaat (KVKK m.5/2-f)</b>.":
    "Preventing abuse, reviewing reports, rate limiting and security: <b>legitimate interest, provided it doesn't harm your fundamental rights and freedoms (KVKK Art. 5/2-f)</b>.",
  "Erişim kayıtlarını 1 yıl saklamak ve yetkili makamların kanuni taleplerini karşılamak: <b>kanunlarda öngörülme ve hukuki yükümlülük (KVKK m.5/2-a ve ç; 5651 sayılı Kanun m.5)</b>.":
    "Keeping access logs for 1 year and responding to lawful requests from the authorities: <b>required by law and a legal obligation (KVKK Art. 5/2-a and ç; Law No. 5651 Art. 5)</b>.",
  "KVKK başvurularını yanıtlamak ve imha kaydını tutmak: <b>hukuki yükümlülük (KVKK m.5/2-ç, m.13)</b>.":
    "Answering KVKK requests and keeping deletion records: <b>legal obligation (KVKK Art. 5/2-ç, Art. 13)</b>.",
  "Kişisel verilerin işlenmesine ilişkin aydınlatma metni":
    "Privacy notice on the processing of personal data",
  "İkiva · 18+ · Sürüm {0}": "Ikiva · 18+ · Version {0}",
  "Bu metin 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) madde 10 uyarınca, İkiva'yı kullandığında verilerinin nasıl işlendiğini anlatır.":
    "Under Article 10 of Türkiye's Personal Data Protection Law No. 6698 (KVKK), this notice explains how your data is processed when you use Ikiva.",
  "Hangi verileri, nasıl topluyoruz": "What data we collect, and how",
  "Verileri, sitedeki formlara elektronik olarak yazdıkların ve sunucunun bağlantı sırasında otomatik tuttuğu kayıtlar yoluyla topluyoruz:":
    "We collect data electronically through what you enter in the site's forms and through logs the server records automatically during a connection:",
  "Profil: takma ad, yaşından hesaplanan yaklaşık doğum tarihi, şehir, isteğe bağlı ülke, cinsiyetin, tanıtım, ilgi alanları, ayarların.":
    "Profile: nickname, an approximate birth date calculated from your age, city, optional country, your gender, bio, interests and settings.",
  "Değerlendirme cevapları: kişilik, değerler, ilişki beklentileri, iletişim ve yaşam tarzı soruları.":
    "Assessment answers: questions on personality, values, relationship expectations, communication and lifestyle.",
  'İsteğe bağlı keşif modülleri: düşünme tarzı, ilgi alanları, mizah, yaşam amaçları ve birlikte üretme tarzı. "Duygular ve esneklik" ile "Temel ihtiyaçlar" cevapları yalnız sana görünür, hiçbir eşleşmede ve karşılaştırma raporunda kullanılmaz. Din ve siyasi görüş sorulmaz.':
    'Optional modules: thinking style, interests, humor, life goals and how you like to build things with others. Answers to "Emotions and flexibility" and "Basic needs" are visible only to you and are never used in matching or comparison reports. We don\'t ask about religion or political views.',
  "Hesap: kullanıcı adı, şifreden cihazında türetilen doğrulama kaydı, kurtarma anahtarının özeti, oturum çerezi. Şifrenin kendisi sunucuya gelmez.":
    "Account: username, a verification record derived from your password on your device, a hash of your recovery key, and a session cookie. Your password itself never reaches the server.",
  "Kullanım: beğeni ve geçişler, eşleşmeler, mesajlar, şikâyetler, isteğe bağlı reveal fotoğrafı, KVKK başvuruların.":
    "Usage: likes and passes, matches, messages, reports, the optional reveal photo, and your KVKK requests.",
  "Erişim kaydı: IP adresi, tarih ve saat, istenen sayfa, işlem ve sonucu. Çerezler ve adres satırındaki parametreler kayda yazılmaz.":
    "Access log: IP address, date and time, the page requested, the action and its result. Cookies and URL parameters aren't logged.",
  "Yaş beyanı kimlik doğrulaması sağlamaz. Hassas bilgileri ve başka kişilerin verilerini serbest metin alanlarına yazma.":
    "Stating your age doesn't verify your identity. Don't write sensitive information or other people's data in free-text fields.",
  "Amaçlar ve hukuki sebepler": "Purposes and legal grounds",
  "Otomatik analiz": "Automated analysis",
  "Uyum endeksi ve keşif sırası cevaplarından otomatik olarak hesaplanır. Kesin şart olarak işaretlediğin tercihlere uymayan kişiler birbirine gösterilmez. Kişilik puanları eşleşmeye katılmaz. Otomatik analizle aleyhine bir sonuç çıktığını düşünüyorsan itiraz edebilirsin.":
    "The compatibility index and Discover order are calculated automatically from your answers. People who don't meet the preferences you marked as dealbreakers aren't shown to each other. Personality scores aren't used for matching. If you think automated analysis produced a result against you, you can object.",
  "Kimler görür, kime aktarılır": "Who sees it, and who it's shared with",
  "Diğer üyeler: keşfi açarsan takma ad, yaş, şehir ve belirttiysen ülke, tanıtım, ilgi alanları ve karşılıklı uyum özeti; eşleşince mesajların ve reveal fotoğrafın. Ham cevapların gösterilmez, ama uyum notlarından bazı tercihlerin çıkarılabilir.":
    "Other members: if you turn on Discover, your nickname, age, city and country (if you gave one), bio, interests and a summary of mutual fit; once you match, your messages and reveal photo. Your raw answers aren't shown, but some preferences could be inferred from the compatibility notes.",
  "Yeni karşılaştırma davetlerinde gönderen bağlantıyı oluştururken, bağlantıyı ilk kullanan kişi de kabul ederken paylaşımı onaylar. İki taraf birbirinin takma adını, düşünce kartlarını ve seçilen türde ortak raporu görebilir. Rapor boyut puanlarını, ortak eğilimleri ve ilgiler, amaçlar, mizah veya proje rolleri gibi konularda özetleri içerebilir. Tek tek cevaplar ve kişisel ölçek puanları gösterilmez. İki taraf da daveti iptal edebilir. İptal edildiğinde veya 7 günün sonunda rapor ikiniz için de kapanır.":
    "For new comparisons, the sender agrees to share when creating the link and the first recipient to accept agrees when accepting. Both can see each other’s display name, thought cards and the shared report in the selected mode. The report may include dimension scores, shared tendencies and summaries of interests, aims, humor or project roles. Individual answers and personal scale scores are not shown. Either person can cancel. The report closes for both on cancellation or after 7 days.",
  'Arkadaşlık, entelektüel ve proje keşfi: her biri ayrı açılır. Açtığın modda, o modu açmış ve yaş aralığınız karşılıklı uyan kişiler takma adını, yaşını, şehrini, tanıtımını, ilgi etiketlerini ve o moddaki uyum özetinizi görür. Romantik tercihlerin, kişilik, duygu ve ihtiyaç puanların bu modlarda kullanılmaz ve gösterilmez. "Yalnız kendi cinsiyetimden" seçeneği için profildeki cinsiyetin kullanılır. Engellediğin kişi seni hiçbir modda göremez.':
    "Friendship, intellectual and project Discover: each is turned on separately. In a mode you turn on, people who have also turned it on and whose age range mutually fits yours see your nickname, age, city, bio, interest tags and your fit summary in that mode. Your romantic preferences and your personality, emotion and needs scores aren't used or shown in these modes. The \"Only my own gender\" option uses the gender in your profile. Someone you block can't see you in any mode.",
  "Düşünce kartları: yazdığın en çok 3 kısa yanıt yalnız karşılıklı eşleştiğin ve karşılaştırmayı onayladığın kişilere görünür, keşifte gösterilmez ve hiçbir puana girmez. Şikâyet edilirse moderatör kartları görür ve kaldırabilir. Kartları istediğin an silebilirsin; hesabını silince kartlar da silinir. Sağlık, inanç veya siyasi görüş gibi bilgileri kartlara yazmamanı öneririz.":
    "Thought cards: your up to 3 short answers are visible only to people you've mutually matched with or whose comparison you've approved. They're not shown in Discover and don't affect any score. If they're reported, a moderator sees the cards and can remove them. You can delete your cards at any time, and they're deleted with your account. We recommend not writing about health, beliefs or political views on your cards.",
  "Barındırma sağlayıcısı: İkiva, Sunucun Bilgi İletişim Teknolojileri (ViHyper) tarafından İstanbul'daki veri merkezinde sağlanan sanal sunucuda çalışır. Sağlayıcı veri işleyen olarak altyapıyı sunar, hizmet paketi kapsamında sunucunun haftalık yedeğini alır ve teknik destek talebinde sunucuya erişebilir. Bu yedeklerin saklama süresi sağlayıcının hizmet koşullarına bağlıdır.":
    "Hosting provider: Ikiva runs on a virtual server provided by Sunucun Bilgi İletişim Teknolojileri (ViHyper) in a data center in Istanbul. As data processor, the provider supplies the infrastructure, takes a weekly backup of the server as part of its service package, and can access the server when handling a technical support request. How long these backups are kept depends on the provider's terms of service.",
  "Yetkili kamu kurum ve kuruluşları ile yargı mercileri: yalnız kanuni talep olduğunda ve talep edilen kadarıyla.":
    "Authorized public bodies and courts: only when there's a lawful request, and only as much as is requested.",
  "Kişisel veriler yurt dışına aktarılmaz. Alan adının DNS kaydı Cloudflare'de tutulur, sayfa istekleri ve veriler Cloudflare'den geçmez. Kaynak kodu GitHub'da tutulur ve kişisel veri içermez. Hizmet 16 Aralık 2026'ya kadar Cloudflare, Inc. altyapısında çalıştı ve o tarihe kadarki veriler Türkiye dışındaki sunucularda işlenmiş olabilir. Bu veriler Türkiye'deki sunucuya taşındı. Taşıma sırasında veritabanı kopyası şifreli bağlantıyla, yalnız aktarım süresince GitHub'ın yurt dışındaki geçici bir sunucusundan geçti ve orada saklanmadı. Eski altyapıdaki kopyalar silinecek.":
    "Personal data isn't transferred abroad. The domain's DNS record is kept at Cloudflare; page requests and data don't pass through Cloudflare. The source code is kept on GitHub and contains no personal data. Until December 16, 2026, the service ran on Cloudflare, Inc. infrastructure, and data up to that date may have been processed on servers outside Türkiye. That data has been moved to the server in Türkiye. During the move, a copy of the database passed over an encrypted connection through a temporary GitHub server abroad, only for the duration of the transfer, and wasn't stored there. Copies on the old infrastructure will be deleted.",
  "Saklama süreleri": "Retention periods",
  "Profilini sildiğinde aktif veritabanındaki bağlantılı kayıtlar hemen silinir. Yedekler kendi sürelerinin sonunda kendiliğinden silinir; bir yedekten geri dönülürse silinmiş profiller yeniden silinir. Bağlantı Let's Encrypt sertifikasıyla şifrelenir, yedekler şifreli tutulur.":
    "When you delete your profile, the linked records in the live database are deleted immediately. Backups delete themselves at the end of their retention period; if a backup is ever restored, deleted profiles are deleted again. Connections are encrypted with a Let's Encrypt certificate, and backups are stored encrypted.",
  "Reveal fotoğrafı": "Reveal photo",
  "İsteğe bağlı. Yüklemeden önce cihazında küçültülür ve konum gibi dosya bilgileri silinir. Sadece karşılıklı eşleştiğin kişi, eşleşmeden 10 dakika sonra ve ikiniz de fotoğraf eklediyseniz görür. Şikâyet edilen fotoğrafı moderasyon görebilir ve kaldırabilir. Karşı tarafın ekran görüntüsü almasını engelleyemeyiz.":
    "Optional. It's resized on your device before upload, and file details such as location are removed. Only someone you've mutually matched with can see it, 10 minutes after matching and only if you've both added a photo. Moderators can see and remove a reported photo. We can't stop the other person from taking a screenshot.",
  Mesajlar: "Messages",
  "Yazışmalar sunucuda saklanır, model eğitimine girmez ve uçtan uca şifreli değildir. Moderasyon yalnız şikâyet metnini ve fotoğraf şikâyetinde ilgili fotoğrafı görür.":
    "Conversations are stored on the server, aren't used to train models, and aren't end-to-end encrypted. Moderators see only the text of a report and, for a photo report, the photo in question.",
  "Hakların ve başvuru": "Your rights and how to apply",
  "KVKK madde 11 uyarınca verilerinin işlenip işlenmediğini öğrenme, işlendiyse bilgi isteme, amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlendiyse düzeltilmesini, şartları oluştuğunda silinmesini veya yok edilmesini ve bu işlemlerin aktarılan kişilere bildirilmesini isteme, yalnız otomatik sistemlerle analiz edilmesi sonucu aleyhine çıkan sonuca itiraz etme ve kanuna aykırı işleme nedeniyle zararının giderilmesini isteme hakların var.":
    "Under KVKK Article 11, you have the right to learn whether your data is processed and, if so, to request information about it; to learn the purpose of processing and whether it's used accordingly; to know the third parties it's transferred to; to ask for it to be corrected if incomplete or inaccurate, and to be deleted or destroyed when the conditions are met, and for these actions to be notified to those it was transferred to; to object to a result against you that arises solely from analysis by automated systems; and to claim compensation for damage caused by unlawful processing.",
  "Başvurunu profil sayfandaki “KVKK başvurusu” bölümünden yapabilirsin; yanıt aynı yerde görünür. Profilin yoksa veya ona ulaşamıyorsan yukarıdaki adrese yazılı olarak başvurabilirsin. Başvuruları en geç 30 gün içinde ücretsiz yanıtlarız. Verilerini indirmek ve profilini silmek için profil sayfasındaki düğmeler beklemeden çalışır. Başvuruda şifre veya kurtarma anahtarı paylaşma. Yanıttan memnun kalmazsan Kişisel Verileri Koruma Kurulu'na şikâyette bulunabilirsin.":
    "You can apply from the “KVKK request” section of your profile page; the reply appears in the same place. If you don't have a profile or can't access it, you can apply in writing to the address above. We answer requests free of charge within 30 days at the latest. The buttons on your profile page for downloading your data and deleting your profile work right away. Don't share your password or recovery key in a request. If you're not satisfied with the reply, you can complain to Türkiye's Personal Data Protection Board (KVKK Board).",
  "Ana sayfa": "Home",

  // app/kosullar · kullanım koşulları
  "Kullanım Koşulları | İkiva": "Terms of Use | Ikiva",
  Hizmet: "The service",
  "İkiva ücretsiz, bireysel olarak geliştirilen bir kişilik ve ilişki uyumu platformudur. Değerlendirme, uyum analizi, keşif, eşleşme ve mesajlaşma sunar.":
    "Ikiva is a free, independently developed platform for personality and relationship compatibility. It offers assessment, compatibility analysis, discovery, matching and messaging.",
  "Uyum endeksi, iki kişinin beyanlarının karşılıklı örtüşmesinin özetidir. İlişkinin tutacağına dair bir tahmin, psikolojik tanı veya profesyonel danışmanlık değildir. Bir eşleşme veya ilişki sonucu garanti etmeyiz.":
    "The compatibility index summarizes how two people's self-reports overlap. It isn't a prediction that a relationship will last, a psychological diagnosis or professional counseling. We don't guarantee any match or relationship outcome.",
  "Hizmet geliştirme aşamasındadır. Özellikleri değiştirebilir, geçici olarak durdurabilir veya makul bir süre önceden duyurarak sonlandırabiliriz.":
    "The service is under development. We may change features, pause them temporarily, or end the service after giving reasonable advance notice.",
  "Kimler kullanabilir": "Who can use it",
  "İkiva yalnız 18 yaşını doldurmuş kişiler içindir. Yaşını doğru beyan etmen gerekir.":
    "Ikiva is only for people who are 18 or older. You must state your age truthfully.",
  "Her kişi yalnız bir profil kullanır. Başkası adına veya sahte kimlikle profil açılamaz.":
    "Each person uses only one profile. You can't create a profile on someone else's behalf or under a fake identity.",
  Kurallar: "Rules",
  "Taciz, tehdit, nefret söylemi, ayrımcılık, müstehcenlik ve cinsel içerik paylaşılamaz.":
    "Harassment, threats, hate speech, discrimination, obscenity and sexual content aren't allowed.",
  "Reşit olmayanlara ilişkin her türlü cinsel içerik kesinlikle yasaktır ve yetkili makamlara bildirilir.":
    "Any sexual content involving minors is strictly prohibited and will be reported to the authorities.",
  "Başkalarının kişisel verilerini, fotoğrafını veya yazışmalarını izinsiz paylaşamazsın. Reveal fotoğrafı sana ait olmalı ve seni göstermeli.":
    "You can't share other people's personal data, photos or messages without permission. Your reveal photo must be yours and must show you.",
  "Reklam, dolandırıcılık, para isteme, toplu mesaj ve otomatik araçlarla kullanım yasaktır.":
    "Advertising, scams, asking for money, mass messaging and use through automated tools are prohibited.",
  "Hukuka aykırı içerik ve davranışlar yasaktır.":
    "Unlawful content and behavior are prohibited.",
  "Şikâyet ve moderasyon": "Reports and moderation",
  "Kurallara aykırı bir profil, mesaj veya fotoğrafı uygulama içinden şikâyet edebilir ya da aşağıdaki iletişim adresine bildirebilirsin.":
    "You can report a profile, message or photo that breaks the rules from within the app, or by writing to the contact address below.",
  "Şikâyetleri inceleriz. Gerekirse içeriği kaldırır, profili geçici olarak askıya alır veya kapatırız. Hukuka aykırı içerik bize bildirildiğinde 5651 sayılı Kanun uyarınca yayından kaldırılır.":
    "We review reports. Where needed, we remove content, temporarily suspend a profile or close it. Unlawful content reported to us is taken down in accordance with Law No. 5651.",
  Güvenliğin: "Your safety",
  "Tanımadığın biriyle buluşurken kalabalık bir yer seç, bir yakınına haber ver ve kişisel bilgilerini aceleyle paylaşma.":
    "When meeting someone new, choose a busy place, let someone close to you know, and don't rush to share personal details.",
  "Karşı tarafın ekran görüntüsü almasını teknik olarak engelleyemeyiz.":
    "We can't technically prevent the other person from taking screenshots.",
  "Hesabın sona ermesi": "Ending your account",
  "Profilini istediğin an profil sayfasından silebilirsin.":
    "You can delete your profile from your profile page at any time.",
  "Bu koşulları ağır veya tekrar eden biçimde ihlal eden profilleri kapatabiliriz.":
    "We may close profiles that seriously or repeatedly violate these terms.",
  "Kayıtsız profiller 30 gün kullanılmayınca silinir.":
    "Profiles without an account are deleted after 30 days without use.",
  Sorumluluk: "Liability",
  "Hizmeti özenle sunarız, ancak kesintisiz veya hatasız çalışacağını taahhüt edemeyiz.":
    "We provide the service with care, but we can't promise it will run without interruption or errors.",
  "Üyelerin birbirleriyle paylaştıkları içerikten ve kendi aralarındaki ilişkilerden, kanunun izin verdiği ölçüde sorumlu değiliz. Kast ve ağır ihmalden doğan sorumluluk saklıdır.":
    "To the extent permitted by law, we're not responsible for content members share with each other or for the relationships between them. Liability for intent and gross negligence is reserved.",
  "Kişisel veriler": "Personal data",
  "Verilerini nasıl işlediğimizi aydınlatma metninde anlatıyoruz. Görmek istediğin cinsiyet ve ilişki modeli gibi hassas tercihler yalnız ayrıca verdiğin açık rızayla işlenir.":
    "We explain how we process your data in the privacy notice. Sensitive preferences such as the gender you want to see and your relationship model are processed only with your separate explicit consent.",
  "Değişiklikler ve uygulanacak hukuk": "Changes and governing law",
  "Bu koşulları değiştirirsek önemli değişiklikleri bir sonraki girişinde gösterir ve onayını isteriz.":
    "If we change these terms, we'll show you the important changes the next time you sign in and ask for your agreement.",
  "Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır. Tüketici olarak kanunun sana tanıdığı başvuru yolları saklıdır.":
    "These terms are governed by the laws of the Republic of Türkiye. Your rights of recourse as a consumer under the law are reserved.",
  "Aydınlatma metni": "Privacy notice",
};
