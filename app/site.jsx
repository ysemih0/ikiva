import { useEffect, useRef, useState } from "react";
import {
  Layers,
  MessageCircle,
  User,
  ArrowLeft,
  Download,
  Compass,
} from "lucide-react";
import { derive } from "../core/password.mjs";
import { age } from "../core/model.mjs";
import { Landing, Brand } from "./home";
import { Test, core, coreOf, full, answered, resume } from "./assessment";
import { Atlas } from "./atlas";
import { Deck } from "./swipe";
import { ModeTabs, CircleSetup } from "./circles";
import { Chats, Invites, Moderation } from "./chat";
import { api, Avatar, live } from "./api";
import { PhotoPicker } from "./photo";
import { route, trialLink } from "../core/routes.mjs";
import { KeyCard, Setup, Reset } from "./access";
import { SpecialConsent } from "./special";
import { terms as currentTerms } from "../core/access.mjs";

import { cities } from "../core/cities.mjs";
const me_ = ["Kadın", "Erkek", "İkili dışı", "Söylemeyeyim"];
const them = ["Kadınlar", "Erkekler", "İkili dışı"];
const social = ["report", "swipe", "chats", "me"];

export default function Site() {
  const [ready, setReady] = useState(false);
  const [entry] = useState(() => route(location));
  const [policy, setPolicy] = useState(null);
  const [setup, setSetup] = useState("");
  const [key, setKey] = useState("");
  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState(
    entry.admin ? "admin" : entry.register ? "join" : "landing",
  );
  const [mode, setMode] = useState(entry.register ? "signup" : "guest");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [unread, setUnread] = useState(0);
  const [chat, setChat] = useState(null);
  const wide = useWide();
  const [at, setAt] = useState(0);
  const [run, setRun] = useState(core);
  const [photo, setPhoto] = useState(null);
  const [lens, setLensState] = useState(
    () => localStorage.getItem("ikiva-mode") || "romantic",
  );
  const [tuning, setTuning] = useState(false);
  const setLens = (m) => {
    localStorage.setItem("ikiva-mode", m);
    setLensState(m);
    setTuning(false);
  };
  const rev = useRef(0),
    draft = useRef(null),
    timer = useRef(),
    chain = useRef(Promise.resolve()),
    toastTimer = useRef(),
    hash = useRef(
      location.hash.match(/^#davet=([a-f0-9-]{36})(?:&tur=([a-z]{2,12}))?$/),
    ),
    invite = useRef(hash.current?.[1] || "");
  const p = user?.p;
  const signedIn = !!p;
  useEffect(() => {
    if (signedIn && !user.staff)
      api("myphoto")
        .then((r) => setPhoto(r.photo))
        .catch(() => {});
  }, [signedIn]);

  function tell(t) {
    clearTimeout(toastTimer.current);
    setToast(t);
    toastTimer.current = setTimeout(() => setToast(""), 3800);
  }
  function go(s) {
    if (draft.current) flush().catch(() => {});
    setScreen(s);
    window.scrollTo(0, 0);
  }
  function next(q) {
    if (invite.current) return "invite";
    if (q.visible) return "swipe";
    if (!q.city) return "about";
    if (!q.answers["2-0"]?.x) return "test";
    return "golive";
  }
  function loadPolicy() {
    return api("policy", { invitation: entry.invitation || undefined })
      .then(setPolicy)
      .catch(() => setPolicy({ open: false, unavailable: true }));
  }
  function enter(r) {
    rev.current = r.rev;
    // The moderator account has no profile; it only moderates.
    const staff = !!r.admin && !r.p.birth;
    setUser({
      p: r.p,
      username: r.username ?? null,
      admin: !!r.admin,
      staff,
      hidden: !!r.hidden,
    });
    if (r.recovery) setKey(r.recovery);
    if (entry.register || entry.admin) history.replaceState(null, "", "/");
    // Temel değerlendirmeyi bitirip keşfe çıkmamış kişi her açılışta yayın ekranına değil atlasına döner.
    const n = next(r.p);
    setScreen(
      staff
        ? "moderation"
        : n === "golive" && answered(r.p, coreOf(r.p)) === coreOf(r.p).length
          ? "report"
          : n,
    );
  }
  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    loadPolicy();
    api("me")
      .then((r) => r.p && enter(r))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  // Test answers are staged locally and sent in one save after an 8 s pause (about 5 requests per assessment instead of 40).
  function flush() {
    clearTimeout(timer.current);
    const run = chain.current.then(async () => {
      const d = draft.current;
      if (!d) return;
      draft.current = null;
      try {
        const r = await api("save", { p: d, rev: rev.current });
        rev.current = r.rev;
      } catch (e) {
        if (!draft.current) draft.current = d;
        throw e;
      }
    });
    chain.current = run.catch((e) => tell(e.message));
    return run;
  }
  function stage(q) {
    setUser((u) => ({ ...u, p: q }));
    draft.current = q;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flush().catch(() => {}), 8000);
  }
  async function save(q, share = false) {
    setBusy(true);
    try {
      await flush();
      const r = await api("save", { p: q, rev: rev.current, share });
      rev.current = r.rev;
      setUser((u) => ({ ...u, p: r.p }));
      return r.p;
    } catch (e) {
      tell(e.message);
    } finally {
      setBusy(false);
    }
  }
  // Romantik dışı modların keşif ayarı ayrı işlemdir; yeni mod açılırken paylaşım onayı ister.
  async function circle(c, share) {
    setBusy(true);
    try {
      await flush();
      const r = await api("circle", { circle: c, share, rev: rev.current });
      rev.current = r.rev;
      setUser((u) => ({ ...u, p: r.p }));
      return true;
    } catch (e) {
      tell(e.message);
    } finally {
      setBusy(false);
    }
  }
  // Açık rıza ayrı bir işlemdir; sunucu rızası olmayan profilde bu tercihleri saklamaz.
  async function special(on) {
    setBusy(true);
    try {
      await flush();
      const r = await api("special", { on, consent: on, rev: rev.current });
      rev.current = r.rev;
      setUser((u) => ({ ...u, p: r.p }));
      tell(
        on ? "Rızan kaydedildi." : "Rızan geri alındı, bu tercihler silindi.",
      );
      return r.p;
    } catch (e) {
      tell(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    const away = () =>
      document.hidden && draft.current && flush().catch(() => {});
    const leave = (e) => {
      if (draft.current) {
        flush().catch(() => {});
        e.preventDefault();
      }
    };
    document.addEventListener("visibilitychange", away);
    window.addEventListener("beforeunload", leave);
    return () => {
      document.removeEventListener("visibilitychange", away);
      window.removeEventListener("beforeunload", leave);
    };
  }, []);

  // The socket only says "something changed". Every read is checked again by the server.
  const online = !!p && !user.hidden && !user.staff;
  useEffect(() => {
    if (!online) return;
    let closed = false,
      ws,
      t,
      delay = 2000;
    const refresh = () => window.dispatchEvent(new Event("ikiva-refresh"));
    function connect() {
      if (closed || document.hidden) return;
      ws = new WebSocket(
        (location.protocol === "https:" ? "wss://" : "ws://") +
          location.host +
          "/live",
      );
      ws.onmessage = refresh;
      ws.onopen = () => {
        delay = 2000;
        live.open = true;
        refresh();
      };
      ws.onclose = () => {
        live.open = false;
        if (closed || document.hidden) return;
        clearTimeout(t);
        t = setTimeout(connect, delay);
        delay = Math.min(120000, delay * 2);
      };
    }
    function visible() {
      clearTimeout(t);
      if (document.hidden) ws?.close();
      else if (!ws || ws.readyState > 1) connect();
      else refresh();
    }
    connect();
    document.addEventListener("visibilitychange", visible);
    return () => {
      closed = true;
      live.open = false;
      clearTimeout(t);
      ws?.close();
      document.removeEventListener("visibilitychange", visible);
    };
  }, [online]);
  useEffect(() => {
    if (!online) return;
    const load = () =>
      !document.hidden &&
      api("matches")
        .then((x) => setUnread(x.list.reduce((a, b) => a + b.unread, 0)))
        .catch(() => {});
    load();
    window.addEventListener("ikiva-refresh", load);
    const t = setInterval(() => !live.open && load(), 120000);
    return () => {
      window.removeEventListener("ikiva-refresh", load);
      clearInterval(t);
    };
  }, [online]);

  async function join(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const base = {
        notice: policy?.notice,
        challenge: policy?.challenge,
        website: f.get("website"),
        adult: f.has("terms"),
        informed: f.has("informed"),
        terms: f.has("terms"),
        trial: f.has("trial"),
        invitation: policy?.invited ? entry.invitation : undefined,
        setup: setup || undefined,
        age: setup ? undefined : +f.get("age"),
      };
      if (mode === "guest")
        return enter(
          await api("guest", { ...base, name: f.get("name").trim() }),
        );
      const username = f.get("username").trim().toLowerCase();
      const { salt } = await api("salt", { username });
      const proof = await derive(f.get("password"), salt);
      enter(
        mode === "login"
          ? await api("login", { username, proof })
          : await api("signup", {
              ...base,
              username,
              proof,
              name: setup ? "Yönetici" : username,
            }),
      );
      setSetup("");
      sessionStorage.removeItem("ikivaSetup");
    } catch (x) {
      tell(x.message);
      if (/yenileyip/.test(x.message)) loadPolicy();
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="center muted full">ikiva</div>;
  const Toast = toast && (
    <div role="status" className="toast" onClick={() => setToast("")}>
      {toast}
    </div>
  );
  if (key)
    return (
      <div className="app">
        <div className="page stack">
          <KeyCard value={key} done={() => setKey("")} />
        </div>
        {Toast}
      </div>
    );
  if (!p)
    return (
      <>
        {screen === "admin" ? (
          <div className="app">
            <div className="page stack">
              <Brand />
              <Setup
                api={api}
                enable={(secret) => {
                  setSetup(secret);
                  setMode("signup");
                  setScreen("join");
                }}
                login={() => {
                  setMode("login");
                  setScreen("join");
                }}
              />
            </div>
          </div>
        ) : screen === "join" ? (
          <Join
            {...{ mode, setMode, join, busy, policy, setup, loadPolicy, tell }}
            back={() => {
              setSetup("");
              setScreen(entry.admin ? "admin" : "landing");
            }}
          />
        ) : (
          <Landing
            start={(m) => {
              setMode(m);
              setScreen("join");
            }}
          />
        )}
        {Toast}
      </>
    );

  if (user.staff)
    return (
      <div className="app">
        <main>
          <Moderation
            tell={tell}
            staff
            back={async () => {
              await api("logout").catch(() => {});
              location.replace("/");
            }}
          />
        </main>
        {Toast}
      </div>
    );
  if (p.terms?.version !== currentTerms)
    return (
      <div className="app">
        <Renew
          {...{ p, busy, tell }}
          accept={async () => {
            setBusy(true);
            try {
              const r = await api("terms", { terms: true });
              rev.current = r.rev;
              setUser((u) => ({ ...u, p: r.p }));
            } catch (e) {
              tell(e.message);
            } finally {
              setBusy(false);
            }
          }}
        />
        {Toast}
      </div>
    );
  // Atlastan açılan modül atlasa döner; temel değerlendirme eski akışı korur.
  const exitTest = () =>
    go(
      run !== core
        ? "report"
        : p.visible
          ? "me"
          : next(p) === "test"
            ? "me"
            : next(p),
    );
  let view;
  if (screen === "about")
    view = (
      <About
        {...{ p, save, busy }}
        grant={() => special(true)}
        done={(q) => go(next(q))}
      />
    );
  else if (screen === "test" || screen === "detail") {
    const keys = screen === "test" ? run : full;
    view = (
      <Test
        key={screen + at + keys[0] + keys.length}
        keys={keys}
        at={at || resume(p, keys)}
        p={p}
        stage={stage}
        busy={busy}
        grant={() => special(true)}
        onExit={() => {
          setAt(0);
          exitTest();
        }}
        onDone={() => {
          setAt(0);
          // After the core assessment the person sees their own results first.
          go(p.visible && keys === core ? "swipe" : "report");
        }}
      />
    );
  } else if (screen === "golive")
    view = (
      <GoLive
        {...{ p, busy, photo, setPhoto, tell }}
        more={() => {
          setRun(core);
          go("test");
        }}
        publish={async () => {
          const q = await save({ ...p, visible: true }, true);
          if (q?.visible) go("swipe");
        }}
        later={() => go("me")}
      />
    );
  else if (user.hidden && ["swipe", "chats", "invite"].includes(screen))
    view = (
      <div className="empty page">
        <h2>Hesabın incelemede.</h2>
        <p className="muted">
          Bir şikâyet nedeniyle sosyal özellikler geçici olarak kapalı.
          Verilerine profil sayfasından ulaşabilirsin.
        </p>
      </div>
    );
  else if (screen === "swipe") {
    const tabs = <ModeTabs value={lens} set={setLens} p={p} />;
    const deck = (
      <Deck
        key={lens}
        mode={lens}
        head={tabs}
        tune={lens === "romantic" ? null : () => setTuning(true)}
        photo={photo}
        p={p}
        tell={tell}
        go={(s) => {
          if (s === "detail") setAt(0);
          go(s);
        }}
        openChat={(q) => {
          setChat({ common: [], ...q });
          go("chats");
        }}
      />
    );
    const startModule = (k) => {
      setRun(k);
      setAt(0);
      go("test");
    };
    view =
      lens === "romantic" ? (
        p.visible ? (
          deck
        ) : (
          <div className="page stack">
            {tabs}
            <div className="empty">
              <h2>Romantik keşif kapalı.</h2>
              <p className="muted">Profilin şu an kimseye görünmüyor.</p>
              <button
                className="primary"
                onClick={() => go(next(p) === "swipe" ? "golive" : next(p))}
              >
                Keşfe çık
              </button>
            </div>
          </div>
        )
      ) : p.circle?.modes?.includes(lens) && !tuning ? (
        deck
      ) : (
        <div className="page stack">
          {tabs}
          <CircleSetup
            p={p}
            mode={lens}
            busy={busy}
            apply={circle}
            start={startModule}
            done={() => setTuning(false)}
          />
        </div>
      );
  } else if (screen === "chats")
    view = (
      <Chats {...{ tell, go, photo, setPhoto }} open={chat} setOpen={setChat} />
    );
  else if (screen === "report")
    view = (
      <Atlas
        p={p}
        onward={
          p.visible || answered(p, coreOf(p)) < coreOf(p).length
            ? null
            : () => go(next(p))
        }
        compare={user.hidden ? null : () => go("invite")}
        hidden={user.hidden}
        tell={tell}
        start={(k) => {
          setRun(k);
          setAt(0);
          go("test");
        }}
      />
    );
  else if (screen === "invite")
    view = (
      <Invites
        tell={tell}
        token={invite}
        hint={hash.current?.[2]}
        p={p}
        start={(k) => {
          setRun(k);
          setAt(0);
          go("test");
        }}
        back={() => go("report")}
      />
    );
  else if (screen === "moderation")
    view = <Moderation tell={tell} staff={false} back={() => go("me")} />;
  else
    view = (
      <Me
        {...{ user, setUser, save, busy, tell, flush, photo, setPhoto, setKey }}
        special={special}
        go={(s, i = 0) => {
          setAt(i);
          go(s);
        }}
        start={(k) => {
          setRun(k);
          setAt(0);
          go("test");
        }}
      />
    );

  // On wide screens the side rail stays visible while a thread is open.
  const nav = social.includes(screen) && !(screen === "chats" && chat && !wide);
  return (
    <div
      className={
        "app" +
        (nav ? " withnav" : "") +
        (screen === "swipe" || (screen === "chats" && chat) ? " fixed" : "")
      }
    >
      {nav && (
        <header className="top">
          <Brand />
          {!user.username && (
            <button className="pill" onClick={() => go("me")}>
              Misafir
            </button>
          )}
        </header>
      )}
      <main>{view}</main>
      {nav && (
        <nav className="tabbar">
          {[
            ["report", Compass, "Atlas"],
            ["swipe", Layers, "Keşfet"],
            ["chats", MessageCircle, "Mesajlar"],
            ["me", User, "Profil"],
          ].map(([s, Icon, label]) => (
            <button
              key={s}
              className={screen === s ? "on" : ""}
              onClick={() => {
                if (s === "chats") setChat(null);
                go(s);
              }}
            >
              <Icon size={22} />
              <span>{label}</span>
              {s === "chats" && unread > 0 && <i className="dot">{unread}</i>}
            </button>
          ))}
        </nav>
      )}
      {Toast}
    </div>
  );
}

const desktop = "(min-width: 960px)";
function useWide() {
  const [wide, setWide] = useState(() => matchMedia(desktop).matches);
  useEffect(() => {
    const m = matchMedia(desktop),
      on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

function Join({
  mode,
  setMode,
  join,
  busy,
  policy,
  setup,
  loadPolicy,
  tell,
  back,
}) {
  const [reset, setReset] = useState(false);
  const [paste, setPaste] = useState("");
  const guest = mode === "guest",
    login = mode === "login";
  useEffect(() => {
    loadPolicy();
  }, [mode]);
  const allowed =
    login || setup || policy?.open || (mode === "signup" && policy?.invited);
  return (
    <div className="app">
      <div className="page join stack">
        <div className="pagehead">
          <button className="icon" aria-label="Geri" onClick={back}>
            <ArrowLeft />
          </button>
          <Brand />
        </div>
        {reset ? (
          <Reset
            api={api}
            busy={busy}
            act={(fn) => fn().catch((e) => tell(e.message))}
            cancel={() => setReset(false)}
          />
        ) : (
          <>
            <h1 className="title">
              {setup
                ? "Yönetici hesabı."
                : guest
                  ? "Hemen başla."
                  : login
                    ? "Tekrar hoş geldin."
                    : policy?.invited
                      ? "Deneme üyeliği."
                      : "Hesap aç."}
            </h1>
            {!policy ? (
              <p className="muted">Bekle…</p>
            ) : !allowed ? (
              <div className="stack">
                <p className="muted">
                  {policy.unavailable
                    ? "Sunucuya ulaşılamadı. Biraz sonra tekrar dene."
                    : "Yeni kayıtlar şu an kapalı. Davet bağlantın varsa aşağıya yapıştır."}
                </p>
                {!policy.unavailable && (
                  <form
                    className="row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const path = trialLink(paste, location.origin);
                      if (path) location.assign(path);
                      else tell("Bu bağlantı geçerli bir davet değil.");
                    }}
                  >
                    <input
                      value={paste}
                      onChange={(e) => setPaste(e.target.value)}
                      placeholder="Davet bağlantısı"
                      aria-label="Davet bağlantısı"
                    />
                    <button className="outline">Aç</button>
                  </form>
                )}
              </div>
            ) : (
              <>
                <p className="muted">
                  {setup
                    ? "Bu hesap yalnız moderasyon ve üye daveti için."
                    : guest
                      ? "Kayıt yok. Profilin bu tarayıcının çerezinde durur. Çerezleri silersen profilin ve sohbetlerin de silinir."
                      : login
                        ? "Kullanıcı adın ve şifrenle gir."
                        : "Kullanıcı adı, şifre, yaş. Hesap açınca bir kurtarma anahtarı alırsın."}
                </p>
                <form key={mode} className="stack" onSubmit={join}>
                  <input
                    name="website"
                    hidden
                    tabIndex={-1}
                    autoComplete="off"
                  />
                  {guest ? (
                    <label>
                      Takma ad
                      <input
                        name="name"
                        required
                        minLength={2}
                        maxLength={32}
                        autoComplete="nickname"
                      />
                    </label>
                  ) : (
                    <>
                      <label>
                        Kullanıcı adı
                        <input
                          name="username"
                          required
                          autoComplete="username"
                          autoCapitalize="none"
                          minLength={4}
                          maxLength={26}
                          pattern="[A-Za-z0-9_]{4,26}"
                          title="4–26 karakter: harf, rakam, alt çizgi"
                        />
                      </label>
                      <label>
                        Şifre
                        <input
                          name="password"
                          type="password"
                          required
                          minLength={8}
                          maxLength={128}
                          autoComplete={
                            login ? "current-password" : "new-password"
                          }
                        />
                      </label>
                    </>
                  )}
                  {!login && (
                    <>
                      {!setup && (
                        <label>
                          Yaş
                          <input
                            name="age"
                            type="number"
                            inputMode="numeric"
                            required
                            min={18}
                            max={99}
                          />
                        </label>
                      )}
                      <label className="check">
                        <input name="terms" type="checkbox" required />
                        <span>
                          18 yaşımı doldurdum,{" "}
                          <a href="/kosullar" target="_blank" className="link">
                            Kullanım Koşullarını
                          </a>{" "}
                          kabul ediyorum.
                        </span>
                      </label>
                      <label className="check">
                        <input name="informed" type="checkbox" required />
                        <span>
                          <a href="/gizlilik" target="_blank" className="link">
                            Aydınlatma metnini
                          </a>{" "}
                          okudum ve anladım.
                        </span>
                      </label>
                      {policy.invited && !guest && (
                        <label className="check">
                          <input name="trial" type="checkbox" required />
                          <span className="small">
                            Kapalı teste kurgusal bilgilerle katılıyorum.
                          </span>
                        </label>
                      )}
                    </>
                  )}
                  <button className="primary wide" disabled={busy}>
                    {busy
                      ? "Bekle…"
                      : guest
                        ? "Başla"
                        : login
                          ? "Giriş yap"
                          : "Hesabı aç"}
                  </button>
                </form>
              </>
            )}
            {!setup && (
              <div className="switch">
                {!guest && policy?.open && (
                  <button className="link" onClick={() => setMode("guest")}>
                    Kayıtsız devam et
                  </button>
                )}
                {mode !== "signup" && (
                  <button className="link" onClick={() => setMode("signup")}>
                    Hesap aç
                  </button>
                )}
                {!login && (
                  <button className="link" onClick={() => setMode("login")}>
                    Giriş yap
                  </button>
                )}
                {login && (
                  <button className="link" onClick={() => setReset(true)}>
                    Şifremi unuttum
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Chips({ options, value, multi, set }) {
  return (
    <div className="chips wide">
      {options.map((t, i) => {
        const on = multi ? value.includes(i) : value === i;
        return (
          <button
            type="button"
            key={t}
            className={"chip" + (on ? " on" : "")}
            onClick={() =>
              set(
                multi ? (on ? value.filter((x) => x !== i) : [...value, i]) : i,
              )
            }
          >
            {t}
          </button>
        );
      })}
    </div>
  );
}

function About({ p, save, busy, done, grant }) {
  const mine = age(p.birth);
  const [v, setV] = useState({
    ...p,
    min: p.min === 18 && p.max === 99 ? Math.max(18, mine - 8) : p.min,
    max: p.min === 18 && p.max === 99 ? Math.min(99, mine + 8) : p.max,
  });
  const put = (k, x) => setV((o) => ({ ...o, [k]: x }));
  return (
    <div className="app">
      <form
        className="page stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const q = await save(v);
          if (q) done(q);
        }}
      >
        <span className="kicker">1 / 2</span>
        <h1 className="title">Seni tanıyalım.</h1>
        <label>
          Takma ad
          <input
            value={v.name}
            required
            minLength={2}
            maxLength={32}
            onChange={(e) => put("name", e.target.value)}
          />
        </label>
        <label>
          Şehir
          <input
            list="cities"
            value={v.city}
            required
            minLength={2}
            maxLength={50}
            onChange={(e) => put("city", e.target.value)}
          />
          <datalist id="cities">
            {cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <small className="muted">
            Önce aynı şehirden, sonra yakından uzağa diğer şehirlerden kişiler
            gösterilir.
          </small>
        </label>
        <div className="field">
          <span>Ben</span>
          <Chips options={me_} value={v.gender} set={(x) => put("gender", x)} />
        </div>
        {p.special ? (
          <div className="field">
            <span>Görmek istediklerim · seçmezsen herkes</span>
            <Chips
              options={them}
              value={v.seek}
              multi
              set={(x) => put("seek", x)}
            />
          </div>
        ) : (
          <details className="field">
            <summary className="muted small">
              Görmek istediğin cinsiyeti seçmek ister misin? İsteğe bağlı.
            </summary>
            <SpecialConsent grant={grant} busy={busy} />
          </details>
        )}
        <div className="field">
          <span>Yaş aralığı</span>
          <div className="row">
            <input
              type="number"
              inputMode="numeric"
              min={18}
              max={99}
              value={v.min}
              onChange={(e) => put("min", +e.target.value)}
              aria-label="En düşük yaş"
            />
            <span className="muted">–</span>
            <input
              type="number"
              inputMode="numeric"
              min={18}
              max={99}
              value={v.max}
              onChange={(e) => put("max", +e.target.value)}
              aria-label="En yüksek yaş"
            />
          </div>
        </div>
        <button className="primary wide" disabled={busy}>
          Devam
        </button>
      </form>
    </div>
  );
}

function GoLive({ p, busy, publish, later, more, photo, setPhoto, tell }) {
  const mine = coreOf(p);
  const n = answered(p, mine);
  return (
    <div className="app">
      <div className="page stack golive">
        <span className="kicker">2 / 2</span>
        <h1 className="title">
          Hazırsın,
          <br />
          <span className="hot">{p.name}.</span>
        </h1>
        <p>Keşfe çıktığında kartında şunlar görünür:</p>
        <ul className="plain">
          <li>Takma adın, yaşın, şehrin</li>
          <li>Yazdıysan kısa tanıtımın ve ilgi alanların</li>
          <li>
            Karşındakine göre uyum analiziniz: neden önerildiğiniz ve hangi
            konularda farklı olduğunuz
          </li>
        </ul>
        <p className="muted">
          Tek tek cevapların kimseye gösterilmez. Keşfi profilinden istediğin an
          kapatabilirsin.
        </p>
        <section className="panel stack">
          <strong>Reveal fotoğrafın</strong>
          <p className="muted small">
            Kartında fotoğraf yok. Biriyle eşleştikten 10 dakika sonra
            fotoğraflarınız ikinize de aynı anda açılır. Sadece ikiniz de
            eklediyseniz açılır, başka kimse görmez.
          </p>
          <PhotoPicker photo={photo} setPhoto={setPhoto} tell={tell} />
          {!photo && (
            <p className="note">
              Fotoğrafsız da keşfedebilirsin, ama eşleşmelerinde fotoğraf
              açılmaz.
            </p>
          )}
        </section>
        {n < mine.length && (
          <button className="link" onClick={more}>
            Temel değerlendirmede {mine.length - n} soru boş kaldı. Doldurursan
            analizler netleşir.
          </button>
        )}
        <button className="primary wide" disabled={busy} onClick={publish}>
          Keşfe çık
        </button>
        <button className="quiet" onClick={later}>
          Şimdilik sadece profilim
        </button>
      </div>
    </div>
  );
}

function Me({
  user,
  setUser,
  save,
  busy,
  tell,
  go,
  flush,
  photo,
  setPhoto,
  setKey,
  start,
  special,
}) {
  const p = user.p;
  const [v, setV] = useState(p);
  const [claim, setClaim] = useState(false);
  useEffect(() => setV(p), [p]);
  const put = (k, x) => setV((o) => ({ ...o, [k]: x }));
  return (
    <div className="page stack">
      <section className="hero-me">
        <Avatar q={p} big />
        <div>
          <h1 className="title">{p.name}</h1>
          <p className="muted">
            {age(p.birth)} · {p.city || "Şehir yok"}
            {user.username ? " · @" + user.username : ""}
          </p>
        </div>
      </section>

      {!user.username && (
        <section className="panel warn stack">
          <strong>Misafir profilisin.</strong>
          <p className="small">
            Her şey bu tarayıcının çerezinde. Çerezleri silersen ya da 30 gün
            girmezsen profilin, testin ve sohbetlerin silinir. Kullanıcı adı ve
            şifre eklersen kalıcı olur.
          </p>
          {!claim ? (
            <button className="primary" onClick={() => setClaim(true)}>
              Kalıcı yap
            </button>
          ) : (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                try {
                  const username = f.get("username").trim().toLowerCase();
                  const { salt } = await api("salt", { username });
                  const proof = await derive(f.get("password"), salt);
                  const r = await api("claim", { username, proof });
                  setUser((u) => ({ ...u, username: r.username }));
                  setKey(r.recovery);
                  tell("Hesabın hazır. Artık her cihazdan girebilirsin.");
                } catch (x) {
                  tell(x.message);
                }
              }}
            >
              <input
                name="username"
                required
                placeholder="Kullanıcı adı"
                autoCapitalize="none"
                autoComplete="username"
                minLength={4}
                maxLength={26}
                pattern="[A-Za-z0-9_]{4,26}"
              />
              <input
                name="password"
                type="password"
                required
                placeholder="Şifre (en az 8)"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
              />
              <p className="small muted">
                Kullanıcı adın ve şifrenden türetilen doğrulama kaydı yalnız
                giriş için saklanır. Şifrenin kendisi sunucuya gelmez.
              </p>
              <button className="primary">Kaydet</button>
            </form>
          )}
        </section>
      )}

      <section className="panel stack">
        <strong>Reveal fotoğrafım</strong>
        <p className="muted small">
          Eşleştiğin kişiye eşleşmeden 10 dakika sonra, o da fotoğraf eklediyse
          açılır.
        </p>
        <PhotoPicker photo={photo} setPhoto={setPhoto} tell={tell} />
      </section>

      <section className="panel stack">
        <div className="between">
          <strong>Keşifte görün</strong>
          <button
            role="switch"
            aria-checked={p.visible}
            className={"toggle" + (p.visible ? " on" : "")}
            disabled={busy}
            onClick={() =>
              p.visible ? save({ ...p, visible: false }) : go("golive")
            }
          >
            <i />
          </button>
        </div>
        <p className="muted small">
          Kapatınca yeni kişilere görünmezsin. Mevcut sohbetlerin kalır.
        </p>
      </section>

      <section className="panel stack">
        <strong>Değerlendirmelerim</strong>
        <button className="item" onClick={() => go("report")}>
          <span className="grow">
            Atlasım · kişilik, değerler, düşünme, ilgi ve daha fazlası
          </span>
        </button>
      </section>

      <form
        className="panel stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save(v, true)) tell("Kaydedildi.");
        }}
      >
        <strong>Profil</strong>
        <label>
          Takma ad
          <input
            value={v.name}
            minLength={2}
            maxLength={32}
            required
            onChange={(e) => put("name", e.target.value)}
          />
        </label>
        <label>
          Şehir
          <input
            list="cities"
            value={v.city}
            maxLength={50}
            onChange={(e) => put("city", e.target.value)}
          />
          <datalist id="cities">
            {cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <small className="muted">
            Önce aynı şehirden, sonra yakından uzağa diğer şehirlerden kişiler
            gösterilir.
          </small>
        </label>
        <label>
          Hakkımda
          <textarea
            rows={3}
            maxLength={400}
            value={v.bio}
            placeholder="Kısa, sana benzeyen bir şey."
            onChange={(e) => put("bio", e.target.value)}
          />
        </label>
        <label>
          İlgi alanları · virgülle ayır
          <input
            value={v.tags}
            maxLength={140}
            placeholder="kitap, koşu, caz"
            onChange={(e) => put("tags", e.target.value)}
          />
        </label>
        <div className="field">
          <span>Ben</span>
          <Chips options={me_} value={v.gender} set={(x) => put("gender", x)} />
        </div>
        {p.special && (
          <div className="field">
            <span>Görmek istediklerim · seçmezsen herkes</span>
            <Chips
              options={them}
              value={v.seek}
              multi
              set={(x) => put("seek", x)}
            />
          </div>
        )}
        <div className="field">
          <span>Yaş aralığı</span>
          <div className="row">
            <input
              type="number"
              min={18}
              max={99}
              value={v.min}
              onChange={(e) => put("min", +e.target.value)}
              aria-label="En düşük yaş"
            />
            <span className="muted">–</span>
            <input
              type="number"
              min={18}
              max={99}
              value={v.max}
              onChange={(e) => put("max", +e.target.value)}
              aria-label="En yüksek yaş"
            />
          </div>
        </div>
        <div className="field">
          <span>Kart rengi</span>
          <Chips
            options={["Turuncu", "Kırmızı", "Kum", "Beyaz"]}
            value={v.tone}
            set={(x) => put("tone", x)}
          />
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={v.research}
            onChange={(e) => put("research", e.target.checked)}
          />
          <span className="small">
            Araştırmaya katıl: ikimiz de izin verirsek öneri sırası, puan ve
            isteğe bağlı değerlendirmelerim modeli geliştirmek için saklansın.
            Kapatınca silinir.
          </span>
        </label>
        <button className="primary" disabled={busy}>
          Kaydet
        </button>
      </form>

      {p.special ? (
        <section className="panel stack">
          <strong>Hassas tercihler</strong>
          <p className="muted small">
            Görmek istediğin cinsiyet ve ilişki modeli cevabın için{" "}
            {new Date(p.special.at).toLocaleDateString("tr-TR")} tarihinde açık
            rıza verdin. Geri alırsan bu iki tercih hemen silinir, gerisi aynen
            kalır.
          </p>
          <button
            className="outline"
            disabled={busy}
            onClick={() =>
              confirm(
                "Görmek istediğin cinsiyet ve ilişki modeli cevabın silinecek. Devam edilsin mi?",
              ) && special(false)
            }
          >
            Rızamı geri al
          </button>
        </section>
      ) : (
        <details className="panel">
          <summary>Hassas tercihler · isteğe bağlı</summary>
          {p.specialCleared && (
            <p className="small muted">
              Bu tercihler ayrı açık rızan olmadığı için silindi. İstersen
              rızanla yeniden ekleyebilirsin.
            </p>
          )}
          <SpecialConsent grant={() => special(true)} busy={busy} />
        </details>
      )}

      <Requests tell={tell} />

      <section className="panel stack">
        <button className="item" onClick={() => go("invite")}>
          <span className="grow">
            Biriyle karşılaştır · romantik, arkadaşlık, entelektüel, proje
          </span>
        </button>
        {user.admin && (
          <button className="item" onClick={() => go("moderation")}>
            <span className="grow">Moderasyon</span>
          </button>
        )}
        <a className="item" href="/bilim">
          <span className="grow">Puan nasıl hesaplanıyor?</span>
        </a>
        <a className="item" href="/gizlilik">
          <span className="grow">Gizlilik</span>
        </a>
        <a className="item" href="/kosullar">
          <span className="grow">Kullanım Koşulları</span>
        </a>
      </section>

      {user.username && (
        <details className="panel">
          <summary>Kurtarma anahtarını yenile</summary>
          <Reset
            api={api}
            busy={busy}
            act={(fn) => fn().catch((e) => tell(e.message))}
            rotate
          />
        </details>
      )}

      <section className="stack">
        <button
          className="outline"
          onClick={async () => {
            try {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(
                new Blob([JSON.stringify(await api("export"), null, 2)], {
                  type: "application/json",
                }),
              );
              a.download = "ikiva.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 5000);
            } catch (x) {
              tell(x.message);
            }
          }}
        >
          <Download size={18} /> Verilerimi indir
        </button>
        {user.username && (
          <button
            className="outline"
            onClick={async () => {
              await flush().catch(() => {});
              await api("logout").catch(() => {});
              location.replace("/");
            }}
          >
            Çıkış yap
          </button>
        )}
        <button
          className="quiet danger"
          onClick={async () => {
            if (
              prompt(
                "Profilin, testin ve sohbetlerin silinecek. Onay için SİL yaz.",
              ) !== "SİL"
            )
              return;
            try {
              await api("delete", { confirm: "SİL" });
              location.replace("/");
            } catch (x) {
              tell(x.message);
            }
          }}
        >
          Profilimi sil
        </button>
      </section>
    </div>
  );
}

const kinds = [
  ["bilgi", "Verilerim hakkında bilgi"],
  ["duzeltme", "Düzeltme"],
  ["silme", "Silme"],
  ["itiraz", "Otomatik eşleştirme sonucuna itiraz"],
  ["diger", "Diğer"],
];
// KVKK m.11 ve m.13: ayrı panel yerine uygulama içinden yazılı başvuru. Yanıt 30 gün içinde burada görünür.
function Requests({ tell }) {
  const [list, setList] = useState(null);
  const [sending, setSending] = useState(false);
  const load = () =>
    api("requests")
      .then((r) => setList(r.requests))
      .catch((e) => tell(e.message));
  return (
    <details
      className="panel"
      onToggle={(e) => e.currentTarget.open && !list && load()}
    >
      <summary>KVKK başvurusu</summary>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          setSending(true);
          try {
            const r = await api("request", {
              kind: f.get("kind"),
              body: f.get("body").trim(),
            });
            setList(r.requests);
            form.reset();
            tell("Başvurun alındı. En geç 30 gün içinde yanıtlarız.");
          } catch (x) {
            tell(x.message);
          } finally {
            setSending(false);
          }
        }}
      >
        <p className="small muted">
          Kişisel verilerinle ilgili haklarını buradan kullanabilirsin. En geç
          30 gün içinde ücretsiz yanıtlarız, yanıt burada görünür. Hesabını
          silmeyi düşünüyorsan yanıt için bir e-posta adresini metne ekle.
          Verilerini indirmek ve profilini silmek için aşağıdaki düğmeler
          beklemeden çalışır.
        </p>
        <select name="kind" required defaultValue="">
          <option value="" disabled>
            Başvuru türü
          </option>
          {kinds.map(([k, t]) => (
            <option key={k} value={k}>
              {t}
            </option>
          ))}
        </select>
        <textarea
          name="body"
          rows={3}
          required
          minLength={10}
          maxLength={1000}
          placeholder="Talebini yaz."
        />
        <button className="outline" disabled={sending}>
          Gönder
        </button>
      </form>
      {list?.map((r) => (
        <div key={r.id} className="stack small">
          <span className="muted">
            {new Date(r.at).toLocaleDateString("tr-TR")} ·{" "}
            {kinds.find(([k]) => k === r.kind)?.[1]} ·{" "}
            {r.state === "open" ? "yanıt bekliyor" : "yanıtlandı"}
          </span>
          <span>{r.body}</span>
          {r.answer && <strong>{r.answer}</strong>}
        </div>
      ))}
    </details>
  );
}

// Kullanım Koşulları değişince bir kez gösterilir. Hak kullanımı bu ekranda da açıktır.
function Renew({ p, busy, accept, tell }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="page stack">
      <Brand />
      <h1 className="title">Koşullarımızı güncelledik.</h1>
      <p>
        Devam etmek için{" "}
        <a href="/kosullar" target="_blank" className="link">
          Kullanım Koşullarını
        </a>{" "}
        kabul etmen gerekiyor. Verilerini nasıl işlediğimizi{" "}
        <a href="/gizlilik" target="_blank" className="link">
          aydınlatma metninde
        </a>{" "}
        anlattık.
      </p>
      {p.specialCleared && (
        <p className="note">
          Görmek istediğin cinsiyet ve ilişki modeli cevabın, bunlar için ayrı
          açık rızan olmadığı için silindi. İstersen profilinden rızanla yeniden
          ekleyebilirsin.
        </p>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={ok}
          onChange={(e) => setOk(e.target.checked)}
        />
        <span>Kullanım Koşullarını kabul ediyorum.</span>
      </label>
      <button className="primary wide" disabled={!ok || busy} onClick={accept}>
        Devam et
      </button>
      <button
        className="quiet"
        onClick={async () => {
          try {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(
              new Blob([JSON.stringify(await api("export"), null, 2)], {
                type: "application/json",
              }),
            );
            a.download = "ikiva.json";
            a.click();
          } catch (x) {
            tell(x.message);
          }
        }}
      >
        Verilerimi indir
      </button>
      <button
        className="quiet danger"
        onClick={async () => {
          if (
            prompt(
              "Kabul etmek istemezsen profilini silebilirsin. Onay için SİL yaz.",
            ) !== "SİL"
          )
            return;
          try {
            await api("delete", { confirm: "SİL" });
            location.replace("/");
          } catch (x) {
            tell(x.message);
          }
        }}
      >
        Profilimi sil
      </button>
    </div>
  );
}
