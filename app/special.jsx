import { useState } from "react";
import { t, href, rich } from "./i18n";
// KVKK m.6: aranan cinsiyet ve ilişki modeli cevabı için ayrı, isteğe bağlı ve geri alınabilir açık rıza.
export const specialKeys = ["2-3"];
export function SpecialConsent({ grant, busy }) {
  const [ok, setOk] = useState(false);
  return (
    <section className="panel stack">
      <strong>{t("Hassas tercihler · isteğe bağlı")}</strong>
      <p className="small muted">
        {t(
          "Görmek istediğin cinsiyet ve ilişki modeli (tek eşli, rızaya dayalı çoklu) cevabın cinsel hayatına ilişkin özel nitelikli kişisel veri sayılabilir. Bunları yalnız açık rızanla saklar, sadece eşleştirme ve uyum analizi için kullanırız. Eşleşme filtresi ve uyum notları bu tercihleri karşındakine dolaylı olarak hissettirebilir.",
        )}
      </p>
      <p className="small muted">
        {rich(
          t(
            "Rıza vermezsen her şeyi aynı şekilde kullanırsın, bu iki tercih boş kalır. Rızanı profilinden istediğin an geri alabilirsin; o zaman bu cevaplar silinir. Ayrıntılar <a>aydınlatma metninde</a>.",
          ),
          {
            a: (s) => (
              <a href={href("privacy")} target="_blank" className="link">
                {s}
              </a>
            ),
          },
        )}
      </p>
      <label className="check">
        <input
          type="checkbox"
          checked={ok}
          onChange={(e) => setOk(e.target.checked)}
        />
        <span className="small">
          {t(
            "Bu iki tercihimin yukarıdaki amaçla işlenmesine açık rıza veriyorum.",
          )}
        </span>
      </label>
      <button
        type="button"
        className="outline"
        disabled={!ok || busy}
        onClick={grant}
      >
        {t("Rıza ver ve tercihimi ekle")}
      </button>
    </section>
  );
}
