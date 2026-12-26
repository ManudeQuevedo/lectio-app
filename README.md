```text
 __  __ _____ _     ___ ___  ____  
|  \/  | ____| |   |_ _/ _ \|  _ \ 
| |\/| |  _| | |    | | | | | |_) |
| |  | | |___| |___ | | |_| |  _ < 
|_|  |_|_____|_____|___\___/|_| \_\

       THE ART OF BECOMING
```

# Melior

<p align="center">
  <img src="public/melior-logo-luminous.svg" alt="Melior — The Art of Becoming" width="420" />
</p>

**Vive con intención. Aprende con profundidad. Vuelve a empezar.**

Melior es un sistema de vida personal, privado y bilingüe. Su objetivo es facilitar acciones pequeñas, conocimiento aplicado, gratitud y la capacidad de retomar después de un día difícil. No es un gestor de tareas ilimitado ni una evaluación de la valía personal.

## Autoconocimiento sin IA

Melior no usa inteligencia artificial para pensar, escribir reflexiones ni decidir por ti. El conocimiento propio se construye con atención, práctica y esfuerzo personal. La plataforma proporciona preguntas, estructura y métricas basadas en tus propios registros; tú descubres, interpretas y decides. Las recomendaciones de onboarding son reglas transparentes, no respuestas generadas por IA.

## Filosofía visual

La paleta Luminous Growth combina jade, menta, dorado, cielo, coral y Deep Ocean. La transparencia representa la honestidad y la ética, tanto con uno mismo como con los demás. Los bordes suaves representan la flexibilidad: mantener principios firmes no exige ser rígido contigo mismo. La interfaz debe reflejar ambas ideas con claridad, contraste accesible y espacios que permitan avanzar, aprender y volver a empezar sin culpa. La privacidad de las reflexiones personales sigue siendo esencial: transparencia no significa exposición.

## Autonomía y conexión

Melior integra un diario personal privado de límites, decisiones conscientes y asertividad. **The Pause** ayuda a reflexionar antes de aceptar compromisos; la biblioteca de respuestas y el código personal son editables. Growth muestra registros voluntarios, no un diagnóstico. El XP de autonomía tiene un máximo de 40 por día y no se duplica por el mismo tipo de práctica.

**Connection** incluye presencia, reparación tras equivocaciones, reflexión de pareja, recuerdos escritos, cartas privadas y legado. Los rituales familiares son sugerencias opcionales en el editor de hábitos existente. Las relaciones, familiares y memorias no generan puntos, rachas ni calificaciones. Los textos quedan en el estado privado de la cuenta; no se envían a familiares.

Los nombres internos de bases de datos, claves de almacenamiento, variables y repositorio se mantienen por compatibilidad. El estado opcional `personal` utiliza la misma sincronización y RLS. Cambiar de dominio requiere iniciar sesión de nuevo y exportar/importar cualquier estado exclusivamente local; también revisar notificaciones y reinstalar la PWA con el nuevo dominio.

## Tu sistema diario

| Destino | Qué puedes hacer |
| --- | --- |
| Hoy / Today | Elegir una prioridad, practicar hábitos, concentrarte, continuar aprendiendo y escribir. |
| Conocimiento / Knowledge | Biblioteca, reflexiones de libros, acciones, repaso activo y aprendizajes fuera de los libros. |
| Mi camino / My path | Hasta tres hábitos y tres compromisos activos; pausa, completa o suelta antes de añadir más. |
| Diario / Journal | Intención de la mañana, gratitud (1–3 cosas), reflexión nocturna, logros cotidianos, control y revisión semanal. |
| Crecimiento / Growth | Constancia, recuperación, causas registradas, gratitud, virtudes y progreso de lectura. |

### Menos fricción, más continuidad

- Define quién quieres ser, une cada hábito a una señal, elige un mínimo de dos minutos y una meta.
- Registra el mínimo, la meta, descanso intencional o un tropiezo. No se resta XP; el descanso queda fuera del cálculo de oportunidades y volver después de un tropiezo da XP adicional.
- Cada compromiso tiene un propósito, definición de terminado, siguiente paso y versión mínima. Guarda ideas en espera en lugar de convertirlas en obligaciones.
- En el diario distingue lo que puedes influir de lo que debes aceptar; elige un único ajuste para la semana siguiente.
- Las métricas se basan en tus propios registros: los días sin registro no se inventan como causas ni recuperaciones.
- Diseño para reducir carga de decisión y facilitar retomar, no una intervención clínica ni diagnóstico de ADHD.

Los datos nuevos se guardan en la propiedad opcional `life` del estado JSON existente. Los respaldos anteriores siguen siendo válidos y los datos conservan el mecanismo privado de sincronización de Supabase bajo RLS. No se requiere otra tabla para estas funciones.

## Cómo funciona Knowledge: la lectura

```text
  ______________     _____________     ______________     _____________
 |  01. ELIGE   |   |  02. LEE    |   | 03. REFLEXIONA|   | 04. APLICA  |
 |______________|-->|_____________|-->|_______________|-->|_____________|
        ^                                                       |
        '--------------- VUELVE A LEER -------------------------'
```

1. **Elige tu próxima lectura.** Busca un libro por título, autor o ISBN mediante Open Library. Añádelo a tu biblioteca con su portada, autor, año de publicación y páginas de la edición.
2. **Lee a tu ritmo.** Registra las páginas nuevas que has leído y, opcionalmente, el tiempo dedicado. Define tu meta diaria y sigue tu progreso.
3. **Reflexiona por capítulo.** Al marcar un capítulo como terminado, debes completar una reflexión antes de registrar más páginas de ese libro. Melior no detecta capítulos automáticamente: el registro es manual.
4. **Aplica lo aprendido.** Para libros de desarrollo personal, debes identificar una situación real en la que aplicar las ideas y definir una acción concreta.
5. **Celebra tu progreso.** Acumula experiencia, sube de nivel, consigue logros y consulta tus rachas. Si pierdes una racha, puedes retomar la lectura al día siguiente: la constancia importa más que la perfección.

## Tu biblioteca

- Descubre libros y consulta metadatos del catálogo de Open Library.
- Organiza tus libros en **Por leer**, **Leyendo** y **Leído**.
- Registra tu avance por páginas y ajusta el total según tu edición.
- Califica cada libro de una a cinco estrellas (1 = malo; 5 = excelente).
- Añade libros manualmente cuando el catálogo no encuentre una edición.

## Reflexiones de libros: aprender a pensar

Cada reflexión está diseñada para practicar tres habilidades: comprensión, razonamiento crítico y escritura.

| Pregunta | Habilidad que desarrolla |
| --- | --- |
| ¿Qué te gustó o qué aprendiste? | Comprensión y síntesis |
| ¿Por qué te pareció importante? | Argumentación y justificación |
| ¿Qué cuestionarías de esta idea? | Evaluación de evidencias y contraargumentos |
| ¿Cómo lo aplicarías a tu vida? | Transferencia del conocimiento |
| ¿Qué acción concreta realizarás y cuándo? | Toma de decisiones y planificación |

Las primeras tres preguntas son obligatorias para todos los libros. En desarrollo personal, las dos preguntas de aplicación también son obligatorias. Las reflexiones quedan guardadas en Conocimiento y puedes consultarlas o editarlas más adelante.

## Gamificación (opcional, apagada por defecto)

La experiencia, los niveles, los rangos, las rachas y los logros se calculan siempre a partir de tus registros, pero **no se muestran** a menos que los actives en Ajustes → Gamificación. Quien atraviesa un momento difícil no debería encontrarse con un "0" que parezca un fracaso: la vista por defecto muestra solo hechos que no bajan (páginas leídas, días activos, reflexiones, libros). La racha tampoco aparece en el resumen del año hasta que llega a 5 días. Apagarla no borra nada.

| Actividad | Experiencia |
| --- | ---: |
| Primera sesión de lectura registrada del día | +10 XP |
| Cada página nueva leída | +2 XP |
| Reflexión de capítulo | +25 XP |
| Libro completado | +100 XP |
| Hábito mínimo / meta | +10 / +15 XP (no acumulables ese día) |
| Retomar tras un tropiezo registrado | +10 XP |
| Intención / gratitud / reflexión nocturna | +5 / +5 / +15 XP al día |

Cada **150 XP** avanzas un nivel. Tu recorrido comienza como Aprendiz y continúa con rangos de Explorador, Lector constante, Pensador y Sabio. Con la gamificación activada, el panel de progreso muestra tu racha actual, récord de días consecutivos; siempre muestra páginas leídas, reflexiones, reto anual y logros desbloqueados.

## Tecnología

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js 16 · App Router |
| Interfaz | React 19 · JavaScript ES Modules |
| Estilos | Tailwind CSS 4 |
| Componentes | shadcn/ui · New York, componentes locales |
| Iconos | Lucide React |
| Catálogo | Open Library Search API y Covers API |
| Persistencia | Supabase Auth + PostgreSQL (opcional) · LocalStorage para modo local |
| PWA | Web App Manifest y Service Worker |

La interfaz editorial usa la paleta Luminous Growth (jade, menta, dorado, cielo, coral y Deep Ocean) sobre fondos marfil y Deep Ocean, con modo claro/oscuro, barra lateral compactable animada en desktop, navegación inferior en mobile y traducciones EN/ES. El idioma inicial es inglés. Las preferencias se guardan en el navegador. El catálogo necesita internet y devuelve los datos disponibles de cada libro; no incluye la descarga del texto completo.

## Instalación local

Requisitos: Node.js 20.9 o superior y npm.

```bash
git clone https://github.com/ManudeQuevedo/lectio-app.git
cd lectio-app
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

Para ejecutar las pruebas de lógica de lectura, XP y rachas:

```bash
npm test
```

Para probar el build de producción:

```bash
npm run build
npm start
```

Para desplegar en Vercel, importa este repositorio y selecciona el preset Next.js. El service worker se registra en producción; la instalación de la PWA requiere HTTPS o localhost. En iPhone, utiliza Safari → Compartir → Añadir a pantalla de inicio.

## Privacidad y persistencia

En modo local, los libros y reflexiones se guardan en el navegador. Cuando configuras Supabase, Melior requiere una cuenta y sincroniza tu estado de lectura privado. La app usa una fila JSONB por usuario para guardar el estado de forma atómica; RLS restringe el acceso a su propietario. El guardado usa una revisión optimista: si otro dispositivo modificó el estado, la app evita sobrescribirlo y permite descargar el borrador y cargar la versión actual. No hay fusión automática de cambios ni suscripciones Realtime. Desde Ajustes puedes exportar e importar un respaldo JSON. Los borradores pendientes se conservan localmente por cuenta; no se sincronizan hasta confirmar el guardado.

## Configurar Supabase

1. Abre el proyecto de Melior en [Supabase](https://supabase.com/dashboard/project/ohkpasromsqeuhvzzqze).
2. Revisa que no exista la tabla `lectio_account_state` y aplica una sola vez la migración [supabase/migrations/20261218201411_lectio_account_state.sql](supabase/migrations/20261218201411_lectio_account_state.sql) desde SQL Editor, o mediante Supabase CLI con el proyecto correcto vinculado.
3. En Project Settings → API Keys copia la **publishable key** (`sb_publishable_...`).
4. Copia `.env.example` a `.env.local` y configura:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://ohkpasromsqeuhvzzqze.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

También se admiten los alias de servidor `NEXT_SUPABASE_URL` y `NEXT_SUPABASE_PUBLISHABLE_KEY` si tu plataforma no permite el prefijo público. Melior solo envía al navegador una URL HTTPS de Supabase y una clave con prefijo `sb_publishable_`. No uses la service_role key ni secret keys. En Vercel, configura estas variables y vuelve a desplegar. Activa Email en Authentication y añade la URL local y la URL de producción a las URLs permitidas de Authentication. La aplicación permite crear una cuenta con correo y contraseña e iniciar sesión; si la confirmación de correo está activa, confirma el registro desde el enlace recibido. Si quieres limitar la app a tu cuenta, deshabilita registros nuevos después de crearla.

Verifica la migración en SQL Editor:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename = 'lectio_account_state';

select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'lectio_account_state';
```

RLS debe estar activo y las tres políticas deben limitarse a usuarios autenticados propietarios de su propia fila. Antes de considerar la integración lista para producción, prueba dos cuentas distintas, confirma el aislamiento de datos y simula cambios concurrentes en dos dispositivos.

**Estado:** integración y SQL preparados; migración remota, instalación de dependencias y pruebas de extremo a extremo pendientes de verificar.

## Roadmap

- [x] Biblioteca personal y catálogo de libros.
- [x] Seguimiento de lectura, metas, niveles y rachas.
- [x] Diario de reflexión y aplicación práctica.
- [x] Interfaz responsive y configuración PWA.
- [x] Exportación e importación de respaldos.
- [x] Código de autenticación y sincronización con Supabase.
- [ ] Validar autenticación y sincronización contra el proyecto real.
- [x] Migración SQL con RLS por usuario.
- [ ] Aplicar y verificar la migración en la base remota.
- [ ] Validación del build y despliegue en Vercel.
- [ ] Verificación de instalación y experiencia móvil.

---

**Melior — Read. Reflect. Grow.**

Una página a la vez.

### Editorial theme and catalogue

The interface uses the Luminous Growth palette with serif typography for reading and mono typography for controls and metrics; the login screen uses a gradient background (the old `public/bg.JPG` artwork was unused and removed). Open Library work search preserves relevance, filters common derivative titles and publishers, and deduplicates work IDs. Catalogue metadata is imperfect, so filtering is best-effort. Missing or failed covers render a Melior book-cover placeholder.


## Reading reminders, Google sign-in, and anti-abuse setup

The profile supports one-time, daily, and selected-weekday schedules with start/end dates and an IANA time zone. Enable push on each device. On iPhone/iPad (iOS/iPadOS 16.4+), first add Melior to the Home Screen and launch it there. Push delivery is best effort; OS/browser permissions, offline periods and focus modes may affect delivery. No exact alarm guarantee. Reminder names may appear on the lock screen. The worker claims each reminder once per local day (15-minute dispatch window); failures are not retried to avoid duplicate notifications. Maximum 30 reminders and 10 devices per account.

### 1. Supabase database and worker
- Apply `supabase/migrations/20261218234100_reading_reminders.sql` using SQL Editor in project `ohkpasromsqeuhvzzqze` or linked CLI. Existing reading data is untouched. RLS restricts each user to their own reminders and subscriptions; only the service role can claim due reminders.
- Generate a VAPID key pair locally: `npx web-push generate-vapid-keys`. Keep the private key out of Git and Vercel browser configuration. Generate a separate high-entropy scheduler secret (e.g. `openssl rand -hex 32`).
- Add Supabase Edge Function secrets in the dashboard: `LECTIO_VAPID_PUBLIC_KEY`, `LECTIO_VAPID_PRIVATE_KEY`, `LECTIO_VAPID_SUBJECT` (e.g. mailto:your-real-email), and `LECTIO_CRON_SECRET`. Standard Supabase URL and service role are provided by the Edge runtime.
- Deploy from the repository with the Supabase CLI authenticated to your **own** project: `supabase functions deploy lectio-reminders --project-ref ohkpasromsqeuhvzzqze --no-verify-jwt`. The endpoint verifies a timestamped HMAC from the scheduler instead of a user JWT.
- In Supabase Vault, add a secret named `lectio_cron_secret` with exactly the same value as the Edge secret (do not paste it in Git). Run `supabase/sql/enable-reminder-cron.sql` in SQL Editor. Check Cron job history and Edge logs.
- In Vercel set **only** `LECTIO_VAPID_PUBLIC_KEY` to the public VAPID key and redeploy. Install or refresh the PWA, open Settings, enable notifications, and create a reminder a few minutes ahead. Test both device types.

### 2. Google authentication
Create an OAuth Web application in Google Cloud, configure the consent screen and allowed test users if applicable, and add the redirect URI `https://ohkpasromsqeuhvzzqze.supabase.co/auth/v1/callback`. Enable Google in Supabase Authentication > Providers and enter the OAuth client ID and secret there, not in the Next.js client. In Supabase URL configuration use `https://lectio-app-eight.vercel.app/` as Site URL and allow only your actual deployed URLs, including the desired preview. On the app, choose Continue with Google.

### 3. Protect authentication
- In Supabase Authentication, keep email confirmation on; configure a minimum password length of 12 and reasonable rate limits. Enable CAPTCHA with Cloudflare Turnstile using the Turnstile **secret key** in Supabase and the corresponding **site key** in Vercel as `LECTIO_TURNSTILE_SITE_KEY`. Configure authorized hostnames in Cloudflare (production and any intended previews). Set the site key and deploy first; then enable CAPTCHA in Supabase and verify both login and registration. If the server CAPTCHA is disabled, client-only controls are not a bot defense.
- The UI prevents duplicate submissions while a request is pending, adds retry cooldown, normalizes email, enforces a 12-character minimum on new accounts, and avoids exposing detailed auth errors. Supabase handles the authoritative email uniqueness, verification, CAPTCHA and rate limits. Email confirmation establishes inbox control, not a person's real-world identity.
- Existing accounts can still sign in with their current password in the UI. Test a valid login, repeated submission, duplicate registration, invalid CAPTCHA, Google OAuth, and account separation before promoting the preview.



### Library navigation and categories

The desktop sidebar provides All books, Want to read, Reading, Read, and Categories without scrolling inside the navigation rail. On mobile the same destinations are available under Library. The All books view has search, status, category and star-rating filters, plus sorting. Book search suggests a category from Open Library subjects when available; the user can override it before saving.

Category folders have stable IDs; renaming a folder changes its display name, not the books, history, or self-help reflection requirements. New empty folders and renamed labels are stored in the existing account snapshot, including export and cloud sync. Older snapshots without folders continue to work. No database migration is required for these fields.

The auth screen uses the provided transparent Melior artwork. Session restoration uses a neutral loading view rather than showing the login card for a signed-in user. Email and password login use the native form submit action (Enter or button); configured CAPTCHA must still be completed.


## Account settings and security

Settings opens from the bottom of the sidebar or Ctrl/Cmd + comma. In the modal, Account contains profile, username, email, password and TOTP authenticator controls; Reading contains the reading space name, goals and reminders; Data contains backups and install instructions. Sign out is in the sidebar (in the Settings modal on mobile). Background synchronization still runs automatically; failures/conflicts remain visible with retry and download recovery actions.

### Enable username and MFA

1. In project `ohkpasromsqeuhvzzqze`, apply the reading-state and reminder table migrations first if not already applied. The reminder **cron/worker setup is not required** for this schema step.
2. Apply [`supabase/migrations/20261219001022_account_security.sql`](supabase/migrations/20261219001022_account_security.sql) in SQL Editor. It adds a private per-account username and restrictive MFA policies to all private Melior tables. Existing reading data is not deleted.
3. In Supabase Auth, enable authenticator (TOTP) enrollment and verification, secure email change and secure password change. Keep email confirmation and CAPTCHA enabled; optionally require the current password for password changes, subject to provider support.
4. For username sign-in, add a **server-only** Supabase secret key (starts with `sb_secret_`) in Vercel as `SUPABASE_SECRET_KEY` and set `LECTIO_TURNSTILE_SITE_KEY` as documented earlier. Turnstile CAPTCHA must be enabled in Supabase. Do not use the NEXT_PUBLIC prefix or place the secret in Git. Redeploy.
5. Sign in with email, open Settings / Account, choose your unique username (3–30 letters, digits, underscores, hyphens or dots). Then use either the username or email on sign-in. The server never returns the username-to-email mapping; the username route has durable attempt limits and generic errors, and Supabase validates the password and CAPTCHA. Email login remains available if the server secret is missing.
6. Enable TOTP in Settings / Account by scanning the QR and verifying a six-digit code. On subsequent sessions the app requires the second factor before opening the library, and RLS rejects single-factor data requests if a verified factor exists. Test enrollment, sign-out, sign-in, wrong code, data isolation, password change and email confirmation in a test account before enabling on your primary account. If you lose the authenticator, contact your project's administrator; this implementation does not generate recovery codes.

The reading-space name (maximum 40 characters) is stored in the existing synced reading snapshot. The dashboard greets users by the profile's first name and current local time. Favicon variants are derived from the provided logo and selected by browser color scheme.


## Public landing and first-time onboarding

The public root displays Melior's product overview; existing authenticated users go directly to their private workspace. Use `/?auth=signin` for existing accounts or `/beta` to request an invitation. Newly initialized accounts complete a five-step onboarding after authentication, with a deterministic first-week plan based on goals and challenges rather than gender. Rose Bloom is the default appearance when a user chooses woman; any user can switch palettes. Existing account data stays intact.

The landing film (`lib/product-film.js`, `components/product-film.jsx`) follows four different people from a hard moment to a better one. It is drawn in Canvas over illustrations and two short animations in `public/film/`, with one scored recording per language, narrated by a female and a male voice, in `public/audio/film/` (voice, music, animations and new illustrations generated with ElevenLabs). Scene start times in `SCENES` come from the pauses in each recording: update them if a recording changes. It starts paused, plays with sound, and can be exported as a 3840×2160 video with captions on browsers supporting Canvas capture.

### Enable the Melior confirmation email in Supabase

1. In the correct Melior project, open Authentication → Providers → Email and verify that confirmation is enabled.
2. In Authentication → URL Configuration, confirm the deployed canonical site URL and allowed redirect URLs match your production and preview domains.
3. In Authentication → Email Templates → Confirm signup, set the subject to `Welcome to Melior · Confirm your email` and paste the contents of [confirmation.html](supabase/templates/confirmation.html). Keep the `{{ .ConfirmationURL }}` variable unchanged.
4. Register a test account, check the delivered email and confirm. Verify onboarding, reload, and sign-in on a second device. Existing signed-in users do not need to repeat onboarding; they can personalize their plan in Settings.

The onboarding record is included within the existing account state JSON; no new database table or service-role key is required.

### Public beta landing and branded confirmation email

The public landing includes an illustrative growth chart (not real user analytics), feature film, movement and wellbeing, a personal reset and color-coded life areas showcase, purpose, practice guide and beta CTA. The Terms and Privacy Notice are available at `/terms` and `/privacy`. Before public release, review the legal text, confirm the complete legal service/contact address and applicable consent and retention requirements.

The signup email uses the selected language stored as non-authoritative signup metadata. The template file is [supabase/templates/confirmation.html](supabase/templates/confirmation.html). Updating the file in Git **does not** update Supabase Auth.

1. In the Melior Supabase project (`ohkpasromsqeuhvzzqze`), configure custom SMTP (e.g. Resend with a verified sending domain and SMTP credential). Set the sender display name to `Melior` and use an authorized From address on your verified domain. Never put SMTP credentials in Git or the frontend. Disable email link tracking for authentication emails.
2. Open Authentication → Email Templates → Confirm sign up. Paste the full HTML from the file, keeping the confirmation URL variable, and set the subject to `Melior · One day at a time / Un día a la vez`. Save changes. Free projects created on or after June 3, 2026 require a custom sending method (SMTP/Send Email hook) or eligible paid plan to edit templates.
3. Confirm that users must verify email, and check the production redirect URL allowlist. Register a fresh test account and verify message branding, sender and confirmation flow in both languages.

The film's procedural score now runs in a Web Worker and transfers stereo PCM to the playback/export context. Browsers without worker support use small asynchronous synthesis chunks rather than a blocking 40-second render. Use Vercel Toolbar to remeasure cold sound activation on desktop and mobile.


### Privacidad entre cuentas (requerido antes de abrir la beta)

Una cuenta nueva se inicializa con una biblioteca vacía. No se importan
automáticamente datos guardados en la clave local histórica `lectio-v1`, ya que
no permite verificar su propietario. Los borradores pendientes siguen separados
por el UUID de la cuenta. En equipos compartidos, usa perfiles del navegador
separados: un respaldo local no es almacenamiento cifrado.

1. En el proyecto **Melior** de Supabase, ejecuta el contenido de
   [la migración de aislamiento](supabase/migrations/20261219203934_enforce_account_isolation.sql)
   desde SQL Editor (o aplícala mediante el flujo habitual de migraciones).
   Conserva las filas existentes, exige `auth.uid() = user_id` incluso si se
   añade una política permisiva por error y conserva las políticas de MFA.
2. Inicializa dos cuentas de prueba distintas y ejecuta
   [la prueba SQL](supabase/tests/account_isolation.sql). Debe terminar sin
   excepciones y emitir PASS. No muestra contenidos ni cambia datos de forma
   permanente.
3. Con las dos cuentas, verifica en la misma instalación que los libros,
   sesiones, diario, compromisos y progreso de A no aparecen en B. Prueba cierre
   de sesión y recarga. Revisa también recordatorios y perfil si están activos.
4. Las cuentas antiguas pueden contener los libros de ejemplo anteriores.
   No se eliminan automáticamente: no es posible distinguir con certeza un
   ejemplo de un libro que el usuario decidió conservar. Si se detectan datos
   personales copiados antes de esta corrección, restringe el acceso y revisa
   esas cuentas antes de reabrir la beta.

### Movement, wellbeing and ambience
- Movement and drink entries live in the account-owned state snapshot. Wellbeing shows workouts, water and reminders first; steps and the 3D muscle map sit in a collapsed "More movement tools" section. The muscle map is schematic and offers educational exercise options, not medical advice. The first-coffee widget was removed (it had no health basis); its stored wake-up entries remain valid.
- FitnessOS (optional, `life.fitness`: goal, targets, daily_logs, body_metrics) is kept only after explicit consent; workouts and steps recorded in Movement take priority over the daily log. A missing value is never stored as zero and no target is computed.
- The step sensor is opt-in, approximate, foreground-only, with manual correction; there is no Apple Health or Google Fit connection.
- Wellbeing onboarding is optional. Age-based step ranges are observational population ranges rather than goals. The medication card is no longer offered to new accounts; accounts that already saved times keep seeing and editing them (generic labels, user-entered times only). Applying a revised schedule adds missing reminders; manage existing ones separately in Settings. Push notifications require the existing VAPID/server configuration and device permission.
- The 48-second original ambience is generated by `scripts/render-ambient.py`; audio loads on interaction only and pauses when hidden. No additional audio library.
- Magic links use Supabase email OTP and require the configured magic-link template, allowed redirect URL and email delivery service.

### Beta pública por invitación (activación obligatoria)
1. Aplica la migración `20261219210000_beta_requests.sql` en Supabase. Desactiva **Allow new users to sign up** en Authentication; verifica que correo, Google y magic link de cuentas existentes sigan funcionando, y que no puedan crear cuentas nuevas. La UI por sí sola no impide el registro directo.
2. En Vercel configura `RESEND_API_KEY` (solo envío, dominio melior.live), `MELIOR_TURNSTILE_SECRET_KEY` (secreto del mismo widget que `LECTIO_TURNSTILE_SITE_KEY`), `SUPABASE_SECRET_KEY` y `MELIOR_BETA_ORIGIN` (URL canónica HTTPS). No uses prefijos públicos para secretos. Configura hostnames autorizados en Turnstile y allowlist de redirect en Supabase. Mantén SMTP Resend e instala `supabase/templates/invite.html` y su asunto bilingüe.
3. Solicitar acceso en /beta manda una confirmación de correo de un solo uso; no crea una cuenta. El enlace abre una pantalla y requiere confirmación explícita. Límite durable por correo, por IP con hash y global, CAPTCHA de servidor y RLS sin acceso desde el cliente.
4. Inicia sesión con la cuenta confirmada `support@melior.live` y abre `/admin`. Añade exactamente `support@melior.live` a `LECTIO_ADMIN_EMAILS` (solo servidor, separados por comas); el panel y su API restringen la beta exclusivamente a esa cuenta y redespliega si cambiaste esa variable. En Solicitudes de acceso a beta, elige Por aprobar y confirma el envío. Solo las solicitudes verificadas pueden aprobarse; al confirmar, la reserva atómica previene envíos simultáneos. Si el envío queda incierto, revisa Auth y Resend desde Requiere revisión antes de decidir cualquier reintento. El script `scripts/approve-beta.mjs` sigue disponible como alternativa.
5. Prueba correo real, doble envío, bots, expiración, registro directo rechazado, y cuentas existentes. Purga periódicamente solicitudes pendientes expiradas y claves de límite antiguas según la política de retención.

### Instagram launch film
A native 9:16 editorial launch film is authored in `scripts/render-instagram.swift` (macOS / AppKit + CoreGraphics). Compile and render with the original brand SVGs and ambient music:
```bash
swiftc -O scripts/render-instagram.swift -o /tmp/melior-instagram-render
/tmp/melior-instagram-render "$PWD" | ffmpeg -f rawvideo -pixel_format rgb0 -video_size 2160x3840 -framerate 24 -i - -i public/audio/melior-ambient-v1.mp3 -t 20 -c:v libx264 -preset ultrafast -crf 22 -pix_fmt yuv420p -c:a aac -b:a 160k -af "afade=t=in:d=0.5,afade=t=out:st=18.5:d=1.5" -movflags +faststart Melior-Instagram-UHD.mp4
```
The chart and UI-inspired cards are illustrative, not personal user data.

### Public discovery and accessibility

- Indexable Spanish and English pages: `/es`, `/en` and their localized `/privacy` and `/terms` paths. The root retains the existing session gate; its canonical is `/en`.
- Set `MELIOR_SITE_ORIGIN` to the actual production canonical HTTPS origin if it differs from `https://melior.live`. The apex is canonical because `www` redirects to it (a canonical that redirects is ignored by search engines); if you set this variable in Vercel, it must match. Preview deployments get noindex and an empty sitemap. Production publishes `/robots.txt` and `/sitemap.xml`; submit the latter in Search Console after deployment.
- Public metadata, Open Graph images and structured data are localized. No fabricated reviews or private workspace records are published.
- Keyboard skip links, semantic landmarks, chart data and product-film transcript are available in both languages. All Supabase email templates include a main landmark; reapply the updated HTML in the hosted Auth email editor after merge.
- Run `npm test` for regression checks. Before promoting the deployment, run a browser accessibility audit on both languages and themes at desktop and mobile widths, and verify keyboard navigation, the social cards, canonical URLs, robots and sitemap.

### Avisos de nuevas solicitudes verificadas
Al confirmar su correo, una persona activa un aviso interno a `support@melior.live` mediante la misma `RESEND_API_KEY` del flujo de beta. El enlace apunta a `/admin#beta-admin-title` y no contiene credenciales ni datos personales. La verificación atómica y la clave de idempotencia evitan avisos repetidos; se reintentan errores transitorios una vez. Si Resend falla, la solicitud permanece en Por aprobar y el error se registra en los logs de Vercel sin datos personales. No hay cola automática de reenvío ni avisos retroactivos.
Antes de desplegar el botón Rechazar, ejecuta `supabase/manual/beta-rejection.sql` en el SQL Editor del proyecto Melior. Conserva las solicitudes rechazadas y evita nuevas solicitudes de la misma dirección. No cambia RLS ni los permisos de la tabla. El rechazo exige seleccionar un motivo predefinido (o elegir Otro y escribir una explicación de hasta 300 caracteres). Se guarda junto con el estado y la fecha de rechazo en la misma actualización atómica y se visualiza exclusivamente en el panel de administración. El rechazo envía una plantilla transaccional ES/EN con el motivo (Otro utiliza el texto que el administrador escribe en el idioma del solicitante). Guarda el asunto y texto exactos antes del envío, la referencia de Resend al aceptar el mensaje y la fecha; los envíos inciertos requieren revisión manual, no reintentos ilimitados. La pestaña Rechazadas permite reconsiderar individualmente motivos de capacidad o alcance solo si el aviso fue aceptado por Resend y no hay bloqueo de contacto. Si alguien responde solicitando no recibir seguimiento, marca No contactar antes de reconsiderar. No se lanzan campañas ni anuncios generales automáticamente; para un lanzamiento, recopilar consentimiento de comunicaciones y respetar bajas antes de habilitar una campaña. Vuelve a ejecutar el SQL actualizado si ya habías aplicado la versión anterior; las solicitudes rechazadas históricas sin motivo se conservan.

## Product roadmap

[Deferred native iOS calendar integration](docs/product-roadmap.md). External calendar sync is not part of the web beta.

## Recuperación de bóveda

| Caso | Qué pasa |
| --- | --- |
| Olvidó la frase, tiene la clave de recuperación | Desbloquea con la clave y crea una frase nueva. No se pierde nada. |
| Perdió las dos | Pide ayuda desde la pantalla de desbloqueo. Soporte confirma por correo y aprueba en `/admin`. Tras 48 h, el usuario ejecuta el reinicio (la aprobación vence 7 días después). |
| Encontró su frase o clave antes de 30 días | Soporte restaura la bóveda archivada desde `/admin`. |

Antes de desplegar:

1. Aplica `supabase/migrations/20261222120000_vault_recovery.sql` (SQL Editor o CLI).
2. Ejecuta `supabase/tests/vault_recovery.sql`; termina en `rollback`.
3. Verifica en el servidor `RESEND_API_KEY`, `SUPABASE_SECRET_KEY`, `MELIOR_ADMIN_USER_ID` y `MELIOR_BETA_ORIGIN`. Sin correo no se puede aprobar un reinicio.

El archivo se purga al pedir un reinicio, al listar usuarios y, si `pg_cron` está instalado, cada día.

