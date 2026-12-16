import { useEffect, useRef, useState } from "react";
import {
  sections,
  traits,
  names,
  intros,
  endpoints,
  priority,
  mini,
  values,
} from "../core/tr.mjs";
import { profile, top, categories } from "../core/model.mjs";
import { SpecialConsent, specialKeys } from "./special";
import { ArrowLeft, Download, X } from "lucide-react";

// Every item keeps its catalogue id ("group-index"), so the core form, the modules and the full form feed the same model.
export const full = sections.flatMap((items, g) =>
  items.map((_, i) => g + "-" + i),
);
const ids = (g, list) => list.map((i) => g + "-" + i);
// Core assessment (about 6 minutes): goals, Mini-IPIP, values, key needs and two common deal-breakers.
// Mini-IPIP is administered in its published interleaved order (E, A, C, N, I).
export const core = [
  ...ids(2, [0, 1, 2, 3]),
  ...[0, 1, 2, 3].flatMap((k) => mini.map((t) => "0-" + t[k])),
  ...ids(1, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]),
  ...ids(4, [1, 2, 0, 7]),
  ...ids(5, [6, 5]),
];
const rest = (g) =>
  sections[g].map((_, i) => g + "-" + i).filter((k) => !core.includes(k));
// Optional modules. Each one states what it adds; none is required to use the app.
export const modules = [
  {
    id: "big",
    title: "Kişilik · tam profil",
    gain: "Kısa formdan 50 maddelik IPIP ölçümüne geçersin. Puanların daha az ölçüm hatası taşır.",
    keys: rest(0),
  },
  {
    id: "needs",
    title: "İhtiyaçlar ve iletişim",
    gain: "Yakınlık, destek, özel alan ve iletişim beklentilerin eşleşmeye eklenir.",
    keys: rest(4),
  },
  {
    id: "mind",
    title: "Zihin ve sohbet",
    gain: "Merak ve fikir paylaşımı beklentin “Entelektüel paylaşım” uyumunu açar.",
    keys: rest(3),
  },
  {
    id: "life",
    title: "Yaşam tarzı",
    gain: "Gündelik alışkanlıklarda hangi farkların senin için önemli olduğunu ekler.",
    keys: rest(5),
  },
  {
    id: "future",
    title: "Gelecek planları",
    gain: "Uzak mesafe ve yaşamak istediğin yer ilişki beklentilerine eklenir.",
    keys: rest(2),
  },
  {
    id: "attach",
    title: "Yakınlık eğilimin",
    gain: "Yalnız sana görünür. Eşleşmeyi etkilemez, kendini gözlemlemen için.",
    keys: ids(6, [0, 1, 2, 3, 4, 5]),
  },
];
export const minutes = (keys) =>
  Math.max(
    1,
    Math.round(keys.reduce((s, k) => s + (pairs(k) ? 12 : 6), 0) / 60),
  );
const pairs = (k) => +k[0] >= 2 && +k[0] <= 5;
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

export function Test({ keys, at = 0, p, stage, onDone, onExit, grant, busy }) {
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
  const ask = specialKeys.includes(key) && !p.special;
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
        <p className="muted">
          {i === 0 || keys[i - 1][0] !== key[0] ? intros[g] : hints[g]}
        </p>
        {ask ? (
          <SpecialConsent grant={grant} busy={busy} />
        ) : !pair ? (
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

function Meter({ value, max = 5, label, hint }) {
  return (
    <div className="meter">
      <div className="between">
        <span>{label}</span>
        <strong>{value ?? "—"}</strong>
      </div>
      <div className="track">
        <i style={{ width: ((value || 0) / max) * 100 + "%" }} />
      </div>
      {hint && <p className="muted small">{hint}</p>}
    </div>
  );
}

// Text of an answer on the scale used for that item.
export function answerText(key, v) {
  const [g, i] = key.split("-").map(Number);
  return g === 2 ? sections[g][i].split("|")[v] : often[v - 1];
}
export const itemLabel = (key) => {
  const [g, i] = key.split("-").map(Number);
  return sections[g][i].split("|")[0];
};
export const valueName = (i) => values[i].split(" · ")[0];

function card(scores, best) {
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
  txt(90, 270, 72, "Kişilik ve değerlerim", "#f4efe9", 900);
  scores.forEach((x, i) => {
    const y = 380 + i * 132;
    txt(90, y, 36, traits[i]);
    txt(900, y, 36, x.toFixed(1), "#ff5b14");
    c.fillStyle = "#262626";
    c.fillRect(90, y + 26, 900, 20);
    c.fillStyle = "#ff5b14";
    c.fillRect(90, y + 26, 180 * x, 20);
  });
  if (best.length) {
    txt(90, 1080, 32, "En önem verdiğim değerler", "#8f8a84", 600);
    txt(90, 1140, 44, best.map(valueName).join(" · "), "#f4efe9", 800);
  }
  txt(
    90,
    1260,
    28,
    "1–5 arası öz değerlendirme · klinik değil · " + location.hostname,
    "#8f8a84",
    500,
  );
  const a = document.createElement("a");
  a.href = canvas.toDataURL();
  a.download = "ikiva.png";
  a.click();
}

export function Modules({ p, start }) {
  const coreLeft = core.length - answered(p, core);
  return (
    <div className="stack">
      <button className="item module" onClick={() => start(core)}>
        <span className="grow">
          <strong>Temel değerlendirme</strong>
          <span className="muted small">
            Hedefler, kısa kişilik formu, değerler ve temel ihtiyaçlar.
          </span>
        </span>
        <span className={coreLeft ? "muted" : "hot"}>
          {coreLeft ? answered(p, core) + "/" + core.length : "Tamam"}
        </span>
      </button>
      {modules.map((m) => {
        const n = answered(p, m.keys);
        return (
          <button
            key={m.id}
            className="item module"
            onClick={() => start(m.keys)}
          >
            <span className="grow">
              <strong>{m.title}</strong>
              <span className="muted small">{m.gain}</span>
            </span>
            <span className={n === m.keys.length ? "hot" : "muted"}>
              {n === m.keys.length
                ? "Tamam"
                : n
                  ? n + "/" + m.keys.length
                  : "~" + minutes(m.keys) + " dk"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Dashboard({ p, start, back, onward }) {
  const { scores, forms, centered, attach, flat } = profile(p);
  const best = top(centered);
  const prefs = categories
    .filter((c) => c.id !== "values")
    .map((c) => ({
      ...c,
      items: c.keys
        .filter((k) => p.answers[k]?.want)
        .map((k) => ({ k, ...p.answers[k] }))
        .sort((a, b) => (b.w || 0) - (a.w || 0)),
    }))
    .filter((c) => c.items.length);
  const form = forms.every((f) => f === 50)
    ? "IPIP · 50 madde"
    : forms.some(Boolean)
      ? "Mini-IPIP · alan başına 4 madde"
      : null;
  return (
    <div className="page stack">
      <div className="pagehead">
        {back && (
          <button className="icon" aria-label="Geri" onClick={back}>
            <ArrowLeft />
          </button>
        )}
        <h2>{onward ? "Sonuçların hazır." : "Profil analizim"}</h2>
      </div>
      {onward && (
        <section className="panel stack hotline">
          <p>
            Bu analiz sadece sana görünür. Başkaları yalnız aranızdaki uyumun
            özetini görür, tek tek cevaplarını değil.
          </p>
          <button className="primary wide" onClick={onward}>
            Uyumlu insanları keşfet
          </button>
        </section>
      )}
      <section className="panel stack">
        <div className="between">
          <h3>Kişilik</h3>
          {form && <span className="muted small">{form}</span>}
        </div>
        {scores.every((x) => x == null) && (
          <p className="muted">
            Temel değerlendirmedeki 20 kişilik ifadesini bitirince beş boyuttaki
            ortalaman burada çıkar.
          </p>
        )}
        {flat && (
          <p className="note">Hepsine aynı cevabı vermişsin. Bir göz at.</p>
        )}
        {scores.map((x, i) => (
          <Meter
            key={i}
            label={traits[i]}
            value={x}
            hint={
              !!x && (x >= 3.5 || x <= 2.5)
                ? endpoints[i][Number(x >= 3.5)]
                : null
            }
          />
        ))}
        <p className="muted small">
          1–5 arası öz değerlendirme ortalaması. Türkçe normu olmadığı için
          yüzdelik vermiyoruz. Yüksek ya da düşük puan iyi partner olmak
          anlamına gelmez ve eşleşme puanına katılmaz.
        </p>
      </section>
      <section className="panel stack">
        <h3>Değerlerin</h3>
        {centered ? (
          <>
            <div className="tags">
              {best.map((i) => (
                <span key={i} className="on">
                  {valueName(i)}
                </span>
              ))}
            </div>
            {centered
              .map((x, i) => ({ x, label: values[i] }))
              .sort((a, b) => b.x - a.x)
              .map(({ x, label }) => (
                <div key={label} className="valuebar small">
                  <span>{label}</span>
                  <div className="split">
                    <i
                      className={x > 0 ? "up" : "down"}
                      style={{ width: Math.min(50, Math.abs(x) * 12.5) + "%" }}
                    />
                  </div>
                </div>
              ))}
            <p className="muted small">
              Puanlarını kendi ortalamana göre sıraladık. Sağa uzayanlar senin
              için ortalamanın üstünde önemli olanlar.
            </p>
          </>
        ) : (
          <p className="muted">
            On değerin hepsini puanlayınca, ve hepsine aynı puanı vermediysen,
            öncelik sıralaman çıkar.
          </p>
        )}
      </section>
      <section className="panel stack">
        <h3>İlişkide aradıkların</h3>
        {prefs.length ? (
          prefs.map((c) => (
            <div key={c.id} className="stack tight">
              <span className="kicker">{c.label}</span>
              {c.items.map(({ k, x, want, w }) => (
                <div key={k} className="between small">
                  <span>
                    {itemLabel(k)}
                    <span className="muted">
                      {" · "}
                      {x ? "sen " + answerText(k, x) + ", " : ""}
                      beklediğin {answerText(k, want)}
                    </span>
                  </span>
                  <span className={"weight w" + (w || 1)}>
                    {priority[w || 1]}
                  </span>
                </div>
              ))}
            </div>
          ))
        ) : (
          <p className="muted">
            Karşındakinden beklentilerini seçtikçe ideal partner profilin burada
            oluşur.
          </p>
        )}
      </section>
      {attach.some(Boolean) && (
        <section className="panel stack">
          <h3>Yakınlık eğilimin</h3>
          {attach.map((x, i) => (
            <Meter key={i} label={i ? "Kaçınma" : "Kaygı"} value={x} />
          ))}
          <p className="muted small">
            Sadece kendin için. Kimseye gösterilmez, eşleşmeyi etkilemez, tanı
            koymaz.
          </p>
        </section>
      )}
      <section className="panel stack">
        <h3>Profilini derinleştir</h3>
        <p className="muted small">
          Her modül ayrı kaydedilir, istediğin yerde bırakıp devam edebilirsin.
          Eksik modül uyum puanını düşürmez, sadece o alanı “henüz bilinmiyor”
          olarak bırakır.
        </p>
        <Modules p={p} start={start} />
      </section>
      {scores.every(Boolean) && (
        <button className="outline" onClick={() => card(scores, best)}>
          <Download size={18} /> Paylaşılabilir kartı indir
        </button>
      )}
      <a href="/bilim" className="link">
        Nasıl hesaplıyoruz?
      </a>
    </div>
  );
}
