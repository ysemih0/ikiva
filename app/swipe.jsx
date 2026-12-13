import { useEffect, useRef, useState } from "react";
import { Heart, X, Info, RotateCcw, Share2 } from "lucide-react";
import { api, Avatar, initial } from "./api";
import { Safety } from "./chat";

export function Result({ result: r }) {
  const parts = r.parts.filter((x) => x.score != null);
  return (
    <div className="stack">
      <div className="between">
        <strong>
          {r.score == null ? "Puan için veri az" : "Uyum " + r.score + "/100"}
        </strong>
        <span className="muted small">Kapsam {r.coverage}/100</span>
      </div>
      {r.conflict && (
        <p className="note">Bazı kesin şartlar uymuyor ya da eksik.</p>
      )}
      {parts.map((x) => (
        <div className="meter" key={x.label}>
          <div className="between small">
            <span>{x.label}</span>
            <strong>{x.score}</strong>
          </div>
          <div className="track">
            <i style={{ width: x.score + "%" }} />
          </div>
        </div>
      ))}
      {r.directions && (
        <p className="muted small">
          Senin beklentilerine uyum {r.directions[0]} · onun beklentilerine{" "}
          {r.directions[1]}
        </p>
      )}
      <p className="muted small">
        Deneysel bir ölçü. İlişkinin tutacağını söylemez.{" "}
        <a className="link" href="/bilim" target="_blank">
          Hesaplama
        </a>
      </p>
    </div>
  );
}

const pick = (r, a, b) =>
  r.parts
    .filter((x) => x.score != null && x.score >= a && x.score <= b)
    .map((x) => x.label);

function Card({ q, onInfo, cardRef, onDrag, onDrop }) {
  const start = useRef(null);
  const close = pick(q.result, 80, 100).slice(0, 2);
  const parts = q.result.parts.filter((x) => x.score != null).slice(0, 4);
  const tags = q.tags
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 5);
  return (
    <div
      className={"swipecard tone" + (q.tone || 0)}
      ref={cardRef}
      onPointerDown={(e) => {
        if (e.target.closest("button")) return;
        start.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.classList.add("dragging");
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        onDrag(e.clientX - start.current.x, e.clientY - start.current.y);
      }}
      onPointerUp={(e) => {
        if (!start.current) return;
        e.currentTarget.classList.remove("dragging");
        onDrop(e.clientX - start.current.x);
        start.current = null;
      }}
      onPointerCancel={(e) => {
        e.currentTarget.classList.remove("dragging");
        start.current = null;
        onDrop(0);
      }}
    >
      <div className="glyph" aria-hidden="true">
        {initial(q.name)}
      </div>
      <span className="stamp yes">BEĞEN</span>
      <span className="stamp no">GEÇ</span>
      <div className="score">
        {q.result.score == null ? (
          <small>uyum ?</small>
        ) : (
          <>
            <b>{q.result.score}</b>
            <small>uyum</small>
          </>
        )}
      </div>
      <div className="cardbody">
        {!!parts.length && (
          <div className="minibars">
            {parts.map((x) => (
              <div key={x.label}>
                <span>{x.label}</span>
                <div className="track">
                  <i style={{ width: x.score + "%" }} />
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="between">
          <h2>
            {q.name}, {q.age}
          </h2>
          <button className="infobtn" onClick={onInfo} aria-label="Ayrıntılar">
            <Info size={20} />
          </button>
        </div>
        <p className="muted">{q.city}</p>
        {q.bio && <p className="bio">{q.bio}</p>}
        {!!tags.length && (
          <div className="tags">
            {tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        )}
        {!!close.length && (
          <p className="small">
            <span className="hot">Ortak yönünüz</span> · {close.join(", ")}
          </p>
        )}
      </div>
    </div>
  );
}

export function Deck({ p, tell, openChat, go, photo }) {
  const [cards, setCards] = useState(null);
  const [after, setAfter] = useState(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState(null);
  const [matched, setMatched] = useState(null);
  const top = useRef();
  const loading = useRef(false);
  const seen = useRef(new Set());
  async function load(cursor) {
    if (loading.current) return;
    loading.current = true;
    try {
      const r = await api("discover", { after: cursor || undefined });
      const fresh = r.cards.filter((c) => !seen.current.has(c.id));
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
    if (cards && cards.length <= 2 && after) load(after);
  }, [cards?.length, after]);
  async function decide(q, kind) {
    seen.current.add(q.id);
    setCards((old) => old.filter((c) => c.id !== q.id));
    setInfo(null);
    try {
      const r = await api(kind, { id: q.id });
      if (r.paired) setMatched(q);
    } catch (e) {
      tell(e.message);
    }
  }
  function drag(dx, dy) {
    const el = top.current;
    if (!el) return;
    el.style.transform =
      "translate(" + dx + "px," + dy * 0.3 + "px) rotate(" + dx / 18 + "deg)";
    el.style.setProperty("--yes", Math.max(0, Math.min(1, dx / 110)));
    el.style.setProperty("--no", Math.max(0, Math.min(1, -dx / 110)));
  }
  function fling(kind) {
    const el = top.current,
      q = cards?.[0];
    if (!q) return;
    if (el) {
      el.classList.add("flying");
      drag(kind === "like" ? 600 : -600, 40);
    }
    setTimeout(() => decide(q, kind), el ? 220 : 0);
  }
  function drop(dx) {
    if (dx > 110) fling("like");
    else if (dx < -110) fling("pass");
    else if (top.current) {
      top.current.classList.add("snap");
      drag(0, 0);
      setTimeout(() => top.current?.classList.remove("snap"), 250);
    }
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
  if (cards === null) return <div className="center muted">Yükleniyor…</div>;
  if (error && !cards.length)
    return (
      <div className="empty">
        <p>{error}</p>
        <button className="outline" onClick={() => load(null)}>
          Tekrar dene
        </button>
      </div>
    );
  return (
    <div className="deck">
      {!photo && (
        <button className="nophoto" onClick={() => go("me")}>
          Reveal fotoğrafın yok. Eşleşmelerinde fotoğraf açılmaz.{" "}
          <span className="hot">Ekle</span>
        </button>
      )}
      {cards.length ? (
        <div className="stackarea">
          {cards
            .slice(0, 3)
            .reverse()
            .map((q, i, list) => {
              const first = i === list.length - 1;
              return first ? (
                <Card
                  key={q.id}
                  q={q}
                  cardRef={top}
                  onInfo={() => setInfo(q)}
                  onDrag={drag}
                  onDrop={drop}
                />
              ) : (
                <div
                  key={q.id}
                  className={"swipecard back tone" + (q.tone || 0)}
                  data-depth={list.length - 1 - i}
                >
                  <div className="glyph">{initial(q.name)}</div>
                </div>
              );
            })}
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
                text: "Önce test, sonra kaydır. Fotoğraf yok.",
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
          <button className="outline" onClick={() => load(null)}>
            <RotateCcw size={18} /> Yeniden bak
          </button>
          <button className="link" onClick={() => go("detail")}>
            Daha çok soru cevapla, eşleşmeler netleşsin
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
            aria-label="Beğen"
            onClick={() => fling("like")}
          >
            <Heart size={30} />
          </button>
          <p className="keys" aria-hidden="true">
            <kbd>←</kbd> geç · <kbd>→</kbd> beğen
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
            <Result result={info.result} />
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
            <span className="kicker">Karşılıklı</span>
            <h1>Eşleştiniz.</h1>
            <div className="pairmarks">
              <Avatar q={p} big />
              <Avatar q={matched} big />
            </div>
            <p className="muted">
              Sen ve {matched.name} birbirinizi beğendiniz.{" "}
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
              Kaydırmaya devam
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
