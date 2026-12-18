import { useState } from "react";
import { modes } from "../core/modes.mjs";
import { age } from "../core/model.mjs";
import { Modules, modules } from "./assessment";
import { t } from "./i18n";

// Keşif modları. Romantik keşif p.visible ile, diğerleri p.circle ile ayrı ayrı açılır.
export function ModeTabs({ value, set, p }) {
  const on = (id) =>
    id === "romantic" ? !!p.visible : !!p.circle?.modes?.includes(id);
  return (
    <nav className="modetabs" aria-label={t("Keşif modu")}>
      {Object.entries(modes).map(([id, m]) => (
        <button
          key={id}
          className={"chip" + (value === id ? " on" : "")}
          aria-pressed={value === id}
          onClick={() => set(id)}
        >
          {t(m.label)}
          {on(id) && <i className="live" aria-label={t("açık")} />}
        </button>
      ))}
    </nav>
  );
}

const clamp = (x) => Math.max(18, Math.min(110, x));
export function defaultCircle(p) {
  const y = age(p.birth);
  return { modes: [], min: clamp(y - 10), max: clamp(y + 10), same: false };
}

// Bir modda görünmeyi açma ve ortak ayarlar (yaş aralığı, aynı cinsiyet) yeni modların hepsi için geçerli.
export function CircleSetup({ p, mode, busy, apply, start, done }) {
  const base = p.circle || defaultCircle(p);
  const [min, setMin] = useState(base.min);
  const [max, setMax] = useState(base.max);
  const [same, setSame] = useState(!!base.same);
  const [share, setShare] = useState(false);
  const active = !!p.circle?.modes?.includes(mode);
  const m = modes[mode];
  const feeds = modules.filter((x) => x.modes?.includes(mode));
  const missing = feeds.filter((x) => x.keys.some((k) => !p.answers[k]?.x));
  const canSame = p.gender <= 2;
  const validRange =
    [+min, +max].every((n) => Number.isInteger(n) && n >= 18 && n <= 110) &&
    +min <= +max;
  async function submit(on) {
    const list = new Set(base.modes || []);
    on ? list.add(mode) : list.delete(mode);
    const ok = await apply(
      {
        modes: [...list],
        min: on ? +min : base.min,
        max: on ? +max : base.max,
        same: (on ? same : base.same) && canSame,
      },
      on && !active ? share : false,
    );
    if (ok) done?.();
  }
  return (
    <section className="panel stack">
      <div className="stack tight">
        <span className="kicker">{t("{0} keşfi", [t(m.label)])}</span>
        <p>{t(m.blurb)}</p>
        <p className="muted small">
          {t(
            "Uyum bu modun kendi değişkenleriyle hesaplanır; romantik tercihlerin, kişilik, duygu ve ihtiyaç puanların kullanılmaz. Bu modda yalnız bu modu açmış kişileri görürsün, onlar da seni.",
          )}
        </p>
      </div>
      {!!missing.length && (
        <details>
          <summary>{t("Analizi güçlendiren modüller")}</summary>
          <div className="stack tight">
            <p className="small muted">
              {t(
                "Keşfi şimdi açabilirsin. Öneriler için yeterli ortak yanıt gerekiyor.",
              )}
            </p>
            <Modules p={p} start={start} only={missing.map((x) => x.id)} />
          </div>
        </details>
      )}
      <div className="row">
        <label className="grow">
          {t("En küçük yaş")}
          <input
            type="number"
            inputMode="numeric"
            min="18"
            max="110"
            aria-invalid={!validRange}
            value={min}
            onChange={(e) => setMin(e.target.value)}
          />
        </label>
        <label className="grow">
          {t("En büyük yaş")}
          <input
            type="number"
            inputMode="numeric"
            min="18"
            max="110"
            aria-invalid={!validRange}
            value={max}
            onChange={(e) => setMax(e.target.value)}
          />
        </label>
      </div>
      {!validRange && (
        <p className="small danger" role="status">
          {t(
            "18 ile 110 arasında bir yaş aralığı seç. İlk yaş, son yaştan büyük olamaz.",
          )}
        </p>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={same && canSame}
          disabled={!canSame}
          onChange={(e) => setSame(e.target.checked)}
        />{" "}
        {t("Yalnız kendi cinsiyetimden kişiler")}
      </label>
      <p className="muted small">
        {canSame
          ? t(
              "Açarsan yalnız aynı cinsiyetten kişileri görürsün ve yalnız onlara görünürsün.",
            )
          : t("Bu seçenek için profilinde cinsiyetini belirtmen gerekir.")}{" "}
        {t(
          "Yaş aralığı ve bu seçenek arkadaşlık, entelektüel ve proje modlarının hepsinde geçerli.",
        )}
      </p>
      {!active && (
        <label className="check">
          <input
            type="checkbox"
            checked={share}
            onChange={(e) => setShare(e.target.checked)}
          />{" "}
          {t(
            "Bu modu açanlar takma adımı, yaşımı, şehrimi, tanıtımımı, ilgi etiketlerimi ve aramızdaki uyum özetini görebilir.",
          )}
        </label>
      )}
      <button
        className="primary"
        disabled={busy || (!active && !share) || !validRange}
        onClick={() => submit(true)}
      >
        {active ? t("Ayarları kaydet") : t("Bu modda görün")}
      </button>
      {active && (
        <button
          className="quiet danger"
          disabled={busy}
          onClick={() => submit(false)}
        >
          {t("Bu modda görünmeyi kapat")}
        </button>
      )}
      {active && done && (
        <button className="quiet" onClick={done}>
          {t("Keşfe dön")}
        </button>
      )}
    </section>
  );
}
