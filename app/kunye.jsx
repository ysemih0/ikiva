import { useEffect, useState } from "react";
import { t, N_, lang, source } from "./i18n";
// Veri sorumlusu ve tanıtıcı bilgiler sunucu ayarlarından gelir (CONTROLLER, CONTROLLER_ADDRESS, CONTACT).
export function usePolicy() {
  const [info, set] = useState(null);
  useEffect(() => {
    fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-ikiva": "1" },
      body: JSON.stringify({ op: "policy" }),
    })
      .then((r) => r.json())
      .then(set)
      .catch(() => set({}));
  }, []);
  return info;
}
const missing = (x) => <em>{t("{0} henüz girilmedi", [t(x)])}</em>;
export function Kunye({ info }) {
  return (
    <ul className="plain">
      <li>
        {t("Veri sorumlusu ve içerik sağlayıcı: {0}", [
          info?.controller || missing(N_("Ad soyad")),
        ])}
      </li>
      <li>{t("Adres: {0}", [info?.address || missing(N_("Adres"))])}</li>
      <li>
        {t("İletişim: {0}", [info?.contact || missing(N_("İletişim adresi"))])}
      </li>
    </ul>
  );
}
// Hukuki metinlerin çevirisi yalnız kolaylık içindir; bağlayıcı olan Türkçe metindir.
// Yeni bir taahhüt eklemez, Türkçe sürümde gösterilmez.
export function Translated() {
  if (lang() === source) return null;
  return (
    <p className="muted">
      {t(
        "Bu metnin çevirisi kolaylık için sunulur. Türkçe metinle fark olursa Türkçe metin geçerlidir.",
      )}
    </p>
  );
}
