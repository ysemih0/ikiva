import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MoreHorizontal, Send, Copy, Camera } from "lucide-react";
import { api, Avatar, live } from "./api";
import { InviteReport, ModePicker } from "./report";
import { modes } from "../core/modes.mjs";
import { inviteReady, inviteQuestions } from "../core/invite-assessment.mjs";
import { PhotoPicker, PhotoSheet } from "./photo";
import { IssueMember } from "./access";
import { TheirThoughts, ModThoughts } from "./thoughts";
import { t, date, time, dateTime, useLang } from "./i18n";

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
      tv;
    api("reveal", { id })
      .then((r) => {
        if (!live) return;
        setState({ ...r, until: Date.now() + r.wait });
        if (r.wait > 0)
          tv = setTimeout(() => setTick((x) => x + 1), r.wait + 400);
      })
      .catch(() => {});
    return () => {
      live = false;
      clearTimeout(tv);
    };
  }, [id, tick]);
  return [state, () => setTick((x) => x + 1)];
}

function Countdown({ until }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const tv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tv);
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
          <strong>{t("Fotoğraflar açıldı")}</strong>
          <small>{t("Büyütmek için dokun")}</small>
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
            <span className="small">{t("Fotoğraflar açılıyor")}</span>
          ) : needMine ? (
            <span className="small">
              {t("Fotoğrafın yok, bu yüzden açılmadı.")}
            </span>
          ) : (
            <span className="small">
              {t(
                "{0} henüz fotoğraf eklemedi. Eklediğinde ikinize de açılır.",
                [chat.name],
              )}
            </span>
          )}
        </span>
      </div>
      {state.wait > 0 && <Countdown until={state.until} />}
      {needMine && (
        <>
          <p className="muted small">
            {t("Fotoğraflar sadece ikiniz de eklediyseniz açılır.")}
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
              {t("Fotoğraf ekle")}
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function Safety({ id, tell, done }) {
  const [form, setForm] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const field = useRef(null);
  const report = useRef(null);
  useEffect(() => {
    if (form) field.current?.focus();
  }, [form]);
  function cancel() {
    setForm(false);
    report.current?.focus();
  }
  async function run(op, extra) {
    if (busy) return;
    setBusy(true);
    try {
      await api(op, { id, ...extra });
      tell(
        op === "block"
          ? t("Engellendi.")
          : t("Şikâyetin alındı. İnceleyeceğiz."),
      );
      setReason("");
      setForm(false);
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
                t("Engellersen birbirinizi bir daha görmezsiniz. Emin misin?"),
              )
            )
              run("block");
          }}
        >
          {t("Engelle")}
        </button>
        <button
          ref={report}
          className="quiet"
          aria-expanded={form}
          disabled={busy}
          onClick={() => (form ? cancel() : setForm(true))}
        >
          {t("Şikâyet et")}
        </button>
      </div>
      {form && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (reason.trim().length >= 3)
              run("report", { reason: reason.trim() });
          }}
        >
          <label>
            {t("Şikâyet nedeni")}
            <textarea
              ref={field}
              name="reason"
              required
              minLength={3}
              maxLength={350}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("Ne oldu? Bu metin sadece moderasyona gider.")}
            />
          </label>
          <div className="row">
            <button
              type="submit"
              className="outline"
              disabled={busy || reason.trim().length < 3}
            >
              {t("Şikâyeti gönder")}
            </button>
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={cancel}
            >
              {t("Vazgeç")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Feedback({ chat, tell }) {
  return (
    <details>
      <summary className="small">
        {t("Araştırma değerlendirmesi (isteğe bağlı)")}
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
            .then(() => tell(t("Kaydedildi. Teşekkürler.")))
            .catch((x) => tell(x.message));
        }}
      >
        <select name="stage">
          {[0, 7, 30, 90, 180]
            .filter((x) => x <= (chat.days || 0))
            .map((x) => (
              <option value={x} key={x}>
                {x ? t("{0}. gün", [x]) : t("İlk izlenim")}
              </option>
            ))}
        </select>
        <label className="check">
          <input type="checkbox" name="met" /> {t("Buluştuk")}
        </label>
        <label>
          {t("Uyumlu hissettim (1–5)")}
          <input name="fit" type="number" required min="1" max="5" />
        </label>
        <label>
          {t("İletişimimiz (1–5)")}
          <input name="communication" type="number" required min="1" max="5" />
        </label>
        <button className="outline">{t("Kaydet")}</button>
      </form>
    </details>
  );
}

function Thread({ chat, back, tell, photo, setPhoto }) {
  const [reveal, reload] = useReveal(chat.id);
  const [zoom, setZoom] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [readError, setReadError] = useState("");
  const [readAttempt, retryRead] = useState(0);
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
    let active = true;
    let reading = false;
    let pending = false;
    async function poll() {
      if (document.hidden) return;
      if (reading) {
        pending = true;
        return;
      }
      reading = true;
      try {
        const { messages } = await api("messages", {
          id: chat.id,
          since: last.current,
        });
        if (!active) return;
        merge(messages);
        setLoaded(true);
        setReadError("");
      } catch (e) {
        if (!active) return;
        if ([401, 403, 404].includes(e.status)) {
          tell(e.message);
          back();
        } else {
          setReadError(e.message);
        }
      } finally {
        reading = false;
        if (active && pending) {
          pending = false;
          poll();
        }
      }
    }
    poll();
    window.addEventListener("ikiva-refresh", poll);
    const tv = setInterval(() => !live.open && poll(), 60000);
    return () => {
      active = false;
      window.removeEventListener("ikiva-refresh", poll);
      clearInterval(tv);
    };
  }, [chat.id, readAttempt]);
  useEffect(() => {
    const end = msgs[msgs.length - 1]?.id || 0;
    if (end !== last.current && box.current)
      box.current.scrollTop = box.current.scrollHeight;
    last.current = end;
  }, [msgs]);
  const opener = chat.common?.[0]
    ? t("{0} ilgini nasıl çekmeye başladı?", [chat.common[0]])
    : t("Bu aralar seni en çok ne heyecanlandırıyor?");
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
        <button className="icon" aria-label={t("Geri")} onClick={back}>
          <ArrowLeft />
        </button>
        {reveal?.photo ? (
          <button
            className="avatar photo"
            onClick={() => setZoom(true)}
            aria-label={t("Fotoğrafı büyüt")}
          >
            <img src={reveal.photo} alt="" />
          </button>
        ) : (
          <Avatar q={chat} />
        )}
        <strong>{chat.name}</strong>
        <button
          className="icon"
          aria-label={t("Seçenekler")}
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
            {t("Önceki mesajlar")}
          </button>
        )}
        {readError && (
          <Retry error={readError} load={() => retryRead((v) => v + 1)} />
        )}
        {!loaded && !readError && (
          <p className="muted" role="status">
            {t("Yükleniyor…")}
          </p>
        )}
        {loaded && !readError && !msgs.length && (
          <div className="empty">
            <p className="muted">{t("Henüz mesaj yok. Bir soru ile başla:")}</p>
            <button className="chip" onClick={() => setBody(opener)}>
              {opener}
            </button>
          </div>
        )}
        {msgs.map((m) => (
          <div key={m.id} className={"bubble" + (m.mine ? " mine" : "")}>
            {m.body}
            <small>
              {time(m.at, {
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
            setBody((current) => (current === body ? "" : current));
            retryRead((v) => v + 1);
          } catch (x) {
            tell(x.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <input
          aria-label={t("Mesaj")}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={t("Bir şey yaz…")}
          maxLength={1200}
        />
        <button
          className="send"
          aria-label={t("Gönder")}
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
              {t("Kapat")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Chats({ tell, go, open, setOpen, photo, setPhoto }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  async function load() {
    try {
      setList((await api("matches")).list);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    if (open) return;
    load();
    window.addEventListener("ikiva-refresh", load);
    const tv = setInterval(
      () => !document.hidden && !live.open && load(),
      90000,
    );
    return () => {
      window.removeEventListener("ikiva-refresh", load);
      clearInterval(tv);
    };
  }, [open?.id]);
  if (open)
    return (
      <Thread
        key={open.id}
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
      <h1 className="title">{t("Mesajlar")}</h1>
      {error && <Retry error={error} load={load} />}
      {list === null && !error && (
        <p className="muted" role="status">
          {t("Yükleniyor…")}
        </p>
      )}
      {list?.length === 0 && !error && (
        <div className="empty">
          <p className="muted">
            {t("İkiniz de beğendiğinizde sohbet burada açılır.")}
          </p>
          <button className="primary" onClick={() => go("swipe")}>
            {t("Keşfet")}
          </button>
        </div>
      )}
      {!!list?.length && (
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
                      {t(modes[m]?.label)}
                    </span>
                  ))}
                <small className="muted">
                  {q.wait > 0
                    ? t("Fotoğraflar {0} dk sonra açılır", [
                        Math.ceil(q.wait / 60000),
                      ])
                    : q.photos === 2
                      ? t("Fotoğraflar açıldı")
                      : q.common.length
                        ? t("Ortak: {0}", [q.common.join(", ")])
                        : t("Sohbeti aç")}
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

function Retry({ error, load }) {
  return (
    <div className="panel stack">
      <p role="status">{error}</p>
      <button className="outline" onClick={load}>
        {t("Tekrar dene")}
      </button>
    </div>
  );
}

// Recipient view never loads the sender's invite composer or list of outgoing links.
export function IncomingInvite({ token, back, p, prepare, tell, results }) {
  const language = useLang();
  const [state, setState] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  const serial = useRef(0);
  const refreshing = useRef(false);
  async function load() {
    const call = ++serial.current;
    refreshing.current = true;
    try {
      const r = await api("inviteStatus", { token });
      if (call !== serial.current) return;
      setState(r);
      setError("");
    } catch (x) {
      if (call !== serial.current) return;
      if (x.status === 401 || x.status === 403) setState(null);
      setError(x.message);
    } finally {
      if (call === serial.current) refreshing.current = false;
    }
  }
  useEffect(() => {
    load();
    return () => {
      serial.current++;
    };
  }, [token, language]);
  useEffect(() => {
    if (!["pending", "confirmed"].includes(state?.state)) return;
    const refresh = () => {
      if (!document.hidden) load();
    };
    window.addEventListener("ikiva-refresh", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(() => !refreshing.current && refresh(), 8000);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("ikiva-refresh", refresh);
    };
  }, [token, language, state?.state]);
  async function act(op) {
    if (waiting) return;
    setWaiting(true);
    try {
      await api(op, { token, ...(op === "accept" ? { consent: true } : {}) });
      if (op === "revoke") setState({ state: "unavailable" });
    } catch (e) {
      tell(e.message);
    } finally {
      await load();
      setWaiting(false);
    }
  }
  const kind = state?.mode;
  const plan = kind ? inviteQuestions(p, kind) : [];
  const summary = state?.state === "confirmed" ? state.summary : null;
  const status = {
    own: t("Bu bağlantıyı sen oluşturdun."),
    used: t("Bu daveti başka biri kullandı."),
    expired: t("Bu davetin süresi doldu."),
    unavailable: t("Bu davet artık kullanılamıyor."),
  };
  return (
    <div className="page stack incoming">
      <div className="pagehead">
        <button className="icon" aria-label={t("Geri")} onClick={back}>
          <ArrowLeft />
        </button>
        <h1>{t("Karşılaştırma davetin var")}</h1>
      </div>
      {kind && modes[kind] && (
        <span className="tagmode">{t(modes[kind].label)}</span>
      )}
      {error && <Retry error={error} load={load} />}
      {!state && !error && <p role="status">{t("Yükleniyor…")}</p>}
      {status[state?.state] && <p role="status">{status[state.state]}</p>}
      {state?.state === "own" && (
        <button className="primary" onClick={results}>
          {t("Davetlerim ve sonuçlarım")}
        </button>
      )}
      {state?.state === "available" && (
        <section className="panel stack">
          {plan.length ? (
            <>
              <p>
                {t(
                  "Bu davet için {0} soru kaldı. Kaydedilmiş yanıtların korunur.",
                  [plan.length],
                )}
              </p>
              <button className="primary" onClick={() => prepare(kind)}>
                {t("Eksik soruları yanıtla")}
              </button>
            </>
          ) : (
            <>
              <p>
                {inviteReady(p, kind)
                  ? t(
                      "Bu tür için kaydedilmiş yanıtların var. Yeniden test gerekmiyor.",
                    )
                  : t(
                      "Şu an kesin bir özet çıkması için yeterli yanıt olmayabilir.",
                    )}
              </p>
              <p className="muted small">
                {t(
                  "Kabul edince adınız, düşünce kartlarınız ve ortak rapor birbirinize görünür. Tek tek yanıtlar gizli kalır. Daveti iptal edebilirsin.",
                )}
              </p>
              <button
                className="primary"
                disabled={waiting || !!error}
                onClick={() => act("accept")}
              >
                {t("Kabul et, raporu birlikte görelim")}
              </button>
            </>
          )}
        </section>
      )}
      {state?.state === "pending" && (
        <section className="panel stack">
          <h2>{t("Onun onayı bekleniyor.")}</h2>
          <p>{t("Bu bağlantı eski onay yöntemiyle oluşturuldu.")}</p>
          <p className="muted">
            {t("Davet eden onayladığında rapor burada açılır.")}
          </p>
          <button className="outline" onClick={load} disabled={waiting}>
            {t("Durumu yenile")}
          </button>
        </section>
      )}
      {summary && (
        <section className="panel stack">
          <h2>{t("Uyum raporunuz")}</h2>
          <h3>{summary.name}</h3>
          <InviteReport result={summary.result} p={p} prepare={prepare} />
          <TheirThoughts id={summary.id} name={summary.name} tell={tell} />
          <Safety id={summary.id} tell={tell} done={load} />
        </section>
      )}
      {["pending", "confirmed"].includes(state?.state) && (
        <button
          className="quiet"
          disabled={waiting}
          onClick={() => {
            if (confirm(t("Karşılaştırmayı iptal etmek istiyor musun?")))
              act("revoke");
          }}
        >
          {t("Daveti iptal et")}
        </button>
      )}
    </div>
  );
}

export function Invites({
  tell,
  back,
  p,
  results,
  openView,
  prepare,
  openIncoming,
  initialMode,
}) {
  const [data, setData] = useState(null);
  const compose = !results;
  const [page, setPage] = useState(0);
  function changePage(next) {
    setData(null);
    setPage(next);
    window.scrollTo(0, 0);
  }
  const language = useLang();
  const serial = useRef(0);
  const refreshing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(() =>
    Object.hasOwn(modes, initialMode)
      ? initialMode
      : inviteReady(p, "friend")
        ? "friend"
        : inviteReady(p, "romantic")
          ? "romantic"
          : "friend",
  );
  const [error, setError] = useState("");
  async function load() {
    const call = ++serial.current;
    refreshing.current = true;
    try {
      const response = await api("links", { page });
      if (call !== serial.current) return;
      if (page && !response.list.length) return changePage(page - 1);
      setData(response);
      setError("");
    } catch (e) {
      if (call !== serial.current) return;
      if (e.status === 401 || e.status === 403) setData(null);
      setError(e.message);
    } finally {
      if (call === serial.current) refreshing.current = false;
    }
  }
  useEffect(() => {
    if (compose) return;
    load();
    const refresh = () => {
      if (!document.hidden) load();
    };
    window.addEventListener("ikiva-refresh", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(() => !refreshing.current && refresh(), 12000);
    return () => {
      serial.current++;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("ikiva-refresh", refresh);
    };
  }, [language, compose, page]);
  async function run(op, args) {
    setBusy(true);
    try {
      await api(op, args);
      if (op === "invite") return openView(true, mode, true);
      await load();
    } catch (e) {
      tell(e.message);
    } finally {
      setBusy(false);
    }
  }
  // Bağlantıdaki tür yalnız bilgi amaçlı gösterilir; asıl tür sunucuda saklanır ve listede görünür.
  // Davet bağlantısında dil öneki yok: alan kişi kendi seçtiği ya da tarayıcısının dilinde açar.
  // Biçim eski bağlantılarla aynı (/#davet=…).
  const url = (tv, m) => location.origin + "/#davet=" + tv + "&tur=" + m;
  const fill = inviteQuestions(p, mode).length;
  return (
    <div className="page stack">
      <div className="pagehead">
        <button className="icon" aria-label={t("Geri")} onClick={back}>
          <ArrowLeft />
        </button>
        <h2>
          {compose
            ? t("Birlikte karşılaştırın")
            : t("Davetlerim ve sonuçlarım")}
        </h2>
      </div>
      <div className="between">
        <button className="outline" onClick={() => openView(compose, mode)}>
          {compose ? t("Davetlerim ve sonuçlarım") : t("Yeni davet")}
        </button>
        {!compose && (
          <button className="quiet" onClick={load}>
            {t("Durumu yenile")}
          </button>
        )}
      </div>
      {compose && (
        <section className="panel stack">
          <strong>{t("Ne tür bir uyuma bakalım?")}</strong>
          <ModePicker value={mode} set={setMode} />
          {fill > 0 && (
            <>
              <p className="muted small">
                {t(
                  "Bu davet için {0} soru kaldı. Kaydedilmiş yanıtların korunur.",
                  [fill],
                )}
              </p>
              <button
                className="outline"
                disabled={busy}
                onClick={() => prepare(mode)}
              >
                {t("Eksik soruları yanıtla")}
              </button>
            </>
          )}
          <p id="invite-consent" className="small">
            {t(
              "Bağlantıyı oluşturarak ilk kabul eden kişiyle adını, düşünce kartlarını ve ortak raporu paylaşmayı onaylarsın. Tek tek yanıtlar gizli kalır. Yalnızca güvendiğin kişiye gönder. Bağlantı 7 gün geçerli. Dilediğinde iptal edebilirsin.",
            )}
          </p>
          <button
            className="primary"
            aria-describedby="invite-consent"
            disabled={busy || fill > 0}
            onClick={() => run("invite", { mode, consent: true })}
          >
            {t("Davet bağlantısı oluştur")}
          </button>
        </section>
      )}
      {!compose && data?.list.length === 0 && (
        <p role="status">{t("Henüz etkin davetin yok.")}</p>
      )}
      {error && <Retry error={error} load={load} />}
      {!compose && !data && !error && (
        <p className="muted" role="status">
          {t("Yükleniyor…")}
        </p>
      )}
      {!compose &&
        data?.list.map((l) => (
          <section className="panel stack" key={l.token}>
            <div className="between">
              <span className="tagmode">{t(modes[l.mode]?.label)}</span>
              <small className="muted">
                {t("Son gün {0}", [date(l.expires)])}
              </small>
            </div>
            {!l.mine ? (
              <button
                className="outline"
                onClick={() => openIncoming(l.token, l.mode)}
              >
                {t("Aldığın daveti aç")}
              </button>
            ) : !l.summary ? (
              <>
                <p role="status">
                  {t("Kabul edildiğinde rapor burada açılır.")}
                </p>
                {inviteQuestions(p, l.mode).length > 0 && (
                  <button
                    className="outline"
                    onClick={() => prepare(l.mode, null, "results")}
                  >
                    {t("Eksik soruları yanıtla")}
                  </button>
                )}
                <input
                  readOnly
                  aria-label={t("Davet bağlantısı")}
                  value={url(l.token, l.mode)}
                  onFocus={(e) => e.currentTarget.select()}
                />
                <button
                  className="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(url(l.token, l.mode));
                      tell(t("Bağlantı kopyalandı."));
                    } catch {
                      tell(
                        t(
                          "Bağlantı otomatik kopyalanamadı. Adresi seçip kopyalayabilirsin.",
                        ),
                      );
                    }
                  }}
                >
                  <Copy size={18} /> {t("Bağlantıyı kopyala")}
                </button>
              </>
            ) : (
              <>
                <h3>{l.summary.name}</h3>
                {l.summary.result ? (
                  <>
                    <h2>{t("Uyum raporunuz")}</h2>
                    <InviteReport
                      result={l.summary.result}
                      p={p}
                      prepare={prepare}
                    />
                    <TheirThoughts
                      id={l.summary.id}
                      name={l.summary.name}
                      tell={tell}
                    />
                  </>
                ) : (
                  <>
                    <p>{t("Bu bağlantı eski onay yöntemiyle oluşturuldu.")}</p>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() =>
                        run("confirm", { token: l.token, consent: true })
                      }
                    >
                      {t("Karşılaştırmayı onayla")}
                    </button>
                  </>
                )}
                <Safety id={l.summary.id} tell={tell} done={load} />
              </>
            )}
            <button
              className="quiet"
              disabled={busy}
              onClick={() => {
                if (confirm(t("Karşılaştırmayı iptal etmek istiyor musun?")))
                  run("revoke", { token: l.token });
              }}
            >
              {t("İptal et")}
            </button>
          </section>
        ))}
      {!compose && (page > 0 || data?.more) && (
        <div className="between">
          {page > 0 && (
            <button className="outline" onClick={() => changePage(page - 1)}>
              {t("Daha yeni davetler")}
            </button>
          )}
          {data?.more && (
            <button className="outline" onClick={() => changePage(page + 1)}>
              {t("Önceki davetler")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ModPhoto({ id, tell }) {
  const [src, setSrc] = useState(null);
  return src ? (
    <img className="revealed" src={src} alt={t("Şikâyet edilen fotoğraf")} />
  ) : (
    <button
      className="outline"
      onClick={() =>
        api("moderate", { photo: id })
          .then((r) =>
            r.photo ? setSrc(r.photo) : tell(t("Fotoğraf artık yok.")),
          )
          .catch((e) => tell(e.message))
      }
    >
      {t("Fotoğrafı gör")}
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
  const [error, setError] = useState("");
  async function run(args) {
    setBusy(true);
    setError("");
    try {
      setData(await api("moderate", args));
    } catch (e) {
      if (Object.keys(args).length) tell(e.message);
      else setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    run({});
  }, []);
  return (
    <div className="page stack">
      <div className="pagehead">
        <button className="icon" aria-label={t("Geri")} onClick={back}>
          <ArrowLeft />
        </button>
        <h2>{t("Moderasyon")}</h2>
      </div>
      {staff && (
        <>
          <button className="outline" onClick={back}>
            {t("Çıkış yap")}
          </button>
          <IssueMember {...{ act, api, busy, tell }} />
        </>
      )}
      {error && <Retry error={error} load={() => run({})} />}
      {!data && !error && <p role="status">{t("Yükleniyor…")}</p>}
      {data && (
        <p className="muted">
          {t("{0} profil · {1} keşifte", [
            data.usage.accounts,
            data.usage.visible || 0,
          ])}
        </p>
      )}
      {data?.requests?.length > 0 && <h3>{t("KVKK başvuruları")}</h3>}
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
            {t("{0} · {1} · son yanıt günü {2} · hesap {3}", [
              date(q.at),
              q.kind,
              date(q.at + 30 * 86400000),
              q.owner,
            ])}
          </small>
          <p>{q.body}</p>
          <textarea
            name="answer"
            aria-label={t("Yanıt (başvurana görünür)")}
            rows={3}
            required
            minLength={2}
            maxLength={2000}
            placeholder={t("Yanıt (başvurana görünür)")}
          />
          <button className="outline" disabled={busy}>
            {t("Yanıtla ve kapat")}
          </button>
        </form>
      ))}
      {data && !data.queue.length && <p>{t("Bekleyen şikâyet yok.")}</p>}
      {data?.queue.map((q) => (
        <section className="panel stack" key={q.id}>
          <small className="muted">{dateTime(q.at)}</small>
          <p>{q.reason}</p>
          {q.kind === "photo" && <ModPhoto id={q.id} tell={tell} />}
          {q.kind === "thought" && <ModThoughts id={q.id} tell={tell} />}
          {q.kind === "thought" && q.state === "open" && (
            <button
              className="danger"
              disabled={busy}
              onClick={() => run({ id: q.id, state: "removed" })}
            >
              {t("Kartları kaldır")}
            </button>
          )}
          {q.kind === "photo" && q.state === "open" && (
            <button
              className="danger"
              disabled={busy}
              onClick={() => run({ id: q.id, state: "removed" })}
            >
              {t("Fotoğrafı kaldır")}
            </button>
          )}
          {q.state === "open" ? (
            <div className="row">
              <button
                className="outline"
                disabled={busy}
                onClick={() => run({ id: q.id, state: "closed" })}
              >
                {t("Kapat")}
              </button>
              <button
                className="danger"
                disabled={busy}
                onClick={() => {
                  if (confirm(t("Bu profili askıya almak istiyor musun?")))
                    run({ id: q.id, state: "suspended" });
                }}
              >
                {t("Askıya al")}
              </button>
            </div>
          ) : (
            <button
              className="outline"
              disabled={busy}
              onClick={() => run({ id: q.id, state: "restored" })}
            >
              {t("Askıyı kaldır")}
            </button>
          )}
        </section>
      ))}
    </div>
  );
}
