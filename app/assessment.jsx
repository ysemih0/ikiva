import { useEffect, useRef, useState } from "react";
import { sections, traits, names, endpoints, priority } from "../core/tr.mjs";
import { profile } from "../core/model.mjs";
import { ArrowLeft, Download, X } from "lucide-react";

// Every item keeps its catalogue id ("group-index"), so a short form and the full form feed the same model.
export const full = sections.flatMap((items, g) =>
  items.map((_, i) => g + "-" + i),
);
// Quick form: goals, needs, conversation and lifestyle items that carry matching weight (see DECISIONS.md).
export const quick = [
  "2-0",
  "2-1",
  "2-2",
  "2-3",
  "4-0",
  "4-2",
  "4-3",
  "4-7",
  "3-2",
  "3-3",
  "3-4",
  "3-7",
  "5-0",
  "5-3",
  "5-5",
  "5-6",
];
export const answered = (p, keys) => keys.filter((k) => p.answers[k]?.x).length;
export const resume = (p, keys) =>
  Math.max(
    0,
    keys.findIndex((k) => !p.answers[k]?.x),
  );

const often = ["Hiç", "Az", "Orta", "Çok", "Çok fazla"];
const agree = [
  "Hiç doğru değil",
  "Pek doğru değil",
  "Ne doğru ne yanlış",
  "Oldukça doğru",
  "Çok doğru",
];
const importance = ["Önemsiz", "Az önemli", "Orta", "Önemli", "Çok önemli"];
const hints = [
  "Bu cümle seni ne kadar anlatıyor?",
  "Hayatında bu ne kadar önemli?",
  "Sen ne istiyorsun, karşındakinden ne bekliyorsun?",
  "Günlük hayatında buna ne kadar yer veriyorsun?",
  "İlişkide sen ne kadar yaparsın, karşındakinden ne beklersin?",
  "Tipik bir haftanda buna ne kadar yer var?",
  "Yakın ilişkilerinde bu seni ne kadar anlatıyor? Sadece sen görürsün.",
];

export function Test({ keys, at = 0, p, stage, onDone, onExit }) {
  const [i, setI] = useState(at);
  const timer = useRef();
  const key = keys[i];
  const [g, n] = key.split("-").map(Number);
  const [label, ...opts] = sections[g][n].split("|");
  const r = p.answers[key] || {};
  const pair = g >= 2 && g <= 5;
  const scale = g === 2 ? opts : pair ? often : g === 1 ? importance : agree;
  const [weight, setWeight] = useState(r.w || 1);
  useEffect(() => {
    setWeight(p.answers[key]?.w || 1);
    return () => clearTimeout(timer.current);
  }, [key]);
  const locked = key === "2-0" && !r.x;
  function move(d) {
    clearTimeout(timer.current);
    const j = i + d;
    if (j < 0) return onExit();
    if (j >= keys.length) return onDone();
    setI(j);
  }
  function later() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => move(1), 280);
  }
  function put(patch) {
    const next = { ...r, ...patch };
    const answers = { ...p.answers };
    if (!next.x && !next.want) delete answers[key];
    else answers[key] = next;
    stage({ ...p, answers, step: full.indexOf(key) });
  }
  function want(v) {
    if (!v) put({ want: 0, w: 0 });
    else
      put({
        want: v,
        w: weight,
        ...(g > 2 && r.tol == null ? { tol: 1 } : {}),
      });
    if (r.x) later();
  }
  function cycle() {
    const w = (weight % 3) + 1;
    setWeight(w);
    if (r.want) put({ w });
  }
  return (
    <div className="test">
      <div className="testbar">
        <button className="icon" aria-label="Geri" onClick={() => move(-1)}>
          <ArrowLeft />
        </button>
        <div className="track">
          <i style={{ width: ((i + 1) / keys.length) * 100 + "%" }} />
        </div>
        <span className="count">
          {i + 1}/{keys.length}
        </span>
        <button className="icon" aria-label="Kapat" onClick={onExit}>
          <X />
        </button>
      </div>
      <div className="qa" key={key}>
        <span className="kicker">{names[g]}</span>
        <h2>{label}</h2>
        <p className="muted">{hints[g]}</p>
        {!pair ? (
          <div className="scale">
            {scale.map((t, j) => (
              <button
                key={j}
                className={"opt" + (r.x === j + 1 ? " on" : "")}
                onClick={() => {
                  put({ x: j + 1 });
                  later();
                }}
              >
                {t}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="rowlabel">Sen</div>
            <div className={"chips" + (g === 2 ? " wide" : "")}>
              {scale.map((t, j) => (
                <button
                  key={j}
                  className={"chip" + (r.x === j + 1 ? " on" : "")}
                  onClick={() => put({ x: j + 1 })}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="rowlabel between">
              <span>Karşındaki</span>
              <button
                className={"weight w" + weight}
                onClick={cycle}
                title="Önem derecesini değiştir"
              >
                {priority[weight]}
              </button>
            </div>
            <div className={"chips" + (g === 2 ? " wide" : "")}>
              {scale.map((t, j) => (
                <button
                  key={j}
                  className={"chip" + (r.want === j + 1 ? " on" : "")}
                  onClick={() => want(j + 1)}
                >
                  {t}
                </button>
              ))}
              <button
                className={"chip ghost" + (r.x && !r.want ? " on" : "")}
                onClick={() => want(0)}
              >
                Fark etmez
              </button>
            </div>
            {weight === 3 && (
              <p className="note">
                Kesin şart: buna uymayan kişiler sana hiç gösterilmez.
              </p>
            )}
          </>
        )}
      </div>
      <div className="testfoot">
        <button
          className="primary wide"
          disabled={locked}
          onClick={() => move(1)}
        >
          {i === keys.length - 1
            ? "Bitir"
            : r.x || r.want
              ? "İleri"
              : locked
                ? "Bunu seçmen lazım"
                : "Atla"}
        </button>
      </div>
    </div>
  );
}

function Meter({ value, max = 5, label }) {
  return (
    <div className="meter">
      <div className="between">
        <span>{label}</span>
        <strong>{value ?? "—"}</strong>
      </div>
      <div className="track">
        <i style={{ width: ((value || 0) / max) * 100 + "%" }} />
      </div>
    </div>
  );
}

function card(scores) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d");
  const txt = (x, y, s, t, color = "#f4efe9", w = 700) => {
    c.fillStyle = color;
    c.font = w + " " + s + "px system-ui, sans-serif";
    c.fillText(t, x, y);
  };
  c.fillStyle = "#0b0b0b";
  c.fillRect(0, 0, 1080, 1350);
  txt(90, 140, 64, "ikiva", "#ff5b14", 900);
  txt(90, 290, 78, "Kişilik profilim", "#f4efe9", 900);
  scores.forEach((x, i) => {
    const y = 420 + i * 150;
    txt(90, y, 38, traits[i]);
    txt(900, y, 38, x.toFixed(1), "#ff5b14");
    c.fillStyle = "#262626";
    c.fillRect(90, y + 30, 900, 22);
    c.fillStyle = "#ff5b14";
    c.fillRect(90, y + 30, 180 * x, 22);
  });
  txt(
    90,
    1250,
    30,
    "1–5 arası öz değerlendirme · klinik değil",
    "#8f8a84",
    500,
  );
  const a = document.createElement("a");
  a.href = canvas.toDataURL();
  a.download = "ikiva.png";
  a.click();
}

export function Dashboard({ p, begin, back }) {
  const { scores, centered, attach, flat } = profile(p);
  return (
    <div className="page stack">
      <div className="pagehead">
        <button className="icon" aria-label="Geri" onClick={back}>
          <ArrowLeft />
        </button>
        <h2>Raporum</h2>
      </div>
      <section className="panel stack">
        <h3>Kişilik</h3>
        {scores.every((x) => x == null) && (
          <p className="muted">
            Kişilik bölümünü bitirince beş boyuttaki ortalaman burada çıkar.
          </p>
        )}
        {flat && (
          <p className="note">Hepsine aynı cevabı vermişsin. Bir göz at.</p>
        )}
        {scores.map((x, i) => (
          <div key={i}>
            <Meter label={traits[i]} value={x} />
            {!!x && (x >= 3.5 || x <= 2.5) && (
              <p className="muted small">{endpoints[i][Number(x >= 3.5)]}</p>
            )}
          </div>
        ))}
        {scores.every(Boolean) && (
          <button className="outline" onClick={() => card(scores)}>
            <Download size={18} /> Kartı indir
          </button>
        )}
        <button className="link" onClick={() => begin(full.indexOf("0-0"))}>
          Kişilik sorularına git
        </button>
      </section>
      <section className="panel stack">
        <h3>Değerlerin</h3>
        {centered ? (
          centered
            .map((x, i) => ({ x, label: sections[1][i] }))
            .sort((a, b) => b.x - a.x)
            .map(({ x, label }) => (
              <div key={label} className="between small">
                <span>{label}</span>
                <strong className={x > 0 ? "hot" : ""}>
                  {x > 0 ? "+" : ""}
                  {x.toFixed(1)}
                </strong>
              </div>
            ))
        ) : (
          <p className="muted">
            On değerin hepsini puanlayınca sıralaman çıkar.
          </p>
        )}
        <button className="link" onClick={() => begin(full.indexOf("1-0"))}>
          Değer sorularına git
        </button>
      </section>
      <section className="panel stack">
        <h3>Yakınlık</h3>
        {attach.map((x, i) => (
          <Meter key={i} label={i ? "Kaçınma" : "Kaygı"} value={x} />
        ))}
        <p className="muted small">
          Sadece kendin için. Kimseye gösterilmez, eşleşmeyi etkilemez, tanı
          koymaz.
        </p>
        <button className="link" onClick={() => begin(full.indexOf("6-0"))}>
          Yakınlık sorularına git
        </button>
      </section>
      <a href="/bilim" className="link">
        Nasıl hesaplıyoruz?
      </a>
    </div>
  );
}
