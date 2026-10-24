# Shirube

Aplicación privada para aprender japonés mediante explicaciones, práctica escrita
y repasos. El objetivo es usarla desde PC, tableta y móvil, con acceso para hasta
cinco personas y progreso sincronizado.

**En desarrollo.** El curso, la API remota y la sincronización están incompletos.
El cierre general permanece pausado por decisión del usuario. El estado vigente,
los pendientes y las evidencias se mantienen en [docs/estado-actual.md](docs/estado-actual.md).

## Qué hay en este repositorio

- Interfaz en React y TypeScript, con Vite, temas y controles de práctica.
- Catálogos, generadores y validadores del curso de japonés.
- Registro de intentos, perfiles locales y copias de seguridad.
- Preparación de Cloudflare: Worker, D1 y acceso por correo autorizado.
- Documentación de contratos, fuentes, comprobaciones y trabajo pendiente.

La URL [shirube.swayinx.workers.dev](https://shirube.swayinx.workers.dev) solo
aloja un Worker de preparación protegido por Cloudflare Access. Después del PIN
devuelve **HTTP 503**, de forma deliberada. La aplicación completa aún no está
publicada allí. [Configuración y relevo](docs/plan-maestro/relevo-preparacion-cloudflare.md).

## Desarrollo local

El entorno actual utiliza Node.js 26 y npm 11. Las dependencias están fijadas
en `package-lock.json`.

1. Clonar el repositorio privado con una cuenta autorizada:

   ```bash
   git clone git@github.com:swayinx/shirube.git
   cd shirube
   ```

2. Preparar dependencias e índice curricular, proporcionando un checkout que
   conserve los audios verificados:

   ```bash
   npm run setup:worktree -- --media-from /ruta/al/checkout-con-medios
   ```

   Este comando instala con `npm ci`, comprueba los hashes del catálogo y copia
   los audios que falten. `public/course-audio/` está excluido de Git: un clon
   nuevo necesita esa copia autorizada para reproducir los medios disponibles.
   El setup no descarga ni sintetiza los audios.

3. Iniciar la aplicación:

   ```bash
   npm run dev
   ```

   Abrir <http://127.0.0.1:5173/>. Los datos locales pertenecen al origen del
   navegador; cambiar de puerto crea un espacio de datos distinto.

## Comprobaciones

```bash
npm test
npm run typecheck
npm run build:ui
```

`build:ui` incluye validaciones de contenido, medios, temas y tipos de la UI.
La compilación completa de cierre tiene controles adicionales en `npm run build`.
La documentación de cada capacidad delimita qué pruebas se ejecutaron y qué
queda pendiente; estos comandos no significan que el producto esté terminado.

## Infraestructura y datos privados

[`wrangler.jsonc`](wrangler.jsonc) contiene los bindings y valores no secretos
de Cloudflare. Su entrada actual es [`worker/preparation.ts`](worker/preparation.ts).
Desplegarla vuelve a publicar el Worker temporal 503. La entrada de producto,
sus migraciones, activos autenticados y pruebas se completarán en C04/C15.

El requisito es gasto cero: Workers/D1 y Zero Trust Free. R2 se retiró por su
facturación por uso; los medios se prepararán como Static Assets autenticados.
La alerta de US$0,01 de la cuenta solo avisa, no detiene cargos.
[Restricción de gasto y comprobaciones](docs/funcionalidades/acceso-y-sincronizacion.md#restricción-de-gasto-cero--2026-10-23).

Las credenciales de Wrangler, `.env*`, `.dev.vars*`, `.wrangler/`, dependencias,
builds, audios generados y `output/` quedan fuera de Git. No guardar tokens,
contraseñas, códigos PIN ni copias del progreso en este repositorio.
Las exclusiones se aplican a archivos nuevos; el historial conserva los archivos
versionados anteriormente.
Los IDs de infraestructura y la lista privada de acceso son configuración;
no son credenciales de autenticación.

## Documentación

- [Estado vigente y siguiente paso](docs/estado-actual.md).
- [Plan de cierre C00–C16](docs/plan-maestro/plan-final-curso-completo.md).
- [Mapa de funcionalidades y contratos](docs/funcionalidades/README.md).
- [Guía de modificaciones](docs/desarrollo/guia-de-modificaciones.md).
- [Preparación de Cloudflare y GitHub](docs/plan-maestro/relevo-preparacion-cloudflare.md).

## Licencia y recursos de terceros

Proyecto de uso privado. El código y los materiales originales de swayinx
se mantienen con **todos los derechos reservados**, según [LICENSE](LICENSE).
Los componentes, datos, ilustraciones y audios de terceros conservan sus propias
licencias y atribuciones: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
