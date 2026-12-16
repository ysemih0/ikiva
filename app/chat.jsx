import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MoreHorizontal, Send, Copy, Camera } from "lucide-react";
import { api, Avatar, live } from "./api";
import { Report, ModePicker } from "./report";
import { modes } from "../core/modes.mjs";
import { PhotoPicker, PhotoSheet } from "./photo";
import { IssueMember } from "./access";
import { TheirThoughts, ModThoughts } from "./thoughts";

const delay = 10 * 60000;
const clock = (ms) => {
  const s = Math.ceil(ms / 1000);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};

function useReveal(id) {
  const [state, setState] = useState(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true,
      t;
    api("reveal", { id })
      .then((r) => {
        if (!live) return;
        setState({ ...r, until: Date.now() + r.wait });
        if (r.wait > 0)
          t = setTimeout(() => setTick((x) => x + 1), r.wait + 400);
      })
      .catch(() => {});
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [id, tick]);
  return [state, () => setTick((x) => x + 1)];
}

function Countdown({ until }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, until - now);
  return (
    <>
      <strong>{clock(left)}</strong>
      <div className="track">
        <i style={{ width: (1 - left / delay) * 100 + "%" }} />
      </div>
    </>
  );
}

function Reveal({ chat, state, photo, setPhoto, reload, tell, open }) {
  const [pick, setPick] = useState(false);
  if (!state) return null;
  if (state.photo)
    return (
      <button className="revealcard open" onClick={open}>
        <img src={state.photo} alt={chat.name} />
        <span>
          <strong>Fotoğraflar açıldı</strong>
          <small>Büyütmek için dokun</small>
        </span>
      </button>
    );
  const needMine = !state.mine && !photo;
  return (
    <div className="revealcard stack">
      <div className="row">
        <Camera size={20} className="hot" />
        <span className="grow">
          {state.wait > 0 ? (
            <span className="small">Reveal fotoğrafları açılıyor</span>
          ) : needMine ? (
            <span className="small">Fotoğrafın yok, bu yüzden açılmadı.</span>
          ) : (
            <span className="small">
              {chat.name} henüz fotoğraf eklemedi. Eklediğinde ikinize de
              açılır.
            </span>
          )}
        </span>
      </div>
      {state.wait > 0 && <Countdown until={state.until} />}
      {needMine && (
        <>
          <p className="muted small">
            Fotoğraflar sadece ikiniz de eklediyseniz açılır.
          </p>
          {pick ? (
            <PhotoPicker
              photo={photo}
              tell={tell}
              setPhoto={(x) => {
                setPhoto(x);
                setPick(false);
                reload();
              }}
            />
          ) : (
            <button className="primary" onClick={() => setPick(true)}>
              Fotoğraf ekle
            </button>
          )}
        </>
      )}
    </div>
  );
}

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

function Thread({ chat, back, tell, photo, setPhoto }) {
  const [reveal, reload] = useReveal(chat.id);
  const [zoom, setZoom] = useState(false);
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
    const t = setInterval(() => !live.open && poll(), 60000);
    return () => {
      live = false;
      window.removeEventListener("ikiva-refresh", poll);
      clearInterval(t);
    };
  }, [chat.id]);
  useEffect(() => {
    const end = msgs[msgs.length - 1]?.id || 0;
    if (end !== last.current && box.current)
      box.current.scrollTop = box.current.scrollHeight;
    last.current = end;
  }, [msgs]);
  const opener = chat.common?.[0]
    ? chat.common[0] + " ilgini nasıl çekmeye başladı?"
    : "Bu aralar seni en çok ne heyecanlandırıyor?";
  return (
    <div className="thread">
      {zoom && reveal?.photo && (
        <PhotoSheet
          chat={chat}
          photo={reveal.photo}
          tell={tell}
          close={() => setZoom(false)}
        />
      )}
      <header className="threadhead">
        <button className="icon" aria-label="Geri" onClick={back}>
          <ArrowLeft />
        </button>
        {reveal?.photo ? (
          <button
            className="avatar photo"
            onClick={() => setZoom(true)}
            aria-label="Fotoğrafı büyüt"
          >
            <img src={reveal.photo} alt="" />
          </button>
        ) : (
          <Avatar q={chat} />
        )}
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
        <Reveal
          chat={chat}
          state={reveal}
          photo={photo}
          setPhoto={setPhoto}
          reload={reload}
          tell={tell}
          open={() => setZoom(true)}
        />
        <TheirThoughts id={chat.id} name={chat.name} tell={tell} />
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

export function Chats({ tell, go, open, setOpen, photo, setPhoto }) {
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
    const t = setInterval(
      () => !document.hidden && !live.open && load(),
      90000,
    );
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
        photo={photo}
        setPhoto={setPhoto}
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
                {q.modes
                  ?.filter((m) => m !== "romantic")
                  .map((m) => (
                    <span key={m} className="tagmode">
                      {modes[m]?.label}
                    </span>
                  ))}
                <small className="muted">
                  {q.wait > 0
                    ? "Reveal " + Math.ceil(q.wait / 60000) + " dk sonra"
                    : q.photos === 2
                      ? "Fotoğraflar açıldı"
                      : q.common.length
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

export function Invites({ tell, token, back, p, start, hint }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("friend");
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
  // Bağlantıdaki tür yalnız bilgi amaçlı gösterilir; asıl tür sunucuda saklanır ve listede görünür.
  const url = (t, m) => location.origin + "/#davet=" + t + "&tur=" + m;
  const shown = modes[hint] ? modes[hint].label : null;
  return (
    <div className="page stack">
      <div className="pagehead">
        <button className="icon" aria-label="Geri" onClick={back}>
          <ArrowLeft />
        </button>
        <h2>Birlikte karşılaştırın</h2>
      </div>
      <p className="muted">
        Arkadaşın, partnerin, proje ortağın ya da merak ettiğin biri. Bir
        bağlantı gönder; ikiniz de onaylayınca seçtiğin türde uyum raporunuzu
        görürsünüz. Raporda ortak ilgi, amaç ve roller gibi özetler ikinize de
        görünür; tek tek cevaplarınız, duygu, ihtiyaç ve kişilik puanlarınız
        görünmez. Bağlantı 7 gün geçerli.
      </p>
      {token.current ? (
        <section className="panel stack hotline">
          <strong>
            {shown ? shown + " karşılaştırması daveti" : "Karşılaştırma daveti"}
          </strong>
          <p className="small muted">
            Kabul edersen, davet eden onayladıktan sonra ikiniz bu türde ortak
            bir uyum raporu görürsünüz. İstediğin an iptal edebilirsin.
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              run("accept", { token: token.current, consent: true })
            }
          >
            Kabul et, raporu birlikte görelim
          </button>
        </section>
      ) : (
        <section className="panel stack">
          <strong>Ne tür bir uyuma bakalım?</strong>
          <ModePicker value={mode} set={setMode} />
          <button
            className="primary"
            disabled={busy}
            onClick={() => run("invite", { mode })}
          >
            Davet bağlantısı oluştur
          </button>
        </section>
      )}
      {data?.list.map((l) => (
        <section className="panel stack" key={l.token}>
          <div className="between">
            <span className="tagmode">{modes[l.mode]?.label}</span>
            <small className="muted">
              Son gün {new Date(l.expires).toLocaleDateString("tr")}
            </small>
          </div>
          {!l.summary ? (
            <button
              className="outline"
              onClick={() =>
                navigator.clipboard
                  .writeText(url(l.token, l.mode))
                  .then(() => tell("Bağlantı kopyalandı."))
              }
            >
              <Copy size={18} /> Bağlantıyı kopyala
            </button>
          ) : (
            <>
              <h3>{l.summary.name}</h3>
              {l.summary.result ? (
                <>
                  <Report result={l.summary.result} p={p} start={start} />
                  <TheirThoughts
                    id={l.summary.id}
                    name={l.summary.name}
                    tell={tell}
                  />
                </>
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

function ModPhoto({ id, tell }) {
  const [src, setSrc] = useState(null);
  return src ? (
    <img className="revealed" src={src} alt="Şikâyet edilen fotoğraf" />
  ) : (
    <button
      className="outline"
      onClick={() =>
        api("moderate", { photo: id })
          .then((r) =>
            r.photo ? setSrc(r.photo) : tell("Fotoğraf artık yok."),
          )
          .catch((e) => tell(e.message))
      }
    >
      Fotoğrafı gör
    </button>
  );
}

export function Moderation({ tell, back, staff }) {
  const [busy, setBusy] = useState(false);
  const act = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      tell(e.message);
    } finally {
      setBusy(false);
    }
  };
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
      {staff && (
        <>
          <button className="outline" onClick={back}>
            Çıkış yap
          </button>
          <IssueMember {...{ act, api, busy, tell }} />
        </>
      )}
      {data && (
        <p className="muted">
          {data.usage.accounts} profil · {data.usage.visible || 0} keşifte
        </p>
      )}
      {data?.requests?.length > 0 && <h3>KVKK başvuruları</h3>}
      {data?.requests?.map((q) => (
        <form
          className="panel stack"
          key={q.id}
          onSubmit={(e) => {
            e.preventDefault();
            const answer = new FormData(e.currentTarget).get("answer").trim();
            run({ request: q.id, answer });
          }}
        >
          <small className="muted">
            {new Date(q.at).toLocaleDateString("tr")} · {q.kind} · son yanıt
            günü {new Date(q.at + 30 * 86400000).toLocaleDateString("tr")} ·
            hesap {q.owner}
          </small>
          <p>{q.body}</p>
          <textarea
            name="answer"
            rows={3}
            required
            minLength={2}
            maxLength={2000}
            placeholder="Yanıt (başvurana görünür)"
          />
          <button className="outline">Yanıtla ve kapat</button>
        </form>
      ))}
      {data && !data.queue.length && <p>Bekleyen şikâyet yok.</p>}
      {data?.queue.map((q) => (
        <section className="panel stack" key={q.id}>
          <small className="muted">{new Date(q.at).toLocaleString("tr")}</small>
          <p>{q.reason}</p>
          {q.kind === "photo" && <ModPhoto id={q.id} tell={tell} />}
          {q.kind === "thought" && <ModThoughts id={q.id} tell={tell} />}
          {q.kind === "thought" && q.state === "open" && (
            <button
              className="danger"
              onClick={() => run({ id: q.id, state: "removed" })}
            >
              Kartları kaldır
            </button>
          )}
          {q.kind === "photo" && q.state === "open" && (
            <button
              className="danger"
              onClick={() => run({ id: q.id, state: "removed" })}
            >
              Fotoğrafı kaldır
            </button>
          )}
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
