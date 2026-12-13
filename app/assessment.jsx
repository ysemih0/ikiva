import { useState } from "react";
import {
  sections,
  traits,
  names,
  endpoints,
  intros,
  priority,
} from "../core/tr.mjs";
import { profile } from "../core/model.mjs";
import { Download, PenLine, Check } from "lucide-react";
const offsets = sections.map((_, g) => sections.slice(0, g).flat().length);
const often = ["Hiç", "Az", "Orta", "Çok", "Çok fazla"];
export function Select({ title, options, value, onChange }) {
  return (
    <label>
      {title}
      <select value={value} onChange={(e) => onChange(+e.target.value)}>
        {options.map((x, i) => (
          <option key={i} value={i}>
            {x}
          </option>
        ))}
      </select>
    </label>
  );
}
function Meter({ value, max = 5, label }) {
  return (
    <div>
      <div className="between">
        <span>{label}</span>
        <strong>
          {value ?? "—"} / {max}
        </strong>
      </div>
      <progress value={value || 0} max={max} />
    </div>
  );
}
function card(scores) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d");
  function txt(x, y, s, t, color = "#302444") {
    c.fillStyle = color;
    c.font = s + "px Georgia";
    c.fillText(t, x, y);
  }
  c.fillStyle = "#f4efff";
  c.fillRect(0, 0, 1080, 1350);
  txt(90, 125, 58, "ikiva", "#6a43c2");
  txt(90, 280, 76, "Kişilik profilim");
  scores.forEach((x, i) => {
    let y = 410 + i * 151;
    txt(90, y, 40, traits[i]);
    txt(882, y, 39, x.toFixed(1));
    c.fillStyle = "#dfd5f4";
    c.fillRect(90, y + 32, 900, 22);
    c.fillStyle = ["#8257df", "#e58b60", "#50a393", "#8877d4", "#b671a8"][i];
    c.fillRect(90, y + 32, 180 * x, 22);
  });
  txt(90, 1220, 32, "IPIP · 1–5 arası öz değerlendirme", "#675e77");
  txt(
    90,
    1275,
    29,
    "Deneysel Türkçe form · Klinik değerlendirme değildir.",
    "#675e77",
  );
  let a = document.createElement("a");
  a.href = canvas.toDataURL();
  a.download = "ikiva.png";
  a.click();
}
export function Dashboard({ p, go, begin }) {
  let { scores, centered, attach, flat } = profile(p);
  let selected = sections.map((items, g) =>
    items
      .map((v, i) => ({ r: p.answers[g + "-" + i], item: v.split("|") }))
      .filter(({ r }) => r?.x || r?.want),
  );
  let count = selected.flat().length,
    total = sections.flat().length;
  return (
    <div className="stack">
      <div className="sheet stack">
        <div className="eyebrow">Sana özel</div>
        <h2>Merhaba, {p.name}.</h2>
        <Meter value={count} max={total} label="Yanıtladığın sorular" />
        <p>
          İstediğin bölümden başlayabilirsin. İlk üç bölüm temel profilini
          oluşturur. Diğerleri isteğe bağlı.
        </p>
        <button className="primary" onClick={() => begin(p.step)}>
          {count ? "Kaldığım yerden devam et" : "Değerlendirmeye başla"}
        </button>
        {names.map((n, g) => (
          <button
            className="between module"
            key={n}
            onClick={() =>
              begin(
                offsets[g] +
                  Math.max(
                    0,
                    sections[g].findIndex((_, i) => !p.answers[g + "-" + i]),
                  ),
              )
            }
          >
            <span>{n}</span>
            <span>
              {selected[g].length} / {sections[g].length} <PenLine size={16} />
            </span>
          </button>
        ))}
      </div>
      <div className="sheet stack">
        <h3>Big Five profilin</h3>
        <p>
          Her boyut için 10 yanıt gerekiyor. Puanlar yalnızca kendi yanıtlarının
          ortalaması.
        </p>
        {flat && (
          <p>
            Tüm ifadeleri aynı işaretledin. Ters yönlü ifadeleri gözden geçir.
          </p>
        )}
        {scores.map((x, i) => (
          <div key={i}>
            <Meter label={traits[i]} value={x} />
            {!!x && (
              <p>
                {x >= 3.5 || x <= 2.5
                  ? endpoints[i][Number(x >= 3.5)] +
                    " yanıtlarında öne çıkıyor."
                  : "Bu boyutta ortalaman ölçeğin orta bölgesinde."}
              </p>
            )}
          </div>
        ))}
        {scores.every(Boolean) && (
          <>
            <p>
              İndireceğin kart yalnızca bu beş puanı içerir. Takma adın ve
              yanıtların eklenmez.
            </p>
            <button className="outline" onClick={() => card(scores)}>
              <Download />
              Sonuç kartını indir
            </button>
          </>
        )}
      </div>
      <div className="sheet stack">
        <h3>Değerlerin</h3>
        {centered ? (
          <>
            {centered
              .map((x, i) => ({ x, label: sections[1][i] }))
              .sort((a, b) => b.x - a.x)
              .map(({ x, label }) => (
                <div key={label} className="between">
                  <span>{label}</span>
                  <strong>
                    {x > 0 ? "+" : ""}
                    {x.toFixed(1)}
                  </strong>
                </div>
              ))}
            <p>
              Kendi ortalamana göre farklar. Artı işareti, o değere görece daha
              çok öncelik verdiğini gösterir.
            </p>
          </>
        ) : (
          <p>
            On değeri de değerlendirdiğinde öncelik sıranı görebilirsin. Eşit
            puanlardan bir sıralama çıkarmıyoruz.
          </p>
        )}
      </div>
      <div className="sheet stack">
        <h3>İdeal partner profilin</h3>
        <p>
          Kendin için seçtiklerin ve karşındaki kişiden beklediklerin. Önemli
          farklar sohbet için bir başlangıç olabilir.
        </p>
        {[2, 3, 4, 5].map((g) => (
          <details key={g}>
            <summary>
              {names[g]} · {selected[g].length}
            </summary>
            {selected[g].map(({ r, item }) => {
              let opts = g === 2 ? item : ["", ...often];
              return (
                <div className="summary" key={item[0]}>
                  <strong>{item[0]}</strong>
                  <p>
                    Ben · {opts[r.x] || "—"}
                    <br />
                    Beklentim · {opts[r.want] || "—"}{" "}
                    {r.w ? " · " + priority[r.w] : ""}{" "}
                    {r.tol ? " ±" + r.tol : ""}
                  </p>
                  {g > 2 &&
                    r.w > 0 &&
                    r.x > 0 &&
                    Math.abs(r.x - r.want) > (r.tol || 0) && (
                      <p>
                        Bu konuda karşındaki kişiden kendi alışkanlığından{" "}
                        {r.want > r.x ? "daha fazlasını" : "daha azını"}{" "}
                        istiyorsun.
                      </p>
                    )}
                </div>
              );
            })}
            <button className="link" onClick={() => begin(offsets[g])}>
              Yanıtları düzenle
            </button>
          </details>
        ))}
      </div>
      <div className="sheet stack">
        <h3>Yakınlık ve bağlanma</h3>
        {attach.map((x, i) => (
          <Meter key={i} label={i ? "Kaçınma" : "Kaygı"} value={x} />
        ))}
        <p>
          Üçer ifade üzerinden öz gözlem. Kaygı uzaklaşma endişesini, kaçınma
          duyguları paylaşmaktan geri durmayı anlatır. Sonuçlar tanı koymaz ve
          sıralamanı etkilemez.
        </p>
      </div>
      <a href="/bilim" className="link">
        Yöntemi ve sınırlarını incele
      </a>
    </div>
  );
}
export function Quiz({ p, index, begin, save, go, busy }) {
  const g = offsets.findLastIndex((v) => v <= index),
    i = index - offsets[g],
    key = g + "-" + i;
  const simple = g < 2 || g === 6,
    [label, ...opts] = sections[g][i].split("|");
  const choices =
    g === 2
      ? opts
      : g === 1
        ? [
            "Hiç önemli değil",
            "Az önemli",
            "Orta derecede önemli",
            "Önemli",
            "Çok önemli",
          ]
        : simple
          ? [
              "Hiç doğru değil",
              "Pek doğru değil",
              "Ne doğru ne yanlış",
              "Oldukça doğru",
              "Çok doğru",
            ]
          : often;
  const r = p.answers[key] || { x: 0, w: 0, want: 0, tol: 0 };
  const last = i === sections[g].length - 1;
  async function change(patch, advance = false) {
    const step = advance ? (index + 1) % sections.flat().length : index;
    const answers = { ...p.answers, [key]: { ...r, ...patch } };
    if (!answers[key].x && !answers[key].want) delete answers[key];
    const ok = await save({ ...p, answers, step });
    if (ok && advance) {
      if (last) go("Profil");
      else begin(step);
    }
  }
  return (
    <div className="sheet stack">
      <div className="between">
        <span className="eyebrow">{names[g]}</span>
        <span>
          {i + 1} / {sections[g].length}
        </span>
      </div>
      <progress value={i + 1} max={sections[g].length} />
      <p>{intros[g]}</p>
      <h2 className="question">{label}</h2>
      <fieldset disabled={busy} className="stack">
        {simple ? (
          choices.map((text, j) => (
            <button
              key={j}
              className={"answer " + (r.x === j + 1 ? "on" : "")}
              onClick={() => change({ x: j + 1 }, true)}
            >
              {text}
              {r.x === j + 1 && <Check />}
            </button>
          ))
        ) : (
          <>
            <Select
              title="Ben"
              value={r.x}
              options={["Yanıtlamak istemiyorum", ...choices]}
              onChange={(x) => change({ x })}
            />
            <Select
              title="Partnerimden beklentim"
              value={r.want || 0}
              options={["Fark etmez", ...choices]}
              onChange={(want) => change({ want, w: want ? r.w || 1 : 0 })}
            />
            {!!r.want && (
              <>
                <Select
                  title="Benim için önemi"
                  value={r.w || 0}
                  options={priority}
                  onChange={(w) => change({ w })}
                />
                {g !== 2 && !!r.w && (
                  <Select
                    title="Kabul ettiğim fark"
                    value={r.tol || 0}
                    options={[
                      "Aynı düzey",
                      "±1 basamak",
                      "±2 basamak",
                      "±3 basamak",
                    ]}
                    onChange={(tol) => change({ tol })}
                  />
                )}
              </>
            )}
            <button className="primary" onClick={() => change({}, true)}>
              {last ? "Bölümü bitir" : "Devam et"}
            </button>
          </>
        )}
        <div className="between">
          <button
            className="quiet"
            onClick={() => (i ? begin(index - 1) : go("Profil"))}
          >
            Geri
          </button>
          <button
            className="quiet"
            onClick={() => change({ x: 0, want: 0, w: 0 }, true)}
          >
            {r.x || r.want ? "Yanıtı sil ve geç" : "Atla"}
          </button>
        </div>
      </fieldset>
      <small>
        {busy ? "Kaydediliyor…" : "Her seçim otomatik kaydedilir."} ·{" "}
        {g ? "Deneysel modül" : "IPIP-50 · Türkçe deneme formu"}
      </small>
      <button className="link" disabled={busy} onClick={() => go("Profil")}>
        Profilime dön
      </button>
    </div>
  );
}
