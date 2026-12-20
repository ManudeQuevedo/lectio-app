const EXACT_PROVIDERS={
 "gmail.com":"gmail",
 "googlemail.com":"gmail",
 "msn.com":"outlook",
 "ymail.com":"yahoo",
 "icloud.com":"icloud",
 "me.com":"icloud",
 "mac.com":"icloud",
 "proton.me":"proton",
 "protonmail.com":"proton",
 "pm.me":"proton",
 "zoho.com":"zoho",
 "zohomail.com":"zoho",
 "fastmail.com":"fastmail",
 "fastmail.fm":"fastmail"
};

const FAMILY_PROVIDERS=[
 [/^outlook\.[a-z]{2,24}(?:\.[a-z]{2})?$/,"outlook"],
 [/^hotmail\.[a-z]{2,24}(?:\.[a-z]{2})?$/,"outlook"],
 [/^live\.[a-z]{2,24}(?:\.[a-z]{2})?$/,"outlook"],
 [/^yahoo\.[a-z]{2,24}(?:\.[a-z]{2})?$/,"yahoo"]
];

export const EMAIL_INBOXES={
 gmail:{id:"gmail",name:"Gmail",url:"https://mail.google.com/mail/"},
 outlook:{id:"outlook",name:"Outlook",url:"https://outlook.live.com/mail/"},
 yahoo:{id:"yahoo",name:"Yahoo",url:"https://mail.yahoo.com/"},
 icloud:{id:"icloud",name:"iCloud",url:"https://www.icloud.com/mail"},
 proton:{id:"proton",name:"Proton",url:"https://mail.proton.me/"},
 zoho:{id:"zoho",name:"Zoho",url:"https://mail.zoho.com/"},
 fastmail:{id:"fastmail",name:"Fastmail",url:"https://app.fastmail.com/"}
};

export function emailDomain(value){
 if(typeof value!=="string")return "";
 const email=value.trim().toLowerCase();
 const at=email.lastIndexOf("@");
 if(at<1||at===email.length-1)return "";
 const domain=email.slice(at+1).replace(/\.+$/,"");
 if(!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/.test(domain)||domain.includes(".."))return "";
 return domain;
}

export function detectEmailProvider(value){
 const domain=emailDomain(value);
 if(!domain)return null;
 const exact=EXACT_PROVIDERS[domain];
 if(exact)return EMAIL_INBOXES[exact];
 for(const [pattern,id] of FAMILY_PROVIDERS){
  if(pattern.test(domain))return EMAIL_INBOXES[id];
 }
 return null;
}

export function inboxLinkForEmail(value){
 const provider=detectEmailProvider(value);
 if(!provider)return null;
 return {provider:provider.id,name:provider.name,url:provider.url};
}
