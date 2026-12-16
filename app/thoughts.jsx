import { useEffect, useState } from "react";
import { Quote, Pencil, Trash2, Flag } from "lucide-react";
import { api } from "./api";
import { prompts, promptText, limit, length } from "../core/thoughts.mjs";
import { t } from "./i18n";

// Düşünce kartları. Ölçüm değildir, eşleşme puanına girmez. Sorular core/thoughts.mjs.
function Card({ prompt, body, children }) {
  return (
    <figure className="thought">
      <figcaption>
        <Quote size={14} aria-hidden /> {promptText[prompt] ? t(promptText[prompt]) : t("Düşünce")}
      </figcaption>
      <blockquote>{body}</blockquote>
      {children}
    </figure>
  );
}

function Editor({ prompt, body, save, cancel, used }) {
  const [q, setQ] = useState(prompt || "");
  const [text, setText] = useState(body || "");
  const free = prompts.filter(([id]) => id === prompt || !used.includes(id));
  return (
    <form
      className="stack thoughtedit"
      onSubmit={(e) => {
        e.preventDefault();
        save(q, text);
      }}
    >
      <label>
        {t("Soru")}
        <select
          value={q}
          onChange={(e) => setQ(e.target.value)}
          disabled={!!prompt}
          required
        >
          <option value="" disabled>
            {t("Bir soru seç")}
          </option>
          {free.map(([id, tv]) => (
            <option key={id} value={id}>
              {t(tv)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("Yanıtın")}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          minLength={2}
          maxLength={length}
          required
          placeholder={t("Kısa, kendi cümlelerinle.")}
        />
      </label>
      <div className="between small muted">
        <span>
          {t("Sağlık, inanç, siyasi görüş veya iletişim bilgisi yazma.")}
        </span>
        <span>
          {text.length}/{length}
        </span>
      </div>
      <div className="row">
        <button className="primary" disabled={!q || text.trim().length < 2}>
          {t("Kaydet")}
        </button>
        <button type="button" className="quiet" onClick={cancel}>
          {t("Vazgeç")}
        </button>
      </div>
    </form>
  );
}

export function MyThoughts({ tell }) {
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null);
  const fail = (e) => (tell ? tell(e.message) : console.error(e));
  useEffect(() => {
    api("mythoughts")
      .then((r) => setList(r.thoughts))
      .catch((e) => {
        setList([]);
        fail(e);
      });
  }, []);
  async function save(prompt, body) {
    try {
      setList((await api("think", { prompt, body })).thoughts);
      setEdit(null);
    } catch (e) {
      fail(e);
    }
  }
  if (!list) return <p className="muted small">{t("Yükleniyor…")}</p>;
  const used = list.map((tv) => tv.prompt);
  return (
    <div className="stack">
      {list.map((tv) =>
        edit === tv.prompt ? (
          <Editor
            key={tv.prompt}
            {...tv}
            used={used}
            save={save}
            cancel={() => setEdit(null)}
          />
        ) : (
          <Card key={tv.prompt} {...tv}>
            <div className="row">
              <button
                className="quiet small"
                onClick={() => setEdit(tv.prompt)}
              >
                <Pencil size={14} /> {t("Düzenle")}
              </button>
              <button
                className="quiet small"
                onClick={() =>
                  confirm(t("Kart silinsin mi?")) && save(tv.prompt, "")
                }
              >
                <Trash2 size={14} /> {t("Sil")}
              </button>
            </div>
          </Card>
        ),
      )}
      {edit === "new" ? (
        <Editor used={used} save={save} cancel={() => setEdit(null)} />
      ) : (
        list.length < limit && (
          <button className="outline" onClick={() => setEdit("new")}>
            {list.length ? t("Bir kart daha yaz") : t("İlk kartını yaz")}
          </button>
        )
      )}
    </div>
  );
}

// Karşı tarafın kartları: yalnız karşılıklı eşleşmede veya onaylı davette sunucu verir.
export function TheirThoughts({ id, name, tell }) {
  const [list, setList] = useState(null);
  const [report, setReport] = useState(false);
  useEffect(() => {
    let live = true;
    api("thoughts", { id })
      .then((r) => live && setList(r.thoughts))
      .catch(() => live && setList([]));
    return () => {
      live = false;
    };
  }, [id]);
  if (!list?.length) return null;
  return (
    <section className="stack thoughts">
      <span className="kicker">{t("{0} kendi cümleleriyle", [name])}</span>
      {list.map((tv) => (
        <Card key={tv.prompt} {...tv} />
      ))}
      {report ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            api("report", {
              id,
              kind: "thought",
              reason: e.target.reason.value,
            })
              .then(() => {
                tell(t("Şikâyetin alındı. İnceleyeceğiz."));
                setReport(false);
              })
              .catch((x) => tell(x.message));
          }}
        >
          <textarea
            name="reason"
            required
            minLength={3}
            maxLength={350}
            rows={2}
            placeholder={t("Kartlarda ne uygunsuz? Yalnız moderasyona gider.")}
          />
          <button className="outline">{t("Gönder")}</button>
        </form>
      ) : (
        <button className="quiet small" onClick={() => setReport(true)}>
          <Flag size={14} /> {t("Kartları şikâyet et")}
        </button>
      )}
    </section>
  );
}

export function ModThoughts({ id, tell }) {
  const [list, setList] = useState(null);
  return list ? (
    list.length ? (
      list.map((tv) => <Card key={tv.prompt} {...tv} />)
    ) : (
      <p className="muted">{t("Kart artık yok.")}</p>
    )
  ) : (
    <button
      className="outline"
      onClick={() =>
        api("moderate", { thought: id })
          .then((r) => setList(r.thoughts))
          .catch((e) => tell(e.message))
      }
    >
      {t("Kartları gör")}
    </button>
  );
}
