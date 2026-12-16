import { modes, mechanisms } from "../core/modes.mjs";
import { Result } from "./swipe";
import { Modules, modules } from "./assessment";

const mechInfo = {
  benzer: "Aynı yerde durmanız",
  tamamlayici: "Birinizin güçlü olduğu yerde diğerinin eksik kalmaması",
  karsilikli: "İkinizin de yeterli olması gereken koşul",
  beklenti: "Birinin beklentisinin diğerince karşılanması, iki yönde",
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
            <span className={"mech m-" + d.mech} title={mechInfo[d.mech]}>
              {mechanisms[d.mech]}
            </span>
          </div>
        ))}
      </div>
      {!!r.strengths.length && (
        <div className="stack tight">
          <span className="kicker">Sizi buluşturan</span>
          <ul className="plain why">
            {r.strengths.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      {!!r.complements.length && (
        <div className="stack tight">
          <span className="kicker">
            Birbirinizi tamamlayabileceğiniz yerler
          </span>
          <ul className="plain plus">
            {r.complements.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      {!!r.frictions.length && (
        <div className="stack tight">
          <span className="kicker">Konuşmaya değer farklar</span>
          <ul className="plain gap">
            {r.frictions.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      {!!r.unknown.length && (
        <p className="muted small">Henüz bilinmiyor: {r.unknown.join(", ")}.</p>
      )}
      {!!missing.length && start && (
        <div className="stack tight">
          <span className="muted small">
            Bu raporu senin tarafında derinleştiren modüller:
          </span>
          <Modules p={p} start={start} only={missing.map((x) => x.id)} />
        </div>
      )}
      <div className="between small summaryline">
        <span className="muted">
          {r.score == null
            ? "Genel özet için veri az"
            : "Genel örtüşme " + r.score + "/100"}
        </span>
        <span className="muted">Veri kapsamı {r.coverage}/100</span>
      </div>
      <p className="muted small">
        {m.label} modu ({r.version}) kendi değişkenleri ve ağırlıklarıyla
        hesaplanır; ağırlıklar bizim hipotezimizdir, gerçek sonuçlarla
        doğrulanmadı. Duygu, ihtiyaç, bağlanma ve kişilik puanların bu rapora
        girmez.{" "}
        <a className="link" href="/bilim" target="_blank">
          Yöntem
        </a>
      </p>
    </div>
  );
}

export function ModePicker({ value, set }) {
  return (
    <div className="modepick" role="radiogroup" aria-label="Karşılaştırma türü">
      {Object.entries(modes).map(([id, m]) => (
        <button
          key={id}
          role="radio"
          aria-checked={value === id}
          className={"modecard" + (value === id ? " on" : "")}
          onClick={() => set(id)}
        >
          <strong>{m.label}</strong>
          <span className="small muted">{m.blurb}</span>
        </button>
      ))}
    </div>
  );
}
