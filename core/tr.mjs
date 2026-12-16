export const traits = [
  "Dışadönüklük",
  "Uyumluluk",
  "Sorumluluk",
  "Duygusal denge",
  "Deneyime açıklık · fikirler",
];
export const endpoints = [
  [
    "Daha sakin ortamlarda geri planda kalmak",
    "Kalabalıkta konuşma başlatmak ve dikkat çekmek",
  ],
  [
    "Başkalarının duygularına daha az odaklanmak",
    "Başkalarının duygularını fark etmek ve zaman ayırmak",
  ],
  [
    "Planları açık bırakmak ve işleri ertelemek",
    "Ayrıntıları izlemek ve işleri zamanında bitirmek",
  ],
  [
    "Stres ve duygu değişimlerini daha sık yaşamak",
    "Gerginlik sırasında sakin kalmak",
  ],
  [
    "Soyut fikirlerle daha az zaman geçirmek",
    "Kavramlar üzerine düşünmek ve fikir üretmek",
  ],
];
const rows = [
  "Ortamın neşesi benim.|Pek konuşmam.|İnsanların yanında rahat hissederim.|Geri planda kalırım.|Sohbet başlatırım.|Söyleyecek pek bir şeyim olmaz.|Davetlerde birçok farklı insanla konuşurum.|Dikkati üzerime çekmekten hoşlanmam.|İlgi odağı olmak beni rahatsız etmez.|Yabancıların yanında sessizim.",
  "Başkalarıyla pek ilgilenmem.|İnsanlara ilgi duyarım.|İnsanlara hakaret ederim.|Başkalarının duygularına anlayış gösteririm.|Başkalarının sorunları ilgimi çekmez.|Yufka yürekliyim.|Başkalarını pek umursamam.|Başkalarına zaman ayırırım.|Başkalarının duygularını ben de hissederim.|İnsanların kendilerini rahat hissetmelerini sağlarım.",
  "Her zaman hazırlıklıyım.|Eşyalarımı ortalıkta bırakırım.|Ayrıntılara dikkat ederim.|Ortalığı dağıtırım.|Günlük işleri hemen hallederim.|Eşyalarımı yerine koymayı sık sık unuturum.|Düzeni severim.|Sorumluluklarımdan kaçarım.|Bir programa uyarım.|İşimde çok titizim.",
  "Kolayca strese girerim.|Çoğu zaman rahatım.|Bir şeyleri dert ederim.|Nadiren keyifsiz hissederim.|Kolayca huzursuz olurum.|Kolayca üzülürüm.|Ruh hâlim çok değişir.|Sık sık duygu dalgalanmaları yaşarım.|Kolayca sinirlenirim.|Sık sık keyifsiz hissederim.",
  "Kelime dağarcığım geniştir.|Soyut fikirleri anlamakta zorlanırım.|Hayal gücüm canlıdır.|Soyut fikirler ilgimi çekmez.|Çok iyi fikirlerim vardır.|Hayal gücüm pek iyi değildir.|Bir şeyleri çabuk anlarım.|Zor kelimeler kullanırım.|Düşünüp taşınmaya zaman ayırırım.|Aklım fikirlerle doludur.",
];
const keys = [
  "+-+-+-+-+-",
  "-+-+-+-+++",
  "+-+-+-+-++",
  "-+-+------",
  "+-+-+-++++",
];
export const big = Array.from({ length: 50 }, (_, i) => {
  let t = i % 5,
    j = Math.floor(i / 5);
  return { label: rows[t].split("|")[j], t, reverse: keys[t][j] === "-" };
});
// Mini-IPIP (Donnellan ve ark., 2006): 50 maddelik IPIP setinin içinden seçilmiş 20 madde, alan başına 4.
// Değerler "0-i" katalog dizinidir, sıra uygulama sırasıdır (beş alan dönüşümlü). Anahtar: ipip.ori.org/MiniIPIPKey.htm
export const mini = [
  [0, 30, 5, 15],
  [16, 41, 31, 21],
  [22, 32, 27, 17],
  [38, 28, 8, 18],
  [14, 9, 19, 29],
];
export const values = [
  "Özerklik · kendi kararlarımı vermek",
  "Yenilik · bilinmeyeni denemek",
  "Haz · keyifli anlara yer açmak",
  "Başarı · hedeflerime ulaşmak",
  "Güç · kararlar üzerinde etkili olmak",
  "Güvenlik · istikrarlı bir hayat kurmak",
  "Gelenek · kuşaktan kuşağa aktarılanları yaşatmak",
  "Uyum · ortak kuralları gözetmek",
  "İyilikseverlik · yakınlarıma destek olmak",
  "Evrenselcilik · herkese ve doğaya adil davranmak",
];
export const attachment = [
  "Geç yanıt aldığımda aramızın açıldığını düşünürüm.",
  "Duygularımı partnerime açmaktan kaçınırım.",
  "Sevildiğimden emin olmak için tekrar tekrar sorarım.",
  "Destek almak yerine sıkıntılarımı kendime saklarım.",
  "Bir tartışmanın ayrılığa dönüşmesinden korkarım.",
  "Yakınlık arttığında araya mesafe koymak isterim.",
];
export const goals = [
  "İlişki amacı|Uzun süreli|Kısa süreli|Tanışıp görmek|Arkadaşlık",
  "Evlilik|İstiyorum|İstemiyorum|Kararsızım",
  "Çocuk sahibi olmak|İstiyorum|İstemiyorum|Kararsızım",
  "İlişki modeli|Tek eşli|Rızaya dayalı çoklu|Kararsızım",
  "Uzak mesafe|Açığım|Kapalıyım",
  "Gelecekte yaşamak istediğim yer|Büyük şehir|Küçük şehir|Kırsal|Yurt dışı",
];
export const ideas = [
  "Zor bir soruya sırf meraktan vakit ayırmak",
  "Soyut konular üzerine düşünmek",
  "Yeni şeyler öğrenmek",
  "Derin sohbetler etmek",
  "Fikir ayrılığında karşı tarafı dinlemek",
  "Yeni kanıtla fikrini değiştirmek",
  "Birlikte yeni fikirler araştırmak",
  "Kelime oyunlarıyla şakalaşmak",
];
export const needs = [
  "Duygularımı paylaşmak",
  "Diğerine kendi alanını bırakmak",
  "Birlikte zaman geçirmek",
  "Gün içinde mesajlaşmak",
  "Fiziksel yakınlık göstermek",
  "Zor bir günde duygusal destek vermek",
  "Sevgiyi sözle ifade etmek",
  "Sorunları hemen konuşmak",
  "Kıskançlık hissetsem de özel alana saygı göstermek",
  "Ortak işlerde sorumluluk almak",
  "Romantik jestler yapmak",
  "Geleceği birlikte planlamak",
];
export const life = [
  "Sosyal etkinliklere katılmak",
  "Ev dışında vakit geçirmek",
  "Geç saatlere kadar uyanık kalmak",
  "Spor yapmak",
  "Seyahat etmek",
  "Alkol kullanmak",
  "Sigara içmek",
  "Kariyeri önceliklendirmek",
  "Gelecek için birikim yapmak",
  "Günlük keyiflere para harcamak",
  "Evi düzenli tutmak",
  "Ekran başında zaman geçirmek",
  "Yalnız vakit geçirmek",
];
// Gruplar 7–13 (tr-2): isteğe bağlı keşif modülleri. Maddeler İkiva için yazıldı, adı geçen yapılardan
// esinlenir; yayımlanmış ölçek metni kopyalanmadı. Türkçe geçerlik çalışması yok: deneysel. [metin, alt boyut, ters]
// Kaynak yapılar ve kanıt düzeyi BILIM.md "Keşif modülleri".
export const thinking = [
  ["Zor bir problemi çözmeye çalışmak bana keyif verir.", "nfc", 0],
  ["Çok düşünmeyi gerektiren işlerden kaçınırım.", "nfc", 1],
  ["Bir şeyin nasıl işlediğini anlamadan rahat etmem.", "nfc", 0],
  [
    "Yeni bir fikirle karşılaşınca daha fazlasını öğrenmek isterim.",
    "curious",
    0,
  ],
  ["Cevabını bilmediğim bir soru beni araştırmaya iter.", "curious", 0],
  ["Bildiğim konuların dışına pek çıkmam.", "curious", 1],
  ["Güçlü bir karşı kanıt görürsem fikrimi değiştiririm.", "open", 0],
  ["Kendi görüşüme karşı en güçlü argümanı bilmek isterim.", "open", 0],
  [
    "Bir konuda kararımı verdiysem karşı görüşleri dinlemeye gerek görmem.",
    "open",
    1,
  ],
];
export const inner = [
  [
    "Zor duygular yaşarken bile benim için önemli olanı yapmaya devam edebilirim.",
    "flex",
    0,
  ],
  ["Rahatsız edici düşüncelere takılıp kalırım.", "flex", 1],
  ["Hoş olmayan bir duygunun geçmesini beklemeden adım atabilirim.", "flex", 0],
  ["Bir şeyi hissetmemek için yapmak istediklerimden vazgeçerim.", "flex", 1],
  ["Kötü giden bir duruma farklı bir açıdan bakmayı denerim.", "reframe", 0],
  [
    "Bir duygumu değiştirmek istediğimde durumu nasıl yorumladığımı değiştiririm.",
    "reframe",
    0,
  ],
  ["Ne hissettiğimi çoğu zaman kendime saklarım.", "hold", 0],
  ["Olumsuz duygularımı belli etmemeye çalışırım.", "hold", 0],
];
export const basics = [
  [
    "Yaptığım şeyleri gerçekten kendim seçiyormuşum gibi hissediyorum.",
    "autonomy",
    0,
  ],
  [
    "Çoğu şeyi mecbur olduğum için yapıyormuşum gibi hissediyorum.",
    "autonomy",
    1,
  ],
  ["Uğraştığım işlerde yetkin hissediyorum.", "competence", 0],
  ["Becerilerim konusunda sık sık yetersiz hissediyorum.", "competence", 1],
  ["Önem verdiğim insanlarla bağlı hissediyorum.", "relatedness", 0],
  ["Yakın ilişkilerimde kendimi yalnız hissediyorum.", "relatedness", 1],
];
export const humor = [
  ["Kelime oyunları ve zekice esprilerle çok gülerim.", "wit", 0],
  ["Absürt, saçma durumlar beni çok güldürür.", "absurd", 0],
  ["Kara mizahtan hoşlanırım.", "dark", 0],
  ["İğneleyici, alaycı şakalar yaparım.", "tease", 0],
  ["Ortamı yumuşatmak için insanları güldürmeye çalışırım.", "warm", 0],
  ["Moralim bozukken bile durumun komik yanını görebilirim.", "cope", 0],
];
export const aims = [
  ["Kendimi geliştirmek, yeni şeyler öğrenmek", "intrinsic", 0],
  ["Derin ve kalıcı ilişkiler kurmak", "intrinsic", 0],
  ["Topluma katkıda bulunmak", "intrinsic", 0],
  ["Sağlıklı ve dinç kalmak", "intrinsic", 0],
  ["Maddi olarak varlıklı olmak", "extrinsic", 0],
  ["Tanınmak, adımın bilinmesi", "extrinsic", 0],
  ["İmajıma ve görünüşüme özen göstermek", "extrinsic", 0],
  ["Kendi işimi ya da eserimi ortaya koymak", "create", 0],
  ["Özgür ve esnek bir hayat sürmek", "freedom", 0],
];
// Din ve siyaset bilerek yok: KVKK m.6 özel nitelikli veri.
export const interests = [
  "Bilim",
  "Matematik ve mantık",
  "Teknoloji ve yazılım",
  "Felsefe",
  "Psikoloji ve insan",
  "Tarih ve kültür",
  "Edebiyat ve yazı",
  "Sinema ve dizi",
  "Müzik",
  "Sanat ve tasarım",
  "Ekonomi ve girişim",
  "Spor ve hareket",
  "Oyunlar",
  "Doğa ve açık hava",
  "Yemek ve mutfak",
  "Seyahat ve diller",
].map((x) => [x, "interest", 0]);
export const work = [
  ["Yeni fikirler ve yönler üretirim.", "ideas", 0],
  ["Fikirleri çalışan bir ürüne ya da işe dönüştürürüm.", "build", 0],
  ["Planı, takvimi ve düzeni ben kurarım.", "organize", 0],
  ["İnsanlarla konuşur, ikna eder, bağlantı kurarım.", "outreach", 0],
  ["Veriye bakar, analiz eder, kararları sınarım.", "analyze", 0],
  ["Ayrıntıları cilalar, kaliteyi yükseltirim.", "polish", 0],
  ["Başlamadan önce ayrıntılı plan yaparım.", "plan", 0],
  ["Hızlıca deneyip sonradan düzeltmeyi severim.", "speed", 0],
  ["Belirsiz ve riskli işlere girmekten çekinmem.", "risk", 0],
  ["Bir projeye her hafta düzenli zaman ayırabilirim.", "time", 0],
  ["Bir yıldan uzun sürecek bir projeye hazırım.", "horizon", 0],
  ["Geri bildirimi dolaysız ve açık isterim.", "direct", 0],
];
// Grup numarası → madde listesi. Dizin değişmez: yeni madde yalnız sona eklenir.
export const modular = {
  7: thinking,
  8: inner,
  9: basics,
  10: humor,
  11: aims,
  12: interests,
  13: work,
};
export const roles = {
  ideas: "Fikir",
  build: "Uygulama",
  organize: "Düzen",
  outreach: "İletişim",
  analyze: "Analiz",
  polish: "Kalite",
};
export const sections = [
  big.map((x) => x.label),
  values,
  goals,
  ideas,
  needs,
  life,
  attachment,
  ...Object.values(modular).map((list) => list.map((x) => x[0])),
];
// "13-4" gibi iki haneli gruplar için: anahtarın ilk karakteri grup değildir.
export const group = (key) => +key.split("-")[0];
export const names = [
  "Kişilik",
  "Değerler",
  "Yaşam hedefleri",
  "Zihin ve sohbet",
  "İlişki ihtiyaçları",
  "Yaşam tarzı",
  "Bağlanma",
  "Düşünme tarzı",
  "Duygular ve esneklik",
  "Temel ihtiyaçlar",
  "Mizah",
  "Yaşam amaçları",
  "İlgi alanları",
  "Birlikte üretmek",
];
export const intros = [
  "Genelde nasıl biri olduğunu düşün. İfadeler seni ne kadar doğru tarif ediyor?",
  "Hayatına yön veren ilkeleri birbirine göre değerlendir. Sence ne kadar önemli?",
  "Kendi yönünü ve karşındaki insanda aradığını ayrı seç.",
  "Gündelik hayatında bu davranışa ne kadar yer veriyorsun? Bu bir zekâ testi değil.",
  "İlişkide ne sunarsın ve karşı taraftan ne beklersin?",
  "Tipik bir haftanı düşün. Alışkanlıklarına ne kadar yer verirsin?",
  "Yakın ilişkilerinde bu ifadeler seni ne kadar anlatıyor? Bu bölüm yalnız sana görünür.",
  "Fikirlerle nasıl uğraştığını düşün. Bu bir zekâ testi değil, doğru cevap yok.",
  "Zor duygularla genelde ne yaparsın? Yalnız sana görünür, eşleşmeyi etkilemez.",
  "Son birkaç haftanı düşün. Yalnız sana görünür; zamanla değişir, yeniden doldurabilirsin.",
  "Seni ne güldürür, nasıl şakalaşırsın?",
  "Önümüzdeki yıllarda bunlar senin için ne kadar önemli?",
  "Bu alanlar ne kadar ilgini çekiyor?",
  "Bir projede nasıl çalışırsın? Arkadaşınla ya da yeni biriyle birlikte üretmek için.",
];
export const hints = [
  "Bu cümle seni ne kadar anlatıyor?",
  "Hayatında bu ne kadar önemli?",
  "Sen ne istiyorsun, karşındakinden ne bekliyorsun?",
  "Günlük hayatında buna ne kadar yer veriyorsun?",
  "İlişkide sen ne kadar yaparsın, karşındakinden ne beklersin?",
  "Tipik bir haftanda buna ne kadar yer var?",
  "Yakın ilişkilerinde bu seni ne kadar anlatıyor? Sadece sen görürsün.",
  "Bu cümle seni ne kadar anlatıyor?",
  "Bu cümle seni ne kadar anlatıyor? Sadece sen görürsün.",
  "Son haftalarını düşün. Sadece sen görürsün.",
  "Bu cümle seni ne kadar anlatıyor?",
  "Senin için ne kadar önemli?",
  "Ne kadar ilgini çekiyor?",
  "Bir projede bu seni ne kadar anlatıyor?",
];
export const answerScales = {
  agree: [
    "Hiç doğru değil",
    "Pek doğru değil",
    "Ne doğru ne yanlış",
    "Oldukça doğru",
    "Çok doğru",
  ],
  importance: ["Önemsiz", "Az önemli", "Orta", "Önemli", "Çok önemli"],
  often: ["Hiç", "Az", "Orta", "Çok", "Çok fazla"],
  interest: ["Hiç", "Biraz", "Orta", "İlgimi çeker", "Tutkum"],
};
export const scaleOf = (g) =>
  g === 1 || g === 11
    ? answerScales.importance
    : g === 12
      ? answerScales.interest
      : g >= 3 && g <= 5
        ? answerScales.often
        : answerScales.agree;
// Schwartz'ın tanımlarından kısa, kendi sözlerimizle açıklamalar (değer sırası values ile aynı).
export const valueInfo = [
  "Düşüncede ve eylemde bağımsızlık: kendi yolunu seçmek, keşfetmek, üretmek.",
  "Heyecan, yenilik ve meydan okuma: hayatta çeşitlilik aramak.",
  "Keyif ve duyusal hoşnutluk: hayattan zevk almaya yer açmak.",
  "Toplumca değer verilen alanlarda yetkinlik göstererek kişisel başarı.",
  "Statü, saygınlık ve insanlar ya da kaynaklar üzerinde etki.",
  "Kişinin kendisi, ilişkileri ve toplum için güvenlik, istikrar, düzen.",
  "Kültürün ya da inancın getirdiği gelenek ve fikirlere saygı ve bağlılık.",
  "Başkalarını üzebilecek ya da kuralları çiğneyecek davranışlardan kaçınmak.",
  "Sık temas ettiğin insanların iyiliğini korumak ve artırmak.",
  "Bütün insanların ve doğanın iyiliği için anlayış, hoşgörü ve koruma.",
];
export const priority = ["Önemsiz", "Esnek", "Önemli", "Kesin şart"];
export const genders = [
  "Kadın",
  "Erkek",
  "İkili cinsiyet dışında",
  "Belirtmiyorum",
];
export const blank = {
  name: "",
  city: "",
  bio: "",
  tags: "",
  gender: 3,
  seek: [],
  min: 18,
  max: 99,
  ageWeight: 3,
  cityWeight: 0,
  visible: false,
  notify: true,
  research: false,
  tone: 0,
  answers: {},
  step: 0,
};
