"use client";
import { useEffect, useState } from "react";
import { Lock, KeyRound, ShieldCheck, Copy, Check } from "@/components/icons";
import MeliorLoader from "@/components/melior-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/components/preferences";
import {
  createVault,
  lockDown,
  unlockWithPassphrase,
  unlockWithRecovery,
  rewrapPassphrase,
  validPassphrase,
  validRecoveryKey
} from "@/lib/crypto";
import { readVault, createVaultRecord, updateVaultRecord, makeCipher } from "@/lib/vault";
import { readState, clearDraft } from "@/lib/cloud-state";
import { callVaultReset } from "@/lib/vault-reset";
import VaultReset from "@/components/vault-reset";
import { loadDeviceRecord, saveDeviceKey, forgetDeviceKey } from "@/lib/vault-store";

/**
 * End-to-end encryption gate.
 * - Vault verification always fails closed. A missing migration must not
 *   expose or persist personal data.
 * - The user sets up or unlocks their AES-256-GCM key locally.
 * - The unwrapped key is cached as a non-extractable CryptoKey in IndexedDB.
 */
export default function VaultGate({ client, user, onSignOut, children }) {
  const { language } = usePreferences();
  const say = (en, es) => (language === "es" ? es : en);

  const [status, setStatus] = useState("checking"); // checking | ready | setup | recovery-display | unlock | new-passphrase | reset
  const [vault, setVault] = useState(null);
  const [cipher, setCipher] = useState(null);
  const [recoveryKey, setRecoveryKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState("passphrase"); // passphrase | recovery
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recovered, setRecovered] = useState(null); // extractable key, held only until a new passphrase is set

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
        const cached = await loadDeviceRecord(user.id);
        if (!live) return;
        if (cached && (await cachedKeyMatches(cached, record))) {
          if (!live) return;
          setCipher(makeCipher(cached.key));
          setStatus("ready");
          return;
        }
        if (live) setStatus("unlock");
      } catch (e) {
        if (!live) return;
        setCipher(null);
        setError(say("Could not check your encryption vault. No personal data was opened. Try again later.", "No se pudo verificar tu bóveda. No se abrieron datos personales. Intenta de nuevo más tarde."));
        setStatus("error");
      }
    })();
    return () => {
      live = false;
    };
  }, [client, user.id]);

  // A key cached before the vault was reset or restored must not be used.
  async function cachedKeyMatches(cached, record) {
    if (cached.stamp) return cached.stamp === record.created_at;
    try {
      // Keys cached by earlier versions have no stamp: prove they open the saved data.
      if (!(await readState(client, user.id, makeCipher(cached.key)))) return false;
      await saveDeviceKey(user.id, cached.key, language, record.created_at).catch(()=>{});
      return true;
    } catch {
      return false;
    }
  }

  async function open(key, record) {
    const locked = await lockDown(key);
    await saveDeviceKey(user.id, locked, language, record.created_at).catch(()=>{});
    setCipher(makeCipher(locked));
    // Whoever can unlock has not lost their secrets: drop any pending reset request.
    void callVaultReset(client, "DELETE").catch(()=>{});
  }

  async function handleNewPassphrase(e) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    const pass = String(f.get("passphrase") || "");
    if (!validPassphrase(pass) || pass !== String(f.get("confirm") || "")) {
      setError(say("Use at least 16 characters and repeat them exactly.", "Usa al menos 16 caracteres y repítelos igual."));
      return;
    }
    setBusy(true);
    try {
      const record = await rewrapPassphrase(vault, recovered, pass);
      await updateVaultRecord(client, user.id, record);
      setVault(record);
      await open(recovered, record);
      setRecovered(null);
      setStatus("ready");
    } catch {
      setError(say("Could not save the new passphrase. Try again.", "No se pudo guardar la frase nueva. Intenta nuevamente."));
    } finally {
      setBusy(false);
    }
  }

  async function skipNewPassphrase() {
    await open(recovered, vault);
    setRecovered(null);
    setStatus("ready");
  }

  async function afterReset() {
    await forgetDeviceKey();
    try { clearDraft(user.id); } catch {}
    setVault(null);
    setCipher(null);
    setMode("passphrase");
    setError("");
    setStatus("setup");
  }

  async function handleSetup(e) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    const pass = String(f.get("passphrase") || "");
    const confirm = String(f.get("confirm") || "");
    if (!validPassphrase(pass)) {
      setError(say("Use at least 16 characters for your encryption passphrase. Prefer four or more random words.", "Usa al menos 16 caracteres para tu clave de cifrado. Prefiere cuatro o más palabras al azar."));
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
      const saved = (await readVault(client, user.id)) || record;
      const locked = await lockDown(key);
      await saveDeviceKey(user.id, locked, language, saved.created_at).catch(()=>{});
      setVault(saved);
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
    const secret = String(f.get("secret") || "");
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
      if (mode === "recovery") {
        setRecovered(key);
        setStatus("new-passphrase");
        return;
      }
      await open(key, vault);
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

  if (status === "ready" && cipher) return children(cipher);

  if (status === "checking") {
    return (
      <main className="workspace-loading" aria-busy="true">
        <div className="flex flex-col items-center gap-4 text-center">
          <MeliorLoader />
          <p role="status">{say("Preparing your space…", "Preparando tu espacio…")}</p>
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
                "Create a private passphrase. Your books, reflections and plans are encrypted on this device before they are stored on Melior. Keep the passphrase and recovery key safe.",
                "Crea una clave privada. Tus libros, reflexiones y planes se cifran en este dispositivo antes de guardarse en Melior. Protege tu clave y la de recuperación."
              )}
            </p>
            <form onSubmit={handleSetup} className="mt-6 grid gap-4">
              <label className="grid gap-1.5 text-sm">
                {say("Encryption passphrase", "Clave de cifrado")}
                <Input name="passphrase" type="password" minLength={16} maxLength={256} required autoComplete="new-password" />
                <span className="text-xs text-muted-foreground">{say("At least 16 characters; four random words or more.", "Al menos 16 caracteres; cuatro palabras al azar o más.")}</span>
              </label>
              <label className="grid gap-1.5 text-sm">
                {say("Confirm passphrase", "Confirmar clave")}
                <Input name="confirm" type="password" minLength={16} maxLength={256} required autoComplete="new-password" />
              </label>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={busy}>
                {busy ? say("Securing…", "Cifrando…") : say("Create vault", "Crear bóveda")}
              </Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={handleSignOut}>
                {say("Sign out", "Cerrar sesión")}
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

        {status === "new-passphrase" && (
          <>
            <h2 className="auth-heading text-center">{say("Create a new passphrase", "Crea una frase nueva")}</h2>
            <p className="auth-caption mt-2 text-center text-muted-foreground">
              {say("Your recovery key worked and your data is intact. Your recovery key stays the same.", "Tu clave de recuperación funcionó y tus datos están intactos. La clave de recuperación sigue siendo la misma.")}
            </p>
            <form onSubmit={handleNewPassphrase} className="mt-6 grid gap-4">
              <label className="grid gap-1.5 text-sm">
                {say("New passphrase", "Frase nueva")}
                <Input name="passphrase" type="password" minLength={16} maxLength={256} required autoFocus autoComplete="new-password" />
              </label>
              <label className="grid gap-1.5 text-sm">
                {say("Confirm passphrase", "Confirmar frase")}
                <Input name="confirm" type="password" minLength={16} maxLength={256} required autoComplete="new-password" />
              </label>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={busy}>{busy ? say("Securing…", "Cifrando…") : say("Save passphrase", "Guardar frase")}</Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={skipNewPassphrase}>{say("Do it later", "Hacerlo después")}</Button>
            </form>
          </>
        )}

        {status === "reset" && <VaultReset client={client} onReset={afterReset} onBack={() => setStatus("unlock")} />}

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
              <Button type="button" variant="link" onClick={() => { setError(""); setStatus("reset"); }}>
                {say("I lost both", "Perdí las dos")}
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
