import test from "node:test";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import { createMailTransport } from "../server/mail-transport.mjs";

const settings = {
  EMAIL_AUTH: "on",
  SMTP_HOST: "smtp.test.invalid",
  SMTP_PORT: "587",
  SMTP_USER: "dedicated-sender",
  SMTP_PASS: "fixture-password-not-in-use",
  MAIL_PROVIDER_NOTICE_TR:
    "Test girdisi: yalnız izole doğrulama için kullanılır.",
  MAIL_PROVIDER_NOTICE_EN: "Test fixture: not an actual provider disclosure.",
};
const mail = {
  to: "test+tag@example.invalid",
  code: "012034",
  purpose: "signup",
  lang: "tr",
};

test("kapalı veya hatalı ayar SMTP bağlantısı oluşturmaz ve sır döndürmez", (t) => {
  const mock = t.mock.method(nodemailer, "createTransport", () => {
    throw Error("not expected");
  });
  for (const patch of [
    { EMAIL_AUTH: "off" },
    { EMAIL_AUTH: undefined },
    { SMTP_PORT: "25" },
    { SMTP_PORT: "587.0" },
    { SMTP_HOST: "smtp://example.com" },
    { SMTP_USER: "" },
    { SMTP_PASS: "" },
    { MAIL_PROVIDER_NOTICE_TR: "" },
    { MAIL_PROVIDER_NOTICE_EN: "<placeholder>" },
  ])
    assert.equal(createMailTransport({ ...settings, ...patch }), null);
  assert.equal(mock.mock.callCount(), 0);
});

test("465 TLS veya 587 zorunlu STARTTLS; sertifika doğrulaması ve gizli loglar", async (t) => {
  const calls = [];
  t.mock.method(nodemailer, "createTransport", (options) => {
    calls.push(options);
    return { verify: async () => true };
  });
  for (const port of ["465", "587"]) {
    const transport = createMailTransport({ ...settings, SMTP_PORT: port });
    assert.equal(await transport.verify(), true);
    assert.deepEqual(Object.keys(transport.providerNotice).sort(), [
      "en",
      "tr",
    ]);
  }
  assert.deepEqual(
    calls.map((x) => [x.port, x.secure, x.requireTLS]),
    [
      [465, true, false],
      [587, false, true],
    ],
  );
  for (const item of calls) {
    assert.equal(item.tls.minVersion, "TLSv1.2");
    assert.equal(item.tls.rejectUnauthorized, true);
    assert.equal(item.tls.servername, "smtp.test.invalid");
    assert.equal(item.ignoreTLS, false);
    assert.equal(item.logger, false);
    assert.equal(item.debug, false);
    assert.equal(item.disableUrlAccess, true);
  }
});

test("tüm amaçlar için TR/EN metin ve HTML; tek alıcı, sıfır izleme/gizli profil içeriği", async (t) => {
  const output = [];
  t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: async (msg) => {
      output.push(msg);
      return { accepted: [mail.to], rejected: [] };
    },
  }));
  const transport = createMailTransport(settings);
  for (const purpose of ["signup", "claim", "link", "reset"])
    for (const lang of ["tr", "en"])
      await transport.send({
        ...mail,
        purpose,
        lang,
        name: "SENSITIVE_PROFILE_CANARY",
        answers: { "2-0": 5 },
        address: "SENSITIVE_PROFILE_CANARY",
        attachments: ["SENSITIVE_PROFILE_CANARY"],
      });
  assert.equal(output.length, 8);
  for (const [i, msg] of output.entries()) {
    assert.deepEqual(msg.envelope, {
      from: "noreply@ikiva.com.tr",
      to: [mail.to],
    });
    assert.deepEqual(msg.to, { address: mail.to });
    assert.equal(msg.from.address, "noreply@ikiva.com.tr");
    assert.deepEqual(
      Object.keys(msg).filter((k) =>
        ["bcc", "cc", "attachments", "alternatives", "icalEvent"].includes(k),
      ),
      [],
    );
    assert.match(msg.text, /012034/);
    assert.match(msg.html, /012034/);
    assert.doesNotMatch(msg.subject, /012034/);
    assert.doesNotMatch(msg.html, /https?:|<img|<script|<iframe|href=|url\(/i);
    assert.doesNotMatch(JSON.stringify(msg), /SENSITIVE_PROFILE_CANARY|2-0/);
    assert.match(msg.text, i % 2 ? /10 minutes/ : /10 dakika/);
  }
});

test("posta arayüzü tek alıcı, sabit şablon, altı rakam dışında girdi kabul etmez", async (t) => {
  const smtp = t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: async () => assert.fail("no send"),
  }));
  const transport = createMailTransport(settings);
  for (const patch of [
    { to: "Display <one@example.com>" },
    { to: "one@example.com, two@example.com" },
    { to: "one@example.com\r\n" },
    { to: "x@no_domain.example" },
    { code: "01234" },
    { code: 123456 },
    { purpose: "__proto__" },
  ])
    await assert.rejects(transport.send({ ...mail, ...patch }), {
      message: "MAIL_INPUT_INVALID",
    });
  assert.equal(smtp.mock.callCount(), 1);
});

test("relay yanıtı sızmaz; kabul edilmemiş mesaj teslim edildi sayılmaz", async (t) => {
  let state = "error";
  t.mock.method(nodemailer, "createTransport", () => ({
    verify: async () => {
      throw Error("SENSITIVE_SERVER_RESPONSE");
    },
    sendMail: async () => {
      if (state === "error") throw Error("SENSITIVE_SERVER_RESPONSE");
      return { accepted: [], rejected: [mail.to] };
    },
  }));
  const transport = createMailTransport(settings);
  await assert.rejects(transport.verify(), {
    message: "MAIL_TRANSPORT_UNAVAILABLE",
  });
  await assert.rejects(transport.send(mail), {
    message: "MAIL_TRANSPORT_UNAVAILABLE",
  });
  state = "rejected";
  await assert.rejects(transport.send(mail), {
    message: "MAIL_TRANSPORT_UNAVAILABLE",
  });
});

test("geçici SMTP yoğunluğu sınırlı; kuyruk ve kod biriktirmez", async (t) => {
  const releases = [];
  t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: () =>
      new Promise((resolve) =>
        releases.push(() => resolve({ accepted: [mail.to] })),
      ),
  }));
  const transport = createMailTransport(settings);
  const batch = Array.from({ length: 4 }, () => transport.send(mail));
  await assert.rejects(transport.send(mail), {
    message: "MAIL_TRANSPORT_UNAVAILABLE",
  });
  releases.splice(0).forEach((f) => f());
  await Promise.all(batch);
  const next = transport.send(mail);
  releases[0]();
  await next;
});
