// Arayüz dili: seçim, hatırlama, URL eşlemesi ve sayfa üst bilgileri. Çekirdek core/i18n.
// Dil değişince sayfa yenilenmez; kök bileşen useLang ile yeniden çizilir, durum (test cevapları,
// oturum, açık ekran) aynen kalır.
import { Fragment, useSyncExternalStore } from "react";
import {
  locales,
  supported,
  source,
  detect,
  fromPath,
  pageOf,
  pathOf,
  load,
  translator,
  N_,
} from "../core/i18n/index.mjs";
import trSeo from "../core/i18n/tr/seo.mjs";

export { N_, locales, supported, source };
const KEY = "ikiva-lang";
let current = source,
  tr = translator(source);
const subscribers = new Set();
const store = {
  get: () => current,
  subscribe(fn) {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  },
};

// Geçerli dilde çeviri. Bileşen içinde çağrılır; modül düzeyindeki sabitler N_ ile işaretlenip
// kullanıldıkları yerde t() ile çevrilir.
export const t = (key, params) => tr(key, params);
// Madde kataloğu ve sunum listeleri: cat().item(g, i), cat().list("names"), cat().scale(g).
export const cat = () => tr;
export const lang = () => current;
export const useLang = () =>
  useSyncExternalStore(store.subscribe, store.get, store.get);

function read(name) {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}
// Öncelik: URL öneki (/en/...), kullanıcının elle seçtiği dil, tarayıcı dili (Türkçe değilse İngilizce).
export function initial() {
  const url = fromPath(location.pathname);
  if (url) return url;
  const saved = read(KEY);
  if (supported.includes(saved)) return saved;
  return detect(
    navigator.languages?.length ? navigator.languages : [navigator.language],
  );
}
export async function start() {
  const l = initial();
  await load(l).catch(() => {});
  apply(l);
}
function apply(l) {
  current = supported.includes(l) && translator(l).lang === l ? l : source;
  tr = translator(current);
  document.documentElement.lang = current;
  sync();
  for (const fn of subscribers) fn();
}
// Herkese açık bir sayfadaysak adres seçili dilin karşılığına geçer (yeniden yükleme yok).
function sync() {
  const page = pageOf(location.pathname);
  if (page) {
    const target = pathOf(page, current);
    if (target !== (location.pathname.replace(/\/+$/, "") || "/"))
      history.replaceState(
        history.state,
        "",
        target + location.search + location.hash,
      );
  }
  meta(page || "home");
}
export async function setLang(l) {
  if (!supported.includes(l)) return;
  try {
    localStorage.setItem(KEY, l);
  } catch {}
  await load(l);
  apply(l);
}
// Herkese açık sayfa adresi geçerli dilde: href("science") → /bilim ya da /en/science.
export const href = (page, hash = "") => pathOf(page, current) + hash;
export const home = () => pathOf("home", current);

const seo = () => tr.seo ?? trSeo;
function meta(page) {
  const s = (seo() || trSeo)[page] || trSeo[page];
  if (!s) return;
  document.title = s.title;
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute("content", s.description);
}

// Tarih ve sayı biçimleri geçerli dile göre.
export const date = (ms, opts) =>
  new Date(ms).toLocaleDateString(locales[current].tag, opts);
export const time = (ms, opts) =>
  new Date(ms).toLocaleTimeString(locales[current].tag, opts);
export const dateTime = (ms) =>
  new Date(ms).toLocaleString(locales[current].tag);
export const number = (n, opts) =>
  new Intl.NumberFormat(locales[current].tag, opts).format(n);

// Bağlantı veya vurgu içeren cümleler tek parça çevrilir: t("… <a>Koşulları</a> …") ve
// rich(metin, { a: (s) => <a href=…>{s}</a> }). Çevirmen sözcük sırasını serbestçe değiştirebilir.
export function rich(text, tags) {
  const out = [];
  const re = /<(\w+)>(.*?)<\/\1>/g;
  let last = 0,
    m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const fn = tags[m[1]];
    out.push(<Fragment key={out.length}>{fn ? fn(m[2]) : m[2]}</Fragment>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Dil seçici: dil adları kendi dillerinde (Türkçe, English).
export function LangSwitch({ className = "" }) {
  const active = useLang();
  return (
    <div
      className={"langs " + className}
      role="group"
      aria-label={
        t("Dil") === "Language" ? "Language" : t("Dil") + " · Language"
      }
    >
      {supported.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === active}
          className={l === active ? "on" : ""}
          onClick={() => setLang(l)}
        >
          {locales[l].name}
        </button>
      ))}
    </div>
  );
}
