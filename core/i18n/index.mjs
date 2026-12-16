// İkiva i18n çekirdeği. Ayrıntı ve yeni dil ekleme adımları I18N.md.
//
// Kaynak dil Türkçedir: arayüz metinlerinin anahtarı Türkçe kaynak metnin kendisidir (gettext
// yöntemi). Türkçe arayüz bu yüzden çeviri dosyası olmadan çalışır ve hiç değişmez. Diğer diller
// `messages` sözlüğünde aynı anahtara kendi metnini verir. Sözlükte olmayan anahtar kaynak metne
// düşer; testler (tests/i18n.test.mjs) her etkin dilde eksik anahtarı yakalar.
//
// Ölçüm maddeleri bu sözlükte değildir: madde kimliğiyle (grup-sıra) eşlenen ayrı katalogdadır
// (`items`). Bilimsel kimlik, ters kodlama ve puanlama core/tr.mjs ve core/model.mjs'de kalır ve
// dile bağlı değildir.
import * as trItems from "../tr.mjs";
import trSeo from "./tr/seo.mjs";

// Etkin diller. Yeni dil: buraya satır, core/i18n/<kod>/ klasörü, loaders'a yükleyici (I18N.md).
// `prefix` herkese açık sayfaların URL öneki, `paths` her sayfanın o dildeki adresi.
export const locales = {
  tr: {
    name: "Türkçe",
    tag: "tr-TR",
    og: "tr_TR",
    prefix: "",
    paths: {
      home: "/",
      science: "/bilim",
      privacy: "/gizlilik",
      terms: "/kosullar",
    },
  },
  en: {
    name: "English",
    tag: "en",
    og: "en_US",
    prefix: "/en",
    paths: {
      home: "/en",
      science: "/en/science",
      privacy: "/en/privacy",
      terms: "/en/terms",
    },
  },
};
export const source = "tr";
// Desteklenmeyen tarayıcı dili için varsayılan.
export const fallback = "en";
export const supported = Object.keys(locales);
export const pages = Object.keys(locales.tr.paths);

// Kaynak dil dışındaki dillerin sözlükleri. İstemci yalnız seçilen dili indirir.
export const loaders = {
  en: () => import("./en/index.mjs"),
};
const loaded = { tr: { messages: {}, items: trItems, seo: trSeo } };
export async function load(lang) {
  if (!loaded[lang] && loaders[lang]) loaded[lang] = await loaders[lang]();
  return loaded[lang];
}
// Sunucu ve testler tüm dilleri baştan yükleyebilir.
export function register(lang, bundle) {
  loaded[lang] = bundle;
}
export const isLoaded = (lang) => !!loaded[lang];

export const normalize = (lang) => (supported.includes(lang) ? lang : fallback);

// Tarayıcı dil listesinden ilk desteklenen dil. Hiçbiri desteklenmiyorsa İngilizce.
// Ülke veya vatandaşlık çıkarımı yapılmaz: yalnız arayüz dili seçilir.
export function detect(languages = []) {
  for (const tag of languages) {
    const base = String(tag || "")
      .toLowerCase()
      .split(/[-_]/)[0];
    if (supported.includes(base)) return base;
  }
  return fallback;
}

// URL önekinden dil ("/en/science" → en). Önek yoksa null: dil tercihten veya tarayıcıdan gelir.
export function fromPath(pathname = "/") {
  const first = pathname.split("/")[1]?.toLowerCase() || "";
  for (const [lang, l] of Object.entries(locales))
    if (l.prefix && l.prefix === "/" + first) return lang;
  return null;
}
// Herkese açık sayfa adı ("science") ya da null.
export function pageOf(pathname = "/") {
  const path = pathname.replace(/\/+$/, "").toLowerCase() || "/";
  for (const l of Object.values(locales))
    for (const [page, p] of Object.entries(l.paths))
      if (p === path) return page;
  return null;
}
export const pathOf = (page, lang) =>
  (locales[lang] || locales[source]).paths[page] || "/";

const plurals = {};
const pluralOf = (lang, n) =>
  (plurals[lang] ||= new Intl.PluralRules(locales[lang]?.tag || lang)).select(
    n,
  );

// {0}, {name} yer tutucularını doldurur. Çoğul: sözlük değeri {one, other} nesnesi olabilir;
// sayı `n` parametresinden, yoksa ilk sayısal parametreden alınır.
export function format(lang, msg, params) {
  let text = msg;
  if (text && typeof text === "object") {
    const values = params == null ? [] : Object.values(params);
    const n =
      params && typeof params === "object" && "n" in params
        ? params.n
        : values.find((v) => typeof v === "number");
    text = text[pluralOf(lang, n ?? 0)] ?? text.other;
  }
  if (params == null) return text;
  return text.replace(/\{(\w+)\}/g, (m, k) =>
    params[k] === undefined ? m : String(params[k]),
  );
}
export function translate(lang, key, params) {
  const dict = loaded[lang]?.messages;
  const msg = dict && Object.hasOwn(dict, key) ? dict[key] : key;
  return format(lang, msg, params);
}
// Belirli bir dile bağlı çevirici. Çekirdek modüller (atlas, modlar) bunu parametre alır.
export function translator(lang = source) {
  const l = loaded[lang] ? lang : source;
  const t = (key, params) => translate(l, key, params);
  t.lang = l;
  t.items = loaded[l].items?.sections ? loaded[l].items : trItems;
  // Madde metni kimlikle: t.item(1, 3). Çevirisi olmayan madde Türkçe kalır (test yakalar).
  t.item = (g, i) => t.items.sections[g]?.[i] ?? trItems.sections[g][i];
  // Sunum metinleri (cevap seçenekleri, bölüm adları, yönergeler) aynı biçimde katalogdan.
  t.list = (name) => t.items[name] ?? trItems[name];
  t.scale = (g) => {
    const k = Object.keys(trItems.answerScales).find(
      (k) => trItems.answerScales[k] === trItems.scaleOf(g),
    );
    return t.items.answerScales?.[k] ?? trItems.scaleOf(g);
  };
  t.locale = locales[l].tag;
  t.seo = loaded[l].seo ?? trSeo;
  return t;
}
// Çıkarma işareti: modül düzeyindeki sabit metinler için. Metni değiştirmez, çeviri kullanıldığı yerde t() ile yapılır.
export const N_ = (s) => s;
