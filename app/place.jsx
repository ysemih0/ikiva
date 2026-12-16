// Ülke ve şehir. Şehir serbest metindir; Türkiye seçiliyken (ya da ülke boşken, eski profiller)
// il listesi öneri olarak çıkar ve yakından uzağa sıralama il merkezleriyle çalışır.
import { cities } from "../core/cities.mjs";
import { countries } from "../core/countries.mjs";
import { t, lang, locales } from "./i18n";

const names = {};
export function countryName(code) {
  if (!code) return "";
  const l = lang();
  try {
    names[l] ||= new Intl.DisplayNames([locales[l].tag], { type: "region" });
    return names[l].of(code) || code;
  } catch {
    return code;
  }
}
// "İstanbul" ya da "Berlin, Almanya". Kart ve profil başlığında.
export const placeText = (q) =>
  [q.city, q.country && q.country !== "TR" ? countryName(q.country) : ""]
    .filter(Boolean)
    .join(", ");

export function Place({ v, put, required = false }) {
  const tr = !v.country || v.country === "TR";
  const list = countries
    .map((c) => [c, countryName(c)])
    .sort((a, b) => a[1].localeCompare(b[1], locales[lang()].tag));
  return (
    <>
      <label>
        {t("Ülke")}
        <select
          value={v.country || ""}
          onChange={(e) => put("country", e.target.value)}
        >
          <option value="">{t("Belirtmiyorum")}</option>
          {list.map(([c, name]) => (
            <option key={c} value={c}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("Şehir")}
        <input
          list={tr ? "cities" : undefined}
          value={v.city}
          required={required}
          minLength={required ? 2 : undefined}
          maxLength={50}
          onChange={(e) => put("city", e.target.value)}
        />
        {tr && (
          <datalist id="cities">
            {cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        )}
        <small className="muted">
          {tr
            ? t(
                "Önce aynı şehirden, sonra yakından uzağa diğer şehirlerden kişiler gösterilir.",
              )
            : t(
                "Önce aynı şehirden kişiler gösterilir. Türkiye dışındaki şehirler arasında mesafe henüz hesaplanmıyor.",
              )}
        </small>
      </label>
    </>
  );
}
