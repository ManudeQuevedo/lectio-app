// "How the vault works" on the landing. Each text is [English, Spanish].
// Every technical claim must match lib/crypto.js and lib/vault-store.js (see tests/security-how.test.js).
// A tip is [term, friendly explanation], shown behind an (i).
export const SECURITY_STEPS=[
 {title:["Your device creates a key","Tu dispositivo crea una llave"],
  body:["When you set up your vault, your browser makes a random key. That key encrypts what you keep in it.","Al crear tu bóveda, tu navegador genera una llave al azar. Con ella se cifra lo que guardas."],
  tips:[
   [["Encrypt","Cifrar"],["Turning your text into something unreadable that only the right key can open.","Convertir tu texto en algo ilegible que solo se abre con la llave correcta."]],
   [["AES-256-GCM","AES-256-GCM"],["The method we use: a widely used standard with a 256-bit key. It also notices if someone altered the saved data.","El método que usamos: un estándar muy extendido, con llave de 256 bits. Además detecta si alguien alteró lo guardado."]]]},
 {title:["You lock that key","Tú pones el candado"],
  body:["The key is locked with your passphrase (16 characters or more) and, separately, with a recovery key shown to you once.","La llave se guarda cerrada con tu frase de acceso (mínimo 16 caracteres) y, aparte, con una clave de recuperación que ves una sola vez."],
  tips:[
   [["Passphrase","Frase de acceso"],["A long phrase only you know. It is meant to be different from your account password, and it is not sent to our servers.","Una frase larga que solo tú conoces. Debe ser distinta de la contraseña de tu cuenta y no se envía a nuestros servidores."]],
   [["PBKDF2","PBKDF2"],["It makes guessing your phrase slow: every attempt repeats the calculation 600,000 times (PBKDF2-SHA-256).","Hace lento adivinar tu frase: cada intento repite el cálculo 600,000 veces (PBKDF2-SHA-256)."]]]},
 {title:["It is encrypted before it leaves","Se cifra antes de salir"],
  body:["Your device encrypts first and uploads after. We store the unreadable result and the locked key.","Tu dispositivo primero cifra y después sube. Nosotros guardamos el resultado ilegible y la llave cerrada."],
  tips:[
   [["What we see","Qué vemos nosotros"],["Scrambled data, its size and when it was saved. Without your passphrase or recovery key, the locked key does not open.","Datos revueltos, su tamaño y cuándo se guardaron. Sin tu frase o tu clave de recuperación, la llave cerrada no abre."]]]},
 {title:["It opens with you","Se abre contigo"],
  body:["On a new device you type your passphrase and it opens right there. This browser then keeps the key until you sign out.","En un dispositivo nuevo escribes tu frase y ahí mismo se abre. Ese navegador conserva la llave hasta que cierres sesión."],
  tips:[
   [["Stored key","Llave guardada"],["It is saved so the browser can use it but not copy it out. Someone using your unlocked device could still open your vault.","Se guarda de forma que el navegador puede usarla, pero no copiarla. Aun así, quien use tu dispositivo desbloqueado podría abrir tu bóveda."]]]}
];
export const SECURITY_LIMITS=[
 ["Your email, username and reminder times are not end-to-end encrypted: our server needs them to sign you in and to send your reminders.","Tu correo, nombre de usuario y horarios de recordatorios no van cifrados de extremo a extremo: el servidor los necesita para iniciar tu sesión y enviarte los avisos."],
 ["Feedback you send us, screenshots included, is not part of your vault: we read it.","Los comentarios que nos envías, con sus capturas, no son parte de tu bóveda: los leemos."],
 ["It does not protect a compromised device or a backup file you export.","No protege un dispositivo comprometido ni un respaldo que tú exportes."],
 ["The code that encrypts comes from our website. You trust that we will not change it to capture your passphrase: no encryption done in a web page removes that trust.","El código que cifra llega desde nuestro sitio. Confías en que no lo cambiemos para capturar tu frase: ningún cifrado hecho en una página web elimina esa confianza."]
];
