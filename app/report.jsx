import { modes, mechanisms } from "../core/modes.mjs";
import { Result } from "./swipe";
import { Modules, modules } from "./assessment";
import { t, N_, href, rich } from "./i18n";

const mechInfo = {
  benzer: N_("Aynı yerde durmanız"),
  tamamlayici: N_("Birinizin güçlü olduğu yerde diğerinin eksik kalmaması"),
  karsilikli: N_("İkinizin de yeterli olması gereken koşul"),
  beklenti: N_("Birinin beklentisinin diğerince karşılanması, iki yönde"),
};

// Bağlantı türüne göre rapor. Tek sayı en sonda ve küçük: asıl içerik boyutlar ve açıklamalar.
export function Report({ result: r, p, start }) {
  if (!r) return null;
  if (r.mode === "romantic" || !r.dims) return <Result result={r} />;
  const m = modes[r.mode];
  const missing = modules.filter(
    (x) =>
      x.modes?.includes(r.mode) && p && x.keys.some((k) => !p.answers[k]?.x),
  );
  return (
    <div className="stack report">
      <div className="dims">
        {r.dims.map((d) => (
          <div key={d.id} className="dim">
            <div className="between small">
              <span>{d.label}</span>
              <strong>{d.score ?? "—"}</strong>
            </div>
            <div className="track">
              <i style={{ width: (d.score || 0) + "%" }} />
            </div>
            <span className={"mech m-" + d.mech} title={t(mechInfo[d.mech])}>
              {t(mechanisms[d.mech])}
            </span>
          </div>
        ))}
      </div>
      {!!r.strengths.length && (
        <div className="stack tight">
          <span className="kicker">{t("Sizi buluşturan")}</span>
          <ul className="plain why">
            {r.strengths.map((tv) => (
              <li key={tv}>{tv}</li>
            ))}
          </ul>
        </div>
      )}
      {!!r.complements.length && (
        <div className="stack tight">
          <span className="kicker">
            {t("Birbirinizi tamamlayabileceğiniz yerler")}
          </span>
          <ul className="plain plus">
            {r.complements.map((tv) => (
              <li key={tv}>{tv}</li>
            ))}
          </ul>
        </div>
      )}
      {!!r.frictions.length && (
        <div className="stack tight">
          <span className="kicker">{t("Konuşmaya değer farklar")}</span>
          <ul className="plain gap">
            {r.frictions.map((tv) => (
              <li key={tv}>{tv}</li>
            ))}
          </ul>
        </div>
      )}
      {!!r.unknown.length && (
        <p className="muted small">
          {t("Henüz bilinmiyor: {0}.", [r.unknown.join(", ")])}
        </p>
      )}
      {!!missing.length && start && (
        <div className="stack tight">
          <span className="muted small">
            {t("Bu raporu senin tarafında derinleştiren modüller:")}
          </span>
          <Modules p={p} start={start} only={missing.map((x) => x.id)} />
        </div>
      )}
      <div className="between small summaryline">
        <span className="muted">
          {r.score == null
            ? t("Genel özet için veri az")
            : t("Genel örtüşme {0}/100", [r.score])}
        </span>
        <span className="muted">{t("Veri kapsamı {0}/100", [r.coverage])}</span>
      </div>
      <p className="muted small">
        {rich(
          t(
            "{0} modu ({1}) kendi değişkenleri ve ağırlıklarıyla hesaplanır; ağırlıklar bizim hipotezimizdir, gerçek sonuçlarla doğrulanmadı. Duygu, ihtiyaç, bağlanma ve kişilik puanların bu rapora girmez. <a>Yöntem</a>",
            [t(m.label), r.version],
          ),
          {
            a: (s) => (
              <a className="link" href={href("science")} target="_blank">
                {s}
              </a>
            ),
          },
        )}
      </p>
    </div>
  );
}

export function ModePicker({ value, set }) {
  return (
    <div
      className="modepick"
      role="radiogroup"
      aria-label={t("Karşılaştırma türü")}
    >
      {Object.entries(modes).map(([id, m]) => (
        <button
          key={id}
          role="radio"
          aria-checked={value === id}
          className={"modecard" + (value === id ? " on" : "")}
          onClick={() => set(id)}
        >
          <strong>{t(m.label)}</strong>
          <span className="small muted">{t(m.blurb)}</span>
        </button>
      ))}
    </div>
  );
}
