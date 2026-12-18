import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { sections, mini, modular, group } from "../core/tr.mjs";
import { t, N_, cat, LangSwitch } from "./i18n";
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
  ...[0, 1, 2, 3].flatMap((k) => mini.map((tv) => "0-" + tv[k])),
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
    title: N_("Düşünme tarzı"),
    gain: N_(
      "Düşünmekten keyif alma, merak ve fikir ayrılığına açıklık. Entelektüel uyum raporunu açar.",
    ),
    keys: all(7),
    modes: ["mind"],
  },
  {
    id: "interests",
    kind: "self",
    title: N_("İlgi alanları"),
    gain: N_(
      "16 alanlık ilgi haritan. Arkadaşlık, entelektüel ve proje raporlarında ortak alanları gösterir.",
    ),
    keys: all(12),
    modes: ["friend", "mind", "project"],
  },
  {
    id: "humor",
    kind: "self",
    title: N_("Mizah"),
    gain: N_(
      "Seni neyin güldürdüğü. Arkadaşlık uyumunda en çok konuşulan boyutlardan biri.",
    ),
    keys: all(10),
    modes: ["friend"],
  },
  {
    id: "aims",
    kind: "self",
    title: N_("Yaşam amaçları"),
    gain: N_(
      "İçsel ve dışsal amaçlarının dengesi. Arkadaşlık raporunda ortak amaçlarınızı gösterir.",
    ),
    keys: all(11),
    modes: ["friend"],
  },
  {
    id: "work",
    kind: "self",
    title: N_("Birlikte üretmek"),
    gain: N_(
      "Projede hangi rolde güçlüsün, temponun ve taahhüdün nasıl. Proje partnerliği raporunu açar.",
    ),
    keys: all(13),
    modes: ["project"],
  },
  {
    id: "inner",
    kind: "private",
    title: N_("Duygular ve esneklik"),
    gain: N_(
      "Zor duygularla nasıl çalıştığın. Yalnız sana görünür, hiçbir raporda kullanılmaz.",
    ),
    keys: all(8),
  },
  {
    id: "basics",
    kind: "private",
    title: N_("Temel ihtiyaçlar"),
    gain: N_(
      "Özerklik, yetkinlik ve bağlılık ihtiyaçların son haftalarda ne kadar karşılanıyor. Yalnız sana görünür.",
    ),
    keys: all(9),
  },
  {
    id: "big",
    kind: "self",
    title: N_("Kişilik · tam profil"),
    gain: N_(
      "Kısa formdan 50 maddelik IPIP ölçümüne geçersin. Puanların daha az ölçüm hatası taşır.",
    ),
    keys: rest(0),
  },
  {
    id: "attach",
    kind: "private",
    title: N_("Yakınlık eğilimin"),
    gain: N_(
      "Yalnız sana görünür. Eşleşmeyi etkilemez, kendini gözlemlemen için.",
    ),
    keys: ids(6, [0, 1, 2, 3, 4, 5]),
  },
  {
    id: "needs",
    kind: "match",
    title: N_("İhtiyaçlar ve iletişim"),
    gain: N_(
      "Yakınlık, destek, özel alan ve iletişim beklentilerin romantik uyuma eklenir.",
    ),
    keys: rest(4),
  },
  {
    id: "mind",
    kind: "match",
    title: N_("Zihin ve sohbet"),
    gain: N_(
      "Merak ve fikir paylaşımı beklentin romantik ve entelektüel uyumu açar.",
    ),
    keys: rest(3),
    modes: ["mind", "friend"],
  },
  {
    id: "life",
    kind: "match",
    title: N_("Yaşam tarzı"),
    gain: N_(
      "Gündelik alışkanlıkların. Romantik uyuma ve arkadaşlıkta sosyal ritme eklenir.",
    ),
    keys: rest(5),
    modes: ["friend"],
  },
  {
    id: "future",
    kind: "match",
    title: N_("Gelecek planları"),
    gain: N_(
      "Uzak mesafe ve yaşamak istediğin yer ilişki beklentilerine eklenir.",
    ),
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

export function Test({
  keys,
  at = 0,
  p,
  stage,
  onDone,
  onExit,
  grant,
  busy,
  position,
  inviteAssessment = false,
  showPreferences = false,
  preferencesOnly = false,
}) {
  const [i, setI] = useState(at);
  const heading = useRef(null);
  const [preferences, setPreferences] = useState(false);
  const key = keys[i];
  useLayoutEffect(() => {
    position?.(i);
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [key]);
  const [g, n] = key.split("-").map(Number);
  // Madde metni seçili dilde, kimlik (g-n) ve cevap sırası her dilde aynı.
  const [label, ...opts] = cat().item(g, n).split("|");
  const r = p.answers[key] || {};
  const pair = g >= 2 && g <= 5;
  const scale = g === 2 ? opts : cat().scale(g);
  const [weight, setWeight] = useState(r.w || 1);
  useEffect(() => {
    setWeight(p.answers[key]?.w || 1);
    setPreferences(showPreferences || !!p.answers[key]?.want);
  }, [key]);
  const locked = key === "2-0" && !r.x;
  const ask = specialKeys.includes(key) && !p.special;
  function move(d) {
    if (busy) return;
    const j = i + d;
    if (j < 0) return onExit();
    if (j >= keys.length) return onDone();
    setI(j);
  }
  function put(patch) {
    const next = { x: 0, ...r, ...patch };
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
  }
  function cycle() {
    const w = (weight % 3) + 1;
    setWeight(w);
    if (r.want) put({ w });
  }
  return (
    <div className="test">
      <div className="testbar">
        <button
          className="icon"
          aria-label={i === 0 ? t("Geri") : t("Önceki soru")}
          title={i === 0 ? t("Geri") : t("Önceki soru")}
          disabled={busy}
          onClick={() => move(-1)}
        >
          <ArrowLeft />
        </button>
        <div
          className="track"
          role="progressbar"
          aria-label={t("Soru ilerlemesi")}
          aria-valuemin={0}
          aria-valuemax={keys.length}
          aria-valuenow={i + 1}
        >
          <i style={{ width: ((i + 1) / keys.length) * 100 + "%" }} />
        </div>
        <span className="count" aria-hidden="true">
          {i + 1}/{keys.length}
        </span>
        <LangSwitch className="compact" />
        <button className="icon" aria-label={t("Kapat")} onClick={onExit}>
          <X />
        </button>
      </div>
      <div className="qa" key={key}>
        <span className="kicker">{cat().list("names")[g]}</span>
        <h2 ref={heading} tabIndex={-1}>
          {label}
        </h2>
        <p className="muted">
          {preferencesOnly
            ? t(
                "Kendi yanıtın kaydedildi. İstersen karşı taraftan ne beklediğini seç.",
              )
            : i === 0 || group(keys[i - 1]) !== g
              ? cat().list("intros")[g]
              : cat().list("hints")[g]}
        </p>
        {ask ? (
          <SpecialConsent grant={grant} busy={busy} />
        ) : !pair ? (
          <div className="scale">
            {scale.map((tv, j) => (
              <button
                key={j}
                aria-pressed={Boolean(r.x === j + 1)}
                className={"opt" + (r.x === j + 1 ? " on" : "")}
                onClick={() => put({ x: j + 1 })}
              >
                {tv}
              </button>
            ))}
          </div>
        ) : (
          <>
            {preferencesOnly ? (
              <strong>
                {t("Senin yanıtın")} · {answerText(key, r.x)}
              </strong>
            ) : (
              <>
                <div className="rowlabel">{t("Senin yanıtın")}</div>
                <div className={"chips" + (g === 2 ? " wide" : "")}>
                  {scale.map((tv, j) => (
                    <button
                      key={j}
                      aria-pressed={Boolean(r.x === j + 1)}
                      className={"chip" + (r.x === j + 1 ? " on" : "")}
                      onClick={() => put({ x: j + 1 })}
                    >
                      {tv}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="outline test-preferences"
                  aria-controls="test-preferences"
                  aria-expanded={preferences}
                  onClick={() => setPreferences((v) => !v)}
                >
                  {t("Karşımdakinden beklentim · isteğe bağlı")}
                </button>
              </>
            )}
            <div
              id="test-preferences"
              className="stack tight"
              hidden={!preferences && !preferencesOnly}
            >
              <div className="rowlabel between">
                <span>{t("Beklentin")}</span>
                <button
                  className={"weight w" + weight}
                  onClick={cycle}
                  aria-label={t("Önem: {0}. Değiştir", [
                    cat().list("priority")[weight],
                  ])}
                  title={t("Önem derecesini değiştir")}
                >
                  {cat().list("priority")[weight]}
                </button>
              </div>
              <div className={"chips" + (g === 2 ? " wide" : "")}>
                {scale.map((tv, j) => (
                  <button
                    key={j}
                    aria-pressed={Boolean(r.want === j + 1)}
                    className={"chip" + (r.want === j + 1 ? " on" : "")}
                    onClick={() => want(j + 1)}
                  >
                    {tv}
                  </button>
                ))}
                <button
                  aria-pressed={Boolean(r.want === 0)}
                  className={"chip ghost" + (r.want === 0 ? " on" : "")}
                  onClick={() => want(0)}
                >
                  {t("Fark etmez")}
                </button>
              </div>
              {weight === 3 && (
                <p className="note">
                  {t("Kesin şart: buna uymayan kişiler sana hiç gösterilmez.")}
                </p>
              )}
            </div>
          </>
        )}
      </div>
      <div className="testfoot">
        <button
          className="primary wide"
          disabled={locked || busy}
          onClick={() => move(1)}
        >
          {busy
            ? t("Bekle…")
            : i === keys.length - 1
              ? inviteAssessment
                ? t("Davete dön")
                : t("Sonuçlara git")
              : (preferencesOnly ? r.want != null : r.x || r.want)
                ? t("İleri")
                : locked
                  ? t("Bir yanıt seç · zorunlu")
                  : t("Soruyu atla")}
        </button>
      </div>
    </div>
  );
}

// Text of an answer on the scale used for that item.
export function answerText(key, v) {
  const [g, i] = key.split("-").map(Number);
  return g === 2 ? cat().item(g, i).split("|")[v] : cat().scale(g)[v - 1];
}
export const itemLabel = (key) => {
  const [g, i] = key.split("-").map(Number);
  return cat().item(g, i).split("|")[0];
};
export const valueName = (i) => cat().item(1, i).split(" · ")[0];

const groups = [
  ["self", N_("Kendini keşfet"), N_("Atlasına yeni bölgeler ekler.")],
  [
    "private",
    N_("Yalnız senin için"),
    N_("Kimseye gösterilmez, hiçbir uyum hesabına girmez."),
  ],
  [
    "match",
    N_("Romantik uyum için"),
    N_("Keşifteki uyum analizini derinleştirir."),
  ],
];
export function Modules({ p, start, only }) {
  const mine = coreOf(p);
  const coreLeft = mine.length - answered(p, mine);
  const row = (m) => {
    const n = answered(p, m.keys);
    return (
      <button key={m.id} className="item module" onClick={() => start(m.keys)}>
        <span className="grow">
          <strong>{t(m.title)}</strong>
          {n === m.keys.length && (
            <span className="small">{t("Yanıtlarını gözden geçir")}</span>
          )}
          <span className="muted small">{t(m.gain)}</span>
        </span>
        <span className={n === m.keys.length ? "hot" : "muted"}>
          {n === m.keys.length
            ? t("Tamam")
            : n
              ? n + "/" + m.keys.length
              : t("~{0} dk", [minutes(m.keys)])}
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
          <strong>{t("Temel değerlendirme")}</strong>
          {!coreLeft && (
            <span className="small">{t("Yanıtlarını gözden geçir")}</span>
          )}
          <span className="muted small">
            {t("Hedefler, kısa kişilik formu, değerler ve temel ihtiyaçlar.")}
          </span>
        </span>
        <span className={coreLeft ? "muted" : "hot"}>
          {coreLeft ? answered(p, mine) + "/" + mine.length : t("Tamam")}
        </span>
      </button>
      {groups.map(([kind, title, note]) => (
        <div key={kind} className="stack tight">
          <div className="modhead">
            <span className="kicker">{t(title)}</span>
            <span className="muted small">{t(note)}</span>
          </div>
          {modules.filter((m) => m.kind === kind).map(row)}
        </div>
      ))}
    </div>
  );
}
