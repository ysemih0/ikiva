import { useEffect, useRef, useState } from "react";
import {
  sections,
  names,
  intros,
  hints,
  priority,
  mini,
  values,
  modular,
  group,
  scaleOf,
  answerScales,
} from "../core/tr.mjs";
import { SpecialConsent, specialKeys } from "./special";
import { ArrowLeft, X } from "lucide-react";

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
const all = (g) => modular[g].map((_, i) => g + "-" + i);
// Optional modules. Each one states what it adds; none is required to use the app.
// kind: "self" yalnız atlasa, "match" uyuma da katkı verir. modes: hangi bağlantı raporunu açar.
export const modules = [
  {
    id: "thinking",
    kind: "self",
    title: "Düşünme tarzı",
    gain: "Düşünmekten keyif alma, merak ve fikir ayrılığına açıklık. Entelektüel uyum raporunu açar.",
    keys: all(7),
    modes: ["mind"],
  },
  {
    id: "interests",
    kind: "self",
    title: "İlgi alanları",
    gain: "16 alanlık ilgi haritan. Arkadaşlık, entelektüel ve proje raporlarında ortak alanları gösterir.",
    keys: all(12),
    modes: ["friend", "mind", "project"],
  },
  {
    id: "humor",
    kind: "self",
    title: "Mizah",
    gain: "Seni neyin güldürdüğü. Arkadaşlık uyumunda en çok konuşulan boyutlardan biri.",
    keys: all(10),
    modes: ["friend"],
  },
  {
    id: "aims",
    kind: "self",
    title: "Yaşam amaçları",
    gain: "İçsel ve dışsal amaçlarının dengesi. Arkadaşlık raporunda ortak amaçlarınızı gösterir.",
    keys: all(11),
    modes: ["friend"],
  },
  {
    id: "work",
    kind: "self",
    title: "Birlikte üretmek",
    gain: "Projede hangi rolde güçlüsün, temponun ve taahhüdün nasıl. Proje partnerliği raporunu açar.",
    keys: all(13),
    modes: ["project"],
  },
  {
    id: "inner",
    kind: "private",
    title: "Duygular ve esneklik",
    gain: "Zor duygularla nasıl çalıştığın. Yalnız sana görünür, hiçbir raporda kullanılmaz.",
    keys: all(8),
  },
  {
    id: "basics",
    kind: "private",
    title: "Temel ihtiyaçlar",
    gain: "Özerklik, yetkinlik ve bağlılık ihtiyaçların son haftalarda ne kadar karşılanıyor. Yalnız sana görünür.",
    keys: all(9),
  },
  {
    id: "big",
    kind: "self",
    title: "Kişilik · tam profil",
    gain: "Kısa formdan 50 maddelik IPIP ölçümüne geçersin. Puanların daha az ölçüm hatası taşır.",
    keys: rest(0),
  },
  {
    id: "attach",
    kind: "private",
    title: "Yakınlık eğilimin",
    gain: "Yalnız sana görünür. Eşleşmeyi etkilemez, kendini gözlemlemen için.",
    keys: ids(6, [0, 1, 2, 3, 4, 5]),
  },
  {
    id: "needs",
    kind: "match",
    title: "İhtiyaçlar ve iletişim",
    gain: "Yakınlık, destek, özel alan ve iletişim beklentilerin romantik uyuma eklenir.",
    keys: rest(4),
  },
  {
    id: "mind",
    kind: "match",
    title: "Zihin ve sohbet",
    gain: "Merak ve fikir paylaşımı beklentin romantik ve entelektüel uyumu açar.",
    keys: rest(3),
    modes: ["mind", "friend"],
  },
  {
    id: "life",
    kind: "match",
    title: "Yaşam tarzı",
    gain: "Gündelik alışkanlıkların. Romantik uyuma ve arkadaşlıkta sosyal ritme eklenir.",
    keys: rest(5),
    modes: ["friend"],
  },
  {
    id: "future",
    kind: "match",
    title: "Gelecek planları",
    gain: "Uzak mesafe ve yaşamak istediğin yer ilişki beklentilerine eklenir.",
    keys: rest(2),
  },
];
export const minutes = (keys) =>
  Math.max(
    1,
    Math.round(keys.reduce((s, k) => s + (pairs(k) ? 12 : 6), 0) / 60),
  );
const pairs = (k) => group(k) >= 2 && group(k) <= 5;
export const answered = (p, keys) => keys.filter((k) => p.answers[k]?.x).length;
// Açık rıza yoksa özel nitelikli madde saklanamaz; tamamlanma hesabında da beklenmez.
export const coreOf = (p) =>
  p.special ? core : core.filter((k) => !specialKeys.includes(k));
export const resume = (p, keys) =>
  Math.max(
    0,
    keys.findIndex((k) => !p.answers[k]?.x),
  );

const often = answerScales.often;

export function Test({ keys, at = 0, p, stage, onDone, onExit, grant, busy }) {
  const [i, setI] = useState(at);
  const timer = useRef();
  const key = keys[i];
  const [g, n] = key.split("-").map(Number);
  const [label, ...opts] = sections[g][n].split("|");
  const r = p.answers[key] || {};
  const pair = g >= 2 && g <= 5;
  const scale = g === 2 ? opts : scaleOf(g);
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
          {i === 0 || group(keys[i - 1]) !== g ? intros[g] : hints[g]}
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

// Text of an answer on the scale used for that item.
export function answerText(key, v) {
  const [g, i] = key.split("-").map(Number);
  return g === 2 ? sections[g][i].split("|")[v] : scaleOf(g)[v - 1];
}
export const itemLabel = (key) => {
  const [g, i] = key.split("-").map(Number);
  return sections[g][i].split("|")[0];
};
export const valueName = (i) => values[i].split(" · ")[0];

const groups = [
  ["self", "Kendini keşfet", "Atlasına yeni bölgeler ekler."],
  [
    "private",
    "Yalnız senin için",
    "Kimseye gösterilmez, hiçbir uyum hesabına girmez.",
  ],
  ["match", "Romantik uyum için", "Keşifteki uyum analizini derinleştirir."],
];
export function Modules({ p, start, only }) {
  const mine = coreOf(p);
  const coreLeft = mine.length - answered(p, mine);
  const row = (m) => {
    const n = answered(p, m.keys);
    return (
      <button key={m.id} className="item module" onClick={() => start(m.keys)}>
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
  };
  if (only)
    return (
      <div className="stack">
        {modules.filter((m) => only.includes(m.id)).map(row)}
      </div>
    );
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
          {coreLeft ? answered(p, mine) + "/" + mine.length : "Tamam"}
        </span>
      </button>
      {groups.map(([kind, title, note]) => (
        <div key={kind} className="stack tight">
          <div className="modhead">
            <span className="kicker">{title}</span>
            <span className="muted small">{note}</span>
          </div>
          {modules.filter((m) => m.kind === kind).map(row)}
        </div>
      ))}
    </div>
  );
}
