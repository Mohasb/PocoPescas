# 🎣 POCOPESCAS

Diario de pesca inteligente: registra tus sesiones y capturas, consulta la previsión de actividad de los peces, **compite con tus amigos**, mira lo que pesca la comunidad y deja que la app aprenda en qué condiciones pescas mejor.

Hecho con **Angular 22** moderno: componentes *standalone*, **signals** (`signal`, `computed`, `linkedSignal`, `effect`, `resource`), `input()`/`output()`, control flow `@if/@for/@let`, `inject()`, rutas *lazy*, sin zone.js (zoneless) y PWA con `@angular/service-worker`. La web es estática (GitHub Pages) y los datos compartidos viven en **Supabase**.

**Web publicada:** https://mohasb.github.io/PocoPescas/ (entra con `demo` / `demo`) · Desarrollada con ayuda de Claude Code.

## Funcionalidades

| Sección | Qué hace |
|---|---|
| **Login y registro** | Crear cuenta (usuario, nombre, avatar, email y contraseña) y entrar. Con Supabase: cuentas reales (Supabase Auth). Sin nube: cuentas guardadas en el dispositivo (contraseña con hash SHA-256). **demo / demo** funciona siempre. |
| **Inicio** | Índice de pesca de ahora, mejor momento de la semana, 7 días, meteo actual, sol/luna/solunar, top 3 del mes, actividad de la comunidad, tus patrones, especies en temporada y artículo destacado. |
| **Previsión** | 7 días por horas con índice de actividad (0–100), mejor franja, gráfico horario, nivel del mar, periodos solunares, desglose de factores y **especie objetivo**. Calendario solunar mensual (funciona sin conexión). |
| **Mapa** | Mis spots, capturas, «zonas calientes», spots populares de la Costa Blanca, satélite y cartas náuticas. Toca un punto para ver su índice o guardarlo como spot. |
| **Diario** | Sesiones con fecha, horario, spot, modalidad, capturas (especie, cantidad, talla, peso, señuelo, suelta, foto), meteo **automática**, material, fotos, notas y valoración. |
| **👥 Comunidad** | Muro con las sesiones y capturas (con fotos) de todos los pescadores, filtrable por persona. Detalle de sesiones ajenas en solo lectura. |
| **🏆 Competición** | Ranking por **puntos, capturas, peso, pieza mayor o especies**, por semana/mes/año/histórico; podio; **reto del mes**; **10 logros**. |
| **Estadísticas** | KPIs, capturas por mes, rendimiento por franja/luna/presión/modalidad, récords, mejores señuelos y spots, y **tus patrones**. |
| **Especies** | Guía de 22 especies del Mediterráneo con ilustración, temporada, técnicas, cebos y talla mínima orientativa. |
| **Artículos** | Guías y curiosidades (calamar en Benidorm, solunar, presión, lubina, nudos, curiosidades, captura y suelta). |
| **Mi equipo** | Inventario de material con su efectividad. |
| **Perfil** | Tema claro/oscuro, especie objetivo, copia de seguridad (con fotos), datos de ejemplo. |

## Datos compartidos: Supabase

GitHub Pages solo sirve archivos (la web no puede escribir en ellos), así que los datos compartidos viven en **Supabase** (plan gratuito):

- Cada usuario es **un documento JSON** (tabla `pocopescas_users`) con sus sesiones, capturas, spots y equipo.
- Las **fotos** se comprimen en el móvil y se suben como JPEG al almacenamiento de Supabase (bucket `photos`).
- **Offline-first**: todo se guarda al instante en el dispositivo y se sincroniza en segundo plano (indicador ☁️ arriba a la derecha). Sin cobertura no se pierde nada: se sube al volver la conexión. Si hay conflicto entre dispositivos gana la versión más reciente.
- **Seguridad** (Row Level Security): solo los usuarios registrados ven los datos y cada uno solo puede modificar los suyos y sus fotos.

Si `src/app/config.ts` no tiene claves de Supabase, la app funciona igual pero **solo en local** (cada dispositivo con sus datos).

### Puesta en marcha de Supabase (una vez, ~5 minutos)

1. Crea una cuenta en [supabase.com](https://supabase.com) → **New project** (región *West EU*). Apunta la contraseña de la base de datos.
2. **SQL Editor → New query**: pega el contenido de [`supabase/setup.sql`](supabase/setup.sql) y pulsa **Run**.
3. **Authentication → Sign In / Providers → Email**: activado. Si no quieres que se pida confirmar el email al registrarse, desactiva *Confirm email*.
4. **Authentication → URL Configuration → Site URL**: la URL de GitHub Pages (`https://<usuario>.github.io/<repo>/`).
5. **Project Settings → API**: copia *Project URL* y la clave *anon / publishable* en [`src/app/config.ts`](src/app/config.ts) y haz push. (Esa clave está pensada para ir en el navegador; la seguridad la ponen las políticas del paso 2.)

## Administración y analíticas

Panel en `#/admin`, visible solo para la cuenta administradora (tabla `pocopescas_admins`, que solo se modifica desde el SQL Editor de Supabase). Todas las acciones se verifican en la base de datos con `pocopescas_is_admin()`. Se instala con [`supabase/admin.sql`](supabase/admin.sql).

- **Resumen:** usuarios, activos, altas, sesiones, capturas, visitas.
- **Usuarios:** listado con email, alta y último acceso; bloquear/desbloquear (un bloqueado no puede publicar y desaparece de la comunidad) y eliminar cuenta con sus datos y fotos.
- **Contenido:** moderación de sesiones y fotos de cualquier usuario.
- **Anuncios:** avisos que ven todos los usuarios arriba de la app.
- **Analíticas:** visitas por día y tipo (persona, persona que llega desde una IA, agente IA, navegador automatizado, buscador, bot), IAs detectadas, procedencia, páginas, países, dispositivos y últimas visitas. Sin cookies ni IPs y respetando «Do Not Track»; se guardan 180 días.

**Límite:** los rastreadores de IA que solo descargan el HTML sin ejecutar JavaScript (GPTBot, ClaudeBot, PerplexityBot…) no son visibles desde GitHub Pages. Para verlos: dominio propio + Cloudflare (plan gratuito) delante de la web y su panel de *AI Crawl Control* / analíticas de bots.

## Competición

Compiten automáticamente todos los usuarios de la comunidad. Puntos: 10 por pieza + 0,5 por cm + 20 por kg + 5 por pieza soltada + 15 por especie distinta del periodo. Además se pueden importar «tarjetas» (JSON) de alguien que no use la app.

## Cómo «aprende» de tus hábitos

`core/insights.service.ts` es un `computed` sobre tus sesiones: compara tus capturas por sesión en cada condición (luz, luna, presión, viento, oleaje, estación, modalidad, spot, señuelo) con tu media, con suavizado bayesiano. A partir de **4 sesiones** ese factor personal ajusta el índice de la previsión.

## Desarrollo

```bash
npm install
npm start            # http://localhost:4200
npm run build:gh     # build de producción para GitHub Pages → dist/pocopescas/browser
```

Para probar: **demo / demo** (datos de ejemplo en Benidorm y rivales ficticios; nunca se suben a la nube) o crea tu cuenta en «Crear cuenta». En modo local también sirven los usuarios de `src/app/data/users.json` (admin, pepe, lucia).

## Publicar en GitHub Pages

1. Sube el proyecto a un repositorio de GitHub (rama `main`).
2. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. El workflow `.github/workflows/deploy.yml` compila y publica en cada push. Quedará en `https://<usuario>.github.io/<repo>/`.

Se usa *hash routing* (`#/ruta`) y `--base-href ./`, así que funciona con cualquier nombre de repositorio sin configurar redirecciones 404.

## Arquitectura y evolutivos

La app está separada en capas para poder crecer sin reescribirla:

| Capa | Contrato | Implementaciones |
|---|---|---|
| Datos | `core/backend/data-backend.ts` (`DataBackend`) | `LocalBackend`, `SupabaseBackend` |
| Autenticación | `core/auth/auth-provider.ts` (`AuthProvider`) | `LocalAuthProvider`, `SupabaseAuthProvider` |
| Estado | servicios con signals (`StoreService`, `CommunityService`, `InsightsService`, `CompetitionService`) | — |
| Lógica pura | `forecast.ts`, `solunar.ts`, `utils.ts` | sin dependencias de Angular |

**¿Backend propio en el futuro** (API REST, Node, .NET, Firebase…)? Crea una clase que extienda `DataBackend` y otra que extienda `AuthProvider`, y cámbialas en las dos factorías de `app.config.ts`. Ninguna página tiene que cambiar.

Ideas de evolutivos: notificaciones cuando se acerque un día excelente, ocultar la ubicación de spots secretos a los demás, comentarios y «me gusta» en el muro, ligas por temporada, reconocimiento de especie por foto, mareas oficiales, editar perfil y avatar.

## Datos y privacidad

- Con Supabase, los datos solo los ven usuarios registrados; las fotos son accesibles por su URL (difícil de adivinar).
- `users.json` (y el usuario demo) son solo para pruebas y son públicos: no pongas contraseñas reales ahí.
- Las tallas mínimas son orientativas (UE): consulta siempre la normativa de tu comunidad autónoma.

## Estructura

```
src/app/
├── app.ts · app.config.ts · app.routes.ts   # raíz, providers (capas intercambiables), rutas lazy
├── config.ts                                # claves de Supabase
├── data/        users.json · species.ts · articles.ts
├── core/
│   ├── backend/   data-backend · local-backend · supabase-backend · supabase-client
│   ├── auth/      auth-provider · local-auth · supabase-auth
│   ├── auth.service · auth.guard · store.service · community.service · photo.service · ui.service
│   ├── weather.service (Open-Meteo) · solunar (SunCalc) · forecast (índice) · insights.service (hábitos)
│   └── competition.service · art · seed · utils · models
├── layout/      shell · location-picker
├── shared/      ui · weather-ui · session-card · chart · spot-editor
└── pages/       login · home · forecast · map · journal · session-detail · session-form ·
                 community · competition · stats · species · articles · article · gear · profile
supabase/        setup.sql (tabla, fotos y permisos)
public/          img/ (logo, icono, ilustraciones y portadas SVG) · icons/ (PWA) · manifest
```

## Servicios externos (gratuitos)

[Supabase](https://supabase.com) (cuentas, datos y fotos) · [Open-Meteo](https://open-meteo.com) (previsión, histórico, mar, geocodificación) · [OpenStreetMap](https://www.openstreetmap.org), Esri y [OpenSeaMap](https://www.openseamap.org) con [Leaflet](https://leafletjs.com) · [SunCalc](https://github.com/mourner/suncalc) · [Chart.js](https://www.chartjs.org).

---
Pesca siempre con licencia y respetando tallas, cupos y zonas protegidas. 💙
