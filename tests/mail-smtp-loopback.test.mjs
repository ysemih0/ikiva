// The real Nodemailer client talks ONLY to an ephemeral loopback fixture. Nothing
// leaves the machine; SMTP credentials / addresses are fictitious and never logged.
import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import tls from "node:tls";
import { once } from "node:events";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import nodemailer from "nodemailer";
import { createMailTransport } from "../server/mail-transport.mjs";

const cfg = {
  EMAIL_AUTH: "on",
  SMTP_PORT: "587",
  SMTP_HOST: "mail.test.invalid",
  SMTP_USER: "fixture-user",
  SMTP_PASS: "fixture-password",
  MAIL_PROVIDER_NOTICE_TR: "Yalnız bu izole testte kullanılan örnek bildirim.",
  MAIL_PROVIDER_NOTICE_EN: "A fixture notice used only in this isolated test.",
};

async function listen(t, server) {
  const sockets = new Set();
  server.on("connection", (s) => {
    sockets.add(s);
    s.on("close", () => sockets.delete(s));
    s.on("error", () => {});
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise((r) => server.close(r));
  });
  return server.address().port;
}
function setup(t, port, ca) {
  const actual = nodemailer.createTransport.bind(nodemailer);
  t.mock.method(nodemailer, "createTransport", (options) =>
    actual({
      ...options,
      host: "127.0.0.1",
      port,
      tls: { ...options.tls, ...(ca ? { ca } : {}) },
    }),
  );
}

test("gerçek SMTP istemcisi: STARTTLS sağlanmazsa oturum açmadan durur", async (t) => {
  const verbs = [];
  const port = await listen(
    t,
    net.createServer((s) => {
      s.write("220 fixture ESMTP\r\n");
      s.on("data", (chunk) => {
        for (const line of chunk.toString().trim().split(/\r?\n/)) {
          const verb = line.split(" ")[0].toUpperCase();
          verbs.push(verb);
          if (verb === "EHLO") s.write("250-fixture\r\n250 AUTH PLAIN\r\n");
          else if (verb === "STARTTLS") s.write("502 TLS unavailable\r\n");
          else s.end("221 bye\r\n");
        }
      });
    }),
  );
  setup(t, port);
  await assert.rejects(createMailTransport(cfg).verify(), {
    message: "MAIL_TRANSPORT_UNAVAILABLE",
  });
  assert.ok(verbs.includes("EHLO"));
  assert.ok(verbs.includes("STARTTLS"));
  assert.ok(!verbs.includes("AUTH"));
  assert.ok(!verbs.includes("MAIL"));
});

test("gerçek SMTP istemcisi: güvenilmeyen sertifikayı reddeder; güvenilen yerel TLS ile MIME ileti taşır", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ikiva-mail-tls-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const keyPath = join(dir, "key"),
    certPath = join(dir, "cert");
  const generation = spawnSync(
    "openssl",
    [
      "req",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-x509",
      "-sha256",
      "-days",
      "1",
      "-subj",
      "/CN=mail.test.invalid",
      "-addext",
      "subjectAltName=DNS:mail.test.invalid",
      "-keyout",
      keyPath,
      "-out",
      certPath,
    ],
    { stdio: "ignore" },
  );
  if (generation.error?.code === "ENOENT") {
    t.skip("loopback certificate fixture needs OpenSSL");
    return;
  }
  assert.equal(generation.status, 0);
  const cert = readFileSync(certPath),
    seen = [];
  const port = await listen(
    t,
    tls.createServer(
      { key: readFileSync(keyPath), cert, minVersion: "TLSv1.2" },
      (s) => {
        s.on("error", () => {});
        s.write("220 fixture ESMTP\r\n");
        let pending = "",
          data = false,
          body = "";
        s.on("data", (chunk) => {
          pending += chunk.toString();
          while (pending.includes("\r\n")) {
            const i = pending.indexOf("\r\n"),
              line = pending.slice(0, i);
            pending = pending.slice(i + 2);
            if (data) {
              if (line === ".") {
                data = false;
                seen.push(body);
                s.write("250 queued\r\n");
              } else body += line + "\r\n";
              continue;
            }
            const verb = line.split(" ")[0].toUpperCase();
            if (verb === "EHLO") s.write("250-fixture\r\n250 AUTH PLAIN\r\n");
            else if (verb === "AUTH") s.write("235 authenticated\r\n");
            else if (verb === "MAIL" || verb === "RCPT") s.write("250 ok\r\n");
            else if (verb === "DATA") {
              data = true;
              s.write("354 go\r\n");
            } else s.end("221 bye\r\n");
          }
        });
      },
    ),
  );
  setup(t, port);
  const env = { ...cfg, SMTP_PORT: "465" };
  await assert.rejects(createMailTransport(env).verify(), {
    message: "MAIL_TRANSPORT_UNAVAILABLE",
  });
  t.mock.restoreAll();
  setup(t, port, cert);
  const transport = createMailTransport(env);
  assert.equal(await transport.verify(), true);
  await transport.send({
    to: "fixture@example.invalid",
    code: "012034",
    purpose: "reset",
    lang: "en",
  });
  assert.equal(seen.length, 1);
  assert.match(seen[0], /multipart\/alternative/i);
  assert.match(seen[0], /Content-Type: text\/plain/i);
  assert.match(seen[0], /Content-Type: text\/html/i);
  assert.match(seen[0], /012034/);
  assert.match(seen[0], /noreply@ikiva.com.tr/);
});
