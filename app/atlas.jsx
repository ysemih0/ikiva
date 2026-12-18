import { Practice } from "./practice";
import { useMemo, useState } from "react";
import { t, N_, cat, href, rich, useLang, number } from "./i18n";
import { ArrowLeft, Download, Users } from "lucide-react";
import { atlas, levels } from "../core/atlas.mjs";
import { MyThoughts } from "./thoughts";
import { categories } from "../core/model.mjs";
import { values, roles } from "../core/tr.mjs";
import {
  Modules,
  modules,
  answered,
  itemLabel,
  answerText,
  valueName,
} from "./assessment";

// Kişisel atlas. Puanlar 1–5 öz değerlendirme ortalamasıdır; norm, yüzdelik ve tanı yok.
// İçgörüler core/atlas.mjs içinde kural tabanlı üretilir ve kanıt düzeyini taşır.
const areas = [
  ["ozet", N_("Özet")],
  ["kisilik", N_("Kişilik")],
  ["degerler", N_("Değerler")],
  ["zihin", N_("Düşünme")],
  ["ilgi", N_("İlgi")],
  ["mizah", N_("Mizah")],
  ["amaclar", N_("Amaçlar")],
  ["ic", N_("İç dünya")],
  ["uretim", N_("Üretim")],
  ["iliski", N_("İlişki")],
  ["kartlar", N_("Kartlar")],
];
const insightArea = {
  values: "degerler",
  cross: "ozet",
  thinking: "zihin",
  inner: "ic",
  needs: "ic",
  aims: "amaclar",
  humor: "mizah",
  interests: "ilgi",
  work: "uretim",
};

function Insights({ list, area }) {
  const xs = list.filter((x) => insightArea[x.area] === area);
  if (!xs.length) return null;
  return (
    <div className="insights">
      {xs.map((x) => (
        <article key={x.id} className={"insight lv-" + x.level}>
          <span className="badge">{t(levels[x.level])}</span>
          <strong>{x.title}</strong>
          <p>{x.text}</p>
        </article>
      ))}
    </div>
  );
}

// İki uçlu ölçek: "daha çok" daha iyi değildir, bu yüzden dolgu çubuğu yerine konum işareti.
function Bipolar({ label, value, low, high, hint }) {
  return (
    <div className="bipolar">
      <div className="between small">
        <span>{label}</span>
        <strong>{value == null ? "—" : number(value)}</strong>
      </div>
      <div className="axis" aria-hidden="true">
        <i />
        {value != null && <b style={{ left: ((value - 1) / 4) * 100 + "%" }} />}
      </div>
      {(low || high) && (
        <div className="ends between">
          <span>{low}</span>
          <span>{high}</span>
        </div>
      )}
      {hint && <p className="muted small">{hint}</p>}
    </div>
  );
}

// Fark ekseni (−4..4) iki uçlu 1–5 konumuna, bir ondalıkla.
const axis = (d) => Math.round(Math.max(1, Math.min(5, 3 + d / 2)) * 10) / 10;

function Meter({ value, label, hint, accent }) {
  return (
    <div className={"meter" + (accent ? " accent" : "")}>
      <div className="between small">
        <span>{label}</span>
        <strong>{value == null ? "—" : number(value)}</strong>
      </div>
      <div className="track">
        <i style={{ width: (((value || 1) - 1) / 4) * 100 + "%" }} />
      </div>
      {hint && <p className="muted small">{hint}</p>}
    </div>
  );
}

// Schwartz çemberi: değerler katalog sırasıyla saat yönünde. Yarıçap kişi içi merkezlenmiş puan.
function ValueWheel({ centered, pick, picked }) {
  const S = 320,
    c = S / 2,
    base = 62,
    k = 15;
  const pt = (i, r) => {
    const a = (i / 10) * 2 * Math.PI - Math.PI / 2;
    return [c + Math.cos(a) * r, c + Math.sin(a) * r];
  };
  const rad = (x) => Math.max(12, Math.min(104, base + x * k));
  const poly = centered.map((x, i) => pt(i, rad(x)).join(",")).join(" ");
  return (
    <svg
      viewBox="-62 -4 444 328"
      className="wheel"
      role="img"
      aria-label={t("Değer çemberi")}
    >
      {[34, base, 104].map((r) => (
        <circle
          key={r}
          cx={c}
          cy={c}
          r={r}
          className={r === base ? "ring mid" : "ring"}
        />
      ))}
      {values.map((_, i) => {
        const [x, y] = pt(i, 104);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} className="spoke" />;
      })}
      <polygon points={poly} className="shape" />
      {centered.map((x, i) => {
        const [px, py] = pt(i, rad(x));
        const [lx, ly] = pt(i, 124);
        return (
          <g
            key={i}
            className={"node" + (picked === i ? " on" : "")}
            onClick={() => pick(i)}
            role="button"
            tabIndex={0}
            aria-label={valueName(i)}
            onKeyDown={(e) => e.key === "Enter" && pick(i)}
          >
            {/* Görünmez, parmak boyutunda dokunma alanları: nokta ve etiket. */}
            <circle cx={px} cy={py} r={16} className="hit" />
            <circle cx={lx} cy={ly} r={20} className="hit" />
            <circle cx={px} cy={py} r={picked === i ? 7 : 5} />
            <text
              x={lx}
              y={ly}
              textAnchor={
                lx < c - 10 ? "end" : lx > c + 10 ? "start" : "middle"
              }
              dominantBaseline="middle"
            >
              {valueName(i)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Radar({ axes, size = 240 }) {
  const c = size / 2,
    R = size / 2 - 42;
  const pt = (i, r) => {
    const a = (i / axes.length) * 2 * Math.PI - Math.PI / 2;
    return [c + Math.cos(a) * r, c + Math.sin(a) * r];
  };
  const known = axes.every((a) => a.value);
  return (
    <svg viewBox={"0 0 " + size + " " + size} className="radar" role="img">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon
          key={f}
          className="ring"
          points={axes.map((_, i) => pt(i, R * f).join(",")).join(" ")}
        />
      ))}
      {known && (
        <polygon
          className="shape"
          points={axes
            .map((a, i) => pt(i, (R * (a.value - 1)) / 4).join(","))
            .join(" ")}
        />
      )}
      {axes.map((a, i) => {
        const [x, y] = pt(i, R + 16);
        return (
          <text
            key={a.label}
            x={x}
            y={y}
            textAnchor={x < c - 8 ? "end" : x > c + 8 ? "start" : "middle"}
            dominantBaseline="middle"
          >
            {a.label}
          </text>
        );
      })}
    </svg>
  );
}

function Empty({ text, mod, start }) {
  const m = modules.find((x) => x.id === mod);
  return (
    <div className="emptyzone">
      <p className="muted small">{text}</p>
      {m && (
        <button className="outline" onClick={() => start(m.keys)}>
          {t("{0} · başla", [t(m.title)])}
        </button>
      )}
    </div>
  );
}

function share(a) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const g = canvas.getContext("2d");
  const txt = (x, y, s, tv, color = "#f4efe9", w = 700) => {
    g.fillStyle = color;
    g.font = w + " " + s + "px system-ui, sans-serif";
    // Uzun dillerde (ör. Almanca) satır kart dışına taşmasın: gerekirse yatay sıkıştırılır.
    g.fillText(tv, x, y, 1080 - x - 90);
  };
  g.fillStyle = "#0b0b0b";
  g.fillRect(0, 0, 1080, 1350);
  txt(90, 140, 64, "ikiva", "#ff5b14", 900);
  txt(90, 260, 70, t("Atlasım"), "#f4efe9", 900);
  a.scores.forEach((x, i) => {
    if (x == null) return;
    const y = 360 + i * 118;
    txt(90, y, 34, cat().list("traits")[i]);
    g.fillStyle = "#262626";
    g.fillRect(90, y + 24, 900, 8);
    g.fillStyle = "#ff5b14";
    g.beginPath();
    g.arc(90 + ((x - 1) / 4) * 900, y + 28, 16, 0, 7);
    g.fill();
  });
  let y = 1000;
  if (a.best.length) {
    txt(90, y, 30, t("Önem verdiğim değerler"), "#8f8a84", 600);
    txt(90, y + 56, 42, a.best.map(valueName).join(" · "), "#f4efe9", 800);
    y += 130;
  }
  const hot = a.interests.filter((tv) => tv.x >= 4).slice(0, 3);
  if (hot.length) {
    txt(90, y, 30, t("Tutkularım"), "#8f8a84", 600);
    txt(90, y + 56, 38, hot.map((tv) => tv.label).join(" · "), "#f4efe9", 800);
  }
  txt(
    90,
    1290,
    26,
    t("1–5 öz değerlendirme · klinik değil · {0}", [location.hostname]),
    "#8f8a84",
    500,
  );
  const link = document.createElement("a");
  link.href = canvas.toDataURL();
  link.download = "ikiva-atlas.png";
  link.click();
}

export function Atlas({
  p,
  start,
  back,
  onward,
  compare,
  results,
  progress,
  waitForPersonalResults,
  resumeCard,
  tell,
  hidden,
}) {
  const lang = useLang();
  const a = useMemo(() => atlas(p, cat()), [p, lang]);
  const [picked, setPicked] = useState(null);
  const f = a.facets;
  const explored = modules.filter(
    (m) => answered(p, m.keys) === m.keys.length,
  ).length;
  const prefs = categories
    .filter((c) => c.id !== "values")
    .map((c) => ({
      ...c,
      items: c.keys
        .filter((k) => p.answers[k]?.want)
        .map((k) => ({ k, ...p.answers[k] }))
        .sort((x, y) => (y.w || 0) - (x.w || 0)),
    }))
    .filter((c) => c.items.length);
  const form = a.forms.every((x) => x === 50)
    ? t("IPIP · 50 madde")
    : a.forms.some(Boolean)
      ? t("Mini-IPIP · alan başına 4 madde")
      : null;
  const jump = (id) => {
    const section = document.getElementById("at-" + id);
    const heading = section?.querySelector("h1, h3");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    section?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  };
  const [submitted, coreSize] = progress;
  const has = {
    ozet: true,
    kisilik: a.scores.some((x) => x != null),
    degerler: values.every((_, i) => p.answers["1-" + i]?.x),
    zihin: f.nfc != null || f.curious != null || f.open != null,
    ilgi: a.interests.length >= 8,
    mizah: Object.values(f.humor).filter(Boolean).length >= 6,
    amaclar: f.intrinsic != null && f.extrinsic != null,
    ic: f.flex != null || f.autonomy != null || a.attach.some((x) => x != null),
    uretim: Object.keys(roles).every((k) => f.work[k]),
    iliski: prefs.length > 0,
    kartlar: !hidden,
  };
  const nav = areas.filter(
    ([id]) => has[id] && id !== "ozet" && id !== "kartlar",
  );
  const waitingForResults =
    waitForPersonalResults && !has.kisilik && !has.degerler;
  const comparison = compare && !waitingForResults && (
    <section className="panel stack">
      <h2>{t("Atlasını biriyle karşılaştır")}</h2>
      <p className="muted small">
        {t(
          "Bağlantıyı alan kişi kabul ettiğinde ortak rapor açılır. Tek tek yanıtlarınız gizli kalır.",
        )}
      </p>
      <button className="primary" onClick={compare}>
        <Users size={18} /> {t("Karşılaştırma daveti oluştur")}
      </button>
    </section>
  );
  return (
    <div className="page stack atlas">
      <div className="pagehead">
        {back && (
          <button className="icon" aria-label={t("Geri")} onClick={back}>
            <ArrowLeft />
          </button>
        )}
        <span className="kicker">{t("Kişisel atlas")}</span>
      </div>
      <section className="atlashero" id="at-ozet">
        <div className="stack tight">
          <h1 className="title">{t("Atlasım")}</h1>
          <p className="muted">
            {a.summary.length
              ? a.summary.join(" · ")
              : t(
                  "Kişilik ve değer sonuçların burada. Yalnızca sen görebilirsin.",
                )}
          </p>
        </div>
      </section>
      {results && (
        <button className="outline" onClick={results}>
          <Users size={18} />
          {t("Davetlerim ve sonuçlarım")}
        </button>
      )}
      {resumeCard && (
        <section className="panel stack hotline">
          <strong>{t("Temel değerlendirme")}</strong>
          <p className="muted small">
            {t("{0} / {1} yanıt", [submitted, coreSize])}
          </p>
          {waitingForResults && (
            <p className="muted small">
              {t(
                "Kişilik veya değer sonuçların çıkınca davet oluşturabilirsin.",
              )}
            </p>
          )}
          <button className="primary" onClick={resumeCard}>
            {submitted
              ? t("Temel değerlendirmeye devam et")
              : t("Temel değerlendirmeye başla")}
          </button>
        </section>
      )}
      {nav.length > 1 && (
        <nav className="areanav" aria-label={t("Atlas bölümleri")}>
          {nav.map(([id, tv]) => (
            <button key={id} className="chip" onClick={() => jump(id)}>
              {t(tv)}
            </button>
          ))}
        </nav>
      )}
      {nav.length > 0 && (
        <details className="legend small">
          <summary>{t("Sonuçları nasıl okumalı?")}</summary>
          <p className="muted">
            {rich(
              t(
                "Etiketler: <bulgu>Araştırma</bulgu> yayımlanmış bulgu, <kuram>Kuram</kuram> kuramdan çıkarım, <yorum>İkiva yorumu</yorum> bizim yorumumuz. Hepsi gruplar üzerine; senin için doğruluğu sınanmadı.",
              ),
              Object.fromEntries(
                ["bulgu", "kuram", "yorum"].map((k) => [
                  k,
                  (s) => <span className={"badge lv-" + k}>{s}</span>,
                ]),
              ),
            )}
          </p>
        </details>
      )}
      <Insights list={a.insights} area="ozet" />

      {has.kisilik && (
        <section className="panel stack" id="at-kisilik">
          <div className="between">
            <h3>{t("Kişilik")}</h3>
            {form && <span className="muted small">{form}</span>}
          </div>
          {a.flat && (
            <p className="note">
              {t("Hepsine aynı cevabı vermişsin. Bir göz at.")}
            </p>
          )}
          {a.scores.every((x) => x == null) ? (
            <p className="muted">
              {t(
                "Temel değerlendirmedeki 20 kişilik ifadesini bitirince beş boyutun burada çıkar.",
              )}
            </p>
          ) : (
            a.scores.map((x, i) => (
              <Bipolar
                key={i}
                label={cat().list("traits")[i]}
                value={x}
                low={cat().list("endpoints")[i][0]}
                high={cat().list("endpoints")[i][1]}
              />
            ))
          )}
          <p className="muted small">
            {t(
              "Uçlar iyi ya da kötü değil, iki farklı tarz. Türkçe normu olmadığı için yüzdelik vermiyoruz. Kişilik eşleşme puanına katılmaz.",
            )}
          </p>
        </section>
      )}

      {has.degerler && (
        <section className="panel stack" id="at-degerler">
          <h3>{t("Değer pusulan")}</h3>
          {a.centered ? (
            <>
              <ValueWheel
                centered={a.centered}
                pick={setPicked}
                picked={picked}
              />
              <p className="small wheelnote">
                {picked == null ? (
                  <span className="muted">
                    {t(
                      "Bir değere dokun. Dış halkaya uzananlar senin ortalamanın üstünde önem verdiklerin.",
                    )}
                  </span>
                ) : (
                  <>
                    <strong>{valueName(picked)}</strong> ·{" "}
                    {cat().list("valueInfo")[picked]}
                  </>
                )}
              </p>
              {a.axes && (
                <>
                  <Bipolar
                    label={t("Koruma ↔ Değişime açıklık")}
                    value={axis(a.axes.change)}
                    low={t("Güvenlik, gelenek, uyum")}
                    high={t("Özerklik, yenilik")}
                  />
                  <Bipolar
                    label={t("Öz-geliştirme ↔ Öz-aşkınlık")}
                    value={axis(a.axes.transcend)}
                    low={t("Başarı, güç")}
                    high={t("İyilikseverlik, evrenselcilik")}
                  />
                </>
              )}
              <Insights list={a.insights} area="degerler" />
            </>
          ) : (
            <p className="muted">
              {t(
                "On değeri de yanıtladın. Hepsine eşit önem verdiğin için aralarında bir öncelik sırası görünmüyor.",
              )}
            </p>
          )}
        </section>
      )}

      {a.scores.some((x) => x != null) && (
        <button className="outline" onClick={() => share(a)}>
          <Download size={18} aria-hidden="true" /> {t("Atlas kartını indir")}
        </button>
      )}
      {comparison}
      <div className="panel">
        <Practice />
      </div>
      {onward && (
        <button className="outline" onClick={onward}>
          {t("Romantik keşfi kur")}
        </button>
      )}

      {has.zihin && (
        <section className="panel stack" id="at-zihin">
          <h3>{t("Düşünme tarzın")}</h3>
          {f.nfc == null && f.curious == null && f.open == null ? (
            <Empty
              start={start}
              mod="thinking"
              text={t(
                "Fikirlerle nasıl uğraştığın: düşünme keyfi, merak ve fikir ayrılığına açıklık. Zekâ ölçmez.",
              )}
            />
          ) : (
            <>
              <Meter
                label={t("Düşünme keyfi")}
                value={f.nfc}
                hint={t("Zor sorularla uğraşmaktan alınan zevk.")}
              />
              <Meter
                label={t("Merak")}
                value={f.curious}
                hint={t("Bilmediğini öğrenme isteği.")}
              />
              <Meter
                label={t("Açık fikirlilik")}
                value={f.open}
                hint={t("Kendi görüşünü karşı kanıtla sınamaya isteklilik.")}
              />
              <Insights list={a.insights} area="zihin" />
            </>
          )}
        </section>
      )}

      {has.ilgi && (
        <section className="panel stack" id="at-ilgi">
          <h3>{t("İlgi haritan")}</h3>
          {a.interests.length < 8 ? (
            <Empty
              start={start}
              mod="interests"
              text={t(
                "16 alanda neyin seni çektiğini işaretle; harita burada belirir.",
              )}
            />
          ) : (
            <>
              <div className="cloud">
                {a.interests.map((tv) => (
                  <span key={tv.i} className={"lv" + tv.x}>
                    {tv.label}
                  </span>
                ))}
              </div>
              <Insights list={a.insights} area="ilgi" />
            </>
          )}
        </section>
      )}

      {has.mizah && (
        <section className="panel stack" id="at-mizah">
          <h3>{t("Mizah imzan")}</h3>
          {Object.values(f.humor).filter(Boolean).length < 6 ? (
            <Empty
              start={start}
              mod="humor"
              text={t(
                "Seni neyin güldürdüğü. Arkadaşlık raporunda ortak mizahınızı gösterir.",
              )}
            />
          ) : (
            <>
              <Radar
                axes={[
                  ["wit", t("Zekice")],
                  ["absurd", t("Absürt")],
                  ["dark", t("Kara")],
                  ["tease", t("İğneleyici")],
                  ["warm", t("Sıcak")],
                  ["cope", t("Dirençli")],
                ].map(([k, label]) => ({ label, value: f.humor[k] }))}
              />
              <Insights list={a.insights} area="mizah" />
            </>
          )}
        </section>
      )}

      {has.amaclar && (
        <section className="panel stack" id="at-amaclar">
          <h3>{t("Yaşam amaçların")}</h3>
          {f.intrinsic == null || f.extrinsic == null ? (
            <Empty
              start={start}
              mod="aims"
              text={t(
                "Önümüzdeki yıllarda neyin önemli olduğu: gelişim, ilişkiler, servet, tanınma, üretmek.",
              )}
            />
          ) : (
            <>
              <Bipolar
                label={t("Dışsal ↔ İçsel amaçlar")}
                value={axis(f.intrinsic - f.extrinsic)}
                low={t("Servet, ün, imaj")}
                high={t("Gelişim, ilişki, topluluk, sağlık")}
              />
              <div className="bars">
                {cat()
                  .list("aims")
                  .map(([tv], i) => ({ t: tv, x: f.aims[i] }))
                  .sort((x, y) => y.x - x.x)
                  .map(({ t: tv, x }) => (
                    <Meter key={tv} label={tv} value={x} />
                  ))}
              </div>
              <Insights list={a.insights} area="amaclar" />
            </>
          )}
        </section>
      )}

      {has.ic && (
        <section className="panel stack private" id="at-ic">
          <div className="between">
            <h3>{t("İç dünyan")}</h3>
            <span className="muted small">{t("yalnız sen")}</span>
          </div>
          {f.flex == null && f.autonomy == null && !a.attach.some(Boolean) ? (
            <>
              <Empty
                start={start}
                mod="inner"
                text={t(
                  "Zor duygularla nasıl çalıştığın. Hiçbir raporda ve eşleşmede kullanılmaz.",
                )}
              />
              <Empty
                start={start}
                mod="basics"
                text={t(
                  "Özerklik, yetkinlik ve bağlılık ihtiyaçların son haftalarda ne kadar karşılanıyor.",
                )}
              />
            </>
          ) : (
            <>
              {f.flex != null && (
                <>
                  <Meter label={t("Psikolojik esneklik")} value={f.flex} />
                  <Meter label={t("Yeniden çerçeveleme")} value={f.reframe} />
                  <Meter label={t("Duyguyu içte tutma")} value={f.hold} />
                </>
              )}
              {f.autonomy != null && (
                <div className="needs">
                  {[
                    ["autonomy", t("Özerklik")],
                    ["competence", t("Yetkinlik")],
                    ["relatedness", t("Bağlılık")],
                  ].map(([k, tv]) => (
                    <div
                      key={k}
                      className={"need" + (f[k] <= 2.6 ? " low" : "")}
                    >
                      <b>{f[k] == null ? f[k] : number(f[k])}</b>
                      <span>{tv}</span>
                    </div>
                  ))}
                </div>
              )}
              {a.attach.some(Boolean) &&
                a.attach.map((x, i) => (
                  <Meter
                    key={i}
                    label={i ? t("Yakınlıkta kaçınma") : t("Yakınlıkta kaygı")}
                    value={x}
                  />
                ))}
              <Insights list={a.insights} area="ic" />
              {f.flex == null && (
                <Empty
                  start={start}
                  mod="inner"
                  text={t("Duygular ve esneklik modülü eksik.")}
                />
              )}
              {f.autonomy == null && (
                <Empty
                  start={start}
                  mod="basics"
                  text={t("Temel ihtiyaçlar modülü eksik.")}
                />
              )}
              <p className="muted small">
                {t(
                  "Tanı koymaz, kimseye gösterilmez. Zor bir dönemden geçiyorsan bir uzmana danışmak her zaman iyi bir seçenek.",
                )}
              </p>
            </>
          )}
        </section>
      )}

      {has.uretim && (
        <section className="panel stack" id="at-uretim">
          <h3>{t("Birlikte üretmek")}</h3>
          {!Object.keys(roles).every((k) => f.work[k]) ? (
            <Empty
              start={start}
              mod="work"
              text={t(
                "Bir projede hangi rolde güçlü olduğun ve nasıl çalıştığın. Proje partnerliği raporunu açar.",
              )}
            />
          ) : (
            <>
              <Radar
                axes={Object.entries(roles).map(([k, label]) => ({
                  label: cat().list("roles")[k],
                  value: f.work[k],
                }))}
              />
              <Insights list={a.insights} area="uretim" />
            </>
          )}
        </section>
      )}

      {has.iliski && (
        <section className="panel stack" id="at-iliski">
          <h3>{t("İlişkide aradıkların")}</h3>
          {prefs.length ? (
            prefs.map((c) => (
              <div key={c.id} className="stack tight">
                <span className="kicker">{t(c.label)}</span>
                {c.items.map(({ k, x, want, w }) => (
                  <div key={k} className="between small">
                    <span>
                      {itemLabel(k)}
                      <span className="muted">
                        {" "}
                        {x
                          ? t("· sen {0}, beklediğin {1}", [
                              answerText(k, x),
                              answerText(k, want),
                            ])
                          : t("· beklediğin {0}", [answerText(k, want)])}
                      </span>
                    </span>
                    <span className={"weight w" + (w || 1)}>
                      {cat().list("priority")[w || 1]}
                    </span>
                  </div>
                ))}
              </div>
            ))
          ) : (
            <p className="muted">
              {t(
                "Karşındakinden beklentilerini seçtikçe ideal partner profilin burada oluşur.",
              )}
            </p>
          )}
        </section>
      )}

      {!hidden && (
        <details className="panel" id="at-kartlar">
          <summary>{t("Düşünce kartların")}</summary>
          <p className="muted small">
            {t(
              "En çok 3 kısa yanıt, kendi cümlelerinle. Puanlanmaz, eşleşmeyi etkilemez. Yalnız karşılıklı eşleştiğin ya da karşılaştırmayı onayladığın kişiler görür; keşifte görünmez.",
            )}
          </p>
          <MyThoughts tell={tell} />
        </details>
      )}

      <details className="panel">
        <summary>
          {t("Atlasını genişlet")}
          {explored > 0 && (
            <small className="muted">
              {" "}
              · {t("{0} modül tamamlandı", [explored])}
            </small>
          )}
        </summary>
        <div className="stack">
          <p className="muted small">
            {t(
              "Hepsi isteğe bağlı ve 1–3 dakika. Yarıda bırakıp devam edebilirsin. Eksik modül uyumu düşürmez, o alanı “henüz bilinmiyor” bırakır.",
            )}
          </p>
          <Modules p={p} start={start} />
        </div>
      </details>
      <a href={href("science")} className="link">
        {t("Nasıl hesaplıyoruz?")}
      </a>
    </div>
  );
}
