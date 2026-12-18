```text
          .---------------------------------------.
         /                                         \
        /   L     EEEE   CCCC  TTTTT  III   OOO    \
       |    L     E     C        T     I   O   O    |
       |    L     EEE   C        T     I   O   O    |
       |    L     E     C        T     I   O   O    |
       |    LLLL  EEEE   CCCC    T    III   OOO  .  |
        \___________________  _____________________/
                            \/
                 R E A D  /  R E F L E C T  /  G R O W
```

# Lectio

**Lee con intención. Piensa con profundidad. Crece con cada página.**

Lectio es una aplicación web progresiva (PWA) de lectura personal que combina la organización de una biblioteca con un sistema de gamificación y un diario de pensamiento crítico. Inspirada en la experiencia de descubrir y registrar libros, pone el foco en algo más importante que la cantidad de lecturas: comprender las ideas, cuestionarlas y convertirlas en conocimiento útil.

> El objetivo no es leer más libros por obligación, sino construir una relación sostenible con la lectura.

## ¿Cómo funciona?

```text
  ______________     _____________     ______________     _____________
 |  01. ELIGE   |   |  02. LEE    |   | 03. REFLEXIONA|   | 04. APLICA  |
 |______________|-->|_____________|-->|_______________|-->|_____________|
        ^                                                       |
        '--------------- VUELVE A LEER -------------------------'
```

1. **Elige tu próxima lectura.** Busca un libro por título, autor o ISBN mediante Open Library. Añádelo a tu biblioteca con su portada, autor, año de publicación y páginas de la edición.
2. **Lee a tu ritmo.** Registra las páginas nuevas que has leído y, opcionalmente, el tiempo dedicado. Define tu meta diaria y sigue tu progreso.
3. **Reflexiona por capítulo.** Al marcar un capítulo como terminado, debes completar una reflexión antes de registrar más páginas de ese libro. Lectio no detecta capítulos automáticamente: el registro es manual.
4. **Aplica lo aprendido.** Para libros de desarrollo personal, debes identificar una situación real en la que aplicar las ideas y definir una acción concreta.
5. **Celebra tu progreso.** Acumula experiencia, sube de nivel, consigue logros y consulta tus rachas. Si pierdes una racha, puedes retomar la lectura al día siguiente: la constancia importa más que la perfección.

## Tu biblioteca

- Descubre libros y consulta metadatos del catálogo de Open Library.
- Organiza tus libros en **Por leer**, **Leyendo** y **Leído**.
- Registra tu avance por páginas y ajusta el total según tu edición.
- Califica cada libro de una a cinco estrellas (1 = malo; 5 = excelente).
- Añade libros manualmente cuando el catálogo no encuentre una edición.

## El diario: aprender a pensar

Cada reflexión está diseñada para practicar tres habilidades: comprensión, razonamiento crítico y escritura.

| Pregunta | Habilidad que desarrolla |
| --- | --- |
| ¿Qué te gustó o qué aprendiste? | Comprensión y síntesis |
| ¿Por qué te pareció importante? | Argumentación y justificación |
| ¿Qué cuestionarías de esta idea? | Evaluación de evidencias y contraargumentos |
| ¿Cómo lo aplicarías a tu vida? | Transferencia del conocimiento |
| ¿Qué acción concreta realizarás y cuándo? | Toma de decisiones y planificación |

Las primeras tres preguntas son obligatorias para todos los libros. En desarrollo personal, las dos preguntas de aplicación también son obligatorias. Las reflexiones quedan guardadas en tu diario y puedes consultarlas o editarlas más adelante.

## Gamificación

| Actividad | Experiencia |
| --- | ---: |
| Primera sesión de lectura registrada del día | +10 XP |
| Cada página nueva leída | +2 XP |
| Reflexión de capítulo | +25 XP |
| Libro completado | +80 XP |

Cada **150 XP** avanzas un nivel. Tu recorrido comienza como Aprendiz y continúa con rangos de Explorador, Lector constante, Pensador y Sabio. El panel de progreso muestra tu racha actual, récord de días consecutivos, páginas leídas, reflexiones, reto anual y logros desbloqueados.

## Tecnología

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js 16 · App Router |
| Interfaz | React 19 · JavaScript ES Modules |
| Estilos | Tailwind CSS 4 |
| Componentes | shadcn/ui · New York, componentes locales |
| Iconos | Lucide React |
| Catálogo | Open Library Search API y Covers API |
| Persistencia | LocalStorage · esquema `lectio-v1` |
| PWA | Web App Manifest y Service Worker |

La interfaz utiliza una barra lateral en desktop y navegación inferior en mobile. El catálogo necesita internet y devuelve los datos disponibles de cada libro; no incluye la descarga del texto completo.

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

En esta versión, los libros, el progreso y las reflexiones se guardan en el navegador. Desde Ajustes puedes exportar e importar un respaldo JSON, compatible con el esquema del prototipo original. No existe sincronización entre dispositivos ni autenticación todavía; borrar los datos del navegador sin un respaldo puede eliminar tu historial.

## Roadmap

- [x] Biblioteca personal y catálogo de libros.
- [x] Seguimiento de lectura, metas, niveles y rachas.
- [x] Diario de reflexión y aplicación práctica.
- [x] Interfaz responsive y configuración PWA.
- [x] Exportación e importación de respaldos.
- [ ] Autenticación y sincronización con Supabase.
- [ ] Políticas de seguridad RLS por usuario.
- [ ] Validación del build y despliegue en Vercel.
- [ ] Verificación de instalación y experiencia móvil.

---

**Lectio — Read. Reflect. Grow.**

Una página a la vez.
