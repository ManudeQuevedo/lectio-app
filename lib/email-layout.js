// One shell for every transactional email sent by the app (Resend), matching the
// Supabase Auth templates in supabase/templates/: gradient card, mono labels,
// a single main landmark, a calm sign-off and no tracking.
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const P="margin:0 0 20px;font-size:16px;line-height:1.7;color:#29433f;overflow-wrap:anywhere";
export const paragraph=t=>`<p style="${P}">${esc(t)}</p>`;
export const callout=t=>`<p style="margin:0 0 20px;padding:16px 18px;border-radius:14px;background:#eaf4ee;border:1px solid #d0e1d8;font-size:16px;line-height:1.7;color:#29433f;overflow-wrap:anywhere">${esc(t)}</p>`;
export const small=t=>`<p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#29433f;overflow-wrap:anywhere">${esc(t)}</p>`;
export const button=(href,label)=>`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px"><tr><td align="center" bgcolor="#235e53" style="border-radius:12px"><a href="${esc(href)}" style="display:block;padding:16px 12px;color:#ffffff;font-size:16px;font-weight:bold;line-height:1.4;text-decoration:none">${esc(label)} &rarr;</a></td></tr></table>`;
export function emailShell({lang="en",title,subject,preheader="",tagline,kicker,heading,body,motto="",team="",help,showHelp=true}){
 const es=lang==="es";
 return `<!doctype html><html lang="${es?"es":"en"}" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title||subject)}</title></head>
<body style="margin:0;padding:0;background:#eaf4ee;color:#29433f;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#eaf4ee" style="background-image:linear-gradient(145deg,#caf0dc,#c4e5ef 55%,#f4d9a8 85%,#edb9ae);padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#fffdf8" style="max-width:560px;border:1px solid #d0e1d8;border-radius:24px;overflow:hidden;background:#fffdf8">
<tr><td bgcolor="#79baa9" height="7" style="background-image:linear-gradient(90deg,#73bd9c,#91c3da,#e9c184,#e5ada1);font-size:0;line-height:7px">&nbsp;</td></tr>
<tr><td style="padding:28px 24px 32px">
<p style="font:700 42px/1 Georgia,serif;letter-spacing:-2px;margin:0;color:#183e3a">melior<span style="color:#357f6d">.</span></p>
<p style="font:12px/1.5 monospace;color:#47645d;margin:8px 0 30px">${esc(tagline||(es?"El arte de convertirte.":"The art of becoming."))}</p>
<div role="main">
<p style="font:12px/1.5 monospace;color:#47645d;margin:0 0 12px">${esc(kicker)}</p>
<h1 style="margin:0 0 18px;font:400 34px/1.16 Georgia,serif;color:#183e3a">${esc(heading)}</h1>
${body}
${motto?`<p style="font:italic 21px/1.4 Georgia,serif;color:#235e53;margin:28px 0 5px">${esc(motto)}</p>`:""}${team?`<p style="font-size:15px;color:#29433f;margin:12px 0 0">${esc(team).replace(/\n/g,"<br>")}</p>`:""}
</div>
${showHelp?`<hr style="border:0;border-top:1px solid #d0e1d8;margin:28px 0 16px"><p style="font-size:13px;line-height:1.6;color:#47645d;margin:0">${esc(help||(es?"¿Necesitas ayuda?":"Need help?"))} <a href="mailto:support@melior.live" style="color:#235e53;text-decoration:underline">support@melior.live</a></p>`:""}
</td></tr></table>
<p style="font-size:12px;line-height:1.6;color:#29433f;margin:18px 0 0">Melior &middot; Developed by Noctra Studio</p>
</td></tr></table></body></html>`;
}
