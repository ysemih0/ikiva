import { useEffect, useState } from "react";
import { Quote, Pencil, Trash2, Flag } from "lucide-react";
import { api } from "./api";
import { prompts, promptText, limit, length } from "../core/thoughts.mjs";

// Düşünce kartları. Ölçüm değildir, eşleşme puanına girmez. Sorular core/thoughts.mjs.
function Card({ prompt, body, children }) {
  return (
    <figure className="thought">
      <figcaption>
        <Quote size={14} aria-hidden /> {promptText[prompt] || "Düşünce"}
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
        Soru
        <select
          value={q}
          onChange={(e) => setQ(e.target.value)}
          disabled={!!prompt}
          required
        >
          <option value="" disabled>
            Bir soru seç
          </option>
          {free.map(([id, t]) => (
            <option key={id} value={id}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <label>
        Yanıtın
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          minLength={2}
          maxLength={length}
          required
          placeholder="Kısa, kendi cümlelerinle."
        />
      </label>
      <div className="between small muted">
        <span>Sağlık, inanç, siyasi görüş veya iletişim bilgisi yazma.</span>
        <span>
          {text.length}/{length}
        </span>
      </div>
      <div className="row">
        <button className="primary" disabled={!q || text.trim().length < 2}>
          Kaydet
        </button>
        <button type="button" className="quiet" onClick={cancel}>
          Vazgeç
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
  if (!list) return <p className="muted small">Yükleniyor…</p>;
  const used = list.map((t) => t.prompt);
  return (
    <div className="stack">
      {list.map((t) =>
        edit === t.prompt ? (
          <Editor
            key={t.prompt}
            {...t}
            used={used}
            save={save}
            cancel={() => setEdit(null)}
          />
        ) : (
          <Card key={t.prompt} {...t}>
            <div className="row">
              <button className="quiet small" onClick={() => setEdit(t.prompt)}>
                <Pencil size={14} /> Düzenle
              </button>
              <button
                className="quiet small"
                onClick={() =>
                  confirm("Kart silinsin mi?") && save(t.prompt, "")
                }
              >
                <Trash2 size={14} /> Sil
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
            {list.length ? "Bir kart daha yaz" : "İlk kartını yaz"}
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
      <span className="kicker">{name} kendi cümleleriyle</span>
      {list.map((t) => (
        <Card key={t.prompt} {...t} />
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
                tell("Şikâyetin alındı. İnceleyeceğiz.");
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
            placeholder="Kartlarda ne uygunsuz? Yalnız moderasyona gider."
          />
          <button className="outline">Gönder</button>
        </form>
      ) : (
        <button className="quiet small" onClick={() => setReport(true)}>
          <Flag size={14} /> Kartları şikâyet et
        </button>
      )}
    </section>
  );
}

export function ModThoughts({ id, tell }) {
  const [list, setList] = useState(null);
  return list ? (
    list.length ? (
      list.map((t) => <Card key={t.prompt} {...t} />)
    ) : (
      <p className="muted">Kart artık yok.</p>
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
      Kartları gör
    </button>
  );
}
