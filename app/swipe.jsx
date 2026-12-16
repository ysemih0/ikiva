import { useEffect, useRef, useState } from "react";
import { Heart, X, Info, RotateCcw, Share2, Settings2 } from "lucide-react";
import { api, Avatar } from "./api";
import { itemLabel, valueName } from "./assessment";
import { Safety } from "./chat";
import { Report } from "./report";
import { modes } from "../core/modes.mjs";

const noteLabel = (k) =>
  k === "age" ? "Yaş aralığın" : k === "city" ? "Şehir tercihin" : itemLabel(k);
// Turns a model result into plain reasons. Items come only from the viewer's own expectations.
export function explain(r) {
  const known = r.parts.filter((x) => x.score != null);
  const strong = known.filter((x) => x.score >= 75).map((x) => x.label);
  const reasons = [
    ...(r.shared || []).map(
      (i) => "İkinizin de öncelikli değeri: " + valueName(i),
    ),
    ...r.notes
      .filter((n) => n.fit >= 0.75)
      .sort((a, b) => b.w - a.w || b.fit - a.fit)
      .map((n) => noteLabel(n.key) + " · beklentin karşılanıyor"),
  ];
  const gaps = [
    ...r.notes
      .filter((n) => n.fit < 0.5)
      .sort((a, b) => b.w - a.w)
      .map((n) => ({ text: noteLabel(n.key), important: n.w === 2 })),
    ...known
      .filter((x) => x.id === "values" && x.score < 50)
      .map(() => ({ text: "Değer öncelikleriniz farklı", important: false })),
    ...known
      .filter((x) => x.id !== "values" && x.sides[1] < 50)
      .map((x) => ({
        text: x.label + " · onun beklentileriyle örtüşme düşük",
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
      <div className="between">
        <strong>
          {r.score == null
            ? "Genel endeks için veri az"
            : "Uyum endeksi " + r.score + "/100"}
        </strong>
        <span className="muted small">Veri kapsamı {r.coverage}/100</span>
      </div>
      {r.conflict && (
        <p className="note">Bazı kesin şartlar uymuyor ya da eksik.</p>
      )}
      {r.parts.map((x) => (
        <div className="meter" key={x.id}>
          <div className="between small">
            <span>{x.label}</span>
            <strong>{x.score ?? "—"}</strong>
          </div>
          <div className="track">
            <i style={{ width: (x.score || 0) + "%" }} />
          </div>
          <p className="muted small">
            {x.score == null
              ? x.own
                ? "Henüz bilinmiyor: karşı tarafın bu alanda verisi yok."
                : "Henüz bilinmiyor: bu modülü doldurursan değerlendirilir."
              : x.id === "values"
                ? "Değer önceliklerinizin benzerliği"
                : "Senin beklentilerin " +
                  x.sides[0] +
                  " · onun beklentileri " +
                  x.sides[1]}
          </p>
        </div>
      ))}
      {!!reasons.length && (
        <div className="stack tight">
          <span className="kicker">Örtüşen noktalar</span>
          <ul className="plain why">
            {reasons.slice(0, 6).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      {!!gaps.length && (
        <div className="stack tight">
          <span className="kicker">Farklılıklar</span>
          <ul className="plain gap">
            {gaps.slice(0, 6).map((g) => (
              <li key={g.text}>
                {g.text}
                {g.important && (
                  <span className="hot"> · senin için önemli</span>
                )}
              </li>
            ))}
          </ul>
          <p className="muted small">
            Esnek dediğin farklar sohbetle konuşulabilecek konular. Kesin
            şartlar zaten filtrelenir.
          </p>
        </div>
      )}
      {!!unknown.length && r.score != null && (
        <p className="muted small">
          Henüz bilinmiyor: {unknown.map((x) => x.label).join(", ")}.
        </p>
      )}
      <p className="muted small">
        Kişilik ve yakınlık puanları bu endekse katılmaz: benzerliklerinin
        ilişki tatminine ek katkısı araştırmalarda çok küçük. Endeks beyanların
        karşılıklı örtüşmesidir, ilişkinin tutma olasılığı değildir.{" "}
        <a className="link" href="/bilim" target="_blank">
          Yöntem
        </a>
      </p>
    </div>
  );
}

function Card({ q, onInfo }) {
  const { strong, reasons, gaps, unknown } = explain(q.result);
  const why = [
    ...(strong.length
      ? ["Güçlü örtüşme · " + strong.slice(0, 2).join(", ")]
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
          <p className="muted">{q.city}</p>
        </div>
        <div className="score">
          {q.result.score == null ? (
            <small>veri az</small>
          ) : (
            <>
              <b>{q.result.score}</b>
              <small>endeks</small>
            </>
          )}
        </div>
      </div>
      <div className="cardbody">
        <div className="stack tight">
          <span className="kicker">Neden önerildi</span>
          {why.length ? (
            <ul className="plain why">
              {why.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          ) : (
            <p className="muted small">
              Kesin şartlarınız uyuşuyor, ama ortak veri henüz az.
            </p>
          )}
        </div>
        {!!diff.length && (
          <div className="stack tight">
            <span className="kicker">Konuşmaya değer farklar</span>
            <ul className="plain gap">
              {diff.map((g) => (
                <li key={g.text}>
                  {g.text}
                  {g.important && <span className="hot"> · önemli</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {!!unknown.length && (
          <p className="muted small">
            Henüz bilinmiyor: {unknown.map((x) => x.label).join(", ")}
          </p>
        )}
        {q.bio && <p className="bio">{q.bio}</p>}
        {!!tags.length && (
          <div className="tags">
            {tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        )}
        <button className="outline" onClick={onInfo}>
          <Info size={18} /> Uyum analizinin tamamı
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
          <p className="muted">{q.city}</p>
        </div>
        <div className="score">
          <b>{r.score}</b>
          <small>örtüşme</small>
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
            <span className="kicker">Neden önerildi</span>
            <ul className="plain why">
              {why.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        )}
        {!!r.frictions.length && (
          <div className="stack tight">
            <span className="kicker">Konuşmaya değer farklar</span>
            <ul className="plain gap">
              {r.frictions.slice(0, 2).map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        )}
        {q.bio && <p className="bio">{q.bio}</p>}
        {!!tags.length && (
          <div className="tags">
            {tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        )}
        <button className="outline" onClick={onInfo}>
          <Info size={18} /> Raporun tamamı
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
  head,
  tune,
}) {
  const romantic = mode === "romantic";
  const Face = romantic ? Card : ModeCard;
  const [cards, setCards] = useState(null);
  const [after, setAfter] = useState(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState(null);
  const [matched, setMatched] = useState(null);
  const [leaving, setLeaving] = useState("");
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
    load(null);
  }, []);
  useEffect(() => {
    if (cards && cards.length <= 2 && after && empty.current < 4) load(after);
  }, [cards?.length, after]);
  async function decide(q, kind) {
    seen.current.add(q.id);
    setCards((old) => old.filter((c) => c.id !== q.id));
    setInfo(null);
    try {
      const r = await api(kind, { id: q.id, mode });
      if (r.paired) setMatched(q);
    } catch (e) {
      tell(e.message);
    }
  }
  // No drag gesture: a decision is a deliberate button press after reading the analysis.
  function fling(kind) {
    const q = cards?.[0];
    if (!q || leaving) return;
    setLeaving(kind);
    setTimeout(() => {
      setLeaving("");
      decide(q, kind);
    }, 180);
  }
  useEffect(() => {
    const key = (e) => {
      if (info || matched || e.target.closest("input,textarea")) return;
      if (e.key === "ArrowRight") fling("like");
      if (e.key === "ArrowLeft") fling("pass");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  if (cards === null)
    return (
      <div className="deck">
        {head}
        <div className="center muted">Yükleniyor…</div>
      </div>
    );
  if (error && !cards.length)
    return (
      <div className="empty">
        {head}
        <p>{error}</p>
        <button className="outline" onClick={() => load(null)}>
          Tekrar dene
        </button>
      </div>
    );
  return (
    <div className="deck">
      {head}
      {tune && (
        <button className="link small tune" onClick={tune}>
          <Settings2 size={14} /> {modes[mode].label} ayarları
        </button>
      )}
      {!photo && (
        <button className="nophoto" onClick={() => go("me")}>
          Reveal fotoğrafın yok. Eşleşmelerinde fotoğraf açılmaz.{" "}
          <span className="hot">Ekle</span>
        </button>
      )}
      {cards.length ? (
        <div className="stackarea">
          <div className={"cardwrap " + leaving} key={cards[0].id}>
            <Face q={cards[0]} onInfo={() => setInfo(cards[0])} />
          </div>
        </div>
      ) : (
        <div className="empty">
          <div className="bigmark">∅</div>
          <h2>Şimdilik bu kadar.</h2>
          <p className="muted">
            Sana uyan herkesi gördün. Yeni insanlar katıldıkça burada
            belirecekler.
          </p>
          <button
            className="primary"
            onClick={() => {
              const data = {
                title: "ikiva",
                text: "Önce kendini tanı, sonra uyumunu gör. Ücretsiz kişilik ve değer profili.",
                url: location.origin,
              };
              if (navigator.share) navigator.share(data).catch(() => {});
              else
                navigator.clipboard
                  .writeText(location.origin)
                  .then(() => tell("Bağlantı kopyalandı."));
            }}
          >
            <Share2 size={18} /> Arkadaşlarına gönder
          </button>
          {after ? (
            <button
              className="outline"
              onClick={() => {
                empty.current = 0;
                load(after);
              }}
            >
              <RotateCcw size={18} /> Daha fazla aday ara
            </button>
          ) : (
            <button className="outline" onClick={() => load(null)}>
              <RotateCcw size={18} /> Yeniden bak
            </button>
          )}
          <button className="link" onClick={() => go("report")}>
            Profilini derinleştir, analizler netleşsin
          </button>
        </div>
      )}
      {!!cards.length && (
        <div className="actions">
          <button
            className="round no"
            aria-label="Geç"
            onClick={() => fling("pass")}
          >
            <X size={30} />
          </button>
          <button
            className="round yes"
            aria-label="İlgileniyorum"
            onClick={() => fling("like")}
          >
            <Heart size={30} />
          </button>
          <p className="keys" aria-hidden="true">
            <kbd>←</kbd> geç · <kbd>→</kbd> ilgileniyorum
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
                <span className="muted small">{info.city}</span>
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
              Kapat
            </button>
          </div>
        </div>
      )}
      {matched && (
        <div className="matchlayer">
          <div className="stack center">
            <span className="kicker">
              {romantic ? "Karşılıklı" : modes[mode].label + " · karşılıklı"}
            </span>
            <h1>Eşleştiniz.</h1>
            <div className="pairmarks">
              <Avatar q={p} big />
              <Avatar q={matched} big />
            </div>
            <p className="muted">
              Sen ve {matched.name} birbirinizle ilgilendiniz.{" "}
              {photo
                ? "10 dakika sonra fotoğraflarınız ikinize de açılacak."
                : "Fotoğraf eklersen 10 dakika sonra ikinize de açılır."}
            </p>
            <button
              className="primary wide"
              onClick={() => {
                const q = matched;
                setMatched(null);
                openChat(q);
              }}
            >
              Mesaj yaz
            </button>
            <button className="outline wide" onClick={() => setMatched(null)}>
              Keşfe devam
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
