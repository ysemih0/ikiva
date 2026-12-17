import test from "node:test";
import assert from "node:assert/strict";
import { installController, platform } from "../app/install.mjs";
function setup(standalone = false) {
  const host = Object.assign(new EventTarget(), { navigator: { standalone } });
  const display = Object.assign(new EventTarget(), { matches: false });
  host.matchMedia = () => display;
  const ctl = installController(host);
  const send = (prompt) => {
    const event = Object.assign(
      new Event("beforeinstallprompt", { cancelable: true }),
      { prompt },
    );
    host.dispatchEvent(event);
    return event.defaultPrevented;
  };
  return { host, display, ctl, send };
}
test("manual fallback and dismissal consume prompt only once", async () => {
  const { ctl, send } = setup();
  assert.equal(await ctl.launch(), "manual");
  let count = 0;
  assert.ok(
    send(async () => {
      count++;
      return { outcome: "dismissed" };
    }),
  );
  const result = ctl.launch();
  assert.equal(ctl.status(), "busy");
  await ctl.launch();
  assert.equal(await result, "dismissed");
  assert.equal(count, 1);
  assert.equal(await ctl.launch(), "manual");
  send(async () => ({ outcome: "accepted" }));
  await ctl.launch();
  assert.equal(ctl.status(), "installed");
});
test("platform errors allow manual install and installed event hides CTA", async () => {
  const { host, ctl, send } = setup();
  send(() => {
    throw Error("Unavailable");
  });
  assert.equal(await ctl.launch(), "manual");
  host.dispatchEvent(new Event("appinstalled"));
  assert.equal(ctl.status(), "installed");
});
test("standalone and changes to display mode", () => {
  assert.equal(setup(true).ctl.status(), "installed");
  const { display, ctl } = setup();
  let count = 0;
  const unsubscribe = ctl.subscribe(() => count++);
  display.matches = true;
  display.dispatchEvent(new Event("change"));
  assert.equal(ctl.status(), "installed");
  unsubscribe();
  display.dispatchEvent(new Event("change"));
  assert.equal(count, 1);
});
test("platform-specific manual instructions", () => {
  for (const [userAgent, name] of [
    ["Android", "android"],
    ["iPhone", "ios"],
    ["Macintosh", "ios"],
    ["iPhone Instagram", "embedded"],
    ["Android; wv)", "embedded"],
    ["Linux", "desktop"],
  ])
    assert.equal(platform({ userAgent, maxTouchPoints: 5 }), name);
});
test("without matchMedia or browser install prompt, still show manual steps", async () => {
  const ctl = installController(
    Object.assign(new EventTarget(), { navigator: {} }),
  );
  assert.equal(ctl.status(), "manual");
  assert.equal(await ctl.launch(), "manual");
});
