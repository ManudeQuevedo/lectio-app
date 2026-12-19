export function allowedEndpoint(endpoint){
 try{const u=new URL(endpoint),h=u.hostname;return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash&&u.pathname!=="/"&&(h==="fcm.googleapis.com"||h==="android.googleapis.com"||h==="push.services.mozilla.com"||h.endsWith(".push.services.mozilla.com")||h==="push.apple.com"||h.endsWith(".push.apple.com")||h.endsWith(".notify.windows.com"))}catch{return false}
}
