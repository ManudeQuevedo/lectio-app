import test from "node:test";
import assert from "node:assert/strict";
import { feedbackNotification, replyLink } from "../lib/feedback-email.js";

const base = { id: "1", kind: "problem", message: "No guarda <b>\nmi nota", name: "Ana López", username: "ana", email: "", accountEmail: "ana@example.com", pageUrl: "/", locale: "es", origin: "https://melior.live", from: "Melior <support@melior.live>" };

test("the notice names the sender, shows the message and links a greeted reply", () => {
  const mail = feedbackNotification(base);
  assert.deepEqual(mail.to, ["support@melior.live"]);
  assert.equal(mail.reply_to, "ana@example.com");
  assert.match(mail.subject, /Ana López/);
  assert.match(mail.html, /No guarda &lt;b&gt;<br>mi nota/);
  assert.match(mail.html, /Responder a Ana/);
  assert.match(mail.html, /el de su cuenta: ana@example\.com/);
});

test("the typed reply address wins and the draft greets in the sender's language", () => {
  assert.equal(feedbackNotification({ ...base, email: "other@example.com" }).reply_to, "other@example.com");
  assert.equal(replyLink({ email: "a+b?x@example.com", name: "Ana López", locale: "en" }),
    "mailto:a%2Bb%3Fx@example.com?subject=Your%20feedback%20about%20Melior&body=Hi%20Ana%2C%0D%0A%0D%0A");
});

test("without a session or address there is no reply button", () => {
  const mail = feedbackNotification({ ...base, name: "", username: "", accountEmail: "" });
  assert.equal(mail.reply_to, undefined);
  assert.doesNotMatch(mail.html, /mailto:/);
  assert.match(mail.subject, /Alguien sin sesión/);
});
