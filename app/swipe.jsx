import { useEffect, useRef, useState } from "react";
import { Heart, X, Info, RotateCcw, Share2, Settings2 } from "lucide-react";
import { api, Avatar } from "./api";
import { itemLabel, valueName } from "./assessment";
import { Safety } from "./chat";
import { Report } from "./report";
import { modes } from "../core/modes.mjs";
import { t, href, home, rich } from "./i18n";
import { placeText } from "./place";

const noteLabel = (k) =>
  k === "age"
    ? t("Yaş aralığın")
    : k === "city"
      ? t("Şehir tercihin")
      : itemLabel(k);
// Turns a model result into plain reasons. Items come only from the viewer's own expectations.
export function explain(r) {
  const known = r.parts.filter((x) => x.score != null);
  const strong = known.filter((x) => x.score >= 75).map((x) => t(x.label));
  const reasons = [
    ...(r.shared || []).map((i) =>
      t("İkinizin de öncelikli değeri: {0}", [valueName(i)]),
    ),
    ...r.notes
      .filter((n) => n.fit >= 0.75)
      .sort((a, b) => b.w - a.w || b.fit - a.fit)
      .map((n) => t("{0} · beklentin karşılanıyor", [noteLabel(n.key)])),
  ];
  const gaps = [
    ...r.notes
      .filter((n) => n.fit < 0.5)
      .sort((a, b) => b.w - a.w)
      .map((n) => ({ text: noteLabel(n.key), important: n.w === 2 })),
    ...known
      .filter((x) => x.id === "values" && x.score < 50)
      .map(() => ({
        text: t("Değer öncelikleriniz farklı"),
        important: false,
      })),
    ...known
      .filter((x) => x.id !== "values" && x.sides[1] < 50)
      .map((x) => ({
        text: t("{0} · onun beklentileriyle örtüşme düşük", [t(x.label)]),
        important: false,
      })),
  ];
  const unknown = r.parts.filter((x) => x.score == null);
  return { strong, reasons, gaps, unknown };
}

export function Result({ result: r }) {
  const { reasons, gaps, unknown } = explain(r);
  return (
    <div className="stack">
      {r.score != null ? (
        <div className="between">
          <strong>{t("Uyum endeksi {0}/100", [r.score])}</strong>
          <span className="muted small">
            {t("Veri kapsamı {0}/100", [r.coverage])}
          </span>
        </div>
      ) : (
        <p className="muted small">
          {t(
            "Genel endeks için iki yönde de değerlendirilebilen beklentiler gerekir. Değerler tek başına yeterli olmaz. Fark etmez ve kesin şart seçimleri puana katılmaz.",
          )}
        </p>
      )}
      {r.conflict && (
        <p className="note">{t("Bazı kesin şartlar uymuyor ya da eksik.")}</p>
      )}
      {r.parts
        .filter((x) => x.score != null)
        .map((x) => (
          <div className="meter" key={x.id}>
            <div className="between small">
              <span>{t(x.label)}</span>
              <strong>{x.score}</strong>
            </div>
            <div className="track">
              <i style={{ width: (x.score || 0) + "%" }} />
            </div>
            <p className="muted small">
              {x.id === "values"
                ? t("Değer önceliklerinizin benzerliği")
                : t("Senin beklentilerin {0} · onun beklentileri {1}", [
                    x.sides[0],
                    x.sides[1],
                  ])}
            </p>
          </div>
        ))}
      {!!reasons.length && (
        <div className="stack tight">
          <span className="kicker">{t("Örtüşen noktalar")}</span>
          <ul className="plain why">
            {reasons.slice(0, 6).map((tv) => (
              <li key={tv}>{tv}</li>
            ))}
          </ul>
        </div>
      )}
      {!!gaps.length && (
        <div className="stack tight">
          <span className="kicker">{t("Farklılıklar")}</span>
          <ul className="plain gap">
            {gaps.slice(0, 6).map((g) => (
              <li key={g.text}>
                {g.text}
                {g.important && (
                  <span className="hot"> {t("· senin için önemli")}</span>
                )}
              </li>
            ))}
          </ul>
          <p className="muted small">
            {t(
              "Esnek dediğin farklar sohbetle konuşulabilecek konular. Kesin şartlar zaten filtrelenir.",
            )}
          </p>
        </div>
      )}
      {!!unknown.length && r.score != null && (
        <p className="muted small">
          {t("Henüz bilinmiyor: {0}.", [
            unknown.map((x) => t(x.label)).join(", "),
          ])}
        </p>
      )}
      <details>
        <summary className="small muted">{t("Endeksin sınırları")}</summary>
        <p className="muted small">
          {rich(
            t(
              "Kişilik ve yakınlık puanları bu endekse katılmaz: benzerliklerinin ilişki tatminine ek katkısı araştırmalarda çok küçük. Endeks beyanların karşılıklı örtüşmesidir, ilişkinin tutma olasılığı değildir. <a>Yöntem</a>",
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
      </details>
    </div>
  );
}

function Card({ q, onInfo }) {
  const { strong, reasons, gaps, unknown } = explain(q.result);
  const why = [
    ...(strong.length
      ? [t("Güçlü örtüşme · {0}", [strong.slice(0, 2).join(", ")])]
      : []),
    ...reasons,
  ].slice(0, 3);
  const diff = gaps.slice(0, 2);
  const tags = q.tags
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 5);
  return (
    <div className={"swipecard insight tone" + (q.tone || 0)}>
      <div className="cardhead">
        <div>
          <h2>
            {q.name}, {q.age}
          </h2>
          <p className="muted">{placeText(q)}</p>
        </div>
        <div className="score">
          {q.result.score == null ? (
            <small>{t("veri az")}</small>
          ) : (
            <>
              <b>{q.result.score}</b>
              <small>{t("endeks")}</small>
            </>
          )}
        </div>
      </div>
      <div className="cardbody">
        <div className="stack tight">
          <span className="kicker">{t("Neden önerildi")}</span>
          {why.length ? (
            <ul className="plain why">
              {why.map((tv) => (
                <li key={tv}>{tv}</li>
              ))}
            </ul>
          ) : (
            <p className="muted small">
              {t("Kesin şartlarınız uyuşuyor, ama ortak veri henüz az.")}
            </p>
          )}
        </div>
        {!!diff.length && (
          <div className="stack tight">
            <span className="kicker">{t("Konuşmaya değer farklar")}</span>
            <ul className="plain gap">
              {diff.map((g) => (
                <li key={g.text}>
                  {g.text}
                  {g.important && <span className="hot"> {t("· önemli")}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {!!unknown.length && (
          <p className="muted small">
            {t("Henüz bilinmiyor: {0}", [
              unknown.map((x) => t(x.label)).join(", "),
            ])}
          </p>
        )}
        {q.bio && <p className="bio">{q.bio}</p>}
        {!!tags.length && (
          <div className="tags">
            {tags.map((tv) => (
              <span key={tv}>{tv}</span>
            ))}
          </div>
        )}
        <button className="outline" onClick={onInfo}>
          <Info size={18} /> {t("Uyum analizinin tamamı")}
        </button>
      </div>
    </div>
  );
}
// Romantik dışı mod kartı: tek sayı yerine boyutlar ve nedenler. Cevaplar ve duygu/ihtiyaç verisi gelmez.
function ModeCard({ q, onInfo }) {
  const r = q.result;
  const why = [...r.strengths, ...r.complements].slice(0, 3);
  const tags = q.tags
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 5);
  return (
    <div className={"swipecard insight tone" + (q.tone || 0)}>
      <div className="cardhead">
        <div>
          <h2>
            {q.name}, {q.age}
          </h2>
          <p className="muted">{placeText(q)}</p>
        </div>
        <div className="score">
          <b>{r.score}</b>
          <small>{t("örtüşme")}</small>
        </div>
      </div>
      <div className="cardbody">
        <div className="dims compact">
          {r.dims
            .filter((d) => d.score != null)
            .map((d) => (
              <div key={d.id} className="dim">
                <div className="between small">
                  <span>{d.label}</span>
                  <strong>{d.score}</strong>
                </div>
                <div className="track">
                  <i style={{ width: d.score + "%" }} />
                </div>
              </div>
            ))}
        </div>
        {!!why.length && (
          <div className="stack tight">
            <span className="kicker">{t("Neden önerildi")}</span>
            <ul className="plain why">
              {why.map((tv) => (
                <li key={tv}>{tv}</li>
              ))}
            </ul>
          </div>
        )}
        {!!r.frictions.length && (
          <div className="stack tight">
            <span className="kicker">{t("Konuşmaya değer farklar")}</span>
            <ul className="plain gap">
              {r.frictions.slice(0, 2).map((tv) => (
                <li key={tv}>{tv}</li>
              ))}
            </ul>
          </div>
        )}
        {q.bio && <p className="bio">{q.bio}</p>}
        {!!tags.length && (
          <div className="tags">
            {tags.map((tv) => (
              <span key={tv}>{tv}</span>
            ))}
          </div>
        )}
        <button className="outline" onClick={onInfo}>
          <Info size={18} /> {t("Raporun tamamı")}
        </button>
      </div>
    </div>
  );
}
export function Deck({
  p,
  tell,
  openChat,
  go,
  photo,
  mode = "romantic",
  tune,
}) {
  const romantic = mode === "romantic";
  const Face = romantic ? Card : ModeCard;
  const [cards, setCards] = useState(null);
  const [after, setAfter] = useState(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState(null);
  const [matched, setMatched] = useState(null);
  const [shareUrl, setShareUrl] = useState("");
  const [leaving, setLeaving] = useState("");
  const acting = useRef(false);
  const mounted = useRef(false);
  const loading = useRef(false);
  const seen = useRef(new Set());
  // Pages scanned in a row without a new card. Strict filters must not walk the whole pool.
  const empty = useRef(0);
  async function load(cursor) {
    if (loading.current) return;
    loading.current = true;
    try {
      const r = await api("discover", { mode, after: cursor || undefined });
      const fresh = r.cards.filter((c) => !seen.current.has(c.id));
      empty.current = fresh.length ? 0 : empty.current + 1;
      setCards((old) => [...(cursor ? old || [] : []), ...fresh]);
      setAfter(r.after);
      setError("");
    } catch (e) {
      setError(e.message);
      setCards((old) => old || []);
    } finally {
      loading.current = false;
    }
  }
  useEffect(() => {
    mounted.current = true;
    load(null);
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (cards && cards.length <= 2 && after && empty.current < 4) load(after);
  }, [cards?.length, after]);
  // Keep the candidate in place until the server confirms the choice.
  async function fling(kind) {
    const q = cards?.[0];
    if (!q || acting.current) return;
    acting.current = true;
    setLeaving(kind);
    try {
      const r = await api(kind, { id: q.id, mode });
      if (!mounted.current) return;
      seen.current.add(q.id);
      setCards((old) => old.filter((c) => c.id !== q.id));
      setInfo(null);
      if (r.paired) setMatched(q);
    } catch (e) {
      if (mounted.current) {
        tell(e.message);
        // A server-side availability change cannot leave an unactionable card.
        if ([403, 404].includes(e.status)) load(null);
      }
    } finally {
      acting.current = false;
      if (mounted.current) setLeaving("");
    }
  }
  useEffect(() => {
    const key = (e) => {
      if (
        info ||
        matched ||
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.target.closest(
          "button, a, input, select, textarea, [contenteditable], nav",
        )
      )
        return;
      if (e.key === "ArrowRight") fling("like");
      if (e.key === "ArrowLeft") fling("pass");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <div className="deck">
      {tune && (
        <button className="link small tune" onClick={tune}>
          <Settings2 size={14} /> {t("{0} ayarları", [t(modes[mode].label)])}
        </button>
      )}
      {cards?.length > 0 && !photo && (
        <button className="nophoto" onClick={() => go("me")}>
          {t("Reveal fotoğrafın yok. Eşleşmelerinde fotoğraf açılmaz.")}{" "}
          <span className="hot">{t("Ekle")}</span>
        </button>
      )}
      {cards === null ? (
        <div className="center muted" role="status">
          {t("Yükleniyor…")}
        </div>
      ) : error && !cards.length ? (
        <div className="empty">
          <p role="status">{error}</p>
          <button className="outline" onClick={() => load(after || null)}>
            {t("Tekrar dene")}
          </button>
        </div>
      ) : cards.length ? (
        <div className="stackarea">
          <div className="cardwrap" aria-busy={!!leaving} key={cards[0].id}>
            <Face q={cards[0]} onInfo={() => setInfo(cards[0])} />
          </div>
        </div>
      ) : (
        <div className="empty">
          <div className="bigmark">∅</div>
          <h2>{t("Şimdilik bu kadar.")}</h2>
          <p className="muted">
            {t(
              "Bu modda şimdilik yeni öneri yok. Diğer modlara bakabilir veya daha sonra yeniden deneyebilirsin.",
            )}
          </p>
          <button
            className="primary"
            onClick={async () => {
              const data = {
                title: "ikiva",
                text: t(
                  "Önce kendini tanı, sonra uyumunu gör. Ücretsiz kişilik ve değer profili.",
                ),
                url: location.origin + home(),
              };
              try {
                if (navigator.share) await navigator.share(data);
                else {
                  await navigator.clipboard.writeText(data.url);
                  tell(t("Bağlantı kopyalandı."));
                }
              } catch (e) {
                if (e.name !== "AbortError") setShareUrl(data.url);
              }
            }}
          >
            <Share2 size={18} /> {t("Arkadaşlarına gönder")}
          </button>
          {shareUrl && (
            <label>
              {t("Bağlantıyı elle kopyala")}
              <input
                value={shareUrl}
                readOnly
                onFocus={(e) => e.currentTarget.select()}
              />
            </label>
          )}
          {after ? (
            <button
              className="outline"
              onClick={() => {
                empty.current = 0;
                load(after);
              }}
            >
              <RotateCcw size={18} /> {t("Daha fazla aday ara")}
            </button>
          ) : (
            <button className="outline" onClick={() => load(null)}>
              <RotateCcw size={18} /> {t("Yeniden bak")}
            </button>
          )}
          <button className="link" onClick={() => go("report")}>
            {t("Profilini derinleştir, analizler netleşsin")}
          </button>
        </div>
      )}
      {!!cards?.length && (
        <div className="actions">
          <button
            className="round no"
            aria-label={t("Geç")}
            disabled={!!leaving}
            onClick={() => fling("pass")}
          >
            <X size={30} />
          </button>
          <button
            className="round yes"
            aria-label={t("İlgileniyorum")}
            disabled={!!leaving}
            onClick={() => fling("like")}
          >
            <Heart size={30} />
          </button>
          <p className="keys" aria-hidden="true">
            <kbd>←</kbd> {t("geç")} · <kbd>→</kbd> {t("ilgileniyorum")}
          </p>
        </div>
      )}
      {info && (
        <div className="sheet" onClick={() => setInfo(null)}>
          <div className="sheetbody stack" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <Avatar q={info} />
              <div>
                <h3>
                  {info.name}, {info.age}
                </h3>
                <span className="muted small">{placeText(info)}</span>
              </div>
            </div>
            {romantic ? (
              <Result result={info.result} />
            ) : (
              <Report result={info.result} />
            )}
            <Safety
              id={info.id}
              tell={tell}
              done={() => {
                seen.current.add(info.id);
                setCards((old) => old.filter((c) => c.id !== info.id));
                setInfo(null);
              }}
            />
            <button className="outline" onClick={() => setInfo(null)}>
              {t("Kapat")}
            </button>
          </div>
        </div>
      )}
      {matched && (
        <div className="matchlayer">
          <div className="stack center">
            <span className="kicker">
              {romantic
                ? t("Karşılıklı")
                : t("{0} · karşılıklı", [t(modes[mode].label)])}
            </span>
            <h1>{t("Eşleştiniz.")}</h1>
            <div className="pairmarks">
              <Avatar q={p} big />
              <Avatar q={matched} big />
            </div>
            <p className="muted">
              {t("Sen ve {0} birbirinizle ilgilendiniz. {1}", [
                matched.name,
                photo
                  ? t("10 dakika sonra fotoğraflarınız ikinize de açılacak.")
                  : t("Fotoğraf eklersen 10 dakika sonra ikinize de açılır."),
              ])}
            </p>
            <button
              className="primary wide"
              onClick={() => {
                const q = matched;
                setMatched(null);
                openChat(q);
              }}
            >
              {t("Mesaj yaz")}
            </button>
            <button className="outline wide" onClick={() => setMatched(null)}>
              {t("Keşfe devam")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
