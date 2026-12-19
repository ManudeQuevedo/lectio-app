import test from "node:test";
import assert from "node:assert/strict";
import {validReminder,reminderPayload,emptyReminder} from "../lib/reminders.js";
import {allowedEndpoint} from "../supabase/functions/_shared/push-endpoints.js";
test("checks dates, timezone, frequency and time",()=>{
 const r={...emptyReminder(),title:"Read",starts_on:"2026-12-18",timezone:"America/Mexico_City"};
 assert.equal(validReminder(r),true);
 for(const patch of [{at_time:"24:00"},{starts_on:"2026-02-30"},{ends_on:"2026-12-17"},{timezone:"invalid"},{frequency:"weekly",weekdays:[]}])assert.equal(validReminder({...r,...patch}),false);
 assert.equal(reminderPayload({...r,frequency:"once"}).ends_on,r.starts_on);
 assert.deepEqual(reminderPayload({...r,frequency:"weekly",weekdays:[1,1,5]}).weekdays,[1,5]);
});
test("push endpoints reject private or spoofed destinations",()=>{
 for(const url of ["https://fcm.googleapis.com/fcm/send/123","https://web.push.apple.com/Q123","https://updates.push.services.mozilla.com/wpush/v2/a"])assert.equal(allowedEndpoint(url),true);
 for(const url of ["http://fcm.googleapis.com/x","https://127.0.0.1/x","https://fcm.googleapis.com.evil.test/x","https://evil.test@fcm.googleapis.com/x","https://fcm.googleapis.com:1234/x","https://evilpush.apple.com/x"])assert.equal(allowedEndpoint(url),false);
});
