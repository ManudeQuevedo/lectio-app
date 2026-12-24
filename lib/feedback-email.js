import { emailShell, paragraph, small, button, esc } from "./email-layout.js";

const INBOX = "support@melior.live";
const KINDS = { problem: "Problema", suggestion: "Sugerencia", comment: "Comentario" };
// Names come from account metadata the person controls: keep them to one short line.
const oneLine = v => String(v || "").replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim().slice(0, 80);

/** A draft addressed to the person, greeting them in the language they wrote in. */
export function replyLink({ email, name, locale }) {
  const at = email.lastIndexOf("@");
  const to = encodeURIComponent(email.slice(0, at)) + "@" + encodeURIComponent(email.slice(at + 1));
  const first = oneLine(name).split(" ")[0];
  const en = locale === "en";
  const greeting = (en ? "Hi" : "Hola") + (first ? " " + first : "") + ",";
  const subject = en ? "Your feedback about Melior" : "Tu comentario sobre Melior";
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(greeting + "\r\n\r\n")}`;
}

/**
 * The notice that reaches the support inbox. `email` is the reply address the person typed;
 * `accountEmail` is the signed-in account's, used (and labelled) only when they left it blank.
 */
export function feedbackNotification({ id, kind, message, name, username, email, accountEmail, pageUrl, locale, hasScreenshot, origin, from, to }) {
  const person = oneLine(name) || oneLine(username);
  const who = person || "Alguien sin sesión";
  const replyTo = email || accountEmail || "";
  const kindLabel = KINDS[kind] || kind;
  const subject = `[Melior · ${kindLabel}] ${who}: ${oneLine(message).slice(0, 60)}`;
  const contact = !replyTo ? "No dejó correo y no tenía sesión: no hay a quién responder."
    : email ? `Correo que dejó para respuesta: ${email}`
    : `No dejó correo de respuesta. Este es el de su cuenta: ${accountEmail}`;
  const meta = [
    username ? `Usuario: ${oneLine(username)}` : "",
    `Idioma: ${locale === "en" ? "inglés" : "español"}`,
    `Página: ${pageUrl || "-"}`,
    `ID: ${id}`
  ].filter(Boolean);
  const admin = new URL("/admin", origin).href;
  const reply = replyTo ? replyLink({ email: replyTo, name: person, locale }) : "";
  const shot = hasScreenshot ? `Adjuntó una captura. Ábrela en el panel de administración: ${admin}` : "";

  const body = paragraph(contact)
    + `<p style="margin:0 0 20px;padding:16px 18px;border-radius:14px;background:#eaf4ee;border:1px solid #d0e1d8;font-size:16px;line-height:1.7;color:#29433f;white-space:pre-wrap;overflow-wrap:anywhere">${esc(message).replace(/\r?\n/g, "<br>")}</p>`
    + (reply ? button(reply, `Responder a ${person.split(" ")[0] || "esta persona"}`) : "")
    + (shot ? small(shot) : "")
    + small(meta.join(" · "));

  return {
    from,
    to: [to || INBOX],
    reply_to: replyTo || undefined,
    subject,
    text: [`De: ${who}`, contact, `Tipo: ${kindLabel}`, "", message, "", ...(reply ? [`Responder: ${reply}`] : []), ...(shot ? [shot] : []), ...meta].join("\n"),
    html: emailShell({
      lang: "es",
      subject,
      preheader: oneLine(message).slice(0, 120),
      kicker: `Feedback · ${kindLabel}`,
      heading: `${who} te escribió.`,
      body,
      showHelp: false
    })
  };
}
