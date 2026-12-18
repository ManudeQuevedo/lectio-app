# Lectio

PWA de biblioteca personal, gamificación y pensamiento crítico.

## Stack
Next.js App Router, React, Tailwind CSS v4, componentes shadcn/ui estilo New York (código local), Lucide React. JavaScript ES Modules.

## Ejecutar
Node.js >=20.9:
```bash
npm install
npm run dev
```
Abre http://localhost:3000. Para probar producción: `npm run build && npm start`. En Vercel usa el preset Next.js. La instalación PWA necesita HTTPS o localhost; el service worker se registra solo en producción. El catálogo de Open Library requiere internet. La app no descarga libros completos.

## Incluye
Biblioteca con búsqueda bibliográfica, portadas y metadatos, gestión de estados, estrellas, progreso por páginas, XP, niveles, rachas, metas y diario. Si se declara un capítulo terminado, se exige reflexión antes de registrar más páginas de ese libro. En desarrollo personal, la aplicación y una acción concreta también son obligatorias. El registro de capítulos es manual.

## Datos y privacidad
Persistencia local con el esquema `lectio-v1`, compatible con el prototipo anterior mediante exportación/importación JSON. La edición seleccionada puede tener diferente número de páginas. La sincronización de Supabase todavía no está implementada; para ello se recomienda Auth + Postgres con políticas RLS por usuario.

## Tests
```bash
npm test
```
