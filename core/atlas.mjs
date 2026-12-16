import { profile, top } from "./model.mjs";
import { modular, traits, roles } from "./tr.mjs";
import { translator, N_ } from "./i18n/index.mjs";
// Kişisel atlas: keşif modüllerinin alt boyut puanları ve kural tabanlı içgörüler.
// Hiçbir puan norm, yüzdelik veya tanı değildir. Her içgörü kanıt düzeyini taşır:
//   bulgu: yayımlanmış araştırma bulgusu (kişiye değil, gruplara ilişkin ortalama ilişki)
//   kuram: yerleşik bir kuramdan çıkarım (yapı sağlam, bu kişiye uygulanışı sınanmadı)
//   yorum: İkiva'nın kendi yorumu ya da öneri (doğrulanmadı)
// Kurallar ve eşikler BILIM.md "Keşif modülleri" ve MATCHING_ALGORITHM.md "Atlas" içinde.
export const version = "atlas-0.1";
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const r1 = (x) => Math.round(x * 10) / 10;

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
// t: dile bağlı çevirici (core/i18n). Puanlar ve kurallar dilden bağımsızdır; yalnız metin değişir.
export function atlas(p, t = translator()) {
  const name = (i) => t.item(1, i).split(" · ")[0];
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
          ? t("değişime açıklık")
          : t("korumacılık")
        : null;
    const v =
      Math.abs(ax.transcend) >= 0.75
        ? ax.transcend > 0
          ? t("öz-aşkınlık")
          : t("öz-geliştirme")
        : null;
    if (h || v)
      add(
        "values",
        "kuram",
        t("Değerlerinin yönü"),
        t(
          "Schwartz'ın modelinde on değer bir çember oluşturur ve iki eksende toplanır. Senin önceliklerin {0} yönüne kayıyor. Bu bir iyi-kötü sıralaması değil; hangi motivasyonların sana yön verdiğini gösterir.",
          [[h, v].filter(Boolean).join(t(" ve "))],
        ),
      );
    else
      add(
        "values",
        "kuram",
        t("Dengeli bir değer profili"),
        t(
          "Değerlerin çemberin bir tarafına belirgin biçimde yığılmıyor. Farklı motivasyonları bir arada tutuyorsun; seçim anlarında hangisinin öne çıktığını gözlemlemek ilginç olabilir.",
        ),
      );
    const tension = opposed.find(
      ([a, b]) => best.includes(a) && best.includes(b),
    );
    if (tension)
      add(
        "values",
        "kuram",
        t("İçindeki çekişme"),
        t(
          "{0} ve {1} ikisi de en önem verdiklerin arasında, ama modelde karşıt yönlere çekerler. Karar verirken iki ses duyuyorsan nedeni bu olabilir; ikisini birden besleyen seçenekleri aramak işe yarar.",
          [name(tension[0]), name(tension[1])],
        ),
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
        t("Merak ekseni"),
        t(
          "Fikirlere açıklığın yüksek ve özerklikle yeniliğe değer veriyorsun. Kişiliğin ile değerlerin aynı yöne bakıyor: keşfetmek senin için hem doğal hem önemli.",
        ),
      );
    else if (op <= 2.6 && novelty > 1)
      add(
        "cross",
        "yorum",
        t("İstek ile alışkanlık arasında"),
        t(
          "Yeniliğe ve özerkliğe değer veriyorsun ama soyut fikirlerle uğraşmak gündelik tarzın değil. Keşif senin için düşünceden çok deneyimle gelebilir.",
        ),
      );
  }
  // Düşünme tarzı
  if (done(f.nfc) && done(f.open)) {
    if (f.nfc >= 3.7 && f.open >= 3.7)
      add(
        "thinking",
        "yorum",
        t("İyi bir tartışma partneri"),
        t(
          "Zor sorularla uğraşmayı seviyor ve kendi görüşünü sınamaya açıksın. Fikirlerin çarpıştığı sohbetler sana muhtemelen enerji verir.",
        ),
      );
    else if (f.nfc >= 3.7 && f.open <= 2.7)
      add(
        "thinking",
        "kuram",
        t("Derin ama kararlı"),
        t(
          "Düşünmekten keyif alıyorsun, ama vardığın sonuçları yeniden açmaya daha az isteklisin. Aktif açık fikirlilik araştırmalarında karşıt kanıtı bilinçli aramak daha isabetli yargılarla ilişkili bulundu; bir dahaki tartışmada karşı tarafın en güçlü argümanını kendin kurmayı dene.",
        ),
      );
  }
  if (done(f.curious) && f.curious >= 4)
    add(
      "thinking",
      "bulgu",
      t("Merak bir kaynak"),
      t(
        "Bilgiye duyduğun merak güçlü görünüyor. Epistemik merak araştırmalarında bu eğilim öğrenmeye daha fazla zaman ayırmak ve yeni bilgiyi daha iyi hatırlamakla ilişkili bulundu.",
      ),
    );
  // Duygular
  if (done(f.flex)) {
    if (f.flex <= 2.6)
      add(
        "inner",
        "kuram",
        t("Zor duygular yön verdiğinde"),
        best.length
          ? t(
              "Rahatsız edici düşünce ve duygular bazen yapmak istediklerinin önüne geçiyor gibi. Kabul ve kararlılık yaklaşımı duyguyu yok etmeye çalışmak yerine onunla birlikte küçük bir adım atmayı önerir: örneğin bu hafta {0} değerine dönük tek bir küçük şey.",
              [name(best[0])],
            )
          : t(
              "Rahatsız edici düşünce ve duygular bazen yapmak istediklerinin önüne geçiyor gibi. Kabul ve kararlılık yaklaşımı duyguyu yok etmeye çalışmak yerine onunla birlikte küçük bir adım atmayı önerir.",
            ),
      );
    else if (f.flex >= 3.8)
      add(
        "inner",
        "kuram",
        t("Esneklik payın var"),
        t(
          "Zor duygular yaşarken de önem verdiğin şeye yönelebildiğini söylüyorsun. Psikolojik esneklik kuramında bu, değer odaklı yaşamın temel becerisi sayılır.",
        ),
      );
  }
  if (done(f.hold) && f.hold >= 3.8)
    add(
      "inner",
      "bulgu",
      t("Duygularını saklama eğilimi"),
      t(
        "Duygularını çoğu zaman içinde tutuyorsun. Gross ve John'un çalışmalarında duygu bastırmayı sık kullananlar ortalamada daha az yakınlık ve sosyal destek bildirdi. Bu bir zaaf değil, bir alışkanlık; güvendiğin biriyle küçük bir paylaşım farkı görmenin yolu olabilir.",
      ),
    );
  if (done(f.reframe) && f.reframe >= 4)
    add(
      "inner",
      "bulgu",
      t("Yeniden çerçeveleme"),
      t(
        "Zor durumlara farklı bir açıdan bakabildiğini söylüyorsun. Bilişsel yeniden değerlendirme araştırmalarda ortalamada daha fazla olumlu duygu ve iyi oluşla ilişkili.",
      ),
    );
  // Temel ihtiyaçlar
  const needs = ["autonomy", "competence", "relatedness"];
  const needName = {
    autonomy: t("özerklik"),
    competence: t("yetkinlik"),
    relatedness: t("ilişkili olma"),
  };
  if (needs.every((k) => done(f[k]))) {
    const low = needs.filter((k) => f[k] <= 2.6).sort((a, b) => f[a] - f[b]);
    if (low.length)
      add(
        "needs",
        "bulgu",
        t("Daha az beslenen ihtiyaç"),
        t(
          "Son haftalarda {0} ihtiyacın daha az karşılanıyor görünüyor. Öz-belirleme kuramı çalışmalarında üç temel ihtiyacın karşılanması iyi oluşla tutarlı biçimde ilişkili. Bu ölçüm anlık; birkaç hafta sonra yeniden bakmak değişimi gösterir.",
          [needName[low[0]]],
        ),
      );
    else if (needs.every((k) => f[k] >= 3.7))
      add(
        "needs",
        "bulgu",
        t("İhtiyaçların karşılanıyor"),
        t(
          "Özerklik, yetkinlik ve ilişkili olma ihtiyaçların son haftalarda iyi karşılanıyor görünüyor. Öz-belirleme kuramında bu üçü iyi oluşun temel besinleri sayılır.",
        ),
      );
    if (base.centered && best.includes(0) && f.autonomy <= 2.6)
      add(
        "cross",
        "yorum",
        t("Değer ile yaşantı arasında boşluk"),
        t(
          "Özerkliği en önemli değerlerinden sayıyorsun ama şu sıralar seçimlerinin sana ait olmadığını hissediyorsun. Bu fark, nereden başlayacağına dair güçlü bir ipucu olabilir.",
        ),
      );
    if (base.attach[0] >= 3.7 && f.relatedness <= 2.6)
      add(
        "cross",
        "yorum",
        t("Bağ ihtiyacı"),
        t(
          "Yakın ilişkilerde belirsizliğe duyarlısın ve son haftalarda bağlılık hissin düşük. Bu ikisi birbirini besleyebilir; güvendiğin insanlarla temas sıklığını artırmak iki tarafa da iyi gelebilir.",
        ),
      );
  }
  // Yaşam amaçları
  if (done(f.intrinsic) && done(f.extrinsic)) {
    const d = f.intrinsic - f.extrinsic;
    add(
      "aims",
      "bulgu",
      d >= 0.5
        ? t("İçsel amaçlar önde")
        : d <= -0.5
          ? t("Dışsal amaçlar önde")
          : t("Dengeli amaçlar"),
      (d >= 0.5
        ? t(
            "Gelişim, ilişkiler, topluluk ve sağlık senin için servet, ün ve imajdan daha önemli.",
          )
        : d <= -0.5
          ? t(
              "Servet, tanınma ve imaj şu sıralar gelişim ve ilişkilerden daha önde.",
            )
          : t("İçsel ve dışsal amaçlara benzer önem veriyorsun.")) +
        " " +
        t(
          "Kasser ve Ryan'ın çalışmalarında dışsal amaçların göreli ağırlığı arttıkça iyi oluş ortalamada düşük bulundu. Bu bir yargı değil; amaçların neden önemli olduğu da en az ne olduğu kadar belirleyici.",
        ),
    );
  }
  // Mizah
  const hum = Object.entries(f.humor).filter(([, x]) => x);
  if (hum.length === 6) {
    const label = {
      wit: t("zekice ve sözel"),
      absurd: t("absürt"),
      dark: t("kara"),
      tease: t("iğneleyici"),
      warm: t("ortamı yumuşatan"),
      cope: t("zorlukla baş etmeye yarayan"),
    };
    const fav = hum.filter(([, x]) => x >= 4).map(([k]) => label[k]);
    if (fav.length)
      add(
        "humor",
        "yorum",
        t("Mizah imzan"),
        t(
          "Mizahın {0} tarafta. Arkadaşlıkta ortak mizah, birbirini anlamanın en hızlı kısa yollarından biri.",
          [fav.slice(0, 3).join(", ")],
        ),
      );
    if (f.humor.warm >= 4 || f.humor.cope >= 4)
      add(
        "humor",
        "bulgu",
        t("Mizahın iyi geliyor"),
        t(
          "İnsanları yakınlaştıran ve zor anlarda bakış açısı kazandıran mizah, Martin ve arkadaşlarının çalışmalarında iyi oluş ve ilişki doyumuyla ilişkili bulundu.",
        ),
      );
  }
  // İlgi alanları
  const ints = f.interests
    .map((x, i) => ({ i, x, label: t.item(12, i) }))
    .filter((t) => t.x);
  const hot = ints.filter((t) => t.x >= 4).sort((a, b) => b.x - a.x);
  const has = (...ids) => ids.every((id) => hot.some((t) => t.i === id));
  const blends = [
    [
      [3, 4],
      t("İnsan zihni"),
      t("felsefe ve psikoloji aynı soruya iki kapıdan bakar: insan nedir"),
    ],
    [
      [2, 10],
      t("Kurucu"),
      t(
        "teknoloji ve girişim ilgin bir şey inşa etme eğilimine işaret edebilir",
      ),
    ],
    [
      [0, 1],
      t("Biçimsel merak"),
      t("bilim ve matematik, dünyayı modellerle anlama isteğinin iki yüzü"),
    ],
    [
      [6, 7],
      t("Hikâye anlatıcısı"),
      t("edebiyat ve sinema: anlatılara ve karakterlere ilgi"),
    ],
    [
      [8, 9],
      t("Üretken estet"),
      t("müzik ve görsel sanatlar: biçim ve duyguya ilgi"),
    ],
    [
      [1, 10],
      t("Nicel düşünür"),
      t("matematik ve ekonomi: sayılarla karar verme"),
    ],
  ];
  for (const [ids, title, text] of blends)
    if (has(...ids))
      add("interests", "yorum", title, t("İlgi haritanda {0}.", [text]));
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
        t("Projedeki yerin"),
        t("En güçlü olduğun roller: {0}.", [
          strong.map((k) => t.list("roles")[k]).join(", "),
        ]) +
          (weak.length
            ? " " +
              t(
                "Seni en iyi tamamlayacak kişi {0} tarafında güçlü biri olabilir.",
                [weak.map((k) => t.list("roles")[k]).join(t(" ve "))],
              )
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
      t("Ortamın sıcaklığı"),
      t(
        "Sosyal enerjin ve insanları rahatlatan mizahın birlikte, yeni tanıştığın gruplarda bağ kuran kişi olmana yardım ediyor olabilir.",
      ),
    );
  const summary = [
    best.length ? name(best[0]) : null,
    hot[0]?.label,
    hum.length === 6
      ? t("{0} mizah", [
          t(humorWord[hum.sort((a, b) => b[1] - a[1])[0][0]]),
        ])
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
// Tek sözcüklük mizah adları; özet satırında ve arkadaşlık raporunda ("sıcak mizah").
export const humorWord = {
  wit: N_("zekice"),
  absurd: N_("absürt"),
  dark: N_("kara"),
  tease: N_("iğneleyici"),
  warm: N_("sıcak"),
  cope: N_("dirençli"),
};
export const levels = {
  bulgu: N_("Araştırma"),
  kuram: N_("Kuram"),
  yorum: N_("İkiva yorumu"),
};
export { traits };
