"use client";
import { useEffect, useState } from "react";
import { Lock, KeyRound, ShieldCheck, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/components/preferences";
import {
  createVault,
  lockDown,
  unlockWithPassphrase,
  unlockWithRecovery,
  validPassphrase,
  validRecoveryKey
} from "@/lib/crypto";
import { readVault, createVaultRecord, makeCipher } from "@/lib/vault";
import { loadDeviceKey, saveDeviceKey, forgetDeviceKey } from "@/lib/vault-store";

/**
 * End-to-end encryption gate.
 * - If the `lectio_vault` table does not exist yet (migration not applied),
 *   it passes `cipher={null}` so existing deployments keep working seamlessly.
 * - Otherwise, the user sets up or unlocks their AES-256-GCM key locally.
 * - The unwrapped key is cached as a non-extractable CryptoKey in IndexedDB.
 */
export default function VaultGate({ client, user, onSignOut, children }) {
  const { language } = usePreferences();
  const say = (en, es) => (language === "es" ? es : en);

  const [status, setStatus] = useState("checking"); // checking | ready | setup | recovery-display | unlock
  const [vault, setVault] = useState(null);
  const [cipher, setCipher] = useState(null);
  const [recoveryKey, setRecoveryKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState("passphrase"); // passphrase | recovery
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const record = await readVault(client, user.id);
        if (!live) return;
        if (!record) {
          setStatus("setup");
          return;
        }
        setVault(record);
        const cached = await loadDeviceKey(user.id);
        if (!live) return;
        if (cached) {
          setCipher(makeCipher(cached));
          setStatus("ready");
          return;
        }
        setStatus("unlock");
      } catch (e) {
        if (!live) return;
        // If the vault migration hasn't been applied yet, do not block the app.
        const msg = String(e?.message || e?.code || "");
        if (msg.includes("42P01") || msg.includes("lectio_vault") || msg.includes("PGRST205")) {
          setCipher(null);
          setStatus("ready");
        } else {
          setError(say("Could not check your encryption vault.", "No se pudo verificar tu bóveda de cifrado."));
          setStatus("error");
        }
      }
    })();
    return () => {
      live = false;
    };
  }, [client, user.id]);

  async function handleSetup(e) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    const pass = String(f.get("passphrase") || "");
    const confirm = String(f.get("confirm") || "");
    if (!validPassphrase(pass)) {
      setError(say("Use at least 10 characters for your encryption passphrase.", "Usa al menos 10 caracteres para tu clave de cifrado."));
      return;
    }
    if (pass !== confirm) {
      setError(say("Passphrases do not match.", "Las claves no coinciden."));
      return;
    }
    setBusy(true);
    try {
      const { record, recoveryKey: rk, key } = await createVault(pass);
      await createVaultRecord(client, user.id, record);
      const locked = await lockDown(key);
      await saveDeviceKey(user.id, locked, language);
      setVault(record);
      setCipher(makeCipher(locked));
      setRecoveryKey(rk);
      setStatus("recovery-display");
    } catch {
      setError(say("Could not create encryption vault. Try again.", "No se pudo crear la bóveda de cifrado. Intenta nuevamente."));
    } finally {
      setBusy(false);
    }
  }

  async function handleUnlock(e) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    const secret = String(f.get("secret") || "").trim();
    if (!secret) return;
    if (mode === "recovery" && !validRecoveryKey(secret)) {
      setError(say("Check your 32-character recovery key.", "Revisa tu clave de recuperación de 32 caracteres."));
      return;
    }
    setBusy(true);
    try {
      const key =
        mode === "recovery"
          ? await unlockWithRecovery(vault, secret, true)
          : await unlockWithPassphrase(vault, secret, true);
      const locked = await lockDown(key);
      await saveDeviceKey(user.id, locked, language);
      setCipher(makeCipher(locked));
      setStatus("ready");
    } catch {
      setError(
        mode === "recovery"
          ? say("Invalid recovery key.", "Clave de recuperación inválida.")
          : say("Wrong passphrase. Try again or use your recovery key.", "Clave incorrecta. Intenta de nuevo o usa tu clave de recuperación.")
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(recoveryKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  async function handleSignOut() {
    await forgetDeviceKey();
    if (onSignOut) await onSignOut();
  }

  if (status === "ready") return children(cipher);

  if (status === "checking") {
    return (
      <main className="workspace-loading" aria-busy="true">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="workspace-spinner" aria-hidden="true" />
          <p role="status">{say("Opening encrypted vault…", "Abriendo bóveda cifrada…")}</p>
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="workspace-loading">
        <div className="flex max-w-md flex-col items-center gap-4 text-center">
          <p role="alert">{error}</p>
          <div className="flex gap-2">
            <Button onClick={() => location.reload()}>{say("Retry", "Reintentar")}</Button>
            <Button variant="outline" onClick={handleSignOut}>{say("Sign out", "Cerrar sesión")}</Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-frame">
      <section className="auth-panel">
        <div className="mb-4 flex items-center justify-center gap-2 text-primary">
          {status === "recovery-display" ? <ShieldCheck size={28} /> : <Lock size={28} />}
        </div>

        {status === "setup" && (
          <>
            <h2 className="auth-heading text-center">
              {say("Protect your data end-to-end", "Protege tus datos de extremo a extremo")}
            </h2>
            <p className="auth-caption mt-2 text-center text-muted-foreground">
              {say(
                "Create a private passphrase. Not even an administrator can read your books, reflections or plans.",
                "Crea una clave privada. Ni siquiera un administrador podrá leer tus libros, reflexiones o planes."
              )}
            </p>
            <form onSubmit={handleSetup} className="mt-6 grid gap-4">
              <label className="grid gap-1.5 text-sm">
                {say("Encryption passphrase", "Clave de cifrado")}
                <Input name="passphrase" type="password" minLength={10} maxLength={256} required autoComplete="new-password" />
                <span className="text-xs text-muted-foreground">{say("At least 10 characters.", "Al menos 10 caracteres.")}</span>
              </label>
              <label className="grid gap-1.5 text-sm">
                {say("Confirm passphrase", "Confirmar clave")}
                <Input name="confirm" type="password" minLength={10} maxLength={256} required autoComplete="new-password" />
              </label>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={busy}>
                {busy ? say("Securing…", "Cifrando…") : say("Create vault", "Crear bóveda")}
              </Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => { setCipher(null); setStatus("ready"); }}>
                {say("Skip for now", "Configurar después")}
              </Button>
            </form>
          </>
        )}

        {status === "recovery-display" && (
          <>
            <h2 className="auth-heading text-center">
              {say("Save your recovery key", "Guarda tu clave de recuperación")}
            </h2>
            <p className="auth-caption mt-2 text-center text-muted-foreground">
              {say(
                "This is the only time it will be shown. Store it somewhere safe. If you lose both your passphrase and this key, your encrypted data cannot be recovered.",
                "Esta es la única vez que se mostrará. Guárdala en un lugar seguro. Si pierdes tanto tu clave como esta recuperación, tus datos cifrados no podrán recuperarse."
              )}
            </p>
            <div className="mt-5 rounded-[2px] border border-border bg-muted p-4 text-center font-mono text-sm tracking-wider select-all">
              {recoveryKey}
            </div>
            <div className="mt-4 grid gap-2">
              <Button type="button" variant="outline" onClick={copyKey}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? say("Copied", "Copiada") : say("Copy recovery key", "Copiar clave de recuperación")}
              </Button>
              <Button type="button" onClick={() => { setRecoveryKey(""); setStatus("ready"); }}>
                {say("I saved it, continue", "Ya la guardé, continuar")}
              </Button>
            </div>
          </>
        )}

        {status === "unlock" && (
          <>
            <h2 className="auth-heading text-center">
              {say("Unlock your vault", "Desbloquea tu bóveda")}
            </h2>
            <p className="auth-caption mt-2 text-center text-muted-foreground">
              {mode === "recovery"
                ? say("Enter your 32-character recovery key.", "Introduce tu clave de recuperación de 32 caracteres.")
                : say("Enter your encryption passphrase to decrypt your data on this device.", "Introduce tu clave de cifrado para descifrar tus datos en este dispositivo.")}
            </p>
            <form onSubmit={handleUnlock} className="mt-6 grid gap-4">
              <label className="grid gap-1.5 text-sm">
                {mode === "recovery" ? say("Recovery key", "Clave de recuperación") : say("Encryption passphrase", "Clave de cifrado")}
                <Input
                  name="secret"
                  type={mode === "recovery" ? "text" : "password"}
                  required
                  autoFocus
                  autoComplete={mode === "recovery" ? "off" : "current-password"}
                />
              </label>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={busy}>
                <KeyRound size={16} />
                {busy ? say("Unlocking…", "Descifrando…") : say("Unlock", "Desbloquear")}
              </Button>
            </form>
            <div className="mt-4 flex flex-col gap-1">
              <Button
                type="button"
                variant="link"
                onClick={() => {
                  setMode(mode === "recovery" ? "passphrase" : "recovery");
                  setError("");
                }}
              >
                {mode === "recovery"
                  ? say("Use passphrase instead", "Usar mi clave de cifrado")
                  : say("Use recovery key", "Usar clave de recuperación")}
              </Button>
              <Button type="button" variant="ghost" onClick={handleSignOut}>
                {say("Sign out", "Cerrar sesión")}
              </Button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
