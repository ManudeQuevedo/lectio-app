import test from "node:test";
import assert from "node:assert/strict";
import {
  createVault,
  unlockWithPassphrase,
  unlockWithRecovery,
  encryptJSON,
  decryptJSON,
  isEncryptedState,
  encryptText,
  decryptText,
  isEncryptedText,
  validRecoveryKey
} from "../lib/crypto.js";

test("E2E vault encrypts/decrypts JSON and text without leaking plaintext", async () => {
  const { record, recoveryKey, key } = await createVault("mi-clave-segura-2026", {
    iterations: 100000,
    recoveryIterations: 10000
  });
  assert.equal(validRecoveryKey(recoveryKey), true);

  const sample = { version: 1, books: [{ id: "1", title: "Meditaciones" }], entries: [], sessions: [], goal: 15, yearGoal: 12 };
  const encrypted = await encryptJSON(key, sample);
  assert.equal(isEncryptedState(encrypted), true);
  assert.equal(JSON.stringify(encrypted).includes("Meditaciones"), false);

  const decrypted = await decryptJSON(key, encrypted);
  assert.deepEqual(decrypted, sample);

  const encTitle = await encryptText(key, "Leer 15 minutos");
  assert.equal(isEncryptedText(encTitle), true);
  assert.equal(encTitle.includes("Leer"), false);
  assert.equal(await decryptText(key, encTitle), "Leer 15 minutos");

  // Unlock with passphrase and recovery key
  const fromPass = await unlockWithPassphrase(record, "mi-clave-segura-2026");
  assert.deepEqual(await decryptJSON(fromPass, encrypted), sample);

  const fromRec = await unlockWithRecovery(record, recoveryKey);
  assert.deepEqual(await decryptJSON(fromRec, encrypted), sample);

  // Wrong passphrase fails
  await assert.rejects(() => unlockWithPassphrase(record, "clave-incorrecta"));
});
