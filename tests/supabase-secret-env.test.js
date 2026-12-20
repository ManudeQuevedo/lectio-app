import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const serverFiles = ["app/page.jsx", "app/api/auth/username/route.js",
  "app/api/feedback/route.js", "lib/beta-server.js", "lib/server-auth.js",
  "scripts/approve-beta.mjs"];
test("all privileged server flows use the provisioned SUPABASE_SECRET_KEY", () => {
  for (const path of serverFiles) {
    const source = readFileSync(new URL("../" + path, import.meta.url), "utf8");
    assert.match(source, /process\.env\.SUPABASE_SECRET_KEY\b/, path);
    assert.doesNotMatch(source, /process\.env\.(?:LECTIO_SUPABASE_SECRET_KEY|NEXT_PUBLIC_SUPABASE_SECRET_KEY)\b/, path);
  }
});
test("environment example documents only the server-side secret name", () => {
  const source = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
  assert.match(source, /^SUPABASE_SECRET_KEY=$/m);
  assert.doesNotMatch(source, /^(?:NEXT_PUBLIC_|LECTIO_)SUPABASE_SECRET_KEY=/m);
});
