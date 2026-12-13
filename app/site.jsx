"use client";
import { route, trialLink } from "../core/routes.mjs";
import { IssueMember, KeyCard, Setup, Reset } from "./access";
import { derive } from "../core/password.mjs";
import { Quiz, Dashboard, Select } from "./assessment";
import { useEffect, useState, useRef } from "react";
import { Brand, Home, Theme, Motif } from "./home";
import { blank, sections, priority, genders } from "../core/tr.mjs";

import { ChevronLeft, Download } from "lucide-react";
async function api(op, data = {}) {
  const r = await fetch("/api", {
    method: "POST",
    headers: { "content-type": "application/json", "x-ikiva": "1" },
    body: JSON.stringify({ op, ...data }),
  });
  const v = await r.json();
  if (!r.ok) throw Object.assign(Error(v.error), { status: r.status });
  return v;
}
export default function Site() {
  const [entry] = useState(() => route(location));
  const [join, setJoin] = useState(entry.register);
  const [policy, setPolicy] = useState(null),
    [setup, enable] = useState(""),
    [key, setKey] = useState("");
  const [loginMode, loginSet] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [ready, readySet] = useState(false);
  const [dark, D] = useState(false),
    [screen, S] = useState(
      entry.admin ? "Setup" : entry.register ? "register" : "home",
    ),
    [p, P] = useState(null),
    [admin, A] = useState(false),
    [toast, T] = useState(""),
    [pending, B] = useState(false);
  const rev = useRef(0),
    timer = useRef(),
    local = useRef(false),
    token = useRef("");
  function tell(t) {
    clearTimeout(timer.current);
    T(t);
    timer.current = setTimeout(() => T(""), 4200);
  }
  function go(s) {
    if (screen === "Test" && s !== "Test") flush().catch(() => {});
    S(s);
    window.scrollTo(0, 0);
  }
  function mode(d) {
    D(d);
    document.documentElement.dataset.theme = d ? "dark" : "light";
    localStorage.theme = d ? "dark" : "light";
  }
  const theme = { dark, toggle: () => mode(!dark) };
  useEffect(() => {
    api("policy", { invitation: entry.invitation || undefined })
      .then(setPolicy)
      .catch(() => setPolicy({ open: false, unavailable: true }));
    mode(localStorage.theme === "dark");
    token.current = location.hash.match(/^#davet=([a-f0-9-]{36})$/)?.[1] || "";
    const enter =
      entry.admin ||
      entry.register ||
      location.search.includes("panel=1") ||
      !!token.current;
    api("me")
      .then((r) => {
        setHidden(!!r.hidden);
        A(r.admin);
        rev.current = r.rev;
        if (!r.p && localStorage.ikiva && !enter) {
          local.current = true;
          P(JSON.parse(localStorage.ikiva));
        } else P(r.p);
        if (entry.admin || entry.register) {
          if (r.p)
            go(r.admin ? "Yönetim" : entry.admin ? "NoAccess" : "Profil");
          return;
        }
        if (r.p) S((old) => (old === "register" ? "Profil" : old));
        if (enter) go(r.p ? (token.current ? "Davet" : "Profil") : "register");
      })
      .catch((e) => {
        if (localStorage.ikiva && !enter) {
          local.current = true;
          P(JSON.parse(localStorage.ikiva));
        }
        if (enter && !entry.admin) go("register");
      })
      .finally(() => readySet(true));
  }, []);
  function start() {
    loginSet(false);
    go(p ? "Profil" : "register");
  }
  function login() {
    if (p) start();
    else {
      loginSet(true);
      go("register");
    }
  }
  const [index, I] = useState(0),
    [unread, U] = useState(0);
  const offline = local.current;
  function begin(i) {
    I(i);
    go("Test");
  }
  async function act(fn) {
    if (pending) return;
    B(true);
    try {
      return await fn();
    } catch (e) {
      tell(e.message);
    } finally {
      B(false);
    }
  }
  const queued = useRef(null),
    count = useRef(0),
    auto = useRef(),
    queue = useRef(Promise.resolve());
  const [sync, setSync] = useState("");
  function flush() {
    clearTimeout(auto.current);
    const task = queue.current.then(async () => {
      const draft = queued.current;
      if (!draft) return;
      const r = await api("save", { p: draft, rev: rev.current });
      rev.current = r.rev;
      if (queued.current === draft) {
        queued.current = null;
        count.current = 0;
        setSync("");
      }
    });
    queue.current = task.catch((e) => setSync(e.message));
    return task;
  }
  useEffect(() => {
    const leave = (e) => {
      if (queued.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const hidden = () => {
      if (document.hidden && queued.current) flush().catch(() => {});
    };
    window.addEventListener("beforeunload", leave);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  async function save(next, share = false) {
    return act(async () => {
      if (offline) {
        localStorage.ikiva = JSON.stringify(next);
        P(next);
      } else {
        if (screen === "Test") {
          queued.current = next;
          P(next);
          setSync("Değişiklikler kaydediliyor…");
          clearTimeout(auto.current);
          if (++count.current >= 6) {
            await flush();
          } else auto.current = setTimeout(() => flush().catch(() => {}), 3500);
          return true;
        }
        await flush();
        let r = await api("save", { p: next, rev: rev.current, share });
        rev.current = r.rev;
        P(r.p);
      }
      return true;
    });
  }
  async function register(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    act(async () => {
      if (f.get("mode") === "local") {
        local.current = true;
        const next = localStorage.ikiva
          ? JSON.parse(localStorage.ikiva)
          : { ...blank, name: "Misafir" };
        localStorage.ikiva = JSON.stringify(next);
        P(next);
        begin(next.step);
        return;
      }
      const username = f.get("username").trim().toLowerCase();
      const { salt } = await api("salt", { username });
      const proof = await derive(f.get("password"), salt);
      let r = loginMode
        ? await api("login", { username, proof })
        : await api("signup", {
            username,
            proof,
            notice: policy?.notice,
            invitation: policy?.invited ? entry.invitation : undefined,
            trial: f.has("trial"),
            setup: setup || undefined,
            adult: f.has("adult"),
            informed: f.has("informed"),
            hosting: f.has("hosting"),
            importConsent: f.has("transfer"),
            website: f.get("website"),
            challenge: policy?.challenge,
            name: setup ? "Yönetici" : f.get("name"),
            birth: f.get("birth"),
            transfer: f.has("transfer")
              ? JSON.parse(localStorage.ikiva)
              : undefined,
            consent: f.has("account"),
          });
      if (f.has("transfer")) localStorage.removeItem("ikiva");
      local.current = false;
      rev.current = r.rev;
      P(r.p);
      setHidden(!!r.hidden);
      A(r.admin);
      if (entry.register && r.recovery) history.replaceState(null, "", "/");
      if (r.recovery) {
        setKey(r.recovery);
        sessionStorage.removeItem("ikivaSetup");
        enable("");
      }
      go(
        r.admin
          ? "Yönetim"
          : entry.admin
            ? "NoAccess"
            : token.current
              ? "Davet"
              : "Profil",
      );
    });
  }
  useEffect(() => {
    if (
      admin ||
      !p?.notify ||
      offline ||
      screen === "home" ||
      screen === "Test"
    )
      return;
    let live = true;
    const load = () => {
      if (!document.hidden)
        api("matches")
          .then((x) => {
            if (live) U(x.list.reduce((a, b) => a + b.unread, 0));
          })
          .catch(() => {});
    };
    load();
    window.addEventListener("ikiva-refresh", load);
    let t = setInterval(load, 150000);
    return () => {
      live = false;
      window.removeEventListener("ikiva-refresh", load);
      clearInterval(t);
    };
  }, [!!p, p?.notify, offline, screen]);
  useEffect(() => {
    if (!p || offline || hidden || screen === "home" || screen === "Test")
      return;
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
        refresh();
      };
      ws.onclose = () => {
        if (!closed && !document.hidden) {
          clearTimeout(t);
          t = setTimeout(connect, delay);
          delay = Math.min(120000, delay * 2);
        }
      };
    }
    function visible() {
      clearTimeout(t);
      if (document.hidden) {
        ws?.close();
      } else if (!ws || ws.readyState > 1) connect();
      else refresh();
    }
    connect();
    document.addEventListener("visibilitychange", visible);
    return () => {
      closed = true;
      clearTimeout(t);
      ws?.close();
      document.removeEventListener("visibilitychange", visible);
    };
  }, [!!p, offline, hidden, screen === "home" || screen === "Test"]);
  if (screen === "home") return <Home {...{ start, login, theme, has: !!p }} />;
  const ctx = {
    p,
    go,
    begin,
    save,
    offline,
    act,
    api,
    tell,
    admin,
    token,
    busy: pending,
    index,
  };
  let tabs = admin
    ? ["Yönetim", "Ayarlar"]
    : offline
      ? ["Profil", "Ayarlar"]
      : ["Profil", "Keşfet", "Mesajlar", "Davet", "Ayarlar"];
  return (
    <>
      <header className="wrap">
        <Brand />
        <div className="row">
          <Theme {...theme} />
          {p && !offline && (
            <button
              className="outline"
              disabled={pending}
              onClick={() =>
                act(async () => {
                  await flush();
                  await api("logout");
                  location.replace(entry.admin ? "/yonetim" : "/");
                })
              }
            >
              Çıkış
            </button>
          )}
        </div>
      </header>
      <main className="desk stack">
        {sync && (
          <div className="between">
            <small>{sync}</small>
            <button className="link" onClick={() => act(flush)}>
              Şimdi kaydet
            </button>
          </div>
        )}
        {hidden && (
          <p>
            Hesabın incelemede. Sosyal özellikler kapalı. Kişisel verilerine
            ayarlardan erişebilirsin.
          </p>
        )}
        {toast && (
          <div role="status" className="toast" onClick={() => T("")}>
            {toast}
          </div>
        )}
        {key ? (
          <KeyCard value={key} done={() => setKey("")} />
        ) : screen === "NoAccess" ? (
          <section className="sheet stack">
            <h2>Yönetici girişi</h2>
            <p>
              Bu hesapta yönetim yetkisi yok. Üstteki Çıkış düğmesini kullanıp
              yönetici hesabınla giriş yap.
            </p>
          </section>
        ) : screen === "Setup" ? (
          <Setup
            api={api}
            login={() => {
              enable("");
              loginSet(true);
              go("register");
            }}
            enable={(s) => {
              enable(s);
              loginSet(false);
              go("register");
            }}
          />
        ) : screen === "Reset" ? (
          <Reset
            api={api}
            act={act}
            busy={pending}
            cancel={() => go("register")}
          />
        ) : screen === "register" ? (
          <div className="sheet stack">
            <div className="eyebrow">İkiva · 18+</div>
            <h2>
              {loginMode
                ? entry.admin
                  ? "Yönetici girişi"
                  : "Tekrar hoş geldin."
                : setup
                  ? "Yönetici hesabı oluştur"
                  : join
                    ? "Yeni üye oluştur"
                    : "Nasıl başlamak istersin?"}
            </h2>
            <p>
              {setup
                ? "Yönetici hesabı keşifte görünmez."
                : !policy
                  ? "Kayıt bilgileri yükleniyor…"
                  : policy.unavailable
                    ? "Kayıt bilgileri alınamadı. Lütfen sayfayı yenile."
                    : policy.invited
                      ? "Davet geçerli. Yalnız kurgusal bilgilerle dene. Üyelik sonrası keşfi Ayarlar’dan açabilirsin."
                      : join && !loginMode && !policy?.open
                        ? "Üyelik şu anda kapalı test davetiyle açılıyor. Davet bağlantını doğrudan açabilir veya buraya yapıştırabilirsin."
                        : policy?.open
                          ? "Üyelik ücretsiz. Profilin gizli başlar. İnsanlarla tanışmak için yaşam hedeflerinden ilişki amacını seç, Ayarlar’da şehrini gir ve keşfi aç."
                          : "Ücretsiz testi bu tarayıcıda çözebilirsin. Yeni hesap için test daveti gerekiyor."}
            </p>
            {!join && !setup && !token.current && !loginMode && (
              <form onSubmit={register} className="stack">
                <input type="hidden" name="mode" value="local" />
                <label className="check">
                  <input required type="checkbox" />
                  18 yaşımı doldurdum. Yanıtlarım bu tarayıcıda saklansın.
                </label>
                <button disabled={pending || !ready} className="primary">
                  Bu cihazda teste başla
                </button>
              </form>
            )}
            <div className="tabs">
              {!setup &&
                !entry.admin &&
                !entry.invitation &&
                !token.current && (
                  <button
                    className={!loginMode && !join ? "on" : ""}
                    onClick={() => {
                      loginSet(false);
                      setJoin(false);
                    }}
                  >
                    Cihazda test
                  </button>
                )}
              <button
                className={loginMode ? "on" : ""}
                onClick={() => loginSet(true)}
              >
                Giriş yap
              </button>
              {(!entry.admin || setup) && (
                <button
                  className={!loginMode && (join || setup) ? "on" : ""}
                  onClick={() => {
                    loginSet(false);
                    setJoin(true);
                  }}
                >
                  {setup ? "Yönetici kaydı" : "Yeni üye oluştur"}
                </button>
              )}
            </div>
            {ready &&
              policy &&
              join &&
              !loginMode &&
              !setup &&
              !policy.unavailable &&
              !policy.open &&
              !policy.invited && (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const path = trialLink(
                      new FormData(e.currentTarget).get("url"),
                      location.origin,
                    );
                    if (!path)
                      return tell("Geçerli bir İkiva üyelik bağlantısı gir.");
                    history.replaceState(null, "", path);
                    location.reload();
                  }}
                >
                  {entry.invitation && (
                    <p role="alert">
                      Bağlantı kullanılmış, geçersiz veya süresi dolmuş. Yeni
                      bir davet iste.
                    </p>
                  )}
                  <label>
                    Üyelik daveti
                    <input
                      type="url"
                      name="url"
                      autoComplete="off"
                      required
                      placeholder={location.origin + "/kayit#uyelik=…"}
                    />
                  </label>
                  <button className="primary">Davetle devam et</button>
                  <a href="/" className="link">
                    Üyeliksiz teste dön
                  </a>
                </form>
              )}
            {!ready || !policy ? (
              <p>Oturum kontrol ediliyor…</p>
            ) : (
              (loginMode ||
                setup ||
                (join && (policy.open || policy.invited))) && (
                <form
                  key={String(loginMode)}
                  className="stack"
                  onSubmit={register}
                >
                  <label>
                    Kullanıcı adı
                    <input
                      name="username"
                      autoComplete="username"
                      required
                      minLength={4}
                      maxLength={26}
                      pattern="[A-Za-z0-9_]{4,26}"
                      placeholder="İngilizce harf, rakam ve alt çizgi"
                    />
                  </label>
                  <label>
                    Şifre
                    <input
                      type="password"
                      name="password"
                      required
                      autoComplete={
                        loginMode ? "current-password" : "new-password"
                      }
                      minLength={12}
                      maxLength={128}
                      placeholder="En az 12 karakter"
                    />
                  </label>
                  {!loginMode && (
                    <>
                      <small>
                        {policy.test
                          ? "Yalnızca kurgusal bilgilerle dene. "
                          : ""}
                        Açık beta · Kimlik ve yaş doğrulanmaz. Takma ad kullan,
                        hassas bilgilerini paylaşma. Benzersiz bir şifre seç.
                        E-posta istemiyoruz. Hesap açınca kurtarma anahtarını
                        sakla.
                      </small>
                      <input
                        name="website"
                        hidden
                        tabIndex={-1}
                        autoComplete="off"
                      />
                      {!setup && (
                        <>
                          {" "}
                          <label>
                            Takma ad
                            <input
                              name="name"
                              required
                              minLength={2}
                              maxLength={32}
                            />
                          </label>
                          <label>
                            Doğum tarihi
                            <input required type="date" name="birth" />
                          </label>
                        </>
                      )}{" "}
                      <label className="check">
                        <input name="adult" required type="checkbox" />
                        18 yaşımı doldurdum.
                      </label>
                      <label className="check">
                        <input name="informed" required type="checkbox" />
                        <span>
                          <a className="link" target="_blank" href="/gizlilik">
                            Aydınlatma metnini
                          </a>{" "}
                          okudum.
                        </span>
                      </label>
                      <label className="check">
                        <input name="account" required type="checkbox" />
                        Hesap bilgilerimin, profilimin ve seçerek girdiğim
                        yanıtların hesap hizmeti ve uyum analizi için kaydedilip
                        işlenmesine izin veriyorum. Üyeliksiz test için bu izni
                        vermem gerekmiyor.
                      </label>
                      {!setup && !policy.test && !policy.invited && (
                        <label className="check">
                          <input name="hosting" type="checkbox" required />
                          Hesap verilerimin Cloudflare altyapısında tutulacağını
                          ve yurt dışında işlenebileceğini okudum. İstersem
                          testi hesap açmadan cihazımda çözebilirim.
                        </label>
                      )}
                      {policy.invited && (
                        <label className="check">
                          <input name="trial" type="checkbox" required />
                          Kapalı teste kurgusal bilgilerle katılıyorum. Gerçek
                          kişisel veya hassas bilgi girmeyeceğim.
                        </label>
                      )}
                      {!setup &&
                        !policy.invited &&
                        typeof window !== "undefined" &&
                        localStorage.ikiva && (
                          <label className="check">
                            <input name="transfer" type="checkbox" />
                            Bu cihazdaki misafir yanıtlarımı hesabıma taşı ve
                            yerel kopyayı kaldır.
                          </label>
                        )}
                    </>
                  )}
                  <button className="primary" disabled={pending}>
                    {pending
                      ? "İşleniyor…"
                      : loginMode
                        ? "Giriş yap"
                        : "Hesabımı oluştur"}
                  </button>
                </form>
              )
            )}
            {loginMode && (
              <button className="link" onClick={() => go("Reset")}>
                Şifremi unuttum
              </button>
            )}
            <a className="link" href="/gizlilik" target="_blank">
              Gizlilik ve veri kullanımı
            </a>
          </div>
        ) : (
          p && (
            <>
              {screen !== "Test" && (
                <div className="tabs">
                  {tabs.map((t) => (
                    <button
                      disabled={pending}
                      key={t}
                      className={t === screen ? "on" : ""}
                      onClick={() => go(t)}
                    >
                      {t}
                      {p.notify && t === "Mesajlar" && unread > 0
                        ? " (" + unread + ")"
                        : ""}
                    </button>
                  ))}
                </div>
              )}
              {offline && screen !== "Test" && (
                <p>
                  Yalnızca bu tarayıcıda ·{" "}
                  <button
                    className="link"
                    onClick={() => {
                      local.current = false;
                      P(null);
                      loginSet(false);
                      setJoin(true);
                      go("register");
                    }}
                  >
                    Yeni üye oluştur
                  </button>
                </p>
              )}
              {admin ? (
                screen === "Ayarlar" ? (
                  <Reset {...ctx} rotate />
                ) : (
                  <Social {...ctx} screen="Yönetim" />
                )
              ) : screen === "Test" ? (
                <Quiz {...ctx} />
              ) : screen === "Profil" ? (
                <Dashboard {...ctx} />
              ) : screen === "Ayarlar" ? (
                <Settings {...ctx} />
              ) : (
                <Social key={screen} {...ctx} screen={screen} />
              )}
            </>
          )
        )}
      </main>
    </>
  );
}
function Settings({
  p,
  save,
  go,
  begin,
  offline,
  api,
  tell,
  act,
  admin,
  busy,
}) {
  const [v, V] = useState(p),
    put = (k, x) => V({ ...v, [k]: x });
  function field(k, label, n) {
    return (
      <label>
        {label}
        <input
          value={v[k]}
          maxLength={n}
          onChange={(e) => put(k, e.target.value)}
        />
      </label>
    );
  }
  function check(k, title) {
    return (
      <label className="check">
        <input
          type="checkbox"
          checked={v[k]}
          onChange={(e) => put(k, e.target.checked)}
        />
        {title}
      </label>
    );
  }
  function pick(k, title, opts) {
    return (
      <Select
        title={title}
        options={opts}
        value={v[k]}
        onChange={(x) => put(k, x)}
      />
    );
  }
  return (
    <div className="stack">
      {!offline && (
        <div className="sheet stack">
          <h2>Ayarlar</h2>
          {field("name", "Takma ad", 32)}
          {field("city", "Şehir", 50)}
          {field("tags", "İlgi alanları · virgülle ayır", 140)}
          <label>
            Hakkımda
            <textarea
              maxLength={400}
              rows={3}
              value={v.bio}
              onChange={(e) => put("bio", e.target.value)}
            />
          </label>
          {pick("tone", "Monogram rengi", [
            "Lavanta",
            "Şeftali",
            "Nane",
            "Mavi",
          ])}
          {pick("gender", "Cinsiyetim", genders)}
          <h3>Kimlerle tanışmak istersin?</h3>
          <p>
            Seçim yapmazsan tüm seçeneklere açıksın. Seçtiklerin kesin koşul
            sayılır.
          </p>
          {genders.map((x, i) => (
            <label className="check" key={i}>
              <input
                type="checkbox"
                checked={v.seek.includes(i)}
                onChange={(e) =>
                  put(
                    "seek",
                    e.target.checked
                      ? [...v.seek, i]
                      : v.seek.filter((n) => n !== i),
                  )
                }
              />
              {i === 3 ? "Belirtmeyenler" : x}
            </label>
          ))}
          <div className="row">
            {["min", "max"].map((k, i) => (
              <label key={k}>
                {i ? "En yüksek yaş" : "En düşük yaş"}
                <input
                  type="number"
                  min="18"
                  max="110"
                  value={v[k] || ""}
                  onChange={(e) => put(k, +e.target.value)}
                />
              </label>
            ))}
          </div>
          {pick("ageWeight", "Yaş aralığı", priority)}
          {pick("cityWeight", "Aynı şehirde olmak", priority)}
          <p>
            İlişki amacın ·{" "}
            {sections[2][0].split("|")[p.answers["2-0"]?.x] ||
              "Henüz seçilmedi"}
          </p>
          <button className="outline" onClick={() => begin(60)}>
            Yaşam hedeflerini düzenle
          </button>
          <small>Bölüm değiştirmeden önce ayarlarını kaydet.</small>
          {check("notify", "Okunmamış mesaj sayısını menüde göster")}
          {check(
            "research",
            "İkimiz de izin verirsek öneri sırasını, gününü, uyum puanını ve isteğe bağlı ilişki değerlendirmelerimi model araştırması için sakla. İzni kapatırsam ilgili değerlendirmeleri sil.",
          )}
          {check(
            "visible",
            "Keşfi aç. Takma adım, yaşım, şehrim, tanıtımım, ilgi alanlarım ve karşılıklı uyum özetim uygun adaylara gösterilsin.",
          )}
          <p>
            Keşif için şehir ve ilişki amacı gerekli. Keşfi durdurmak mevcut
            eşleşmelerini etkilemez.
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              if (await save(v, true)) tell("Ayarların kaydedildi.");
            }}
          >
            Ayarları kaydet
          </button>
          {admin && (
            <button className="outline" onClick={() => go("Yönetim")}>
              Moderasyon
            </button>
          )}
        </div>
      )}
      <div className="sheet stack">
        {!offline && (
          <details>
            <summary>Kurtarma anahtarını yenile</summary>
            <Reset {...{ api, act, busy }} rotate />
          </details>
        )}
        <h3>Verilerim</h3>
        <a href="/gizlilik" className="link">
          Gizlilik koşulları
        </a>
        <button
          className="outline"
          onClick={() =>
            act(async () => {
              let a = document.createElement("a");
              a.href = URL.createObjectURL(
                new Blob(
                  [JSON.stringify(offline ? p : await api("export"), null, 2)],
                  { type: "application/json" },
                ),
              );
              a.download = "ikiva.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 5000);
            })
          }
        >
          <Download />
          Verilerimi indir
        </button>
        <button
          className="danger quiet"
          onClick={() =>
            act(async () => {
              if (
                prompt("Bu işlem geri alınamaz. Onaylamak için SİL yaz.") !==
                "SİL"
              )
                return;
              if (offline) localStorage.removeItem("ikiva");
              else await api("delete", { confirm: "SİL" });
              location.assign("/");
            })
          }
        >
          {offline ? "Bu cihazdaki yanıtları sil" : "Hesabımı sil"}
        </button>
      </div>
    </div>
  );
}
function Result({ result: r }) {
  const areas = r.parts.filter((x) => x.score !== null);
  const describe = (a, b) =>
    areas
      .filter((x) => x.score >= a && x.score <= b)
      .map((x) => x.label)
      .join(", ");
  return (
    <div className="stack result">
      <div className="between">
        <strong>
          {r.score == null
            ? "Henüz yeterli veri yok"
            : "Uyum endeksi · " + r.score + " / 100"}
        </strong>
        <small>Kapsam · {r.coverage}/100</small>
      </div>
      {r.conflict && <p>Bazı kesin tercihler uyuşmuyor veya eksik.</p>}
      {r.directions && (
        <p>
          Senin beklentilerin · {r.directions[0]}
          <br />
          Diğer kişinin beklentileri · {r.directions[1]}
        </p>
      )}
      {describe(80, 100) && <p>Örtüşen alanlar · {describe(80, 100)}</p>}
      {describe(0, 59) && <p>Konuşmaya değer farklar · {describe(0, 59)}</p>}
      <details>
        <summary>Puanı incele</summary>
        {r.parts.map((x) => (
          <div className="summary" key={x.label}>
            <div className="between">
              <span>{x.label}</span>
              <strong>{x.score ?? "Eksik"}</strong>
            </div>
            {x.score != null && (
              <>
                <progress value={x.score} max={100} />
                <small>Etkin ağırlık · {x.weight}</small>
              </>
            )}
          </div>
        ))}
        <p>
          {r.version} · Deneysel endeks. İlişki başarısı olasılığı vermez.{" "}
          <a className="link" href="/bilim" target="_blank">
            Hesaplama
          </a>
        </p>
      </details>
    </div>
  );
}
function Avatar({ q }) {
  return (
    <span className={"avatar tone" + q.tone}>
      {q.name.slice(0, 1).toLocaleUpperCase("tr")}
    </span>
  );
}
function Social({ p, screen, api, act, tell, busy, go, token }) {
  const [data, D] = useState(null),
    [chat, C] = useState(null),
    [msgs, M] = useState([]),
    [body, V] = useState(""),
    [error, E] = useState(""),
    [reason, R] = useState(null),
    [invite, J] = useState(token.current);
  const thread = useRef(),
    last = useRef(null);
  const op = {
    Keşfet: "discover",
    Davet: "links",
    Mesajlar: "matches",
    Yönetim: "moderate",
  }[screen];
  async function load(after) {
    if (op === "discover" && !p.visible) return;
    try {
      D(await api(op, { after }));
      E("");
    } catch (e) {
      E(e.message);
    }
  }
  useEffect(() => {
    load();
    if (op === "matches" && !chat) {
      const t = setInterval(() => {
        if (!document.hidden) load();
      }, 90000);
      const reload = () => load();
      window.addEventListener("ikiva-refresh", reload);
      return () => {
        clearInterval(t);
        window.removeEventListener("ikiva-refresh", reload);
      };
    }
  }, [chat?.id]);
  useEffect(() => {
    if (!chat) return;
    let live = true;
    async function poll() {
      if (document.hidden) return;
      try {
        const { messages } = await api("messages", {
          id: chat.id,
          since: last.current || 0,
        });
        if (!live) return;
        M((old) =>
          [
            ...old.filter((m) => !messages.some((n) => n.id === m.id)),
            ...messages,
          ].sort((a, b) => a.id - b.id),
        );
      } catch (e) {
        if (live) {
          M([]);
          C(null);
          tell(e.message);
        }
      }
    }
    poll();
    window.addEventListener("ikiva-refresh", poll);
    let t = setInterval(poll, 60000);
    return () => {
      live = false;
      window.removeEventListener("ikiva-refresh", poll);
      clearInterval(t);
    };
  }, [chat?.id]);
  useEffect(() => {
    const end = msgs.at(-1)?.id;
    if (last.current !== end && thread.current)
      thread.current.scrollTop = thread.current.scrollHeight;
    last.current = end;
  }, [msgs]);
  function process(action, args = {}) {
    act(async () => {
      const r = await api(action, args);
      if (["like", "pass", "block"].includes(action)) {
        if (chat) {
          C(null);
          M([]);
        } else if (data.cards)
          D({ ...data, cards: data.cards.filter((x) => x.id !== args.id) });
        else await load();
        tell(
          r.paired
            ? "Eşleştiniz! Mesajlar bölümünden yazabilirsin."
            : action === "block"
              ? "Engellendi."
              : action === "like"
                ? "Beğenin kaydedildi."
                : "Geçtin.",
        );
      } else if (action === "report") {
        tell("Şikâyetin inceleme sırasına alındı.");
        R(null);
      } else {
        if (action === "accept") {
          token.current = "";
          J("");
          history.replaceState({}, "", "/?panel=1");
        }
        await load();
      }
    });
  }
  function safety(id) {
    return (
      <>
        <div className="row">
          <button
            className="quiet danger"
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  "Bu kişiyle iletişimi ve karşılaştırmayı kapatmak istiyor musun?",
                )
              )
                process("block", { id });
            }}
          >
            Engelle
          </button>
          <button
            className="quiet"
            onClick={() => R(reason === id ? null : id)}
          >
            Şikâyet et
          </button>
        </div>
        {reason === id && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              process("report", { id, reason: e.target.reason.value });
            }}
          >
            <label>
              Ne oldu? Yalnızca bu açıklama yönetime gider.
              <textarea name="reason" required minLength={3} maxLength={350} />
            </label>
            <button className="outline" disabled={busy}>
              Şikâyeti gönder
            </button>
          </form>
        )}
      </>
    );
  }
  if (op === "discover" && !p.visible)
    return (
      <div className="sheet stack">
        <Motif n={1} />
        <h2>Keşif kapalı</h2>
        <p>
          Görünür olmak için yaşam hedeflerinde ilişki amacını seç, ardından
          ayarlarda şehrini gir ve keşfi aç.
        </p>
        <button className="primary" onClick={() => go("Ayarlar")}>
          Ayarları aç
        </button>
      </div>
    );
  if (error)
    return (
      <div className="sheet stack">
        <p>{error}</p>
        <button className="outline" onClick={() => load()}>
          Tekrar dene
        </button>
      </div>
    );
  if (!data) return <p>Yükleniyor…</p>;
  if (op === "discover")
    return (
      <>
        <h2>Keşfet</h2>
        <p>
          Kesin tercihlerinizi karşılıklı sağlayan profiller. Her grupta önce
          uyum endeksi yüksek olanları görürsün.
        </p>
        {!data.cards.length && (
          <div className="sheet stack">
            <Motif n={1} />
            <h3>
              {data.after
                ? "Bu grupta başka öneri yok."
                : "Şimdilik yeni öneri yok."}
            </h3>
            <p>
              Yeni biri katıldığında tekrar bakabilir ya da tanıdığın biriyle
              karşılaştırma yapabilirsin.
            </p>
            <button className="outline" onClick={() => go("Davet")}>
              Davet oluştur
            </button>
          </div>
        )}
        {data.cards.map((q) => (
          <div className="sheet stack" key={q.id}>
            <div className="row">
              <Avatar q={q} />
              <div>
                <h3>
                  {q.name}, {q.age}
                </h3>
                <p>{q.city}</p>
              </div>
            </div>
            <p>{q.bio}</p>
            <strong>{q.tags}</strong>
            <Result result={q.result} />
            <div className="between">
              <button
                className="outline"
                disabled={busy}
                onClick={() => process("pass", { id: q.id })}
              >
                Geç
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() => process("like", { id: q.id })}
              >
                Beğen
              </button>
            </div>
            {safety(q.id)}
          </div>
        ))}
        {data.after && (
          <button
            onClick={() => {
              load(data.after);
              window.scrollTo(0, 0);
            }}
            className="outline"
          >
            Sonraki grup
          </button>
        )}
      </>
    );
  if (op === "links")
    return (
      <>
        <div className="sheet stack">
          <h2>Birlikte karşılaştır</h2>
          <p>
            Davet edilen kişi kabul ettiğinde takma adlarınız görünür. Davet
            sahibi de onayladığında güncel uyum özetiniz iki tarafa açılır. Ham
            yanıtlarınız gizli kalır. Bağlantı yedi gün geçerli. Özel yayında
            yalnızca siteye erişimi olanlar katılabilir.
          </p>
          {invite ? (
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                process("accept", { token: invite, consent: true })
              }
            >
              Adımı ve uyum özetimi paylaşmayı kabul et
            </button>
          ) : (
            <button
              className="primary"
              disabled={busy}
              onClick={() => process("invite")}
            >
              Yeni davet bağlantısı oluştur
            </button>
          )}
        </div>
        {data.list.map((l) => (
          <div className="sheet stack" key={l.token}>
            <small>
              Son gün · {new Date(l.expires).toLocaleDateString("tr")}
            </small>
            {!l.summary ? (
              <>
                <input
                  aria-label="Davet bağlantısı"
                  readOnly
                  onFocus={(e) => e.target.select()}
                  value={location.origin + "/#davet=" + l.token}
                />
                <button
                  className="outline"
                  onClick={() =>
                    act(async () => {
                      await navigator.clipboard.writeText(
                        location.origin + "/#davet=" + l.token,
                      );
                      tell("Bağlantı kopyalandı.");
                    })
                  }
                >
                  Bağlantıyı kopyala
                </button>
              </>
            ) : (
              <>
                <h3>{l.summary.name}</h3>
                {l.summary.result ? (
                  <Result result={l.summary.result} />
                ) : l.mine ? (
                  <button
                    className="primary"
                    onClick={() =>
                      process("confirm", { token: l.token, consent: true })
                    }
                  >
                    Karşılaştırmayı ve özet paylaşımını onayla
                  </button>
                ) : (
                  <p>Karşı tarafın onayı bekleniyor.</p>
                )}
                {safety(l.summary.id)}
              </>
            )}
            <button
              className="quiet"
              onClick={() => process("revoke", { token: l.token })}
            >
              Daveti ve paylaşımı iptal et
            </button>
          </div>
        ))}
      </>
    );
  if (op === "moderate")
    return (
      <>
        <h2>Moderasyon</h2>
        <IssueMember {...{ api, act, tell, busy }} />
        <p>
          {data.usage.accounts} hesap · {data.usage.visible || 0} keşif açık
        </p>
        {!data.queue.length && <p>Bekleyen şikâyet yok.</p>}
        {data.queue.map((q) => (
          <div className="sheet stack" key={q.id}>
            <small>{new Date(q.at).toLocaleDateString("tr")}</small>
            <p>{q.reason}</p>
            {q.state === "open" ? (
              <>
                <button
                  className="outline"
                  onClick={() =>
                    process("moderate", { id: q.id, state: "closed" })
                  }
                >
                  Kapat
                </button>
                <button
                  className="danger"
                  onClick={() =>
                    process("moderate", { id: q.id, state: "suspended" })
                  }
                >
                  Hesabı askıya al
                </button>
              </>
            ) : (
              <button
                onClick={() =>
                  process("moderate", { id: q.id, state: "restored" })
                }
              >
                Askıyı kaldır
              </button>
            )}
          </div>
        ))}
      </>
    );
  if (!chat)
    return (
      <div className="sheet stack">
        <h2>Mesajlar</h2>
        {!data.list.length && (
          <>
            <p>Karşılıklı beğendiğin kişiler burada görünür.</p>
            <button className="outline" onClick={() => go("Keşfet")}>
              Keşfe git
            </button>
          </>
        )}
        {data.list.map((q) => (
          <button
            className="module"
            key={q.id}
            onClick={() => {
              V("");
              M([]);
              C(q);
            }}
          >
            <span>
              <Avatar q={q} />
              {q.name}
            </span>
            <span>{q.unread ? q.unread + " yeni" : "Sohbeti aç"}</span>
          </button>
        ))}
      </div>
    );
  return (
    <div className="sheet stack">
      <div className="row">
        <button
          className="icon"
          aria-label="Konuşmalara dön"
          onClick={() => {
            C(null);
            M([]);
          }}
        >
          <ChevronLeft />
        </button>
        <Avatar q={chat} />
        <h3>{chat.name}</h3>
      </div>
      <div className="thread stack" ref={thread}>
        {msgs.length >= 60 && (
          <button
            className="link"
            onClick={() =>
              act(async () => {
                let r = await api("messages", {
                  id: chat.id,
                  before: msgs[0].id,
                });
                if (!r.messages.length) tell("Konuşmanın başındasın.");
                else M((m) => [...r.messages, ...m]);
              })
            }
          >
            Önceki mesajlar
          </button>
        )}
        {!msgs.length && (
          <button
            className="outline"
            onClick={() =>
              V(
                chat.common[0]
                  ? chat.common[0] + " ilgini nasıl çekmeye başladı?"
                  : "Son zamanlarda seni en çok ne heyecanlandırdı?",
              )
            }
          >
            Sohbet başlatıcı öner
          </button>
        )}
        {msgs.map((m) => (
          <div key={m.id} className={"bubble " + (m.mine ? "mine" : "")}>
            {m.body}
            <small>
              {new Date(m.at).toLocaleString("tr", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
          </div>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          act(async () => {
            await api("send", { id: chat.id, body });
            V("");
            const r = await api("messages", {
              id: chat.id,
              since: last.current || 0,
            });
            M((old) => [
              ...old.filter((m) => !r.messages.some((x) => x.id === m.id)),
              ...r.messages,
            ]);
          });
        }}
      >
        <input
          aria-label="Mesaj"
          value={body}
          onChange={(e) => V(e.target.value)}
          placeholder="Mesaj yaz…"
          maxLength={1200}
          required
        />
        <button className="primary" disabled={busy || !body.trim()}>
          Gönder
        </button>
      </form>
      {safety(chat.id)}
      {chat.feedback && (
        <details>
          <summary>İsteğe bağlı değerlendirme</summary>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              let f = new FormData(e.target);
              act(async () => {
                await api("feedback", {
                  id: chat.id,
                  stage: +f.get("stage"),
                  data: {
                    met: f.has("met"),
                    fit: +f.get("fit"),
                    communication: +f.get("communication"),
                  },
                });
                tell("Değerlendirmen kaydedildi.");
              });
            }}
          >
            <label>
              Dönem
              <select name="stage">
                {[0, 7, 30, 90, 180]
                  .filter((x) => x <= chat.days)
                  .map((x) => (
                    <option value={x} key={x}>
                      {x ? x + ". gün" : "İlk izlenim"}
                    </option>
                  ))}
              </select>
            </label>
            <label className="check">
              <input type="checkbox" name="met" />
              Buluştuk
            </label>
            <label>
              Algıladığın uyum · 1–5
              <input name="fit" type="number" required min="1" max="5" />
            </label>
            <label>
              İletişim kalitesi · 1–5
              <input
                name="communication"
                type="number"
                required
                min="1"
                max="5"
              />
            </label>
            <button className="outline">Kaydet</button>
          </form>
        </details>
      )}
    </div>
  );
}
