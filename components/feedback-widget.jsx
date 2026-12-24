"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { Camera, Check, Loader2, MessageSquarePlus, X } from "@/components/icons";
import { usePreferences } from "@/components/preferences";
import { FEEDBACK_KINDS, FEEDBACK_MESSAGE_MAX, FEEDBACK_SCREENSHOT_MAX_BYTES } from "@/lib/feedback";

const ALLOWED_UPLOADS = ["image/png", "image/jpeg", "image/webp"];

const IGNORE_ATTR = "data-feedback-ignore";

/** Drag-to-select overlay. Resolves with a viewport rect, or null on Esc/too small. */
function AreaSelector({ onDone, tip }) {
  const [rect, setRect] = useState(null);
  const start = useRef(null);

  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") onDone(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  const compute = (x, y) => ({
    x: Math.min(start.current.x, x),
    y: Math.min(start.current.y, y),
    w: Math.abs(x - start.current.x),
    h: Math.abs(y - start.current.y)
  });

  return (
    <div
      data-feedback-ignore=""
      className="fixed inset-0 z-[200] cursor-crosshair touch-none select-none"
      // The selection's own shadow dims the page once dragging starts.
      style={{ background: rect?.w ? "transparent" : "rgb(0 0 0 / 0.5)" }}
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { x: e.clientX, y: e.clientY };
        setRect({ x: e.clientX, y: e.clientY, w: 0, h: 0 });
      }}
      onPointerMove={e => { if (start.current) setRect(compute(e.clientX, e.clientY)); }}
      onPointerCancel={() => { start.current = null; setRect(null); }}
      onPointerUp={e => {
        if (!start.current) return;
        const r = compute(e.clientX, e.clientY);
        start.current = null;
        onDone(r.w > 12 && r.h > 12 ? r : null);
      }}
    >
      <p className="pointer-events-none absolute left-1/2 top-6 z-10 w-[min(92vw,420px)] -translate-x-1/2 rounded-lg bg-black/90 px-4 py-2 text-center text-sm text-white">
        {tip}
      </p>
      {rect && rect.w > 0 && (
        <div
          className="pointer-events-none absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]"
          style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
        />
      )}
    </div>
  );
}

/** Renders the chosen part of this page only; no screen-sharing permission, works on phones. */
async function captureArea(rect) {
  const { default: html2canvas } = await import("html2canvas-pro");
  const canvas = await html2canvas(document.documentElement, {
    x: rect.x + window.scrollX,
    y: rect.y + window.scrollY,
    width: rect.w,
    height: rect.h,
    windowWidth: document.documentElement.clientWidth,
    windowHeight: document.documentElement.clientHeight,
    scale: Math.min(window.devicePixelRatio || 1, 1600 / rect.w),
    useCORS: true,
    logging: false,
    backgroundColor: getComputedStyle(document.body).backgroundColor,
    ignoreElements: el => el.hasAttribute(IGNORE_ATTR)
  });
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) throw new Error("empty");
  return new File([blob], "screenshot.jpg", { type: "image/jpeg" });
}

/**
 * Feedback widget adapted from Noctra Studio.
 * Submits to `/api/feedback` with CSRF, honeypot, timing check, optional
 * screenshot (magic-byte verified server-side), and optional reply email.
 */
export default function FeedbackWidget({ accessToken = "", floating = true }) {
  const { language } = usePreferences();
  const say = (en, es) => (language === "es" ? es : en);

  const [open, setOpen] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | sending | done
  const [kind, setKind] = useState("problem");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [screenshot, setScreenshot] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [shotError, setShotError] = useState(false);

  const [siteKey,setSiteKey]=useState("");
  const [captchaReady,setCaptchaReady]=useState(false);
  const [captchaToken,setCaptchaToken]=useState("");
  const captchaNode=useRef(null),captchaWidget=useRef(null);
  useEffect(()=>{
    if(!open||status==="done"||!siteKey||!captchaReady||!captchaNode.current||!window.turnstile)return;
    const widget=window.turnstile.render(captchaNode.current,{sitekey:siteKey,action:"feedback",size:"flexible",language,callback:setCaptchaToken,"expired-callback":()=>setCaptchaToken(""),"error-callback":()=>setCaptchaToken("")});
    captchaWidget.current=widget;
    return()=>{window.turnstile?.remove(widget);captchaWidget.current=null;setCaptchaToken("")};
  },[open,status==="done",siteKey,captchaReady,language]);
  const csrf = useRef("");
  const openedAt = useRef(0);
  const previewRef = useRef(null);
  const textareaRef = useRef(null);
  const fileRef = useRef(null);
  const triggerRef = useRef(null);

  const setShot = useCallback(file => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = file ? URL.createObjectURL(file) : null;
    setScreenshot(file);
    setPreview(previewRef.current);
  }, []);

  useEffect(() => () => { if (previewRef.current) URL.revokeObjectURL(previewRef.current); }, []);

  const openPanel = useCallback(() => {
    setOpen(true);
    openedAt.current = Date.now();
    fetch("/api/csrf")
      .then(r => r.json())
      .then(d => { csrf.current = d.token || ""; setSiteKey(d.siteKey || ""); })
      .catch(() => {});
  }, []);

  const closePanel = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
    if (status === "done") {
      setMessage("");
      setEmail("");
      setShot(null);
      setKind("problem");
      setStatus("idle");
      setError("");
    }
  }, [status, setShot]);

  // Other parts of the page can open the form as a prefilled suggestion.
  useEffect(() => {
    const suggest = e => {
      setStatus("idle");
      setKind("suggestion");
      setMessage(current => current.trim() ? current : String(e.detail || ""));
      openPanel();
    };
    window.addEventListener("melior-suggest", suggest);
    return () => window.removeEventListener("melior-suggest", suggest);
  }, [openPanel]);

  useEffect(() => {
    if (open && !selecting) textareaRef.current?.focus();
  }, [open, selecting]);

  useEffect(() => {
    if (!open || selecting || capturing) return;
    const onKey = e => { if (e.key === "Escape") closePanel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, selecting, capturing, closePanel]);

  const handleArea = useCallback(async rect => {
    setSelecting(false);
    if (!rect) return;
    setCapturing(true);
    setShotError(false);
    // Let React unmount the overlay before painting the capture.
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      const file = await captureArea(rect);
      if (file.size > FEEDBACK_SCREENSHOT_MAX_BYTES) throw new Error("size");
      setShot(file);
    } catch {
      setShotError(true);
    } finally {
      setCapturing(false);
    }
  }, [setShot]);

  // The panel steps out of the way while the area is picked and painted.
  const hidden = selecting || capturing ? "invisible" : "";

  function handleUpload(file) {
    if (!file) return;
    if (!ALLOWED_UPLOADS.includes(file.type)) {
      setError(say("Image must be PNG, JPG or WebP.", "La imagen debe ser PNG, JPG o WebP."));
      return;
    }
    if (file.size > FEEDBACK_SCREENSHOT_MAX_BYTES) {
      setError(say("Image is too large (max 3 MB).", "La imagen es demasiado grande (máximo 3 MB)."));
      return;
    }
    setError("");
    setShotError(false);
    setShot(file);
  }

  async function submit(e) {
    e.preventDefault();
    if (status === "sending") return;
    const trimmed = message.trim();
    if (!trimmed) return setError(say("Please enter some feedback.", "Escribe un comentario antes de enviar."));
    if (trimmed.length > FEEDBACK_MESSAGE_MAX) return setError(say("Message too long (max 5000 chars).", "El mensaje es demasiado largo (máximo 5000 caracteres)."));
    if (email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      return setError(say("Please enter a valid email address.", "Ingresa un correo válido."));
    }

    if(!csrf.current||!captchaToken||Date.now()-openedAt.current<2000)return setError(say("Complete the security verification and try again.","Completa la verificación de seguridad e inténtalo de nuevo."));
    setError("");
    setStatus("sending");

    const body = new FormData();
    body.set("csrf_token", csrf.current);
    body.set("captcha_token",captchaToken);
    body.set("website", honeypot);
    body.set("opened_at", String(openedAt.current));
    body.set("kind", kind);
    body.set("message", trimmed);
    body.set("email", email.trim());
    body.set("locale", language);
    body.set("page_url", `${window.location.pathname}${window.location.search}`);
    body.set("viewport", `${window.innerWidth}x${window.innerHeight}`);
    if (screenshot) body.set("screenshot", screenshot);

    try {
      const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined;
      const res = await fetch("/api/feedback", { method: "POST", body, headers });
      if (res.ok) {
        setStatus("done");
        return;
      }
      const data = await res.json().catch(() => ({}));
      setStatus("idle");
      setError(
        data.error === "rate_limited"
          ? say("Too many messages in a row. Try again later.", "Has enviado varios comentarios seguidos. Intenta más tarde.")
          : say("Something went wrong. Please try again.", "Algo salió mal. Inténtalo de nuevo.")
      );
      if (data.error === "invalid_csrf") {
        fetch("/api/csrf").then(r => r.json()).then(d => { csrf.current = d.token || ""; setSiteKey(d.siteKey || ""); }).catch(() => {});
      }
    } catch {
      setStatus("idle");
      setError(say("Something went wrong. Please try again.", "Algo salió mal. Inténtalo de nuevo."));
    } finally {setCaptchaToken("");if(captchaWidget.current!==null)window.turnstile?.reset(captchaWidget.current);}
  }

  const kindLabel = k =>
    k === "problem" ? say("Problem", "Problema") : k === "suggestion" ? say("Suggestion", "Sugerencia") : say("Comment", "Comentario");
  const placeholder =
    kind === "problem"
      ? say("Something not working?", "¿Algo no funciona?")
      : kind === "suggestion"
        ? say("Got an idea? I'd love to hear it!", "¿Tienes una idea? Me encantaría escucharla.")
        : say("Drop a quick note here…", "Escribe tu comentario…");

  return (
    <div data-feedback-ignore="">
      {selecting && <AreaSelector onDone={handleArea} tip={say("Drag to select an area. Press Esc to cancel.", "Arrastra para seleccionar un área. Presiona Esc para cancelar.")} />}

      {!open && floating && (
        <button
          ref={triggerRef}
          type="button"
          onClick={openPanel}
          aria-label={say("Open feedback form", "Abrir formulario de comentarios")}
          className="fixed right-4 bottom-24 z-40 group flex h-11 min-w-11 items-center justify-center overflow-hidden rounded-full border border-border bg-card px-2.5 text-foreground shadow-lg transition-all hover:pr-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:right-5 lg:bottom-5"
        >
          <MessageSquarePlus className="h-[18px] w-[18px] shrink-0 text-primary" aria-hidden />
          <span className="ml-0 max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium opacity-0 transition-all duration-300 group-hover:ml-1.5 group-hover:max-w-[110px] group-hover:opacity-100 max-sm:hidden">
            {say("Feedback", "Comentarios")}
          </span>
        </button>
      )}

      {open && (
        <>
          <div aria-hidden onClick={closePanel} className={`fixed inset-0 z-50 bg-black/40 sm:hidden ${hidden}`} />
          <div
            role="dialog"
            aria-modal="false"
            aria-labelledby="lectio-feedback-title"
            className={`${hidden} fixed inset-x-4 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] -translate-y-1/2 flex-col overflow-y-auto overscroll-contain rounded-lg border border-border bg-card p-5 text-foreground shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:top-auto sm:translate-y-0 sm:w-[380px]`}
          >
            <div className="mb-4 flex items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <MessageSquarePlus className="h-5 w-5" aria-hidden />
              </span>
              <h2 id="lectio-feedback-title" className="m-0! flex-1 text-base! leading-6! font-semibold">
                {say("Help improve Melior", "Ayúdame a mejorar")}
              </h2>
              <button
                type="button"
                onClick={closePanel}
                aria-label={say("Close", "Cerrar")}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            {status === "done" ? (
              <div className="py-6 text-center" role="status">
                <span className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
                  <Check className="h-6 w-6" aria-hidden />
                </span>
                <p className="text-lg font-semibold">{say("Thank you!", "¡Gracias!")}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {say("I appreciate your feedback and will review it soon.", "Gracias por tus comentarios. Los revisaré pronto.")}
                </p>
                <button
                  type="button"
                  onClick={closePanel}
                  className="mt-6 h-10 w-full rounded-md border border-border text-sm font-medium hover:bg-muted"
                >
                  {say("Close", "Cerrar")}
                </button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="flex flex-col gap-4">
                <fieldset>
                  <legend className="mb-2 text-sm text-muted-foreground">{say("Pick a topic", "¿Qué quieres contarme?")}</legend>
                  <div className="flex gap-2">
                    {FEEDBACK_KINDS.map(k => (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={kind === k}
                        onClick={() => setKind(k)}
                        className={`h-9 flex-1 rounded-md border px-2 text-sm transition-colors ${
                          kind === k
                            ? "border-primary bg-secondary font-semibold text-primary"
                            : "border-border bg-transparent text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {kindLabel(k)}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label htmlFor="lectio-feedback-message" className="mb-1.5 block text-sm text-muted-foreground">
                    {say("Tell me more", "Cuéntame más")} <span className="text-destructive" aria-hidden>*</span>
                  </label>
                  <textarea
                    id="lectio-feedback-message"
                    ref={textareaRef}
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    maxLength={FEEDBACK_MESSAGE_MAX + 1}
                    rows={4}
                    required
                    placeholder={placeholder}
                    className="lectio-control lectio-textarea w-full"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {preview ? (
                    <div className="flex w-full items-center gap-3 rounded-md border border-border p-2">
                      <img src={preview} alt="" className="h-12 w-16 rounded object-cover" />
                      <span className="flex-1 text-sm text-muted-foreground">{say("Screenshot attached", "Captura adjunta")}</span>
                      <button
                        type="button"
                        onClick={() => setShot(null)}
                        aria-label={say("Remove screenshot", "Quitar captura")}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
                      >
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={capturing}
                      onClick={() => setSelecting(true)}
                      className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm hover:bg-muted disabled:opacity-50"
                    >
                      {capturing ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Camera className="h-4 w-4" aria-hidden />}
                      {say("Take screenshot", "Tomar captura")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="text-xs text-muted-foreground underline-offset-2 hover:underline"
                  >
                    {say("Or upload an image", "O sube una imagen")}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept={ALLOWED_UPLOADS.join(",")}
                    className="sr-only"
                    tabIndex={-1}
                    lang={language === "es" ? "es-MX" : "en-US"}
                    aria-label={say("Upload an image", "Subir una imagen")}
                    onChange={e => { handleUpload(e.target.files?.[0]); e.target.value = ""; }}
                  />
                  {preview && (
                    <p className="w-full text-xs text-muted-foreground">
                      {say("Check that nothing private is visible before sending.", "Antes de enviar, revisa que no se vea nada privado.")}
                    </p>
                  )}
                  {shotError && (
                    <p className="w-full text-xs text-destructive" role="alert">
                      {say("Could not capture screen. Try uploading an image.", "No pude capturar la pantalla. Intenta subir una imagen.")}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="lectio-feedback-email" className="mb-1.5 block text-sm text-muted-foreground">
                    {accessToken
                      ? say("Another email for the reply (optional). If left blank, I use your account's.", "Otro correo para responderte (opcional). Si lo dejas vacío, uso el de tu cuenta.")
                      : say("Want a reply? Leave your email (optional)", "¿Quieres respuesta? Deja tu correo (opcional)")}
                  </label>
                  <input
                    id="lectio-feedback-email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder={say("you@email.com", "tu@correo.com")}
                    className="lectio-control w-full"
                  />
                </div>

                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden
                  value={honeypot}
                  onChange={e => setHoneypot(e.target.value)}
                  className="absolute -left-[9999px] h-0 w-0 opacity-0"
                />

                {siteKey&&<><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={()=>setCaptchaReady(true)}/><div ref={captchaNode} className="captcha-slot" aria-label={say("Security verification","Verificación de seguridad")}/></>}
                {error && <p className="text-sm text-destructive" role="alert">{error}</p>}

                <button
                  type="submit"
                  disabled={status === "sending" || !message.trim() || !captchaToken}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {status === "sending" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {status === "sending" ? say("Sending…", "Enviando…") : say("Send feedback", "Enviar comentarios")}
                </button>
              </form>
            )}
          </div>
        </>
      )}
    </div>
  );
}
