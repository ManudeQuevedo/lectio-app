import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {GET} from "../app/api/auth/native-captcha/route.js";

test("native CAPTCHA requires a valid public site key, handles callback and refresh safely", async () => {
  const old = process.env.LECTIO_TURNSTILE_SITE_KEY;
  const base = "https://melior.live/api/auth/native-captcha";
  try {
    delete process.env.LECTIO_TURNSTILE_SITE_KEY;
    let res = GET(new Request(base));
    assert.equal(res.status, 503);
    assert.match(await res.text(), /send\("error"\)/);

    process.env.LECTIO_TURNSTILE_SITE_KEY = "0xTestSiteKey123456789";
    res = GET(new Request(base+"?lang=es&theme=dark"));
    assert.equal(res.status, 200);
    assert.match(res.headers.get("cache-control"), /no-store/);
    assert.match(res.headers.get("content-security-policy"), /frame-ancestors 'none'/);
    let html = await res.text();
    assert.match(html, /<html lang="es">/);
    assert.match(html, /theme: "dark"/);

    const source = html.match(/<script nonce="[^"]+">([\s\S]*?)<\/script>/)[1];
    const messages = [];
    let widget;
    const window = {
      webkit: {messageHandlers: {meliorCaptcha: {postMessage: msg => messages.push(msg)}}},
      turnstile: {render: (_, opts) => { widget = opts; }}
    };
    const document = {createElement: () => ({}), head: {append: () => {}}};
    vm.runInNewContext(source, {window, document});
    window.meliorTurnstileReady();
    assert.equal(messages[0].type, "loaded");
    widget.callback("synthetic-token");
    assert.equal(messages[1].token, "synthetic-token");
    widget["error-callback"]();
    assert.equal(messages[2].type, "error");
    assert.equal(widget["refresh-expired"], "auto");
    assert.equal(widget["refresh-timeout"], "auto");

    res = GET(new Request(base+"?lang=%3Cscript%3E&theme=%3Cscript%3E"));
    html = await res.text();
    assert.match(html, /<html lang="en">/);
    assert.doesNotMatch(html, /<script>/);
    process.env.LECTIO_TURNSTILE_SITE_KEY = '"><script>alert(1)</script>';
    res = GET(new Request(base));
    assert.equal(res.status, 503);
    assert.doesNotMatch(await res.text(), /alert\(1\)/);
  } finally {
    if (old === undefined) delete process.env.LECTIO_TURNSTILE_SITE_KEY;
    else process.env.LECTIO_TURNSTILE_SITE_KEY = old;
  }
});
