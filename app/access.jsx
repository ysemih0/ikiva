import { useState, useEffect } from "react";
import { derive } from "../core/password.mjs";
const hex = (b) =>
  Array.from(new Uint8Array(b), (n) => n.toString(16).padStart(2, "0")).join(
    "",
  );
export function Setup({ enable, api, login }) {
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
  const [id, set] = useState("");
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
      <section className="sheet stack">
        <h2>Yönetim</h2>
        <p>
          Üyelik davetlerini ve şikâyetleri yönetmek için yönetici hesabınla
          giriş yap.
        </p>
        <button className="primary" onClick={login}>
          Yönetici girişi
        </button>
      </section>
    );
  return (
    <section className="sheet stack">
      <h2>Yönetici kurulumu</h2>
      <p>
        Bu sekmeyi açık tut. Aşağıdaki herkese açık parmak izini proje
        yöneticisine ilet. Onaydan sonra aynı sekmeden hesap oluştur. Parolanı
        ve kurtarma anahtarını kimseyle paylaşma.
      </p>
      <code className="secretKey">{id}</code>
      <button
        className="outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(id);
            copy("Kopyalandı");
          } catch {
            copy("Yukarıdaki metni basılı tutarak kopyala");
          }
        }}
      >
        {copied || "Parmak izini kopyala"}
      </button>
      <p role="status">
        {!status
          ? "Yetki kontrol ediliyor…"
          : status.error
            ? "Bağlantı kurulamadı."
            : status.approved
              ? "Bu sekme onaylandı. Yönetici hesabını oluşturabilirsin."
              : !status.configured
                ? "Sunucuda henüz yönetici onayı yok."
                : "Bu sekmenin parmak izi sunucudakiyle eşleşmiyor. İlk sekmeye dön veya yukarıdaki yeni parmak izini ilet."}
      </p>
      {status?.approved ? (
        <button
          className="primary"
          onClick={() => enable(sessionStorage.ikivaSetup)}
        >
          Hesap oluşturmaya geç
        </button>
      ) : (
        <button
          disabled={!id || !status}
          className="primary"
          onClick={() => verify(id)}
        >
          Onayı tekrar kontrol et
        </button>
      )}
      {!status?.registered && (
        <button className="link" onClick={login}>
          Hesabım var, giriş yap
        </button>
      )}
    </section>
  );
}
export function KeyCard({ value, done }) {
  return (
    <section className="sheet stack" role="status">
      <div className="eyebrow">Hesap güvenliği</div>
      <h2>Kurtarma anahtarını sakla</h2>
      <p>
        Bu anahtarı yalnız şimdi görebilirsin. Kullanıcı adınla birlikte bir
        parola yöneticisine kaydet. Anahtarı bilen biri şifreni değiştirebilir.
        Önceki anahtar artık geçersiz.
      </p>
      <code className="secretKey">{value}</code>
      <button
        className="outline"
        onClick={() => navigator.clipboard.writeText(value)}
      >
        Anahtarı kopyala
      </button>
      <button className="primary" onClick={done}>
        Kaydettim, devam et
      </button>
    </section>
  );
}
export function Reset({ api, act, busy, rotate = false, cancel }) {
  const [key, set] = useState("");
  if (key)
    return <KeyCard value={key} done={() => location.replace("/?panel=1")} />;
  return (
    <form
      className="sheet stack"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        act(async () => {
          const username = f.get("username").trim().toLowerCase();
          const { salt } = await api("salt", { username });
          const proof = await derive(f.get("password"), salt);
          const r = await api(rotate ? "rotate" : "recover", {
            username,
            proof,
            recovery: f.get("recovery")?.trim().toLowerCase(),
          });
          set(r.recovery);
        });
      }}
    >
      <h3>{rotate ? "Yeni kurtarma anahtarı" : "Şifremi unuttum"}</h3>
      <p>
        İşlemden sonra tüm oturumlar kapanır. Yeni anahtarını kaydet ve yeniden
        giriş yap.
      </p>
      <label>
        Kullanıcı adı
        <input required name="username" autoComplete="username" />
      </label>
      {!rotate && (
        <label>
          Kurtarma anahtarı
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
        {rotate ? "Mevcut şifre" : "Yeni şifre"}
        <input
          name="password"
          type="password"
          minLength={12}
          maxLength={128}
          required
          autoComplete={rotate ? "current-password" : "new-password"}
        />
      </label>
      <button disabled={busy} className="primary">
        {rotate ? "Anahtarı yenile ve çıkış yap" : "Şifreyi değiştir"}
      </button>
      {!rotate && (
        <button className="link" type="button" onClick={cancel}>
          Girişe dön
        </button>
      )}
    </form>
  );
}

export function IssueMember({ act, api, busy, tell }) {
  const [link, update] = useState("");
  return (
    <section className="sheet stack">
      <h3>Yeni üye oluştur</h3>
      <p>
        Kapalı test için tek kişilik bağlantı oluştur. Bağlantıyı yalnızca
        güvendiğin bir yetişkine gönder. Şifresini kendisi belirler. Kurgusal
        bilgilerle deneme içindir.
      </p>
      {link && (
        <>
          <label>
            24 saat geçerli · Tek kullanım
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
          <button
            className="primary"
            onClick={() =>
              act(async () => {
                await navigator.clipboard.writeText(link);
                tell("Davet bağlantısı kopyalandı.");
              })
            }
          >
            Bağlantıyı kopyala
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
        {link ? "Başka bir davet oluştur" : "Üyelik daveti oluştur"}
      </button>
    </section>
  );
}
