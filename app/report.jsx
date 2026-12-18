import { Practice } from "./practice";
import { modes, mechanisms } from "../core/modes.mjs";
import { Result } from "./swipe";
import {
  inviteQuestions,
  preferenceQuestions,
} from "../core/invite-assessment.mjs";
import { t, N_, href, rich } from "./i18n";

const mechInfo = {
  benzer: N_("Aynı yerde durmanız"),
  tamamlayici: N_("Birinizin güçlü olduğu yerde diğerinin eksik kalmaması"),
  karsilikli: N_("İkinizin de yeterli olması gereken koşul"),
  beklenti: N_("Birinin beklentisinin diğerince karşılanması, iki yönde"),
};

// Bağlantı türüne göre rapor. Tek sayı en sonda ve küçük: asıl içerik boyutlar ve açıklamalar.
export function Report({ result: r }) {
  if (!r) return null;
  if (r.mode === "romantic" || !r.dims) return <Result result={r} />;
  const m = modes[r.mode];
  return (
    <div className="stack report">
      <div className="dims">
        {r.dims
          .filter((d) => d.score != null)
          .map((d) => (
            <div key={d.id} className="dim">
              <div className="between small">
                <span>{d.label}</span>
                <strong>{d.score}</strong>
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
      <div className="between small summaryline">
        <span className="muted">
          {r.score == null
            ? t("Genel özet için veri az")
            : t("Genel örtüşme {0}/100", [r.score])}
        </span>
        {r.coverage > 0 && (
          <span className="muted">
            {t("Veri kapsamı {0}/100", [r.coverage])}
          </span>
        )}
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

const prompts = {
  goals: N_(
    "Biriniz başka bir şehirde iş bulursa birlikte hangi kararı ne zamana kadar almak istersiniz?",
  ),
  needs: N_(
    "Yoğun bir haftanın sonunda ne zaman yakınlık, ne zaman yalnız kalmak istersiniz?",
  ),
  talk: N_(
    "Tartışmaya ara verdiğinizde konuya ne zaman ve nasıl geri dönersiniz?",
  ),
  mind: N_(
    "Son zamanlarda fikrinizi değiştiren bir konuşma oldu mu? Neyi farklı duydunuz?",
  ),
  life: N_(
    "Boş bir pazar günü için plan yaparken hangi iki alışkanlığınızdan vazgeçmek istemezsiniz?",
  ),
};

export function InviteReport({ result, p, prepare }) {
  const { mode, themes = [] } = result;
  const missing = result.score == null ? inviteQuestions(p, mode, true) : [];
  const prefs = mode === "romantic" ? preferenceQuestions(p) : [];
  return (
    <>
      {result.score != null && <Report result={result} />}
      {themes.length ? (
        <div className="stack themes">
          <h3>{t("Ortak yanıtlarınız")}</h3>
          {themes.map(({ id, similar }) => (
            <details key={id}>
              <summary>
                <strong>
                  {t(result.parts.find((x) => x.id === id).label)} ·{" "}
                  {similar ? t("Benzer eğilimler") : t("Belirgin farklar")}
                </strong>
              </summary>
              <p>{t(prompts[id])}</p>
            </details>
          ))}
          <details>
            <summary className="small muted">
              {t("Bu özet nasıl okunur?")}
            </summary>
            <p className="muted small">
              {t(
                "Her başlıkta en az üç ortak yanıt var. Çoğu aynı ya da ölçekte en fazla bir adım uzaksa benzer sayılır. Seçenekli planlarda aynı seçim aranır. Bu özet puanı etkilemez.",
              )}
            </p>
          </details>
        </div>
      ) : (
        result.score == null && (
          <p className="note">
            {t(
              "İkinizin ortak yanıtları henüz genel bir uyum özeti için yeterli değil.",
            )}
          </p>
        )
      )}
      {result.score == null && <Report result={result} />}
      {missing.length > 0 ? (
        <>
          <p className="muted small">
            {t(
              "Aynı konuları karşılaştırmak için yanıtlamadığın {0} soru var. Yalnızca bunlar açılır.",
              [missing.length],
            )}
          </p>
          <button
            className="outline"
            onClick={() => prepare(mode, "common", "results")}
          >
            {t("Eksik soruları yanıtla")}
          </button>
        </>
      ) : (
        <>
          {result.score == null && (
            <p className="small">
              {t(
                "Bu davetin temel sorularını tamamladın. İkinizden biri yeni yanıt kaydedince rapor güncellenir.",
              )}
            </p>
          )}
          {prefs.length > 0 && (
            <>
              <p className="muted small">
                {t(
                  "İkiniz de beklenti ekleyebilirsiniz. Bu adım isteğe bağlıdır. Tercihler romantik keşifte de kullanılır.",
                )}
              </p>
              <button
                className="outline"
                onClick={() => prepare(mode, "preferences", "results")}
              >
                {t("Beklentilerimi ekle ({0})", [prefs.length])}
              </button>
            </>
          )}
        </>
      )}
      <Practice mode={mode} />
    </>
  );
}
