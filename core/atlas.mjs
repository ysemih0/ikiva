import { profile, top } from "./model.mjs";
import {
  modular,
  values,
  traits,
  interests as interestList,
  roles,
} from "./tr.mjs";
// Kişisel atlas: keşif modüllerinin alt boyut puanları ve kural tabanlı içgörüler.
// Hiçbir puan norm, yüzdelik veya tanı değildir. Her içgörü kanıt düzeyini taşır:
//   bulgu: yayımlanmış araştırma bulgusu (kişiye değil, gruplara ilişkin ortalama ilişki)
//   kuram: yerleşik bir kuramdan çıkarım (yapı sağlam, bu kişiye uygulanışı sınanmadı)
//   yorum: İkiva'nın kendi yorumu ya da öneri (doğrulanmadı)
// Kurallar ve eşikler BILIM.md "Keşif modülleri" ve MATCHING_ALGORITHM.md "Atlas" içinde.
export const version = "atlas-0.1";
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const r1 = (x) => Math.round(x * 10) / 10;
const name = (i) => values[i].split(" · ")[0];

// Bir alt boyutun bütün maddeleri yanıtlandıysa 1–5 ortalaması, değilse null. Kısmi ortalama yok.
export function facets(p) {
  const out = {};
  for (const [g, list] of Object.entries(modular)) {
    const by = {};
    list.forEach(([, facet, rev], i) => {
      const x = p.answers[g + "-" + i]?.x;
      (by[facet] ||= []).push(x ? (rev ? 6 - x : x) : null);
    });
    for (const [facet, xs] of Object.entries(by))
      if (facet !== "interest" && list.filter((x) => x[1] === facet).length > 1)
        out[facet] = xs.every(Boolean) ? r1(mean(xs)) : null;
  }
  // Tek maddelik tercihler (mizah, yaşam amaçları, ilgi, proje) ayrı ayrı tutulur.
  const single = (g) =>
    modular[g].map((_, i) => p.answers[g + "-" + i]?.x || null);
  out.humor = Object.fromEntries(
    modular[10].map(([, f], i) => [f, single(10)[i]]),
  );
  out.aims = single(11);
  out.interests = single(12);
  out.work = Object.fromEntries(
    modular[13].map(([, f], i) => [f, single(13)[i]]),
  );
  const aim = (kind) => {
    const xs = modular[11]
      .map(([, f], i) => (f === kind ? out.aims[i] : 0))
      .filter((x) => x !== 0);
    return xs.every(Boolean) ? r1(mean(xs)) : null;
  };
  out.intrinsic = aim("intrinsic");
  out.extrinsic = aim("extrinsic");
  return out;
}

// Schwartz'ın iki üst ekseni, kişi içi merkezlenmiş puanlardan. Hazcılık iki uca da yakın olduğu için dışarıda.
export function axes(centered) {
  if (!centered) return null;
  const m = (ids) => mean(ids.map((i) => centered[i]));
  return {
    change: r1(m([0, 1]) - m([5, 6, 7])),
    transcend: r1(m([8, 9]) - m([3, 4])),
  };
}
// Çemberde karşı karşıya duran değer çiftleri (motivasyonel gerilim).
const opposed = [
  [0, 7],
  [0, 6],
  [1, 5],
  [1, 6],
  [3, 8],
  [4, 9],
  [4, 8],
  [2, 6],
];

const done = (x) => x != null;
export function atlas(p) {
  const base = profile(p);
  const f = facets(p);
  const best = top(base.centered);
  const ax = axes(base.centered);
  const insights = [];
  const add = (area, level, title, text) =>
    insights.push({ id: area + insights.length, area, level, title, text });

  // Değerler
  if (ax) {
    const h =
      Math.abs(ax.change) >= 0.75
        ? ax.change > 0
          ? "değişime açıklık"
          : "korumacılık"
        : null;
    const v =
      Math.abs(ax.transcend) >= 0.75
        ? ax.transcend > 0
          ? "öz-aşkınlık"
          : "öz-geliştirme"
        : null;
    if (h || v)
      add(
        "values",
        "kuram",
        "Değerlerinin yönü",
        "Schwartz'ın modelinde on değer bir çember oluşturur ve iki eksende toplanır. Senin önceliklerin " +
          [h, v].filter(Boolean).join(" ve ") +
          " yönüne kayıyor. Bu bir iyi-kötü sıralaması değil; hangi motivasyonların sana yön verdiğini gösterir.",
      );
    else
      add(
        "values",
        "kuram",
        "Dengeli bir değer profili",
        "Değerlerin çemberin bir tarafına belirgin biçimde yığılmıyor. Farklı motivasyonları bir arada tutuyorsun; seçim anlarında hangisinin öne çıktığını gözlemlemek ilginç olabilir.",
      );
    const tension = opposed.find(
      ([a, b]) => best.includes(a) && best.includes(b),
    );
    if (tension)
      add(
        "values",
        "kuram",
        "İçindeki çekişme",
        name(tension[0]) +
          " ve " +
          name(tension[1]) +
          " ikisi de en önem verdiklerin arasında, ama modelde karşıt yönlere çekerler. Karar verirken iki ses duyuyorsan nedeni bu olabilir; ikisini birden besleyen seçenekleri aramak işe yarar.",
      );
  }
  // Kişilik ile değerlerin tutarlılığı
  const [ex, , , , op] = base.scores;
  if (done(op) && base.centered) {
    const novelty = base.centered[1] + base.centered[0];
    if (op >= 3.7 && novelty > 0.5)
      add(
        "cross",
        "yorum",
        "Merak ekseni",
        "Fikirlere açıklığın yüksek ve özerklikle yeniliğe değer veriyorsun. Kişiliğin ile değerlerin aynı yöne bakıyor: keşfetmek senin için hem doğal hem önemli.",
      );
    else if (op <= 2.6 && novelty > 1)
      add(
        "cross",
        "yorum",
        "İstek ile alışkanlık arasında",
        "Yeniliğe ve özerkliğe değer veriyorsun ama soyut fikirlerle uğraşmak gündelik tarzın değil. Keşif senin için düşünceden çok deneyimle gelebilir.",
      );
  }
  // Düşünme tarzı
  if (done(f.nfc) && done(f.open)) {
    if (f.nfc >= 3.7 && f.open >= 3.7)
      add(
        "thinking",
        "yorum",
        "İyi bir tartışma partneri",
        "Zor sorularla uğraşmayı seviyor ve kendi görüşünü sınamaya açıksın. Fikirlerin çarpıştığı sohbetler sana muhtemelen enerji verir.",
      );
    else if (f.nfc >= 3.7 && f.open <= 2.7)
      add(
        "thinking",
        "kuram",
        "Derin ama kararlı",
        "Düşünmekten keyif alıyorsun, ama vardığın sonuçları yeniden açmaya daha az isteklisin. Aktif açık fikirlilik araştırmalarında karşıt kanıtı bilinçli aramak daha isabetli yargılarla ilişkili bulundu; bir dahaki tartışmada karşı tarafın en güçlü argümanını kendin kurmayı dene.",
      );
  }
  if (done(f.curious) && f.curious >= 4)
    add(
      "thinking",
      "bulgu",
      "Merak bir kaynak",
      "Bilgiye duyduğun merak güçlü görünüyor. Epistemik merak araştırmalarında bu eğilim öğrenmeye daha fazla zaman ayırmak ve yeni bilgiyi daha iyi hatırlamakla ilişkili bulundu.",
    );
  // Duygular
  if (done(f.flex)) {
    if (f.flex <= 2.6)
      add(
        "inner",
        "kuram",
        "Zor duygular yön verdiğinde",
        "Rahatsız edici düşünce ve duygular bazen yapmak istediklerinin önüne geçiyor gibi. Kabul ve kararlılık yaklaşımı duyguyu yok etmeye çalışmak yerine onunla birlikte küçük bir adım atmayı önerir" +
          (best.length
            ? ": örneğin bu hafta " +
              name(best[0]) +
              " değerine dönük tek bir küçük şey."
            : "."),
      );
    else if (f.flex >= 3.8)
      add(
        "inner",
        "kuram",
        "Esneklik payın var",
        "Zor duygular yaşarken de önem verdiğin şeye yönelebildiğini söylüyorsun. Psikolojik esneklik kuramında bu, değer odaklı yaşamın temel becerisi sayılır.",
      );
  }
  if (done(f.hold) && f.hold >= 3.8)
    add(
      "inner",
      "bulgu",
      "Duygularını saklama eğilimi",
      "Duygularını çoğu zaman içinde tutuyorsun. Gross ve John'un çalışmalarında duygu bastırmayı sık kullananlar ortalamada daha az yakınlık ve sosyal destek bildirdi. Bu bir zaaf değil, bir alışkanlık; güvendiğin biriyle küçük bir paylaşım farkı görmenin yolu olabilir.",
    );
  if (done(f.reframe) && f.reframe >= 4)
    add(
      "inner",
      "bulgu",
      "Yeniden çerçeveleme",
      "Zor durumlara farklı bir açıdan bakabildiğini söylüyorsun. Bilişsel yeniden değerlendirme araştırmalarda ortalamada daha fazla olumlu duygu ve iyi oluşla ilişkili.",
    );
  // Temel ihtiyaçlar
  const needs = ["autonomy", "competence", "relatedness"];
  const needName = {
    autonomy: "özerklik",
    competence: "yetkinlik",
    relatedness: "ilişkili olma",
  };
  if (needs.every((k) => done(f[k]))) {
    const low = needs.filter((k) => f[k] <= 2.6).sort((a, b) => f[a] - f[b]);
    if (low.length)
      add(
        "needs",
        "bulgu",
        "Daha az beslenen ihtiyaç",
        "Son haftalarda " +
          needName[low[0]] +
          " ihtiyacın daha az karşılanıyor görünüyor. Öz-belirleme kuramı çalışmalarında üç temel ihtiyacın karşılanması iyi oluşla tutarlı biçimde ilişkili. Bu ölçüm anlık; birkaç hafta sonra yeniden bakmak değişimi gösterir.",
      );
    else if (needs.every((k) => f[k] >= 3.7))
      add(
        "needs",
        "bulgu",
        "İhtiyaçların karşılanıyor",
        "Özerklik, yetkinlik ve ilişkili olma ihtiyaçların son haftalarda iyi karşılanıyor görünüyor. Öz-belirleme kuramında bu üçü iyi oluşun temel besinleri sayılır.",
      );
    if (base.centered && best.includes(0) && f.autonomy <= 2.6)
      add(
        "cross",
        "yorum",
        "Değer ile yaşantı arasında boşluk",
        "Özerkliği en önemli değerlerinden sayıyorsun ama şu sıralar seçimlerinin sana ait olmadığını hissediyorsun. Bu fark, nereden başlayacağına dair güçlü bir ipucu olabilir.",
      );
    if (base.attach[0] >= 3.7 && f.relatedness <= 2.6)
      add(
        "cross",
        "yorum",
        "Bağ ihtiyacı",
        "Yakın ilişkilerde belirsizliğe duyarlısın ve son haftalarda bağlılık hissin düşük. Bu ikisi birbirini besleyebilir; güvendiğin insanlarla temas sıklığını artırmak iki tarafa da iyi gelebilir.",
      );
  }
  // Yaşam amaçları
  if (done(f.intrinsic) && done(f.extrinsic)) {
    const d = f.intrinsic - f.extrinsic;
    add(
      "aims",
      "bulgu",
      d >= 0.5
        ? "İçsel amaçlar önde"
        : d <= -0.5
          ? "Dışsal amaçlar önde"
          : "Dengeli amaçlar",
      (d >= 0.5
        ? "Gelişim, ilişkiler, topluluk ve sağlık senin için servet, ün ve imajdan daha önemli."
        : d <= -0.5
          ? "Servet, tanınma ve imaj şu sıralar gelişim ve ilişkilerden daha önde."
          : "İçsel ve dışsal amaçlara benzer önem veriyorsun.") +
        " Kasser ve Ryan'ın çalışmalarında dışsal amaçların göreli ağırlığı arttıkça iyi oluş ortalamada düşük bulundu. Bu bir yargı değil; amaçların neden önemli olduğu da en az ne olduğu kadar belirleyici.",
    );
  }
  // Mizah
  const hum = Object.entries(f.humor).filter(([, x]) => x);
  if (hum.length === 6) {
    const label = {
      wit: "zekice ve sözel",
      absurd: "absürt",
      dark: "kara",
      tease: "iğneleyici",
      warm: "ortamı yumuşatan",
      cope: "zorlukla baş etmeye yarayan",
    };
    const fav = hum.filter(([, x]) => x >= 4).map(([k]) => label[k]);
    if (fav.length)
      add(
        "humor",
        "yorum",
        "Mizah imzan",
        "Mizahın " +
          fav.slice(0, 3).join(", ") +
          " tarafta. Arkadaşlıkta ortak mizah, birbirini anlamanın en hızlı kısa yollarından biri.",
      );
    if (f.humor.warm >= 4 || f.humor.cope >= 4)
      add(
        "humor",
        "bulgu",
        "Mizahın iyi geliyor",
        "İnsanları yakınlaştıran ve zor anlarda bakış açısı kazandıran mizah, Martin ve arkadaşlarının çalışmalarında iyi oluş ve ilişki doyumuyla ilişkili bulundu.",
      );
  }
  // İlgi alanları
  const ints = f.interests
    .map((x, i) => ({ i, x, label: interestList[i][0] }))
    .filter((t) => t.x);
  const hot = ints.filter((t) => t.x >= 4).sort((a, b) => b.x - a.x);
  const has = (...ids) => ids.every((id) => hot.some((t) => t.i === id));
  const blends = [
    [
      [3, 4],
      "İnsan zihni",
      "felsefe ve psikoloji aynı soruya iki kapıdan bakar: insan nedir",
    ],
    [
      [2, 10],
      "Kurucu",
      "teknoloji ve girişim ilgin bir şey inşa etme eğilimine işaret edebilir",
    ],
    [
      [0, 1],
      "Biçimsel merak",
      "bilim ve matematik, dünyayı modellerle anlama isteğinin iki yüzü",
    ],
    [
      [6, 7],
      "Hikâye anlatıcısı",
      "edebiyat ve sinema: anlatılara ve karakterlere ilgi",
    ],
    [
      [8, 9],
      "Üretken estet",
      "müzik ve görsel sanatlar: biçim ve duyguya ilgi",
    ],
    [[1, 10], "Nicel düşünür", "matematik ve ekonomi: sayılarla karar verme"],
  ];
  for (const [ids, title, text] of blends)
    if (has(...ids))
      add("interests", "yorum", title, "İlgi haritanda " + text + ".");
  // Birlikte üretmek
  const w = f.work;
  const roleIds = Object.keys(roles);
  if (roleIds.every((k) => w[k])) {
    const strong = roleIds.filter((k) => w[k] >= 4);
    const weak = roleIds.filter((k) => w[k] <= 2);
    if (strong.length)
      add(
        "work",
        "yorum",
        "Projedeki yerin",
        "En güçlü olduğun roller: " +
          strong.map((k) => roles[k]).join(", ") +
          "." +
          (weak.length
            ? " Seni en iyi tamamlayacak kişi " +
              weak.map((k) => roles[k]).join(" ve ") +
              " tarafında güçlü biri olabilir."
            : ""),
      );
  }
  if (
    done(ex) &&
    base.scores.every(done) &&
    hum.length === 6 &&
    ex >= 3.7 &&
    f.humor.warm >= 4
  )
    add(
      "cross",
      "yorum",
      "Ortamın sıcaklığı",
      "Sosyal enerjin ve insanları rahatlatan mizahın birlikte, yeni tanıştığın gruplarda bağ kuran kişi olmana yardım ediyor olabilir.",
    );
  const summary = [
    best.length ? name(best[0]) : null,
    hot[0]?.label,
    hum.length === 6
      ? {
          wit: "zekice",
          absurd: "absürt",
          dark: "kara",
          tease: "iğneleyici",
          warm: "sıcak",
          cope: "dirençli",
        }[hum.sort((a, b) => b[1] - a[1])[0][0]] + " mizah"
      : null,
  ].filter(Boolean);
  return {
    version,
    ...base,
    best,
    axes: ax,
    facets: f,
    interests: ints.sort((a, b) => b.x - a.x),
    insights,
    summary,
  };
}
export const levels = {
  bulgu: "Araştırma",
  kuram: "Kuram",
  yorum: "İkiva yorumu",
};
export { traits };
