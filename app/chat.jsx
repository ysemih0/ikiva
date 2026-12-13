import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MoreHorizontal, Send, Copy } from "lucide-react";
import { api, Avatar } from "./api";
import { Result } from "./swipe";

export function Safety({ id, tell, done }) {
  const [form, setForm] = useState(false);
  const [busy, setBusy] = useState(false);
  async function run(op, extra) {
    setBusy(true);
    try {
      await api(op, { id, ...extra });
      tell(op === "block" ? "Engellendi." : "Şikâyetin alındı. İnceleyeceğiz.");
      done?.(op);
    } catch (e) {
      tell(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <div className="row">
        <button
          className="quiet danger"
          disabled={busy}
          onClick={() => {
            if (
              confirm(
                "Engellersen birbirinizi bir daha görmezsiniz. Emin misin?",
              )
            )
              run("block");
          }}
        >
          Engelle
        </button>
        <button className="quiet" onClick={() => setForm(!form)}>
          Şikâyet et
        </button>
      </div>
      {form && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            run("report", { reason: e.target.reason.value });
          }}
        >
          <textarea
            name="reason"
            required
            minLength={3}
            maxLength={350}
            rows={3}
            placeholder="Ne oldu? Bu metin sadece moderasyona gider."
          />
          <button className="outline" disabled={busy}>
            Gönder
          </button>
        </form>
      )}
    </div>
  );
}

function Feedback({ chat, tell }) {
  return (
    <details>
      <summary className="small">
        Araştırma değerlendirmesi (isteğe bağlı)
      </summary>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.target);
          api("feedback", {
            id: chat.id,
            stage: +f.get("stage"),
            data: {
              met: f.has("met"),
              fit: +f.get("fit"),
              communication: +f.get("communication"),
            },
          })
            .then(() => tell("Kaydedildi. Teşekkürler."))
            .catch((x) => tell(x.message));
        }}
      >
        <select name="stage">
          {[0, 7, 30, 90, 180]
            .filter((x) => x <= (chat.days || 0))
            .map((x) => (
              <option value={x} key={x}>
                {x ? x + ". gün" : "İlk izlenim"}
              </option>
            ))}
        </select>
        <label className="check">
          <input type="checkbox" name="met" /> Buluştuk
        </label>
        <label>
          Uyumlu hissettim (1–5)
          <input name="fit" type="number" required min="1" max="5" />
        </label>
        <label>
          İletişimimiz (1–5)
          <input name="communication" type="number" required min="1" max="5" />
        </label>
        <button className="outline">Kaydet</button>
      </form>
    </details>
  );
}

function Thread({ chat, back, tell }) {
  const [msgs, setMsgs] = useState([]);
  const [body, setBody] = useState("");
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef(),
    last = useRef(0);
  const merge = (rows) =>
    setMsgs((old) =>
      [...old.filter((m) => !rows.some((n) => n.id === m.id)), ...rows].sort(
        (a, b) => a.id - b.id,
      ),
    );
  useEffect(() => {
    let live = true;
    async function poll() {
      if (document.hidden) return;
      try {
        const { messages } = await api("messages", {
          id: chat.id,
          since: last.current,
        });
        if (live) merge(messages);
      } catch (e) {
        if (live) {
          tell(e.message);
          back();
        }
      }
    }
    poll();
    window.addEventListener("ikiva-refresh", poll);
    const t = setInterval(poll, 60000);
    return () => {
      live = false;
      window.removeEventListener("ikiva-refresh", poll);
      clearInterval(t);
    };
  }, [chat.id]);
  useEffect(() => {
    const end = msgs.at(-1)?.id || 0;
    if (end !== last.current && box.current)
      box.current.scrollTop = box.current.scrollHeight;
    last.current = end;
  }, [msgs]);
  const opener = chat.common?.[0]
    ? chat.common[0] + " ilgini nasıl çekmeye başladı?"
    : "Bu aralar seni en çok ne heyecanlandırıyor?";
  return (
    <div className="thread">
      <header className="threadhead">
        <button className="icon" aria-label="Geri" onClick={back}>
          <ArrowLeft />
        </button>
        <Avatar q={chat} />
        <strong>{chat.name}</strong>
        <button
          className="icon"
          aria-label="Seçenekler"
          onClick={() => setMenu(true)}
        >
          <MoreHorizontal />
        </button>
      </header>
      <div className="messages" ref={box}>
        {msgs.length >= 60 && (
          <button
            className="link"
            onClick={async () => {
              const r = await api("messages", {
                id: chat.id,
                before: msgs[0].id,
              }).catch((e) => tell(e.message));
              if (r?.messages.length) setMsgs((m) => [...r.messages, ...m]);
            }}
          >
            Önceki mesajlar
          </button>
        )}
        {!msgs.length && (
          <div className="empty">
            <p className="muted">Henüz mesaj yok. Bir soru ile başla:</p>
            <button className="chip" onClick={() => setBody(opener)}>
              {opener}
            </button>
          </div>
        )}
        {msgs.map((m) => (
          <div key={m.id} className={"bubble" + (m.mine ? " mine" : "")}>
            {m.body}
            <small>
              {new Date(m.at).toLocaleTimeString("tr", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
          </div>
        ))}
      </div>
      <form
        className="composer"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || !body.trim()) return;
          setBusy(true);
          try {
            await api("send", { id: chat.id, body });
            setBody("");
            merge(
              (await api("messages", { id: chat.id, since: last.current }))
                .messages,
            );
          } catch (x) {
            tell(x.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <input
          aria-label="Mesaj"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Bir şey yaz…"
          maxLength={1200}
        />
        <button
          className="send"
          aria-label="Gönder"
          disabled={busy || !body.trim()}
        >
          <Send size={20} />
        </button>
      </form>
      {menu && (
        <div className="sheet" onClick={() => setMenu(false)}>
          <div className="sheetbody stack" onClick={(e) => e.stopPropagation()}>
            <h3>{chat.name}</h3>
            <Safety
              id={chat.id}
              tell={tell}
              done={(op) => (op === "block" ? back() : setMenu(false))}
            />
            {chat.feedback && <Feedback chat={chat} tell={tell} />}
            <button className="outline" onClick={() => setMenu(false)}>
              Kapat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Chats({ tell, go, open, setOpen }) {
  const [list, setList] = useState(null);
  async function load() {
    try {
      setList((await api("matches")).list);
    } catch (e) {
      tell(e.message);
      setList((x) => x || []);
    }
  }
  useEffect(() => {
    if (open) return;
    load();
    window.addEventListener("ikiva-refresh", load);
    const t = setInterval(() => !document.hidden && load(), 90000);
    return () => {
      window.removeEventListener("ikiva-refresh", load);
      clearInterval(t);
    };
  }, [open?.id]);
  if (open)
    return (
      <Thread
        chat={open}
        tell={tell}
        back={() => {
          setOpen(null);
          window.dispatchEvent(new Event("ikiva-refresh"));
        }}
      />
    );
  return (
    <div className="page stack">
      <h1 className="title">Mesajlar</h1>
      {list === null ? (
        <p className="muted">Yükleniyor…</p>
      ) : !list.length ? (
        <div className="empty">
          <p className="muted">
            İkiniz de beğendiğinizde sohbet burada açılır.
          </p>
          <button className="primary" onClick={() => go("swipe")}>
            Kaydırmaya git
          </button>
        </div>
      ) : (
        <div className="list">
          {list.map((q) => (
            <button key={q.id} className="item" onClick={() => setOpen(q)}>
              <Avatar q={q} />
              <span className="grow">
                <strong>{q.name}</strong>
                <small className="muted">
                  {q.common.length
                    ? "Ortak: " + q.common.join(", ")
                    : "Sohbeti aç"}
                </small>
              </span>
              {!!q.unread && <span className="badge">{q.unread}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Invites({ tell, token, back }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  async function load() {
    try {
      setData(await api("links"));
    } catch (e) {
      tell(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function run(op, args) {
    setBusy(true);
    try {
      await api(op, args);
      if (op === "accept") {
        token.current = "";
        history.replaceState({}, "", "/");
      }
      await load();
    } catch (e) {
      tell(e.message);
    } finally {
      setBusy(false);
    }
  }
  const url = (t) => location.origin + "/#davet=" + t;
  return (
    <div className="page stack">
      <div className="pagehead">
        <button className="icon" aria-label="Geri" onClick={back}>
          <ArrowLeft />
        </button>
        <h2>Arkadaşınla karşılaştır</h2>
      </div>
      <p className="muted">
        Bir bağlantı oluştur, gönder. İkiniz de onaylayınca uyum özetinizi
        görürsünüz. Cevaplarınız gizli kalır. Bağlantı 7 gün geçerli.
      </p>
      {token.current ? (
        <button
          className="primary"
          disabled={busy}
          onClick={() => run("accept", { token: token.current, consent: true })}
        >
          Daveti kabul et, özetimi paylaş
        </button>
      ) : (
        <button
          className="primary"
          disabled={busy}
          onClick={() => run("invite")}
        >
          Yeni bağlantı oluştur
        </button>
      )}
      {data?.list.map((l) => (
        <section className="panel stack" key={l.token}>
          <small className="muted">
            Son gün {new Date(l.expires).toLocaleDateString("tr")}
          </small>
          {!l.summary ? (
            <button
              className="outline"
              onClick={() =>
                navigator.clipboard
                  .writeText(url(l.token))
                  .then(() => tell("Bağlantı kopyalandı."))
              }
            >
              <Copy size={18} /> Bağlantıyı kopyala
            </button>
          ) : (
            <>
              <h3>{l.summary.name}</h3>
              {l.summary.result ? (
                <Result result={l.summary.result} />
              ) : l.mine ? (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    run("confirm", { token: l.token, consent: true })
                  }
                >
                  Karşılaştırmayı onayla
                </button>
              ) : (
                <p className="muted">Onun onayı bekleniyor.</p>
              )}
              <Safety id={l.summary.id} tell={tell} done={load} />
            </>
          )}
          <button
            className="quiet"
            onClick={() => run("revoke", { token: l.token })}
          >
            İptal et
          </button>
        </section>
      ))}
    </div>
  );
}

export function Moderation({ tell, back }) {
  const [data, setData] = useState(null);
  async function run(args) {
    try {
      setData(await api("moderate", args));
    } catch (e) {
      tell(e.message);
    }
  }
  useEffect(() => {
    run({});
  }, []);
  return (
    <div className="page stack">
      <div className="pagehead">
        <button className="icon" aria-label="Geri" onClick={back}>
          <ArrowLeft />
        </button>
        <h2>Moderasyon</h2>
      </div>
      {data && (
        <p className="muted">
          {data.usage.accounts} profil · {data.usage.visible || 0} keşifte
        </p>
      )}
      {data && !data.queue.length && <p>Bekleyen şikâyet yok.</p>}
      {data?.queue.map((q) => (
        <section className="panel stack" key={q.id}>
          <small className="muted">{new Date(q.at).toLocaleString("tr")}</small>
          <p>{q.reason}</p>
          {q.state === "open" ? (
            <div className="row">
              <button
                className="outline"
                onClick={() => run({ id: q.id, state: "closed" })}
              >
                Kapat
              </button>
              <button
                className="danger"
                onClick={() => run({ id: q.id, state: "suspended" })}
              >
                Askıya al
              </button>
            </div>
          ) : (
            <button
              className="outline"
              onClick={() => run({ id: q.id, state: "restored" })}
            >
              Askıyı kaldır
            </button>
          )}
        </section>
      ))}
    </div>
  );
}
