import { useMemo, useState } from "react";
import { ArrowLeft, Download, Users } from "lucide-react";
import { atlas, levels } from "../core/atlas.mjs";
import { MyThoughts } from "./thoughts";
import { categories } from "../core/model.mjs";
import {
  traits,
  endpoints,
  values,
  valueInfo,
  priority,
  roles,
  aims as aimList,
} from "../core/tr.mjs";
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
  ["ozet", "Özet"],
  ["kisilik", "Kişilik"],
  ["degerler", "Değerler"],
  ["zihin", "Düşünme"],
  ["ilgi", "İlgi"],
  ["mizah", "Mizah"],
  ["amaclar", "Amaçlar"],
  ["ic", "İç dünya"],
  ["uretim", "Üretim"],
  ["iliski", "İlişki"],
  ["kartlar", "Kartlar"],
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
          <span className="badge">{levels[x.level]}</span>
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
        <strong>{value ?? "—"}</strong>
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
        <strong>{value ?? "—"}</strong>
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
      aria-label="Değer çemberi"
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
          {m.title} · başla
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
  const txt = (x, y, s, t, color = "#f4efe9", w = 700) => {
    g.fillStyle = color;
    g.font = w + " " + s + "px system-ui, sans-serif";
    g.fillText(t, x, y);
  };
  g.fillStyle = "#0b0b0b";
  g.fillRect(0, 0, 1080, 1350);
  txt(90, 140, 64, "ikiva", "#ff5b14", 900);
  txt(90, 260, 70, "Atlasım", "#f4efe9", 900);
  a.scores.forEach((x, i) => {
    if (x == null) return;
    const y = 360 + i * 118;
    txt(90, y, 34, traits[i]);
    g.fillStyle = "#262626";
    g.fillRect(90, y + 24, 900, 8);
    g.fillStyle = "#ff5b14";
    g.beginPath();
    g.arc(90 + ((x - 1) / 4) * 900, y + 28, 16, 0, 7);
    g.fill();
  });
  let y = 1000;
  if (a.best.length) {
    txt(90, y, 30, "Önem verdiğim değerler", "#8f8a84", 600);
    txt(90, y + 56, 42, a.best.map(valueName).join(" · "), "#f4efe9", 800);
    y += 130;
  }
  const hot = a.interests.filter((t) => t.x >= 4).slice(0, 3);
  if (hot.length) {
    txt(90, y, 30, "Tutkularım", "#8f8a84", 600);
    txt(90, y + 56, 38, hot.map((t) => t.label).join(" · "), "#f4efe9", 800);
  }
  txt(
    90,
    1290,
    26,
    "1–5 öz değerlendirme · klinik değil · " + location.hostname,
    "#8f8a84",
    500,
  );
  const link = document.createElement("a");
  link.href = canvas.toDataURL();
  link.download = "ikiva-atlas.png";
  link.click();
}

export function Atlas({ p, start, back, onward, compare, tell, hidden }) {
  const a = useMemo(() => atlas(p), [p]);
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
    ? "IPIP · 50 madde"
    : a.forms.some(Boolean)
      ? "Mini-IPIP · alan başına 4 madde"
      : null;
  const jump = (id) =>
    document
      .getElementById("at-" + id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  const total = modules.length + 1;
  const done = explored + (a.scores.some(Boolean) ? 1 : 0);
  return (
    <div className="page stack atlas">
      <div className="pagehead">
        {back && (
          <button className="icon" aria-label="Geri" onClick={back}>
            <ArrowLeft />
          </button>
        )}
        <span className="kicker">Kişisel atlas</span>
      </div>
      <section className="atlashero" id="at-ozet">
        <div
          className="ring-progress"
          style={{ "--p": done / total }}
          aria-label={done + " / " + total + " bölge keşfedildi"}
        >
          <span>
            <b>{done}</b>/{total}
          </span>
        </div>
        <div className="stack tight">
          <h1 className="title">{onward ? "Atlasın açıldı." : p.name}</h1>
          <p className="muted">
            {a.summary.length
              ? a.summary.join(" · ")
              : "Her modül atlasına yeni bir bölge ekler. Yalnız sana görünür."}
          </p>
        </div>
      </section>
      {onward && (
        <section className="panel stack hotline">
          <p>
            Bu atlas sadece sana görünür. Başkaları yalnız aranızdaki uyumun
            özetini görür, tek tek cevaplarını değil.
          </p>
          <button className="primary wide" onClick={onward}>
            Uyumlu insanları keşfet
          </button>
        </section>
      )}
      <nav className="areanav" aria-label="Atlas bölümleri">
        {areas.map(([id, t]) => (
          <button key={id} className="chip" onClick={() => jump(id)}>
            {t}
          </button>
        ))}
      </nav>
      <p className="legend small muted">
        Etiketler: <span className="badge lv-bulgu">{levels.bulgu}</span>{" "}
        yayımlanmış bulgu,{" "}
        <span className="badge lv-kuram">{levels.kuram}</span> kuramdan çıkarım,{" "}
        <span className="badge lv-yorum">{levels.yorum}</span> bizim yorumumuz.
        Hepsi gruplar üzerine; senin için doğruluğu sınanmadı.
      </p>
      <Insights list={a.insights} area="ozet" />

      <section className="panel stack" id="at-kisilik">
        <div className="between">
          <h3>Kişilik</h3>
          {form && <span className="muted small">{form}</span>}
        </div>
        {a.flat && (
          <p className="note">Hepsine aynı cevabı vermişsin. Bir göz at.</p>
        )}
        {a.scores.every((x) => x == null) ? (
          <p className="muted">
            Temel değerlendirmedeki 20 kişilik ifadesini bitirince beş boyutun
            burada çıkar.
          </p>
        ) : (
          a.scores.map((x, i) => (
            <Bipolar
              key={i}
              label={traits[i]}
              value={x}
              low={endpoints[i][0]}
              high={endpoints[i][1]}
            />
          ))
        )}
        <p className="muted small">
          Uçlar iyi ya da kötü değil, iki farklı tarz. Türkçe normu olmadığı
          için yüzdelik vermiyoruz. Kişilik eşleşme puanına katılmaz.
        </p>
      </section>

      <section className="panel stack" id="at-degerler">
        <h3>Değer pusulan</h3>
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
                  Bir değere dokun. Dış halkaya uzananlar senin ortalamanın
                  üstünde önem verdiklerin.
                </span>
              ) : (
                <>
                  <strong>{valueName(picked)}</strong> · {valueInfo[picked]}
                </>
              )}
            </p>
            {a.axes && (
              <>
                <Bipolar
                  label="Koruma ↔ Değişime açıklık"
                  value={axis(a.axes.change)}
                  low="Güvenlik, gelenek, uyum"
                  high="Özerklik, yenilik"
                />
                <Bipolar
                  label="Öz-geliştirme ↔ Öz-aşkınlık"
                  value={axis(a.axes.transcend)}
                  low="Başarı, güç"
                  high="İyilikseverlik, evrenselcilik"
                />
              </>
            )}
            <Insights list={a.insights} area="degerler" />
          </>
        ) : (
          <p className="muted">
            On değerin hepsini puanlayınca, ve hepsine aynı puanı vermediysen,
            değer pusulan çıkar.
          </p>
        )}
      </section>

      <section className="panel stack" id="at-zihin">
        <h3>Düşünme tarzın</h3>
        {f.nfc == null && f.curious == null && f.open == null ? (
          <Empty
            start={start}
            mod="thinking"
            text="Fikirlerle nasıl uğraştığın: düşünme keyfi, merak ve fikir ayrılığına açıklık. Zekâ ölçmez."
          />
        ) : (
          <>
            <Meter
              label="Düşünme keyfi"
              value={f.nfc}
              hint="Zor sorularla uğraşmaktan alınan zevk."
            />
            <Meter
              label="Merak"
              value={f.curious}
              hint="Bilmediğini öğrenme isteği."
            />
            <Meter
              label="Açık fikirlilik"
              value={f.open}
              hint="Kendi görüşünü karşı kanıtla sınamaya isteklilik."
            />
            <Insights list={a.insights} area="zihin" />
          </>
        )}
      </section>

      <section className="panel stack" id="at-ilgi">
        <h3>İlgi haritan</h3>
        {a.interests.length < 8 ? (
          <Empty
            start={start}
            mod="interests"
            text="16 alanda neyin seni çektiğini işaretle; harita burada belirir."
          />
        ) : (
          <>
            <div className="cloud">
              {a.interests.map((t) => (
                <span key={t.i} className={"lv" + t.x}>
                  {t.label}
                </span>
              ))}
            </div>
            <Insights list={a.insights} area="ilgi" />
          </>
        )}
      </section>

      <section className="panel stack" id="at-mizah">
        <h3>Mizah imzan</h3>
        {Object.values(f.humor).filter(Boolean).length < 6 ? (
          <Empty
            start={start}
            mod="humor"
            text="Seni neyin güldürdüğü. Arkadaşlık raporunda ortak mizahınızı gösterir."
          />
        ) : (
          <>
            <Radar
              axes={[
                ["wit", "Zekice"],
                ["absurd", "Absürt"],
                ["dark", "Kara"],
                ["tease", "İğneleyici"],
                ["warm", "Sıcak"],
                ["cope", "Dirençli"],
              ].map(([k, label]) => ({ label, value: f.humor[k] }))}
            />
            <Insights list={a.insights} area="mizah" />
          </>
        )}
      </section>

      <section className="panel stack" id="at-amaclar">
        <h3>Yaşam amaçların</h3>
        {f.intrinsic == null || f.extrinsic == null ? (
          <Empty
            start={start}
            mod="aims"
            text="Önümüzdeki yıllarda neyin önemli olduğu: gelişim, ilişkiler, servet, tanınma, üretmek."
          />
        ) : (
          <>
            <Bipolar
              label="Dışsal ↔ İçsel amaçlar"
              value={axis(f.intrinsic - f.extrinsic)}
              low="Servet, ün, imaj"
              high="Gelişim, ilişki, topluluk, sağlık"
            />
            <div className="bars">
              {aimList
                .map(([t], i) => ({ t, x: f.aims[i] }))
                .sort((x, y) => y.x - x.x)
                .map(({ t, x }) => (
                  <Meter key={t} label={t} value={x} />
                ))}
            </div>
            <Insights list={a.insights} area="amaclar" />
          </>
        )}
      </section>

      <section className="panel stack private" id="at-ic">
        <div className="between">
          <h3>İç dünyan</h3>
          <span className="muted small">yalnız sen</span>
        </div>
        {f.flex == null && f.autonomy == null && !a.attach.some(Boolean) ? (
          <>
            <Empty
              start={start}
              mod="inner"
              text="Zor duygularla nasıl çalıştığın. Hiçbir raporda ve eşleşmede kullanılmaz."
            />
            <Empty
              start={start}
              mod="basics"
              text="Özerklik, yetkinlik ve bağlılık ihtiyaçların son haftalarda ne kadar karşılanıyor."
            />
          </>
        ) : (
          <>
            {f.flex != null && (
              <>
                <Meter label="Psikolojik esneklik" value={f.flex} />
                <Meter label="Yeniden çerçeveleme" value={f.reframe} />
                <Meter label="Duyguyu içte tutma" value={f.hold} />
              </>
            )}
            {f.autonomy != null && (
              <div className="needs">
                {[
                  ["autonomy", "Özerklik"],
                  ["competence", "Yetkinlik"],
                  ["relatedness", "Bağlılık"],
                ].map(([k, t]) => (
                  <div key={k} className={"need" + (f[k] <= 2.6 ? " low" : "")}>
                    <b>{f[k]}</b>
                    <span>{t}</span>
                  </div>
                ))}
              </div>
            )}
            {a.attach.some(Boolean) &&
              a.attach.map((x, i) => (
                <Meter
                  key={i}
                  label={i ? "Yakınlıkta kaçınma" : "Yakınlıkta kaygı"}
                  value={x}
                />
              ))}
            <Insights list={a.insights} area="ic" />
            {f.flex == null && (
              <Empty
                start={start}
                mod="inner"
                text="Duygular ve esneklik modülü eksik."
              />
            )}
            {f.autonomy == null && (
              <Empty
                start={start}
                mod="basics"
                text="Temel ihtiyaçlar modülü eksik."
              />
            )}
            <p className="muted small">
              Tanı koymaz, kimseye gösterilmez. Zor bir dönemden geçiyorsan bir
              uzmana danışmak her zaman iyi bir seçenek.
            </p>
          </>
        )}
      </section>

      <section className="panel stack" id="at-uretim">
        <h3>Birlikte üretmek</h3>
        {!Object.keys(roles).every((k) => f.work[k]) ? (
          <Empty
            start={start}
            mod="work"
            text="Bir projede hangi rolde güçlü olduğun ve nasıl çalıştığın. Proje partnerliği raporunu açar."
          />
        ) : (
          <>
            <Radar
              axes={Object.entries(roles).map(([k, label]) => ({
                label,
                value: f.work[k],
              }))}
            />
            <Insights list={a.insights} area="uretim" />
          </>
        )}
      </section>

      <section className="panel stack" id="at-iliski">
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

      {!hidden && (
        <section className="panel stack" id="at-kartlar">
          <h3>Düşünce kartların</h3>
          <p className="muted small">
            En çok 3 kısa yanıt, kendi cümlelerinle. Puanlanmaz, eşleşmeyi
            etkilemez. Yalnız karşılıklı eşleştiğin ya da karşılaştırmayı
            onayladığın kişiler görür; keşifte görünmez.
          </p>
          <MyThoughts tell={tell} />
        </section>
      )}

      {compare && (
        <section className="panel stack hotline">
          <strong>Atlasını biriyle karşılaştır</strong>
          <p className="muted small">
            Arkadaşın, partnerin ya da proje ortağın. Bir bağlantı gönder,
            ikiniz de onaylarsanız romantik, arkadaşlık, entelektüel ya da proje
            uyumu raporunuzu görürsünüz. Cevaplarınız gizli kalır.
          </p>
          <button className="primary" onClick={compare}>
            <Users size={18} /> Karşılaştırma daveti oluştur
          </button>
        </section>
      )}

      <section className="panel stack">
        <h3>Atlasını genişlet</h3>
        <p className="muted small">
          Hepsi isteğe bağlı ve 1–3 dakika. Yarıda bırakıp devam edebilirsin.
          Eksik modül uyumu düşürmez, o alanı “henüz bilinmiyor” bırakır.
        </p>
        <Modules p={p} start={start} />
      </section>
      {a.scores.some(Boolean) && (
        <button className="outline" onClick={() => share(a)}>
          <Download size={18} /> Paylaşılabilir atlas kartı
        </button>
      )}
      <a href="/bilim" className="link">
        Nasıl hesaplıyoruz?
      </a>
    </div>
  );
}
