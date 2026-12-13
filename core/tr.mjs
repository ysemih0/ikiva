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
export const sections = [
  big.map((x) => x.label),
  values,
  goals,
  ideas,
  needs,
  life,
  attachment,
];
export const names = [
  "Kişilik",
  "Değerler",
  "Yaşam hedefleri",
  "Zihin ve sohbet",
  "İlişki ihtiyaçları",
  "Yaşam tarzı",
  "Bağlanma",
];
export const intros = [
  "Genelde nasıl biri olduğunu düşün. İfadeler seni ne kadar doğru tarif ediyor?",
  "Hayatına yön veren ilkeleri birbirine göre değerlendir. Sence ne kadar önemli?",
  "Kendi yönünü ve karşındaki insanda aradığını ayrı seç.",
  "Gündelik hayatında bu davranışa ne kadar yer veriyorsun? Bu bir zekâ testi değil.",
  "İlişkide ne sunarsın ve karşı taraftan ne beklersin?",
  "Tipik bir haftanı düşün. Alışkanlıklarına ne kadar yer verirsin?",
  "Yakın ilişkilerinde bu ifadeler seni ne kadar anlatıyor? Bu bölüm yalnız sana görünür.",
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
