import {randomBytes} from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The native app receives only a single-use Turnstile token. Neither account
// credentials nor the server-side CAPTCHA secret ever enter this page.
export function GET(request) {
  const query = new URL(request.url).searchParams;
  const lang = query.get("lang") === "es" ? "es" : "en";
  const theme = query.get("theme") === "dark" ? "dark" : "light";
  // The feedback endpoint only accepts challenges issued with its own action.
  const action = query.get("action") === "feedback" ? "feedback" : "";
  const key = process.env.LECTIO_TURNSTILE_SITE_KEY || "";
  const configured = /^0x[A-Za-z0-9_-]{10,100}$/.test(key);
  const nonce = randomBytes(18).toString("base64");
  const text = lang === "es"
    ? "Verificación de seguridad no disponible."
    : "Security verification unavailable.";
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Melior — Security verification</title>
<style nonce="${nonce}">
html {color-scheme:${theme};background:transparent}
body {margin:0;padding:12px 8px;font:15px -apple-system,BlinkMacSystemFont,sans-serif;color:${theme === "dark" ? "#edf7f1" : "#193642"}}
#challenge {width:100%;display:flex;justify-content:center}
</style>
</head>
<body>
<div id="challenge" aria-label="Security verification">${configured ? "" : text}</div>
<script nonce="${nonce}">
(() => {
  const send = (type, token) => {
    const bridge = window.webkit?.messageHandlers?.meliorCaptcha;
    if (bridge) bridge.postMessage(token ? {type, token} : {type});
  };
  ${configured ? `
  window.meliorTurnstileReady = () => {
    try {
      window.turnstile.render("#challenge", {
        sitekey: ${JSON.stringify(key)},${action ? `\n        action: ${JSON.stringify(action)},` : ""}
        theme: ${JSON.stringify(theme)},
        language: ${JSON.stringify(lang)},
        size: "flexible",
        retry: "auto",
        "refresh-expired": "auto",
        "refresh-timeout": "auto",
        callback: token => send("token", token),
        "error-callback": () => { send("error"); },
        "unsupported-callback": () => send("error")
      });
      send("loaded");
    } catch { send("error"); }
  };
  const script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=meliorTurnstileReady";
  script.async = true;
  script.onerror = () => send("error");
  document.head.append(script);
  ` : 'send("error");'}
})();
</script>
</body></html>`;
  return new Response(html, {
    status: configured ? 200 : 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": [
        "default-src 'none'",
        "script-src 'nonce-" + nonce + "' https://challenges.cloudflare.com",
        "style-src 'unsafe-inline'",
        "frame-src https://challenges.cloudflare.com",
        "connect-src https://challenges.cloudflare.com",
        "base-uri 'none'",
        "form-action 'none'",
        "frame-ancestors 'none'"
      ].join("; ")
    }
  });
}
