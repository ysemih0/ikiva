import { useState, useEffect, useRef } from "react";
import { derive } from "../core/password.mjs";
import { t, home } from "./i18n";
const hex = (b) =>
  Array.from(new Uint8Array(b), (n) => n.toString(16).padStart(2, "0")).join(
    "",
  );
export function Setup({ enable, api, login }) {
  const [id, set] = useState("");
  const [copied, copy] = useState("");
  const [status, statusSet] = useState(null);
  async function verify(id) {
    statusSet(null);
    try {
      statusSet(await api("setupStatus", { fingerprint: id }));
    } catch {
      statusSet({ error: true });
    }
  }
  useEffect(() => {
    if (id) verify(id);
  }, [id]);
  useEffect(() => {
    let secret = sessionStorage.ikivaSetup;
    if (!secret)
      sessionStorage.ikivaSetup = secret = hex(
        crypto.getRandomValues(new Uint8Array(32)),
      );
    crypto.subtle
      .digest("SHA-256", new TextEncoder().encode(secret))
      .then((x) => set(hex(x)));
  }, []);
  if (status?.registered)
    return (
      <section className="panel stack">
        <h2>{t("Yönetim")}</h2>
        <p>
          {t(
            "Üyelik davetlerini ve şikâyetleri yönetmek için yönetici hesabınla giriş yap.",
          )}
        </p>
        <button className="primary" onClick={login}>
          {t("Yönetici girişi")}
        </button>
      </section>
    );
  return (
    <section className="panel stack">
      <h2>{t("Yönetici kurulumu")}</h2>
      <p>
        {t(
          "Bu sekmeyi açık tut. Aşağıdaki herkese açık parmak izini proje yöneticisine ilet. Onaydan sonra aynı sekmeden hesap oluştur. Parolanı ve kurtarma anahtarını kimseyle paylaşma.",
        )}
      </p>
      <code className="secretKey">{id}</code>
      <button
        className="outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(id);
            copy(t("Kopyalandı"));
          } catch {
            copy(t("Yukarıdaki metni basılı tutarak kopyala"));
          }
        }}
      >
        {copied || t("Parmak izini kopyala")}
      </button>
      <p role="status">
        {!status
          ? t("Yetki kontrol ediliyor…")
          : status.error
            ? t("Bağlantı kurulamadı.")
            : status.approved
              ? t("Bu sekme onaylandı. Yönetici hesabını oluşturabilirsin.")
              : !status.configured
                ? t("Sunucuda henüz yönetici onayı yok.")
                : t(
                    "Bu sekmenin parmak izi sunucudakiyle eşleşmiyor. İlk sekmeye dön veya yukarıdaki yeni parmak izini ilet.",
                  )}
      </p>
      {status?.approved ? (
        <button
          className="primary"
          onClick={() => enable(sessionStorage.ikivaSetup)}
        >
          {t("Hesap oluşturmaya geç")}
        </button>
      ) : (
        <button
          disabled={!id || !status}
          className="primary"
          onClick={() => verify(id)}
        >
          {t("Onayı tekrar kontrol et")}
        </button>
      )}
      {!status?.registered && (
        <button className="link" onClick={login}>
          {t("Hesabım var, giriş yap")}
        </button>
      )}
    </section>
  );
}
export function KeyCard({ value, done }) {
  const field = useRef(null);
  const [copyStatus, setCopyStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopyStatus(t("Kopyalandı"));
    } catch {
      field.current?.focus();
      field.current?.select();
      setCopyStatus(t("Otomatik kopyalanamadı. Seçili anahtarı kopyala."));
    }
  }
  return (
    <section className="panel stack">
      <div className="kicker">{t("Hesap güvenliği")}</div>
      <h2>{t("Kurtarma anahtarını sakla")}</h2>
      <p>
        {t(
          "Bu anahtarı yalnız şimdi görebilirsin. Kullanıcı adınla birlikte bir parola yöneticisine kaydet. Anahtarı bilen biri şifreni değiştirebilir. Önceki anahtar artık geçersiz.",
        )}
      </p>
      <textarea
        ref={field}
        className="secretKey"
        aria-label={t("Kurtarma anahtarı")}
        autoComplete="off"
        spellCheck={false}
        readOnly
        rows={3}
        value={value}
        onFocus={(e) => e.currentTarget.select()}
      />
      <button className="outline" type="button" onClick={copy}>
        {t("Anahtarı kopyala")}
      </button>
      {copyStatus && (
        <p className="small muted" role="status">
          {copyStatus}
        </p>
      )}
      <button className="primary" onClick={done}>
        {t("Kaydettim, devam et")}
      </button>
    </section>
  );
}
export function Reset({ api, act, busy, rotate = false, cancel }) {
  const [key, set] = useState("");
  const [submitting, setSubmitting] = useState(false);
  if (key)
    return (
      <KeyCard
        value={key}
        done={() => (cancel ? cancel() : location.replace(home()))}
      />
    );
  return (
    <form
      className="panel stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (busy || submitting) return;
        const f = new FormData(e.currentTarget);
        setSubmitting(true);
        act(async () => {
          try {
            const username = f.get("username").trim().toLowerCase();
            const { salt } = await api("salt", { username });
            const proof = await derive(f.get("password"), salt);
            const r = await api(rotate ? "rotate" : "recover", {
              username,
              proof,
              recovery: f.get("recovery")?.trim().toLowerCase(),
            });
            set(r.recovery);
          } finally {
            setSubmitting(false);
          }
        });
      }}
    >
      <h3>{rotate ? t("Yeni kurtarma anahtarı") : t("Şifremi unuttum")}</h3>
      <p>
        {t(
          "İşlemden sonra tüm oturumlar kapanır. Yeni anahtarını kaydet ve yeniden giriş yap.",
        )}
      </p>
      <label>
        {t("Kullanıcı adı")}
        <input required name="username" autoComplete="username" />
      </label>
      {!rotate && (
        <label>
          {t("Kurtarma anahtarı")}
          <input
            name="recovery"
            required
            pattern="[0-9a-fA-F]{64}"
            type="password"
            autoComplete="off"
          />
        </label>
      )}
      <label>
        {rotate ? t("Mevcut şifre") : t("Yeni şifre")}
        <input
          name="password"
          type="password"
          minLength={8}
          maxLength={128}
          required
          autoComplete={rotate ? "current-password" : "new-password"}
        />
      </label>
      <button disabled={busy || submitting} className="primary">
        {rotate ? t("Anahtarı yenile ve çıkış yap") : t("Şifreyi değiştir")}
      </button>
      {!rotate && (
        <button
          className="link"
          type="button"
          onClick={cancel}
          disabled={busy || submitting}
        >
          {t("Girişe dön")}
        </button>
      )}
    </form>
  );
}

export function IssueMember({ act, api, busy, tell }) {
  const [link, update] = useState("");
  return (
    <section className="panel stack">
      <h3>{t("Yeni üye oluştur")}</h3>
      <p>
        {t(
          "Kapalı test için tek kişilik bağlantı oluştur. Bağlantıyı yalnızca güvendiğin bir yetişkine gönder. Şifresini kendisi belirler. Kurgusal bilgilerle deneme içindir.",
        )}
      </p>
      {link && (
        <>
          <label>
            {t("24 saat geçerli · Tek kullanım")}
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
          <button
            className="primary"
            onClick={() =>
              act(async () => {
                await navigator.clipboard.writeText(link);
                tell(t("Davet bağlantısı kopyalandı."));
              })
            }
          >
            {t("Bağlantıyı kopyala")}
          </button>
        </>
      )}
      <button
        disabled={busy}
        className={link ? "outline" : "primary"}
        onClick={() =>
          act(async () => {
            const { invitation } = await api("issueEnrollment");
            update(location.origin + "/kayit#uyelik=" + invitation);
          })
        }
      >
        {link ? t("Başka bir davet oluştur") : t("Üyelik daveti oluştur")}
      </button>
    </section>
  );
}
