// VDS only. Neither this module nor the SMTP settings are bundled into the browser/Worker.
import nodemailer from "nodemailer";

const address = "noreply@ikiva.com.tr";
const identity = Object.freeze({ name: "İkiva", address });
const domainPattern =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const localPattern =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/i;
const publicText = (s) =>
  typeof s === "string" &&
  s.trim().length >= 24 &&
  s.length <= 1600 &&
  !/[\x00-\x1f\x7f<>]/.test(s);
const field = (s, n) =>
  typeof s === "string" &&
  s.trim().length > 0 &&
  s.length <= n &&
  !/[\x00-\x1f\x7f]/.test(s);

const purposes = {
  tr: {
    signup: [
      "E-postanı doğrula",
      "Yeni hesabını oluşturmak için bu kodu İkiva’daki doğrulama ekranına gir.",
    ],
    claim: [
      "Misafir profilini hesabına bağla",
      "Misafir profilini kalıcı hesaba dönüştürmek için bu kodu İkiva’ya gir.",
    ],
    link: [
      "E-posta adresini hesabına ekle",
      "Bu adresi mevcut hesabına bağlamak için kodu İkiva’daki doğrulama ekranına gir.",
    ],
    reset: [
      "Şifreni yenile",
      "Yeni bir şifre belirlemek için bu kodu İkiva’daki şifre yenileme ekranına gir.",
    ],
  },
  en: {
    signup: [
      "Verify your email",
      "Enter this code on the verification screen in İkiva to create your account.",
    ],
    claim: [
      "Keep your guest profile",
      "Enter this code in İkiva to turn your guest profile into an account.",
    ],
    link: [
      "Add this email to your account",
      "Enter this code on the verification screen in İkiva to link this address to your account.",
    ],
    reset: [
      "Reset your password",
      "Enter this code on the password reset screen in İkiva to choose a new password.",
    ],
  },
};

// Only a validated six-digit string is interpolated into the templates. Do not spread
// caller objects here: usernames, responses, profile data and options never enter SMTP.
function message({ to, code, purpose, lang }) {
  const ui = lang === "en" ? "en" : "tr";
  const parts = typeof to === "string" ? to.split("@") : [];
  if (
    parts.length !== 2 ||
    to.length > 254 ||
    parts[0].length > 64 ||
    !localPattern.test(parts[0]) ||
    !domainPattern.test(parts[1]) ||
    /\s/.test(to) ||
    typeof code !== "string" ||
    !/^\d{6}$/.test(code) ||
    !Object.hasOwn(purposes[ui], purpose)
  )
    throw new Error("MAIL_INPUT_INVALID");
  const [title, instructions] = purposes[ui][purpose];
  const expires =
    ui === "en"
      ? "Single use · Valid for 10 minutes"
      : "Tek kullanımlık · 10 dakika geçerli";
  const safety =
    ui === "en"
      ? "Do not share this code with anyone. If you did not request it, you can ignore this email."
      : "Bu kodu kimseyle paylaşma. Bu işlemi sen başlatmadıysan e-postayı yok sayabilirsin.";
  const subject = "İkiva · " + title;
  const text = [subject, instructions, code, expires, safety].join("\n\n");
  const html = `<!doctype html><html lang="${ui}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#f4f2ee;color:#171513;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border:1px solid #dcd7d0;border-radius:16px"><tr><td style="padding:24px;background:#0b0b0b;border-radius:16px 16px 0 0;color:#ff5b14;font-size:26px;font-weight:bold">İkiva</td></tr><tr><td style="padding:26px 24px"><h1 style="font-size:23px;margin:0 0 12px">${title}</h1><p style="font-size:16px;line-height:1.55;margin:0 0 20px">${instructions}</p><p dir="ltr" style="display:inline-block;margin:0;padding:12px 15px;background:#fff1e9;color:#22160f;border-radius:8px;font:bold 29px monospace;letter-spacing:3px">${code}</p><p style="font-size:14px;color:#514a46;margin:10px 0 20px">${expires}</p><p style="font-size:14px;line-height:1.5;margin:0;border-top:1px solid #ded9d3;padding-top:16px">${safety}</p></td></tr></table></td></tr></table></body></html>`;
  return {
    from: { ...identity },
    to: { address: to },
    envelope: { from: address, to: [to] },
    subject,
    text,
    html,
    headers: {
      "Auto-Submitted": "auto-generated",
      "X-Auto-Response-Suppress": "All",
    },
    disableFileAccess: true,
    disableUrlAccess: true,
  };
}

export function createMailTransport(env) {
  if (env.EMAIL_AUTH !== "on") return null;
  const host = env.SMTP_HOST,
    port = env.SMTP_PORT;
  if (
    typeof host !== "string" ||
    !domainPattern.test(host) ||
    /\s/.test(host) ||
    !["465", "587"].includes(port) ||
    !field(env.SMTP_USER, 320) ||
    !field(env.SMTP_PASS, 4096) ||
    !publicText(env.MAIL_PROVIDER_NOTICE_TR) ||
    !publicText(env.MAIL_PROVIDER_NOTICE_EN)
  )
    return null;
  const secure = port === "465";
  const smtp = nodemailer.createTransport({
    host,
    port: Number(port),
    secure,
    requireTLS: !secure,
    ignoreTLS: false,
    tls: { minVersion: "TLSv1.2", rejectUnauthorized: true, servername: host },
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    logger: false,
    debug: false,
    pool: false,
    disableFileAccess: true,
    disableUrlAccess: true,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    dnsTimeout: 6000,
    name: "ikiva.com.tr",
  });
  let pending = 0;
  return Object.freeze({
    providerNotice: Object.freeze({
      tr: env.MAIL_PROVIDER_NOTICE_TR.trim(),
      en: env.MAIL_PROVIDER_NOTICE_EN.trim(),
    }),
    // This verifies the relay connection + credentials, NOT delivery or spam placement.
    async verify() {
      try {
        await smtp.verify();
        return true;
      } catch {
        throw new Error("MAIL_TRANSPORT_UNAVAILABLE");
      }
    },
    async send(data) {
      const prepared = message(data);
      if (pending >= 4) throw new Error("MAIL_TRANSPORT_UNAVAILABLE");
      ++pending;
      try {
        const info = await smtp.sendMail(prepared);
        if (
          !Array.isArray(info.accepted) ||
          info.accepted.length !== 1 ||
          info.rejected?.length
        )
          throw new Error("NO_ACCEPTED_RECIPIENT");
      } catch {
        // SMTP response text may echo private addresses, server identifiers or authentication hints.
        // Never propagate it, and do not log the original exception, envelope, body or code.
        throw new Error("MAIL_TRANSPORT_UNAVAILABLE");
      } finally {
        --pending;
      }
    },
  });
}
