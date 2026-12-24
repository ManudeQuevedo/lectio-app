import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

test("shared form controls have theme, state and fallbacks",()=>{
 const css=read("app/globals.css");
 for(const token of ["--control-surface","--control-error","--field-ring",":-webkit-autofill",":user-invalid",":indeterminate",".lectio-listbox",".lectio-select-trigger","forced-colors:active","prefers-reduced-motion:reduce"])assert.ok(css.includes(token),token);
 assert.ok(css.includes('input[type="radio"]'));
 assert.ok(css.includes('input[type="checkbox"]'));
 assert.ok(css.includes('border-radius:50%'));
});
test("all personal checkboxes use the shared component and retain native form names",()=>{
 const personal=read("components/personal.jsx");
 assert.ok(!personal.includes('<input type="checkbox"'));
 assert.ok(personal.includes('<Checkbox className="mt-1" name="confirmed"'));
 assert.ok(personal.includes('<Checkbox name="maintained"'));
 const input=read("components/ui/input.jsx");
 assert.ok(input.includes('type==="checkbox"||type==="radio"'));
 assert.ok(input.includes('return <Input {...props} type="checkbox"'));
 // Dropdowns are drawn by the app; the real select stays for forms and as the fallback.
 assert.match(input,/export \{Select\} from "@\/components\/ui\/select";/);
 const select=read("components/ui/select.jsx");
 assert.ok(select.includes('<select data-slot="select"'));
 assert.ok(select.includes('role="listbox"'));
});
