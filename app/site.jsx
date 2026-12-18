import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Layers,
  MessageCircle,
  User,
  ArrowLeft,
  Download,
  Compass,
  ArrowRight,
  Link2,
  ShieldCheck,
  House,
} from "lucide-react";
import { derive } from "../core/password.mjs";
import { age } from "../core/model.mjs";
import { Landing, Brand } from "./home";
import {
  Test,
  core,
  coreOf,
  full,
  answered,
  resume,
  modules,
} from "./assessment";
import { Atlas } from "./atlas";
import { Deck } from "./swipe";
import { ModeTabs, CircleSetup } from "./circles";
import { Chats, IncomingInvite, Invites, Moderation } from "./chat";
import { api, Avatar, live } from "./api";
import { PhotoPicker } from "./photo";
import {
  inviteQuestions,
  preferenceQuestions,
  unanswered,
  validInviteQuestion,
} from "../core/invite-assessment.mjs";
import { route, trialLink } from "../core/routes.mjs";
import { KeyCard, Setup, Reset } from "./access";
import { MailAuth, UsernameField, PasswordField } from "./email-auth";
import { SpecialConsent } from "./special";
import { terms as currentTerms } from "../core/access.mjs";

import { t, N_, LangSwitch, href, home, date, rich, useLang } from "./i18n";
import { Place, placeText } from "./place";
const me_ = [N_("Kadın"), N_("Erkek"), N_("İkili dışı"), N_("Söylemeyeyim")];
const them = [N_("Kadınlar"), N_("Erkekler"), N_("İkili dışı")];
const social = ["report", "swipe", "chats", "me"];
const inviteFromHash = () =>
  location.hash.startsWith("#davet=")
    ? location.hash.match(
        /^#davet=([a-f0-9-]{36})(?:&tur=([a-z]{2,12}))?$/,
      ) || [location.hash, "invalid"]
    : null;
function inviteView(v) {
  if (
    v?.screen === "test" &&
    v.unit === "incoming" &&
    Array.isArray(v.items) &&
    v.items.some((k) => validInviteQuestion(v.mode, k))
  )
    return v;
  return { screen: "incoming" };
}

export default function Site() {
  useLang();
  const [ready, setReady] = useState(false);
  const [sessionError, setSessionError] = useState(false);
  const lastView = useRef(null);
  const [entry] = useState(() => route(location));
  const [policy, setPolicy] = useState(null);
  const [setup, setSetup] = useState("");
  const [key, setKey] = useState("");
  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState(
    entry.admin ? "admin" : entry.register ? "join" : "landing",
  );
  const [inviteOptions, setInviteOptions] = useState({});
  const [mode, setMode] = useState(entry.register ? "signup" : "guest");
  const [cardStage, setCardStage] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [unread, setUnread] = useState(0);
  const [chat, setChat] = useState(null);
  const [profileEdits, setProfileEdits] = useState({});
  const wide = useWide();
  const [at, setAt] = useState(null);
  const [showClaim, setShowClaim] = useState(false);
  const [aboutEdits, setAboutEdits] = useState({});
  const [run, setRun] = useState(core);
  const [photo, setPhoto] = useState(null);
  const [lens, setLensState] = useState(() => {
    try {
      return localStorage.getItem("ikiva-mode") || "romantic";
    } catch {
      return "romantic";
    }
  });
  const [tuning, setTuning] = useState(false);
  const [urlInvite, setUrlInvite] = useState(inviteFromHash);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, mode, lens, tuning, key]);
  const setLens = (m) => {
    try {
      localStorage.setItem("ikiva-mode", m);
    } catch {}
    setLensState(m);
    setTuning(false);
  };
  const rev = useRef(0),
    draft = useRef(null),
    timer = useRef(),
    chain = useRef(Promise.resolve()),
    toastTimer = useRef(),
    invite = useRef(urlInvite?.[1] || "");
  const p = user?.p;
  const signedIn = !!p;
  useEffect(() => {
    if (signedIn && !user.staff)
      api("myphoto")
        .then((r) => setPhoto(r.photo))
        .catch(() => {});
  }, [signedIn]);

  // A plain / or /en always shows the public home. History holds screen/module/position only.
  function rememberView(v) {
    // Incoming tokens stay in the URL fragment; the generic Resume never redirects to an old invite.
    if (v.screen === "incoming" || v.unit === "incoming") return;
    lastView.current = v;
    try {
      sessionStorage.setItem("ikivaReturnView", JSON.stringify(v));
    } catch {}
  }
  function storedView() {
    try {
      return JSON.parse(sessionStorage.getItem("ikivaReturnView"));
    } catch {
      return null;
    }
  }
  const allowedView = (v, admin = user?.admin) =>
    v &&
    ([...social, "test", "detail", "invite", "about", "golive"].includes(
      v.screen,
    ) ||
      (admin && v.screen === "moderation"));
  function writeView(v, replace = false, address = home() + "#app") {
    const same =
      location.pathname + location.search + location.hash === address &&
      JSON.stringify(history.state?.ikivaView) === JSON.stringify(v);
    history[replace || same ? "replaceState" : "pushState"](
      { ikivaView: v },
      "",
      address,
    );
  }
  function applyView(v) {
    if (v.screen === "invite") setInviteOptions(v);
    if (v.screen === "test" || v.screen === "detail") {
      let keys =
        v.screen === "detail"
          ? full
          : ["incoming", "outgoing"].includes(v.unit)
            ? (Array.isArray(v.items) ? v.items : []).filter((k) =>
                validInviteQuestion(v.mode, k),
              )
            : modules.find((m) => m.id === v.unit)?.keys || core;
      if (
        v.screen === "test" &&
        !["incoming", "outgoing"].includes(v.unit) &&
        Array.isArray(v.items)
      ) {
        const selected = keys.filter((k) => v.items.includes(k));
        if (selected.length) keys = selected;
      }
      if (!keys.length)
        return applyView({
          screen: v.unit === "incoming" ? "incoming" : "invite",
        });
      setRun(keys);
      setAt(
        Number.isInteger(v.at) && v.at >= 0 && v.at < keys.length ? v.at : null,
      );
    }
    setShowClaim(v.screen === "me" && v.claim === true);
    setScreen(v.screen);
    rememberView(v);
  }
  function position(i) {
    const v = history.state?.ikivaView;
    if (!v || !["test", "detail"].includes(v.screen)) return;
    const updated = { ...v, at: i };
    history.replaceState({ ikivaView: updated }, "");
    rememberView(updated);
  }
  function openJoin(m) {
    const addr =
      invite.current && inviteFromHash()
        ? location.pathname + location.hash
        : entry.register && location.pathname === "/kayit"
          ? location.pathname + location.hash
          : home() + "#start";
    writeView({ screen: "join", mode: m }, false, addr);
    setMode(m);
    setScreen("join");
  }
  async function publicHome(e) {
    if (e && (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button > 0))
      return;
    e?.preventDefault();
    try {
      await flush();
    } catch {
      return;
    }
    setSetup("");
    writeView({ screen: "landing" }, false, home());
    setScreen("landing");
  }
  const syncHistory = useRef(null);
  syncHistory.current = () => {
    if (!ready) return;
    const v = history.state?.ikivaView;
    const token = inviteFromHash();
    setUrlInvite(token);
    invite.current = token?.[1] || "";
    if (draft.current) flush().catch(() => {});
    setChat(null);
    if (token) {
      if (p) applyView(inviteView(v));
      else {
        setMode(v?.mode || "guest");
        setScreen("join");
      }
    } else if (p && location.hash === "#app") {
      const target = allowedView(v) ? v : lastView.current;
      applyView(allowedView(target) ? target : { screen: "report" });
    } else if (!p && (location.hash === "#start" || route(location).register)) {
      setMode(v?.mode || "signup");
      setScreen("join");
    } else if (!p && route(location).admin) setScreen("admin");
    else setScreen("landing");
  };
  useEffect(() => {
    const listen = () => syncHistory.current?.();
    window.addEventListener("popstate", listen);
    window.addEventListener("hashchange", listen);
    return () => {
      window.removeEventListener("popstate", listen);
      window.removeEventListener("hashchange", listen);
    };
  }, []);
  function tell(tv) {
    clearTimeout(toastTimer.current);
    setToast(tv);
    toastTimer.current = setTimeout(() => setToast(""), 3800);
  }
  function go(s, options = {}) {
    if (draft.current) flush().catch(() => {});
    const v = { screen: s, ...options };
    // Freeze the remaining items at entry. Back, refresh and language changes
    // keep the current position without shrinking the list after each answer.
    if (s === "test" && v.at == null && !v.items && p) {
      const keys = modules.find((m) => m.id === v.unit)?.keys || coreOf(p);
      const left = unanswered(p, keys);
      if (!left.length)
        v.at = 0; // Explicit review starts at the first question.
      else if (left.length < keys.length) v.items = left;
    }
    const address =
      (s === "incoming" || v.unit === "incoming") && invite.current
        ? home() +
          "#davet=" +
          invite.current +
          (urlInvite?.[2] ? "&tur=" + urlInvite[2] : "")
        : home() + "#app";
    writeView(v, false, address);
    applyView(v);
  }
  function next(q) {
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
  function rememberCardStage(stage) {
    setCardStage(stage);
    try {
      if (stage) sessionStorage.setItem("ikivaCardStage", stage);
      else sessionStorage.removeItem("ikivaCardStage");
    } catch {}
  }
  function enter(r, intent, restore = false) {
    rev.current = r.rev;
    // The moderator account has no profile; it only moderates.
    const staff = !!r.admin && !r.p.birth;
    setUser({
      p: r.p,
      username: r.username ?? null,
      admin: !!r.admin,
      staff,
      hidden: !!r.hidden,
      emailVerified: r.emailVerified === true,
    });
    if (r.recovery) setKey(r.recovery);

    // Temel değerlendirmeyi bitirip keşfe çıkmamış kişi her açılışta yayın ekranına değil atlasına döner.
    const isPrivateGuest = !r.username && !staff && !r.p.visible;
    let savedCardStage;
    try {
      savedCardStage = sessionStorage.getItem("ikivaCardStage");
    } catch {}
    const flow = !isPrivateGuest
      ? ""
      : intent === "card"
        ? "assessment"
        : intent === "guest"
          ? ""
          : savedCardStage === "assessment" || savedCardStage === "report"
            ? savedCardStage
            : "";
    rememberCardStage(flow);
    const guestScreen =
      isPrivateGuest && !invite.current
        ? flow === "assessment" || intent === "guest"
          ? "test"
          : flow === "report" || !r.p.city
            ? "report"
            : null
        : null;
    const suggested = {
      screen: staff
        ? "moderation"
        : invite.current
          ? "incoming"
          : guestScreen ||
            (r.p.visible
              ? "swipe"
              : restore || answered(r.p, coreOf(r.p)) > 0
                ? "report"
                : "test"),
    };
    const state = history.state?.ikivaView;
    const stored = restore ? storedView() : null;
    const backup = allowedView(stored, !!r.admin) ? stored : suggested;
    if (
      restore &&
      !staff &&
      !invite.current &&
      !entry.register &&
      !entry.admin &&
      location.hash !== "#app"
    ) {
      rememberView(backup);
      setScreen("landing");
      return;
    }
    const target =
      restore && !staff && invite.current
        ? inviteView(state)
        : restore && !staff && location.hash === "#app"
          ? allowedView(state, !!r.admin)
            ? state
            : backup
          : suggested;
    writeView(
      target,
      true,
      invite.current && inviteFromHash()
        ? location.pathname + location.hash
        : home() + "#app",
    );
    applyView(target);
  }
  async function loadSession() {
    setSessionError(false);
    setReady(false);
    try {
      const r = await api("me").catch((error) => {
        if (error.status === 401) return { p: null };
        throw error;
      });
      if (r.p) return enter(r, undefined, true);
      try {
        sessionStorage.removeItem("ikivaReturnView");
        sessionStorage.removeItem("ikivaCardStage");
      } catch {}
      if (
        invite.current ||
        location.hash === "#start" ||
        (entry.register && history.state?.ikivaView?.screen === "join")
      ) {
        setMode(history.state?.ikivaView?.mode || "guest");
        setScreen("join");
      } else {
        setScreen(entry.admin ? "admin" : entry.register ? "join" : "landing");
        if (location.hash === "#app") history.replaceState(null, "", home());
      }
    } catch {
      setSessionError(true);
    } finally {
      setReady(true);
    }
  }
  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    loadPolicy();
    loadSession();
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
      if (!on) {
        setProfileEdits(({ seek, ...rest }) => rest);
      }
      tell(
        on
          ? t("Rızan kaydedildi.")
          : t("Rızan geri alındı, bu tercihler silindi."),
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
      tv,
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
        clearTimeout(tv);
        tv = setTimeout(connect, delay);
        delay = Math.min(120000, delay * 2);
      };
    }
    function visible() {
      clearTimeout(tv);
      if (document.hidden) ws?.close();
      else if (!ws || ws.readyState > 1) connect();
      else refresh();
    }
    connect();
    document.addEventListener("visibilitychange", visible);
    return () => {
      closed = true;
      live.open = false;
      clearTimeout(tv);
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
    const tv = setInterval(() => !live.open && load(), 120000);
    return () => {
      window.removeEventListener("ikiva-refresh", load);
      clearInterval(tv);
    };
  }, [online]);

  function baseFields(f) {
    return {
      notice: policy?.notice,
      challenge: policy?.challenge,
      website: f.get("website") || "",
      adult: f.has("terms"),
      informed: f.has("informed"),
      terms: f.has("terms"),
      trial: f.has("trial"),
      invitation: policy?.invited ? entry.invitation : undefined,
      setup: setup || undefined,
      age: setup ? undefined : +f.get("age"),
    };
  }
  async function join(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const base = baseFields(f);
      if (mode === "guest" || mode === "card")
        return enter(
          await api("guest", { ...base, name: f.get("name").trim() }),
          mode,
        );
      const username = f.get("username").trim().toLowerCase();
      if (mode === "login" && policy?.emailLogin && username.includes("@"))
        return enter(
          await api("loginEmail", {
            email: username,
            password: f.get("password"),
          }),
        );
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
      if (/yenileyip/.test(x.raw)) loadPolicy();
    } finally {
      setBusy(false);
    }
  }

  if (!ready)
    return (
      <div className="center muted full" role="status">
        {t("Yükleniyor…")}
      </div>
    );
  if (sessionError)
    return (
      <main className="page stack empty">
        <p role="status">{t("Oturumun kontrol edilemedi.")}</p>
        <button className="outline" onClick={loadSession}>
          {t("Tekrar dene")}
        </button>
      </main>
    );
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
  if (!p || screen === "landing")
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
        ) : screen === "join" && urlInvite?.[1] === "invalid" ? (
          <div className="app">
            <main className="page stack">
              <h1>{t("Karşılaştırma davetin var")}</h1>
              <p>{t("Bu davet artık kullanılamıyor.")}</p>
              <button className="outline" onClick={publicHome}>
                {t("Ana sayfa")}
              </button>
            </main>
          </div>
        ) : screen === "join" ? (
          <Join
            {...{
              mode,
              setMode: openJoin,
              incoming: !!urlInvite,
              join,
              busy,
              policy,
              setup,
              loadPolicy,
              tell,
              enter,
              baseFields,
            }}
            back={() => {
              setSetup("");
              if (entry.admin) setScreen("admin");
              else publicHome();
            }}
          />
        ) : (
          <Landing
            active={!!p}
            guest={!!p && !user.username}
            start={(m) => {
              if (!p) return openJoin(m);
              if (m === "signup") return go("me", { claim: !user.username });
              if (m === "atlas") return go("report");
              if (m === "card") {
                if (answered(p, coreOf(p)) < coreOf(p).length) {
                  if (!user.username && !p.visible)
                    rememberCardStage("assessment");
                  return go("test");
                }
                return go("report");
              }
              const v = allowedView(lastView.current)
                ? lastView.current
                : { screen: "report" };
              go(v.screen, v);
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
              location.replace(home());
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
  function openIncoming(token, mode) {
    invite.current = token;
    setUrlInvite(["", token, mode]);
    const v = { screen: "incoming" };
    writeView(v, false, home() + "#davet=" + token + "&tur=" + mode);
    applyView(v);
  }
  function prepareForInvite(mode, incoming, task, intent) {
    const preferencesOnly = task === "preferences";
    const items = preferencesOnly
      ? preferenceQuestions(p)
      : inviteQuestions(p, mode, task === "common");
    if (items.length)
      go("test", {
        unit: incoming ? "incoming" : "outgoing",
        mode,
        items,
        preferencesOnly,
        intent,
        at: 0,
      });
  }
  const coreSize = coreOf(p).length;
  const coreAnswers = answered(p, coreOf(p));
  const activeTest = history.state?.ikivaView;
  const startAssessment = (keys, returnTo) =>
    go("test", {
      unit: modules.find((m) => m.keys === keys)?.id || "core",
      ...(returnTo ? { returnTo } : {}),
    });
  async function finishAssessment(completed) {
    if (busy) return;
    setBusy(true);
    try {
      await flush();
      if (
        (completed || coreAnswers === coreSize) &&
        cardStage === "assessment" &&
        !["incoming", "outgoing"].includes(activeTest?.unit) &&
        !modules.some((m) => m.id === activeTest?.unit) &&
        screen === "test"
      )
        rememberCardStage("report");
      if (activeTest?.unit === "incoming") return go("incoming");
      if (activeTest?.unit === "outgoing")
        return go("invite", {
          mode: activeTest.mode,
          results: activeTest.intent === "results",
        });
      const returnTo = activeTest?.returnTo;
      go(
        !completed && ["swipe", "invite", "me"].includes(returnTo)
          ? returnTo
          : "report",
      );
    } catch {
      /* The same answers and question stay visible for retry. */
    } finally {
      setBusy(false);
    }
  }
  let view;
  let fixed = screen === "chats" && !!chat;
  if (screen === "about")
    view = (
      <About
        edits={aboutEdits}
        setEdits={setAboutEdits}
        later={() => go("report")}
        {...{ p, save, busy }}
        grant={() => special(true)}
        done={(q) => {
          setAboutEdits({});
          go(next(q));
        }}
      />
    );
  else if (screen === "test" || screen === "detail") {
    const keys = screen === "test" ? run : full;
    view = (
      <Test
        key={screen + at + keys[0] + keys.length}
        keys={keys}
        at={at ?? resume(p, keys)}
        inviteAssessment={["incoming", "outgoing"].includes(activeTest?.unit)}
        preferencesOnly={!!activeTest?.preferencesOnly}
        showPreferences={
          activeTest?.mode === "romantic" &&
          ["incoming", "outgoing"].includes(activeTest?.unit)
        }
        position={position}
        p={p}
        stage={stage}
        busy={busy}
        grant={() => special(true)}
        onExit={() => finishAssessment(false)}
        onDone={() => finishAssessment(true)}
      />
    );
  } else if (screen === "golive")
    view = (
      <GoLive
        {...{ p, busy, photo, setPhoto, tell }}
        more={() => startAssessment(core)}
        publish={async () => {
          const q = await save({ ...p, visible: true }, true);
          if (q?.visible) go("swipe");
        }}
        later={() => go("report")}
      />
    );
  else if (
    user.hidden &&
    ["swipe", "chats", "invite", "incoming"].includes(screen)
  )
    view = (
      <div className="empty page">
        <h2>{t("Hesabın incelemede.")}</h2>
        <p className="muted">
          {t(
            "Bir şikâyet nedeniyle sosyal özellikler geçici olarak kapalı. Verilerine profil sayfasından ulaşabilirsin.",
          )}
        </p>
      </div>
    );
  else if (screen === "swipe") {
    const showDeck =
      lens === "romantic"
        ? p.visible
        : p.circle?.modes?.includes(lens) && !tuning;
    fixed = !!showDeck;
    const deck = (
      <Deck
        key={lens}
        mode={lens}
        tune={lens === "romantic" ? null : () => setTuning(true)}
        photo={photo}
        p={p}
        tell={tell}
        go={go}
        openChat={(q) => {
          setChat({ common: [], ...q });
          go("chats");
        }}
      />
    );
    const startModule = (keys) => startAssessment(keys, "swipe");
    view = (
      <>
        <ModeTabs value={lens} set={setLens} p={p} />
        {showDeck ? (
          deck
        ) : lens === "romantic" ? (
          <div className="page stack">
            <div className="empty">
              <h2>{t("Romantik keşif kapalı.")}</h2>
              <p className="muted">{t("Romantik keşifte görünmüyorsun.")}</p>
              <button
                className="primary"
                onClick={() => go(next(p) === "swipe" ? "golive" : next(p))}
              >
                {t("Keşfe çık")}
              </button>
            </div>
          </div>
        ) : (
          <div className="page stack">
            <CircleSetup
              key={lens}
              p={p}
              mode={lens}
              busy={busy}
              apply={circle}
              start={startModule}
              done={() => setTuning(false)}
            />
          </div>
        )}
      </>
    );
  } else if (screen === "chats")
    view = (
      <Chats {...{ tell, go, photo, setPhoto }} open={chat} setOpen={setChat} />
    );
  else if (screen === "report")
    view = (
      <Atlas
        p={p}
        progress={[coreAnswers, coreSize]}
        waitForPersonalResults={cardStage === "report"}
        onward={
          cardStage || p.visible || answered(p, coreOf(p)) < coreOf(p).length
            ? null
            : () => go(next(p))
        }
        results={user.hidden ? null : () => go("invite", { results: true })}
        compare={
          user.hidden || (cardStage === "assessment" && coreAnswers < coreSize)
            ? null
            : () => go("invite")
        }
        resumeCard={coreAnswers < coreSize ? () => startAssessment(core) : null}
        hidden={user.hidden}
        tell={tell}
        start={startAssessment}
      />
    );
  else if (screen === "incoming")
    view = (
      <IncomingInvite
        key={invite.current}
        token={invite.current}
        p={p}
        tell={tell}
        back={() => go("report")}
        results={() => go("invite", { results: true })}
        prepare={(mode, task) => prepareForInvite(mode, true, task)}
      />
    );
  else if (screen === "invite")
    view = (
      <Invites
        tell={tell}
        p={p}
        initialMode={inviteOptions.mode}
        results={inviteOptions.results}
        openView={(results, mode, replace = false) => {
          const v = { screen: "invite", results, mode };
          writeView(v, replace);
          applyView(v);
          window.scrollTo(0, 0);
        }}
        key={String(!!inviteOptions.results)}
        prepare={(mode, task, intent) =>
          prepareForInvite(mode, false, task, intent)
        }
        openIncoming={openIncoming}
        back={() => go("report")}
      />
    );
  else if (screen === "moderation")
    view = <Moderation tell={tell} staff={false} back={() => go("me")} />;
  else
    view = (
      <Me
        applyClaim={(r) => {
          rev.current = r.rev;
          setUser((u) => ({
            ...u,
            p: r.p,
            username: r.username,
            emailVerified: r.emailVerified === true,
          }));
        }}
        {...{
          user,
          setUser,
          save,
          busy,
          tell,
          flush,
          photo,
          setPhoto,
          setKey,
          policy,
        }}
        special={special}
        edits={profileEdits}
        setEdits={setProfileEdits}
        claimInitially={showClaim}
        discover={() => go(next(p))}
        go={go}
        start={startAssessment}
      />
    );

  // On wide screens the side rail stays visible while a thread is open.
  const nav = social.includes(screen) && !(screen === "chats" && chat && !wide);
  return (
    <div className={"app" + (nav ? " withnav" : "") + (fixed ? " fixed" : "")}>
      {nav && (
        <div className="app-nav">
          <header className="top">
            <Brand onHome={publicHome} />
            <a className="home-link" href={home()} onClick={publicHome}>
              <House size={16} aria-hidden="true" />
              {t("Ana sayfa")}
            </a>
            {!user.username && (
              <button className="pill" onClick={() => go("me")}>
                {t("Misafir")}
              </button>
            )}
          </header>
          <nav className="tabbar" aria-label={t("Ana gezinme")}>
            {[
              ["report", Compass, t("Atlas")],
              ["swipe", Layers, t("Keşfet")],
              ["chats", MessageCircle, t("Mesajlar")],
              ["me", User, t("Profil")],
            ].map(([s, Icon, label]) => (
              <button
                key={s}
                className={screen === s ? "on" : ""}
                aria-current={screen === s ? "page" : undefined}
                onClick={() => {
                  if (s === "chats") setChat(null);
                  go(s);
                }}
              >
                <Icon size={22} aria-hidden="true" />
                <span>{label}</span>
                {s === "chats" && unread > 0 && <i className="dot">{unread}</i>}
              </button>
            ))}
          </nav>
        </div>
      )}
      {!nav && !fixed && (
        <header className="flow-home">
          <a className="home-link" href={home()} onClick={publicHome}>
            <House size={16} aria-hidden="true" />
            {t("Ana sayfa")}
          </a>
        </header>
      )}
      <main>{view}</main>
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

function SignupChoices({ policy, setup, guest }) {
  return (
    <>
      {!setup && (
        <label>
          {t("Yaş")}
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
          {rich(
            t(
              "18 yaşımı doldurdum, <a>Kullanım Koşullarını</a> kabul ediyorum.",
            ),
            {
              a: (s) => (
                <a href={href("terms")} target="_blank" className="link">
                  {s}
                </a>
              ),
            },
          )}
        </span>
      </label>
      <label className="check">
        <input name="informed" type="checkbox" required />
        <span>
          {rich(t("<a>Aydınlatma metnini</a> okudum ve anladım."), {
            a: (s) => (
              <a href={href("privacy")} target="_blank" className="link">
                {s}
              </a>
            ),
          })}
        </span>
      </label>
      {policy.invited && !guest && (
        <label className="check">
          <input name="trial" type="checkbox" required />
          <span className="small">
            {t("Kapalı teste kurgusal bilgilerle katılıyorum.")}
          </span>
        </label>
      )}
    </>
  );
}
function Join({
  incoming,
  mode,
  setMode,
  join,
  busy,
  policy,
  setup,
  loadPolicy,
  tell,
  back,
  enter,
  baseFields,
}) {
  const [reset, setReset] = useState(""),
    [working, setWorking] = useState(false),
    [paste, setPaste] = useState("");
  const guest = mode === "guest" || mode === "card",
    card = mode === "card",
    login = mode === "login",
    mail = policy?.emailAuth === true && !setup;
  useEffect(() => {
    loadPolicy();
  }, [mode]);
  const allowed =
    login || setup || policy?.open || (mode === "signup" && policy?.invited);
  const locked = working || busy;
  const change = (m) => {
    setReset("");
    setMode(m);
  };
  const sharedProps = { onBusy: setWorking };
  return (
    <div className="app auth-wrap">
      <div className="page join stack">
        <div className="pagehead">
          <button
            className="icon"
            aria-label={t("Geri")}
            disabled={locked}
            onClick={reset ? () => change("login") : back}
          >
            <ArrowLeft />
          </button>
          <Brand />
          <LangSwitch className="end" />
        </div>
        <section className="auth-body stack">
          <div className="kicker">
            {guest ? t("Misafir · hesap gerekmez") : t("İkiva hesabı")}
          </div>
          <h1 className="title">
            {setup
              ? t("Yönetici hesabı.")
              : reset
                ? t("Şifremi unuttum")
                : incoming
                  ? t("Karşılaştırma davetin var")
                  : card
                    ? t("Uyum kartı oluştur")
                    : guest
                      ? t("Hemen başla.")
                      : login
                        ? t("Tekrar hoş geldin.")
                        : policy?.invited
                          ? t("Deneme üyeliği.")
                          : t("Hesap aç.")}
          </h1>
          {incoming && !reset && (
            <p className="muted small">
              {t(
                "Devam ettiğinde daveti görebilirsin. Kabul etmek sana kalmış.",
              )}
            </p>
          )}
          {!guest && !setup && !reset && (
            <div
              className="auth-tabs"
              role="group"
              aria-label={t("Hesap işlemleri")}
            >
              <button
                type="button"
                disabled={locked}
                aria-pressed={login}
                onClick={() => change("login")}
              >
                {t("Giriş yap")}
              </button>
              <button
                type="button"
                disabled={locked}
                aria-pressed={!login}
                onClick={() => change("signup")}
              >
                {t("Kayıt ol")}
              </button>
            </div>
          )}
          {reset ? (
            <>
              {reset === "sent" ? (
                <div className="stack" role="status">
                  <p>
                    {t("Şifren güncellendi. Yeni şifrenle giriş yapabilirsin.")}
                  </p>
                  <button className="primary" onClick={() => change("login")}>
                    {t("Giriş yap")}
                  </button>
                </div>
              ) : reset === "email" ? (
                <>
                  <p className="muted small">
                    {t(
                      "Kayıtlı adresine bir kod iste. Yeni şifreni belirlediğinde tüm açık oturumlar kapanır.",
                    )}
                  </p>
                  <MailAuth
                    purpose="reset"
                    fields={(f) => ({
                      challenge: policy?.challenge,
                      website: f.get("website") || "",
                    })}
                    complete={() => setReset("sent")}
                    {...sharedProps}
                  />
                  <button
                    type="button"
                    className="link"
                    disabled={locked}
                    onClick={() => setReset("legacy")}
                  >
                    {t("Eski hesabımın kurtarma anahtarını kullan")}
                  </button>
                  <button
                    type="button"
                    className="quiet"
                    disabled={locked}
                    onClick={() => change("login")}
                  >
                    {t("Girişe dön")}
                  </button>
                </>
              ) : (
                <>
                  {policy?.emailPaused && (
                    <p className="mail-error" role="status">
                      {t("E-posta ile kurtarma geçici olarak kullanılamıyor.")}
                    </p>
                  )}
                  {policy?.emailLogin && (
                    <p className="muted small">
                      {t(
                        "Bu yöntem, henüz e-posta bağlamamış eski hesaplar içindir.",
                      )}
                    </p>
                  )}
                  <Reset
                    api={api}
                    busy={locked}
                    act={async (fn) => {
                      setWorking(true);
                      try {
                        await fn();
                      } catch (e) {
                        tell(e.message);
                      } finally {
                        setWorking(false);
                      }
                    }}
                    cancel={() => change("login")}
                  />
                  {mail && (
                    <button
                      className="link"
                      disabled={locked}
                      onClick={() => setReset("email")}
                    >
                      {t("E-posta kodu kullan")}
                    </button>
                  )}
                </>
              )}
            </>
          ) : !policy ? (
            <p className="muted" role="status">
              {t("Bekle…")}
            </p>
          ) : !setup && mode === "signup" && policy.emailPaused ? (
            <p className="mail-error" role="status">
              {t(
                "E-posta doğrulaması geçici olarak kullanılamıyor. Kayıt için daha sonra tekrar dene; misafir olarak devam edebilirsin.",
              )}
            </p>
          ) : !allowed ? (
            <div className="stack">
              <p className="muted" role="status">
                {policy.unavailable
                  ? t("Sunucuya ulaşılamadı. Biraz sonra tekrar dene.")
                  : t(
                      "Yeni kayıtlar şu an kapalı. Davet bağlantın varsa aşağıya yapıştır.",
                    )}
              </p>
              {policy.unavailable ? (
                <button className="outline" onClick={loadPolicy}>
                  {t("Tekrar dene")}
                </button>
              ) : (
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const path = trialLink(paste, location.origin);
                    if (path) location.assign(path);
                    else tell(t("Bu bağlantı geçerli bir davet değil."));
                  }}
                >
                  <input
                    value={paste}
                    onChange={(e) => setPaste(e.target.value)}
                    placeholder={t("Davet bağlantısı")}
                    aria-label={t("Davet bağlantısı")}
                  />
                  <button className="outline">{t("Aç")}</button>
                </form>
              )}
            </div>
          ) : (
            <>
              <p className="muted">
                {setup
                  ? t("Bu hesap yalnız moderasyon ve üye daveti için.")
                  : card
                    ? t(
                        "E-posta ve şifre gerekmez. Önce kendi değerlendirmene başla; atlasını gördükten sonra birini davet edebilirsin.",
                      )
                    : guest
                      ? t(
                          "E-posta gerekmez. Değerlendirmene başla; profilin keşifte görünmez.",
                        )
                      : login
                        ? policy.emailLogin
                          ? t(
                              "Kullanıcı adın veya doğrulanmış e-postan ve şifrenle gir.",
                            )
                          : t("Kullanıcı adın ve şifrenle gir.")
                        : mail
                          ? t(
                              "Atlasın, kartların ve sohbetlerin aynı hesapta kalsın. E-postan diğer kişilere gösterilmez.",
                            )
                          : t(
                              "Kullanıcı adı, şifre, yaş. Hesap açınca bir kurtarma anahtarı alırsın.",
                            )}
              </p>
              {mode === "signup" && mail ? (
                <MailAuth
                  purpose="signup"
                  fields={baseFields}
                  complete={enter}
                  {...sharedProps}
                >
                  <SignupChoices {...{ policy, setup, guest }} />
                </MailAuth>
              ) : (
                <form key={mode} className="stack" onSubmit={join}>
                  <input
                    name="website"
                    hidden
                    tabIndex={-1}
                    autoComplete="off"
                  />
                  {guest ? (
                    <label>
                      {t("Takma ad")}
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
                      {login ? (
                        <label>
                          {policy.emailLogin
                            ? t("E-posta veya kullanıcı adı")
                            : t("Kullanıcı adı")}
                          <input
                            name="username"
                            required
                            autoComplete="username"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            maxLength={254}
                          />
                        </label>
                      ) : (
                        <UsernameField />
                      )}
                      {login ? (
                        <label>
                          {t("Şifre")}
                          <input
                            name="password"
                            type="password"
                            autoComplete="current-password"
                            minLength={8}
                            maxLength={128}
                            required
                          />
                        </label>
                      ) : (
                        <PasswordField />
                      )}
                    </>
                  )}
                  {!login && <SignupChoices {...{ policy, setup, guest }} />}
                  <button
                    type="submit"
                    className="primary wide"
                    disabled={locked}
                  >
                    {locked
                      ? t("Bekle…")
                      : guest
                        ? t("Başla")
                        : login
                          ? t("Giriş yap")
                          : t("Hesabı aç")}
                  </button>
                </form>
              )}
              {login && (
                <button
                  type="button"
                  className="link"
                  disabled={locked}
                  onClick={() => setReset(mail ? "email" : "legacy")}
                >
                  {t("Şifremi unuttum")}
                </button>
              )}
              {guest && (
                <p className="auth-meta">
                  <ShieldCheck size={18} />
                  {t(
                    "Bu profili aynı tarayıcıdan kullanırsın. Çerezlerini silmeden önce Profil’den kalıcı hesaba dönüştürebilirsin.",
                  )}
                </p>
              )}
            </>
          )}
        </section>
        {!setup &&
          !reset &&
          (guest ? (
            <section className="auth-split stack">
              <h3>{t("Bir hesabın olsun mu?")}</h3>
              <p className="muted small">
                {t(
                  "Farklı cihazlardan giriş yapmak ve erişimini geri alabilmek için hesap kullan.",
                )}
              </p>
              <button
                className="outline"
                disabled={locked}
                onClick={() => change("login")}
              >
                {t("Giriş yap veya kayıt ol")}
              </button>
            </section>
          ) : incoming && policy?.open ? (
            <section className="auth-split stack">
              <button
                className="outline"
                disabled={locked}
                onClick={() => change("guest")}
              >
                {t("Misafir olarak devam et")}
              </button>
            </section>
          ) : (
            policy?.open && (
              <section className="auth-split stack">
                <h3>{t("Kayıt olmadan kullan")}</h3>
                <div className="auth-choices">
                  <button
                    className="auth-choice"
                    disabled={locked}
                    onClick={() => change("guest")}
                  >
                    <Compass />
                    <span>
                      <strong>{t("Kişisel atlas")}</strong>
                      <small>{t("Kendini tanı, atlas kartını indir.")}</small>
                    </span>
                    <ArrowRight size={16} />
                  </button>
                  <button
                    className="auth-choice"
                    disabled={locked}
                    onClick={() => change("card")}
                  >
                    <Link2 />
                    <span>
                      <strong>{t("Uyum kartı")}</strong>
                      <small>
                        {t("Önce atlasını gör, sonra birini davet et.")}
                      </small>
                    </span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </section>
            )
          ))}
      </div>
    </div>
  );
}

function Chips({ options, value, multi, set }) {
  return (
    <div className="chips wide">
      {options.map((tv, i) => {
        const on = multi ? value.includes(i) : value === i;
        return (
          <button
            type="button"
            key={tv}
            aria-pressed={on}
            className={"chip" + (on ? " on" : "")}
            onClick={() =>
              set(
                multi ? (on ? value.filter((x) => x !== i) : [...value, i]) : i,
              )
            }
          >
            {t(tv)}
          </button>
        );
      })}
    </div>
  );
}

function DiscoveryAges({ v, put }) {
  const valid = validAges(v);
  return (
    <div className="field">
      <span>{t("Yaş aralığı")}</span>
      <div className="row">
        {["min", "max"].map((k, i) => (
          <label key={k}>
            <span className="small muted">
              {i ? t("En yüksek yaş") : t("En düşük yaş")}
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={18}
              max={99}
              required
              value={v[k]}
              aria-invalid={!valid || undefined}
              onChange={(e) =>
                put(k, e.target.value === "" ? "" : Number(e.target.value))
              }
            />
          </label>
        ))}
      </div>
      {!valid && (
        <small className="note" role="status">
          {t("18–99 arasında, küçükten büyüğe bir yaş aralığı seç.")}
        </small>
      )}
    </div>
  );
}
function validAges(v) {
  return (
    Number.isInteger(v.min) &&
    Number.isInteger(v.max) &&
    v.min >= 18 &&
    v.min <= v.max &&
    v.max <= 99
  );
}

function About({ p, save, busy, done, grant, edits, setEdits, later }) {
  const mine = age(p.birth);
  const v = {
    ...p,
    min: p.min === 18 && p.max === 99 ? Math.max(18, mine - 8) : p.min,
    max: p.min === 18 && p.max === 99 ? Math.min(99, mine + 8) : p.max,
    ...edits,
  };
  const put = (k, x) => setEdits((o) => ({ ...o, [k]: x }));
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
        <span className="kicker">{t("Romantik keşif · 1 / 2")}</span>
        <h1 className="title">{t("Seni tanıyalım.")}</h1>
        <label>
          {t("Takma ad")}
          <input
            value={v.name}
            required
            minLength={2}
            maxLength={32}
            onChange={(e) => put("name", e.target.value)}
          />
        </label>
        <Place v={v} put={put} required />
        <div className="field">
          <span>{t("Ben")}</span>
          <Chips options={me_} value={v.gender} set={(x) => put("gender", x)} />
        </div>
        {p.special ? (
          <div className="field">
            <span>{t("Görmek istediklerim · seçmezsen herkes")}</span>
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
              {t(
                "Görmek istediğin cinsiyeti seçmek ister misin? İsteğe bağlı.",
              )}
            </summary>
            <SpecialConsent grant={grant} busy={busy} />
          </details>
        )}
        <DiscoveryAges v={v} put={put} />
        <button className="primary wide" disabled={busy || !validAges(v)}>
          {t("Devam")}
        </button>
        <button type="button" className="quiet" onClick={later}>
          {t("Şimdilik yalnızca atlasım")}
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
        <span className="kicker">{t("Romantik keşif · 2 / 2")}</span>
        <h1 className="title">
          {t("Hazırsın,")}
          <br />
          <span className="hot">{p.name}.</span>
        </h1>
        <p>{t("Keşfe çıktığında kartında şunlar görünür:")}</p>
        <ul className="plain">
          <li>{t("Takma adın, yaşın, şehrin")}</li>
          <li>{t("Yazdıysan kısa tanıtımın ve ilgi alanların")}</li>
          <li>
            {t(
              "Karşındakine göre uyum analiziniz: neden önerildiğiniz ve hangi konularda farklı olduğunuz",
            )}
          </li>
        </ul>
        <p className="muted">
          {t(
            "Tek tek cevapların kimseye gösterilmez. Keşfi profilinden istediğin an kapatabilirsin.",
          )}
        </p>
        <section className="panel stack">
          <strong>{t("Eşleşme fotoğrafın")}</strong>
          <p className="muted small">
            {t(
              "Kartında fotoğraf yok. Biriyle eşleştikten 10 dakika sonra fotoğraflarınız ikinize de aynı anda açılır. Sadece ikiniz de eklediyseniz açılır, başka kimse görmez.",
            )}
          </p>
          <PhotoPicker photo={photo} setPhoto={setPhoto} tell={tell} />
          {!photo && (
            <p className="note">
              {t(
                "Fotoğrafsız da keşfedebilirsin, ama eşleşmelerinde fotoğraf açılmaz.",
              )}
            </p>
          )}
        </section>
        {n < mine.length && (
          <button className="link" onClick={more}>
            {t(
              "Temel değerlendirmede {0} soru boş kaldı. Doldurursan analizler netleşir.",
              [mine.length - n],
            )}
          </button>
        )}
        <button className="primary wide" disabled={busy} onClick={publish}>
          {t("Keşfe çık")}
        </button>
        <button className="quiet" onClick={later}>
          {t("Şimdilik sadece profilim")}
        </button>
      </div>
    </div>
  );
}

function Me({
  claimInitially,
  discover,
  applyClaim,
  policy,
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
  edits,
  setEdits,
}) {
  const p = user.p;
  const v = { ...p, ...edits };
  const [claim, setClaim] = useState(claimInitially);
  const [claiming, setClaiming] = useState(false);
  const put = (k, x) => setEdits((o) => ({ ...o, [k]: x }));
  return (
    <div className="page stack">
      <section className="hero-me">
        <Avatar q={p} big />
        <div>
          <h1 className="title">{p.name}</h1>
          <p className="muted">
            {age(p.birth)} · {placeText(p) || t("Şehir yok")}
            {user.username ? " · @" + user.username : ""}
          </p>
        </div>
      </section>

      {!user.username && (
        <section className="panel warn stack">
          <strong>{t("Misafir profili")}</strong>
          <p className="small">
            {t(
              "Atlasın bu tarayıcıya bağlı. Çerezi silersen erişimini kaybedersin. 30 gün kullanılmayan misafir profili silinir; hesaba geçersen atlasın ve sohbetlerin kalır.",
            )}
          </p>
          {policy?.emailPaused ? (
            <p className="mail-error" role="status">
              {t(
                "Kalıcı hesaba geçiş geçici olarak kullanılamıyor. Misafir profilinle devam edebilirsin.",
              )}
            </p>
          ) : !claim ? (
            <button className="primary" onClick={() => setClaim(true)}>
              {t("Kalıcı hesaba geç")}
            </button>
          ) : policy?.emailAuth ? (
            <MailAuth
              purpose="claim"
              beforeFinish={flush}
              fields={(f) => ({
                challenge: policy.challenge,
                website: f.get("website") || "",
              })}
              complete={(r) => {
                applyClaim(r);
                tell(t("Hesabın hazır. Artık her cihazdan girebilirsin."));
              }}
            />
          ) : (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                if (claiming) return;
                setClaiming(true);
                const f = new FormData(e.currentTarget);
                try {
                  await flush();
                  const username = f.get("username").trim().toLowerCase();
                  const { salt } = await api("salt", { username });
                  const proof = await derive(f.get("password"), salt);
                  const r = await api("claim", { username, proof });
                  setUser((u) => ({ ...u, username: r.username }));
                  setKey(r.recovery);
                  tell(t("Hesabın hazır. Artık her cihazdan girebilirsin."));
                } catch (x) {
                  tell(x.message);
                } finally {
                  setClaiming(false);
                }
              }}
            >
              <UsernameField />
              <PasswordField />
              <button className="primary" disabled={claiming}>
                {claiming ? t("Bekle…") : t("Hesap oluştur")}
              </button>
            </form>
          )}
        </section>
      )}

      <section className="panel stack">
        <div className="between">
          <strong>{t("Romantik keşifte görün")}</strong>
          <button
            role="switch"
            aria-checked={p.visible}
            aria-label={t("Romantik keşifte görün")}
            className={"toggle" + (p.visible ? " on" : "")}
            disabled={busy}
            onClick={() =>
              p.visible ? save({ ...p, visible: false }) : discover()
            }
          >
            <i />
          </button>
        </div>
        <p className="muted small">
          {t("Bu ayar yalnızca romantik keşfi etkiler. Sohbetlerin kalır.")}
        </p>
      </section>

      <form
        className="panel stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save(v, true)) {
            setEdits((current) =>
              Object.fromEntries(
                Object.entries(current).filter(([k, x]) => edits[k] !== x),
              ),
            );
            tell(t("Kaydedildi."));
          }
        }}
      >
        <strong>{t("Profil")}</strong>
        <label>
          {t("Takma ad")}
          <input
            value={v.name}
            minLength={2}
            maxLength={32}
            required
            onChange={(e) => put("name", e.target.value)}
          />
        </label>
        <Place v={v} put={put} />
        <label>
          {t("Hakkımda")}
          <textarea
            rows={3}
            maxLength={400}
            value={v.bio}
            placeholder={t("Kısa, sana benzeyen bir şey.")}
            onChange={(e) => put("bio", e.target.value)}
          />
        </label>
        <label>
          {t("İlgi alanları · virgülle ayır")}
          <input
            value={v.tags}
            maxLength={140}
            placeholder={t("kitap, koşu, caz")}
            onChange={(e) => put("tags", e.target.value)}
          />
        </label>
        <div className="field">
          <span>{t("Ben")}</span>
          <Chips options={me_} value={v.gender} set={(x) => put("gender", x)} />
        </div>
        {p.special && (
          <div className="field">
            <span>{t("Görmek istediklerim · seçmezsen herkes")}</span>
            <Chips
              options={them}
              value={v.seek}
              multi
              set={(x) => put("seek", x)}
            />
          </div>
        )}
        <DiscoveryAges v={v} put={put} />
        <div className="field">
          <span>{t("Kart rengi")}</span>
          <Chips
            options={[t("Turuncu"), t("Kırmızı"), t("Kum"), t("Beyaz")]}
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
            {t(
              "Araştırmaya katıl: ikimiz de izin verirsek öneri sırası, puan ve isteğe bağlı değerlendirmelerim modeli geliştirmek için saklansın. Kapatınca silinir.",
            )}
          </span>
        </label>
        <button className="primary" disabled={busy || !validAges(v)}>
          {t("Kaydet")}
        </button>
      </form>

      <details className="panel">
        <summary>{t("Eşleşme fotoğrafım")}</summary>
        <div className="stack">
          <p className="muted small">
            {t(
              "Eşleştiğin kişiye eşleşmeden 10 dakika sonra, o da fotoğraf eklediyse açılır.",
            )}
          </p>
          <PhotoPicker photo={photo} setPhoto={setPhoto} tell={tell} />
        </div>
      </details>

      {p.special ? (
        <section className="panel stack">
          <strong>{t("Hassas tercihler")}</strong>
          <p className="muted small">
            {t(
              "Görmek istediğin cinsiyet ve ilişki modeli cevabın için {0} tarihinde açık rıza verdin. Geri alırsan bu iki tercih hemen silinir, gerisi aynen kalır.",
              [date(p.special.at)],
            )}
          </p>
          <button
            className="outline"
            disabled={busy}
            onClick={() =>
              confirm(
                t(
                  "Görmek istediğin cinsiyet ve ilişki modeli cevabın silinecek. Devam edilsin mi?",
                ),
              ) && special(false)
            }
          >
            {t("Rızamı geri al")}
          </button>
        </section>
      ) : (
        <details className="panel">
          <summary>{t("Hassas tercihler · isteğe bağlı")}</summary>
          {p.specialCleared && (
            <p className="small muted">
              {t(
                "Bu tercihler ayrı açık rızan olmadığı için silindi. İstersen rızanla yeniden ekleyebilirsin.",
              )}
            </p>
          )}
          <SpecialConsent grant={() => special(true)} busy={busy} />
        </details>
      )}

      <Requests tell={tell} />

      <section className="panel row">
        <strong className="grow">{t("Arayüz dili")}</strong>
        <LangSwitch />
      </section>

      <section className="panel stack">
        <button className="item" onClick={() => go("invite")}>
          <span className="grow">
            {t(
              "Biriyle karşılaştır · romantik, arkadaşlık, entelektüel, proje",
            )}
          </span>
        </button>
        {user.admin && (
          <button className="item" onClick={() => go("moderation")}>
            <span className="grow">{t("Moderasyon")}</span>
          </button>
        )}
        <a className="item" href={href("science")}>
          <span className="grow">{t("Puan nasıl hesaplanıyor?")}</span>
        </a>
        <a className="item" href={href("privacy")}>
          <span className="grow">{t("Gizlilik")}</span>
        </a>
        <a className="item" href={href("terms")}>
          <span className="grow">{t("Kullanım Koşulları")}</span>
        </a>
      </section>

      {user.username &&
        policy?.emailAuth &&
        (user.emailVerified ? (
          <section className="panel auth-meta">
            <ShieldCheck size={20} />
            {t("E-postan doğrulandı. Adresin profilinde görünmez.")}
          </section>
        ) : (
          <details className="panel">
            <summary>{t("Kurtarma e-postası ekle")}</summary>
            <div className="stack">
              <p className="muted small">
                {t(
                  "Mevcut şifrenle bir adres bağla. Kodu doğrulayana kadar eski kurtarma anahtarın geçerli; ardından şifreni e-postayla yenilersin.",
                )}
              </p>
              <MailAuth
                purpose="link"
                username={user.username}
                fields={(f) => ({
                  challenge: policy.challenge,
                  website: f.get("website") || "",
                })}
                complete={() => {
                  setUser((u) => ({ ...u, emailVerified: true }));
                  tell(t("E-postan doğrulandı."));
                }}
              />
            </div>
          </details>
        ))}
      {user.username && !user.emailVerified && (
        <details className="panel">
          <summary>{t("Kurtarma anahtarını yenile")}</summary>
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
          <Download size={18} /> {t("Verilerimi indir")}
        </button>
        {user.username && (
          <button
            className="outline"
            onClick={async () => {
              try {
                await flush();
                await api("logout");
                location.replace(home());
              } catch (e) {
                tell(e.message);
              }
            }}
          >
            {t("Çıkış yap")}
          </button>
        )}
        <button
          className="quiet danger"
          onClick={async () => {
            if (
              prompt(
                t(
                  "Profilin, testin ve sohbetlerin silinecek. Onay için SİL yaz.",
                ),
              ) !== t("SİL")
            )
              return;
            try {
              await api("delete", { confirm: "SİL" });
              location.replace(home());
            } catch (x) {
              tell(x.message);
            }
          }}
        >
          {t("Profilimi sil")}
        </button>
      </section>
    </div>
  );
}

const kinds = [
  ["bilgi", N_("Verilerim hakkında bilgi")],
  ["duzeltme", N_("Düzeltme")],
  ["silme", N_("Silme")],
  ["itiraz", N_("Otomatik eşleştirme sonucuna itiraz")],
  ["diger", N_("Diğer")],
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
      <summary>{t("KVKK başvurusu")}</summary>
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
            tell(t("Başvurun alındı. En geç 30 gün içinde yanıtlarız."));
          } catch (x) {
            tell(x.message);
          } finally {
            setSending(false);
          }
        }}
      >
        <p className="small muted">
          {t(
            "Kişisel verilerinle ilgili haklarını buradan kullanabilirsin. En geç 30 gün içinde ücretsiz yanıtlarız, yanıt burada görünür. Hesabını silmeyi düşünüyorsan yanıt için bir e-posta adresini metne ekle. Verilerini indirmek ve profilini silmek için aşağıdaki düğmeler beklemeden çalışır.",
          )}
        </p>
        <select name="kind" required defaultValue="">
          <option value="" disabled>
            {t("Başvuru türü")}
          </option>
          {kinds.map(([k, tv]) => (
            <option key={k} value={k}>
              {t(tv)}
            </option>
          ))}
        </select>
        <textarea
          name="body"
          rows={3}
          required
          minLength={10}
          maxLength={1000}
          placeholder={t("Talebini yaz.")}
        />
        <button className="outline" disabled={sending}>
          {t("Gönder")}
        </button>
      </form>
      {list?.map((r) => (
        <div key={r.id} className="stack small">
          <span className="muted">
            {date(r.at)} · {t(kinds.find(([k]) => k === r.kind)?.[1])} ·{" "}
            {r.state === "open" ? t("yanıt bekliyor") : t("yanıtlandı")}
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
      <h1 className="title">{t("Koşullarımızı güncelledik.")}</h1>
      <p>
        {rich(
          t(
            "Devam etmek için <terms>Kullanım Koşullarını</terms> kabul etmen gerekiyor. Verilerini nasıl işlediğimizi <privacy>aydınlatma metninde</privacy> anlattık.",
          ),
          {
            terms: (s) => (
              <a href={href("terms")} target="_blank" className="link">
                {s}
              </a>
            ),
            privacy: (s) => (
              <a href={href("privacy")} target="_blank" className="link">
                {s}
              </a>
            ),
          },
        )}
      </p>
      {p.specialCleared && (
        <p className="note">
          {t(
            "Görmek istediğin cinsiyet ve ilişki modeli cevabın, bunlar için ayrı açık rızan olmadığı için silindi. İstersen profilinden rızanla yeniden ekleyebilirsin.",
          )}
        </p>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={ok}
          onChange={(e) => setOk(e.target.checked)}
        />
        <span>{t("Kullanım Koşullarını kabul ediyorum.")}</span>
      </label>
      <button className="primary wide" disabled={!ok || busy} onClick={accept}>
        {t("Devam et")}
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
        {t("Verilerimi indir")}
      </button>
      <button
        className="quiet danger"
        onClick={async () => {
          if (
            prompt(
              t(
                "Kabul etmek istemezsen profilini silebilirsin. Onay için SİL yaz.",
              ),
            ) !== t("SİL")
          )
            return;
          try {
            await api("delete", { confirm: "SİL" });
            location.replace(home());
          } catch (x) {
            tell(x.message);
          }
        }}
      >
        {t("Profilimi sil")}
      </button>
    </div>
  );
}
