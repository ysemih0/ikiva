import { useEffect, useRef, useState } from "react";
import { Mail } from "lucide-react";
import { derive } from "../core/password.mjs";
import { t, href } from "./i18n";
import { api } from "./api";
import "./email-auth.css";

// A single input accepts keyboard entry, paste and native one-time-code autofill.
// A code, proof or inbox address never goes in the URL or browser storage.
export function MailCode({
  email,
  submit,
  resend,
  cancel,
  busy,
  error,
  deadline,
  reset = false,
}) {
  const [code, setCode] = useState("");
  const [clock, setClock] = useState(Date.now);
  const input = useRef(null);
  useEffect(() => {
    setCode("");
    input.current?.focus();
    setClock(Date.now());
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [deadline]);
  const left = Math.max(0, Math.ceil((deadline - clock) / 1000));
  function send(e) {
    e.preventDefault();
    if (!busy && /^[0-9]{6}$/.test(code))
      submit(
        code,
        reset ? new FormData(e.currentTarget).get("password") : undefined,
      );
  }
  return (
    <div className="mail-step stack">
      <span className="mail-icon" aria-hidden="true">
        <Mail size={24} />
      </span>
      <div className="stack tight">
        <span className="kicker">{t("E-posta doğrulaması")}</span>
        <h2>{t("Gelen kutunu kontrol et")}</h2>
        <p className="mail-address">{email}</p>
        <p className="muted small">
          {t(
            "Bu adres için işlem yapılabiliyorsa 6 haneli bir kod gelir. Kod 10 dakika geçerli. Görünmüyorsa spam klasörüne de bak.",
          )}
        </p>
      </div>
      <form className="stack" onSubmit={send}>
        <label>
          {t("Doğrulama kodu")}
          <input
            ref={input}
            className="otp"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) =>
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
          />
        </label>
        {reset && <PasswordField reset />}
        {error && (
          <p className="mail-error" role="alert">
            {error}
          </p>
        )}
        <button className="primary wide" disabled={busy || code.length !== 6}>
          {busy ? t("Bekle…") : t("Kodu doğrula")}
        </button>
      </form>
      <div className="mail-controls">
        <button className="quiet" disabled={busy || left > 0} onClick={resend}>
          {left ? t("Yeni kod · {0} sn", [left]) : t("Yeni kod iste")}
        </button>
        <button
          type="button"
          className="quiet"
          disabled={busy}
          onClick={cancel}
        >
          {t("Geri dön")}
        </button>
      </div>
    </div>
  );
}

export function UsernameField() {
  return (
    <label>
      {t("Kullanıcı adı")}
      <input
        name="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        autoComplete="username"
        minLength={4}
        maxLength={26}
        pattern="[A-Za-z0-9_]{4,26}"
        title={t("4–26 karakter: harf, rakam, alt çizgi")}
        required
      />
    </label>
  );
}
export function PasswordField({ current = false, reset = false }) {
  return (
    <label>
      {reset ? t("Yeni şifre") : current ? t("Mevcut şifre") : t("Şifre")}
      <input
        name="password"
        type="password"
        minLength={8}
        maxLength={128}
        autoComplete={current ? "current-password" : "new-password"}
        required
      />
    </label>
  );
}
export function EmailField() {
  return (
    <label>
      {t("E-posta adresi")}
      <input
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={254}
        required
      />
    </label>
  );
}

// Store only the derived proof between steps. Losing this tab simply requires
// starting over; a challenge is never handed to a different browser or account.
export function MailAuth({
  purpose,
  username: account,
  fields,
  children,
  complete,
  onBusy,
  beforeFinish,
}) {
  const signup = purpose === "signup",
    claim = purpose === "claim",
    link = purpose === "link",
    reset = purpose === "reset";
  const [ticket, setTicket] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const draft = useRef(null),
    locked = useRef(false),
    first = useRef(null);
  useEffect(
    () => () => {
      draft.current = null;
    },
    [],
  );
  const run = async (fn) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    onBusy?.(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      locked.current = false;
      setBusy(false);
      onBusy?.(false);
    }
  };
  async function send() {
    const { proof, ...data } = draft.current;
    const r = await api("emailStart", {
      purpose,
      ...data,
      ...(link ? { proof } : {}),
    });
    setTicket({
      id: r.ticket,
      deadline: Date.now() + (r.retryAfter || 60) * 1000,
    });
  }
  async function start(e) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form);
    await run(async () => {
      const username = link
        ? account
        : String(f.get("username") || "")
            .trim()
            .toLowerCase();
      const email = String(f.get("email") || "").trim();
      const extra = fields?.(f) || {};
      const proof = reset
        ? undefined
        : await derive(
            f.get("password"),
            (await api("salt", { username })).salt,
          );
      draft.current = {
        ...extra,
        email,
        ...(username ? { username } : {}),
        ...(proof ? { proof } : {}),
      };
      if (signup) draft.current.name = username;
      await send();
      if (form.elements.password) form.elements.password.value = "";
    });
  }
  function finish(code, password) {
    return run(async () => {
      await beforeFinish?.();
      const data = draft.current;
      const r = await api("emailFinish", {
        purpose,
        ...data,
        ticket: ticket.id,
        code,
        ...(reset ? { password } : {}),
      });
      draft.current = null;
      setTicket(null);
      complete(r);
    });
  }
  function back() {
    setTicket(null);
    setError("");
    draft.current = null;
    requestAnimationFrame(() =>
      first.current?.querySelector("input:not([hidden])")?.focus(),
    );
  }
  return (
    <div>
      {ticket && (
        <MailCode
          {...{
            email: draft.current?.email,
            reset,
            busy,
            error,
            deadline: ticket.deadline,
          }}
          submit={finish}
          resend={() => run(send)}
          cancel={back}
        />
      )}
      <div hidden={!!ticket}>
        <form ref={first} className="stack" onSubmit={start}>
          <input name="website" hidden tabIndex={-1} autoComplete="off" />
          <EmailField />
          <a
            className="mail-privacy"
            href={href("privacy")}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("E-postam nasıl kullanılıyor?")}
          </a>
          {(signup || claim) && <UsernameField />}
          {!reset && <PasswordField current={link} />}
          {children}
          {error && !ticket && (
            <p className="mail-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="primary wide" disabled={busy}>
            {busy ? t("Bekle…") : t("Doğrulama kodu iste")}
          </button>
        </form>
      </div>
    </div>
  );
}
