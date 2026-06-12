# Thrive — Contexto del proyecto para Claude Code

## Descripción

App de frases motivadoras para fitness dirigida a principiantes. El usuario elige su deporte, intensidad y tono, y recibe frases diarias adaptadas a su perfil. Incluye modo sesión para cuando está entrenando, racha diaria estilo Duolingo, frases favoritas y frases propias.

**Nombre:** Thrive | **Slug:** thrive-sport
**Modelo de negocio:** freemium con suscripción mensual (RevenueCat — implementado)
**Stack:** React Native 0.81 + Expo 54 + Expo Router 6
**Idiomas:** Español y English (i18n con i18n-js + expo-localization)

---

## Stack técnico

| Dependencia                                 | Uso                                            |
| ------------------------------------------- | ---------------------------------------------- |
| `expo-router`                               | Navegación basada en archivos                  |
| `i18n-js` + `expo-localization`             | Internacionalización ES/EN                     |
| `@react-native-async-storage/async-storage` | Persistencia local de datos                    |
| `expo-notifications`                        | Notificaciones locales diarias                 |
| `@react-native-community/datetimepicker`    | Selector de hora nativo iOS                    |
| `@expo/vector-icons`                        | Iconos (Ionicons)                              |
| `react-native-gesture-handler`              | Gestos de swipe en home                        |
| `react-native-reanimated`                   | Animaciones                                    |
| `react-native-safe-area-context`            | SafeAreaView en todas las pantallas            |
| `react-native-purchases`                    | RevenueCat — gestión de suscripciones          |
| `react-native-purchases-ui`                 | RevenueCat UI (disponible para uso futuro)     |
| `expo-sharing`                              | Compartir frases                               |
| `expo-haptics`                              | Feedback táctil                                |
| `react-native-view-shot`                    | Captura de pantalla para compartir como imagen |

---

## Estructura de archivos

```
MotivaApp/
├── app/
│   ├── _layout.tsx              # Layout raíz con Stack, headerShown: false
│   ├── index.tsx                # Entrada — muestra splash una vez, luego redirige a onboarding o home
│   ├── splash.tsx              # Splash screen animado (reanimated) al arrancar la app
│   ├── settings.tsx             # Perfil unificado: acciones rápidas, racha, configuración (nombre, deporte, modo, tema, idioma, notificaciones), legal
│   ├── (tabs)/
│   │   ├── _layout.tsx          # Tab bar (Inicio + Guardadas)
│   │   ├── home.tsx             # Home inmersivo con scroll de frases
│   │   └── saved/               # Stack del tab Guardadas
│   │       ├── _layout.tsx      # Stack navigator sin header
│   │       ├── index.tsx        # Hub grid — Favoritas, Mis frases, Historial, Colecciones
│   │       ├── favorites.tsx    # Favoritas con búsqueda, like, share, pill → favoritesfeed
│   │       ├── favoritesfeed.tsx# Feed inmersivo de favoritas con swipe (fondo #1C1510)
│   │       ├── quotedetail.tsx  # Vista inmersiva de una frase guardada (fondo #1C1510)
│   │       ├── myquotes.tsx     # Mis frases: búsqueda, orden, editar, eliminar, like, share, pill añadir
│   │       ├── addquote.tsx     # Añadir/editar frase propia (modo edición si recibe param id)
│   │       └── history.tsx      # Historial de frases vistas (hasta 100) + limpiar
│   └── onboarding/
│       ├── _layout.tsx          # Layout del onboarding — Stack sin header (sin contexto)
│       ├── 01-problem.tsx       # Pantalla 1 — problema (enganche emocional)
│       ├── 02-solution.tsx      # Pantalla 2 — solución que ofrece Thrive
│       ├── 03-name.tsx          # Pantalla 3 — nombre del usuario
│       ├── 04-sport.tsx         # Pantalla 4 — elegir deporte
│       ├── 05-age.tsx           # Pantalla 5 — rango de edad (auto-avance)
│       ├── 06-gender.tsx        # Pantalla 6 — sexo/identidad (auto-avance)
│       ├── 07-goal.tsx          # Pantalla 7 — objetivo principal (auto-avance)
│       ├── 08-frequency.tsx     # Pantalla 8 — frecuencia objetivo (auto-avance)
│       ├── 09-barrier.tsx       # Pantalla 9 — barrera principal (auto-avance, sin scroll)
│       ├── 10-commitment.tsx    # Pantalla 10 — compromiso (auto-avance, guarda recommendedMode)
│       ├── 11-loading.tsx       # Pantalla 11 — loading 3s + tap-to-skip (checks de todos los datos)
│       ├── 12-summary.tsx       # Pantalla 12 — resumen compacto sin scroll (grid 2×2 + reto)
│       ├── 13-streak.tsx        # Pantalla 13 — explicación de racha
│       ├── 14-graph.tsx         # Pantalla 14 — gráfico social proof
│       ├── 15-notifications.tsx # Pantalla 15 — recordatorios de entrenamiento (stepper 1-5 + rango horario + permiso)
│       ├── 16-icon.tsx          # Pantalla 16 — icono de app (sin candados, aplica al elegir)
│       ├── 17-theme.tsx         # Pantalla 17 — tema visual del home: noche/crema/… (sin candados, aplica al elegir)
│       ├── 18-trial.tsx         # Pantalla 18 — prueba gratuita (fondo oscuro, 3 checks)
│       ├── 19-notification.tsx  # Pantalla 19 — recordatorio del trial (solo permiso; NO configura entrenamientos)
│       └── 20-paywall.tsx       # Pantalla 20 — paywall cronología 3 pasos → finishOnboarding
├── components/
│   ├── OnboardingButton.tsx     # Botón reutilizable del onboarding (primary/secondary/text)
│   ├── OnboardingProgress.tsx   # Barra de progreso superior del onboarding (1-20)
│   ├── ProgressDots.tsx         # Indicador de progreso del onboarding (legacy, puede eliminarse)
│   ├── ScreenHeader.tsx         # Header compartido: ← título centrado + slot derecha opcional (usado en settings, saved)
│   ├── ShareCard.tsx            # Tarjeta cuadrada 1:1 para compartir frase como imagen (capturada con ViewShot)
│   ├── StreakCalendar.tsx       # Calendario de racha (bottom sheet)
│   └── StreakMilestone.tsx      # Modal de celebración en milestones de racha (7/30/100/365)
├── src/
│   ├── i18n.ts                  # Configuración i18n, detecta idioma guardado o del sistema
│   ├── storage.ts               # Helpers de AsyncStorage (todas las operaciones)
│   ├── quotes.ts                # Lógica de frases: filtrado, anti-repetición, modo sesión
│   ├── notifications.ts        # Programar/cancelar notificaciones locales diarias
│   ├── review.ts               # maybeRequestReview: pide reseña en la store tras 3 días de racha (una vez)
│   └── share.ts                 # Helper captureAndShare: captura ViewShot ref y llama expo-sharing
├── locales/
│   ├── es/
│   │   ├── common.json          # Textos de UI en español (onboarding, home, ajustes...)
│   │   └── sports/
│   │       ├── running.json     # Frases de running en español
│   │       ├── gym.json         # Frases de gym en español
│   │       ├── yoga.json        # Frases de yoga en español
│   │       └── cycling.json     # Frases de ciclismo en español
│   └── en/
│       ├── common.json          # Textos de UI en inglés
│       └── sports/
│           ├── running.json     # Frases de running en inglés
│           ├── gym.json
│           ├── yoga.json
│           └── cycling.json
└── scripts/
    └── reset-project.js
```

---

## Sistema de diseño

### Paleta de colores

| Nombre         | Hex       | Uso                                               |
| -------------- | --------- | ------------------------------------------------- |
| Base crema     | `#F5F0E8` | Fondo pantallas claras (onboarding, ajustes)      |
| Arena          | `#E8DCC8` | Fondos de tarjetas, items no seleccionados        |
| Tierra         | `#C8A882` | Bordes, textos secundarios suaves                 |
| Roble          | `#8B5E3C` | Labels, subtítulos, iconos inactivos              |
| Marrón oscuro  | `#2D1F0E` | Tarjetas oscuras, items seleccionados, fondo home |
| Home fondo     | `#1C1510` | Fondo del home inmersivo                          |
| Noche interior | `#3A3226` | Elementos dentro de tarjetas oscuras              |
| Fuego (acción) | `#D4521C` | Botones primarios, CTAs, elementos activos        |
| Texto oscuro   | `#6B5A40` | Texto secundario en fondos claros                 |
| Borde suave    | `#D4C5A9` | Bordes de tarjetas en fondos claros               |

### Tipografía

- Título principal: `fontSize: 22-28`, `fontWeight: '500'`, color `#2D1F0E`
- Frase del día: `fontSize: 28`, `fontWeight: '500'`, `lineHeight: 38`, color `#F5F0E8`
- Etiqueta deporte: `fontSize: 11`, `fontWeight: '500'`, `letterSpacing: 2`, `textTransform: 'uppercase'`, color `#D4521C`
- Subtítulo: `fontSize: 14-16`, `fontWeight: '400'`, color `#6B5A40`
- Label small: `fontSize: 10-12`, `fontWeight: '500'`, `letterSpacing: 1`, `textTransform: 'uppercase'`, color `#8B5E3C`

### Componentes recurrentes

- **Botón primario:** fondo `#D4521C`, `borderRadius: 12`, padding 16, texto blanco `#FFF5EE`
- **Botón secundario:** fondo transparente, borde `#C8A882`, texto `#8B5E3C`
- **Tarjeta oscura:** fondo `#2D1F0E`, `borderRadius: 14`, padding 20
- **Tarjeta clara:** fondo `#E8DCC8`, `borderRadius: 12-16`, padding 12-16
- **Bottom sheet:** Modal con `animationType: 'fade'` + `Animated.spring` coordinado, fondo `#F5F0E8`, `borderTopLeftRadius: 24`, `borderTopRightRadius: 24`
- **Pill botón flotante:** fondo `#2D1F0E`, `borderRadius: 30`, borde `#3A3226`

---

## Arquitectura de datos

### AsyncStorage — claves usadas

| Clave               | Tipo                      | Descripción                                                 |
| ------------------- | ------------------------- | ----------------------------------------------------------- |
| `onboarding_done`   | `'true'`                  | Si el usuario completó el onboarding                        |
| `selected_sport`    | `string`                  | Deporte elegido: `running`, `gym`, `yoga`, `cycling`        |
| `notification_hour` | `string`                  | Hora en formato `HH:MM`                                     |
| `streak`            | `string` (number)         | Días consecutivos de racha                                  |
| `last_open`         | `string`                  | Fecha del último acceso (`Date.toDateString()`)             |
| `total_views`       | `string` (number)         | Total de frases vistas                                      |
| `saved_quotes`      | `JSON string[]`           | Array de IDs de frases guardadas                            |
| `my_quotes`         | `JSON MyQuote[]`          | Frases propias `{id, text, author?, createdAt}`             |
| `modes`             | `JSON Mode[]`             | Modos seleccionados: `calma`, `impulso`, `humor`, `militar` |
| `app_language`      | `string`                  | Idioma manual: `es`, `en` (si no, usa el del sistema)       |
| `seen_quotes`       | `JSON string[]`           | IDs de frases ya vistas (anti-repetición)                   |
| `history`           | `JSON string[]`           | Textos de frases vistas (hasta 100, más reciente primero)   |
| `liked_quotes`      | `JSON string[]`           | Textos de frases con like                                   |
| `show_fav_feed`     | `'true'/'false'`          | Si las favoritas se mezclan en el feed del home             |
| `session_active`    | `'true'/'false'`          | Si hay una sesión de entrenamiento activa                   |
| `session_interval`  | `string` (number)         | Intervalo de notificaciones de sesión en minutos (5/10/15)  |
| `streak_mode`       | `'session'/'open'`        | Cuándo sube la racha: al abrir la app o al terminar sesión  |
| `reminders`         | `JSON Reminder[]`         | Array de recordatorios configurados por el usuario          |
| `user_name`         | `string`                  | Nombre del usuario (guardado al completar onboarding)       |
| `is_premium`        | `'true'/'false'`          | Si el usuario inició prueba gratuita/es premium             |
| `app_color_scheme`  | `'light'/'dark'/'system'` | Esquema de color del sistema (Appearance)                   |

### Métodos Storage destacados

- `updateMyQuote(id, { text, author? })` — edita una frase propia existente
- `clearMyQuotes()` — elimina todas las frases propias
- `getReminders() / setReminders(reminders)` — lee/guarda el array completo de recordatorios
- `setColorScheme(v) / getColorScheme()` — esquema de color `'light'|'dark'|'system'` (clave `app_color_scheme`)
- `getModes() / setModes(modes)` — lee/guarda los modos seleccionados (default: `['impulso']`)
- `setName(name) / getName()` — nombre del usuario guardado en el onboarding
- `setPremium(bool) / isPremium()` — estado premium del usuario

### Formato de Quote

```ts
export type Mode = "calma" | "impulso" | "humor" | "militar";

export interface Quote {
  id: string; // ej: "running_impulso_pre_001"
  mode: Mode;
  context: "pre" | "during" | "both";
  text: string;
  enabled: boolean;
}
```

### Los 4 modos

| Modo      | Descripción (ES)              | Descripción (EN)              |
| --------- | ----------------------------- | ----------------------------- |
| `calma`   | Suave y filosófico            | Soft and philosophical        |
| `impulso` | Energético y directo          | Energetic and direct          |
| `humor`   | Gracioso y motivador          | Funny and motivating          |
| `militar` | Sin excusas, máxima exigencia | No excuses, maximum intensity |

### Convención de IDs

`{sport}_{mode}_{context}_{número}`

Ejemplo: `running_impulso_during_003`

### Carga de frases

Las frases se cargan dinámicamente según deporte e idioma:

- Ruta: `locales/{lang}/sports/{sport}.json`
- El idioma se obtiene de `Storage.getLanguage()` o `getLocales()[0].languageCode`
- Se filtra por `mode`, `context` y `enabled: true`
- Anti-repetición: se excluyen IDs en `seen_quotes`, al agotar todas se resetea

### i18n

- Textos de UI en `locales/{lang}/common.json`
- Frases en `locales/{lang}/sports/{sport}.json`
- `src/i18n.ts` inicializa con idioma guardado en Storage o del sistema
- Siempre usar `t('clave')` para textos visibles — nunca strings hardcodeados

---

## Navegación (Expo Router)

```
/ (index.tsx)
├── Si onboarding no completado → /onboarding/01-problem
│   ├── /onboarding/01-problem
│   ├── /onboarding/02-solution
│   ├── /onboarding/03-name
│   ├── /onboarding/04-sport
│   ├── /onboarding/05-age
│   ├── /onboarding/06-gender
│   ├── /onboarding/07-goal
│   ├── /onboarding/08-frequency
│   ├── /onboarding/09-barrier      (barrera, auto-avance)
│   ├── /onboarding/10-commitment   (compromiso, auto-avance)
│   ├── /onboarding/11-loading      (animado 3s, tap-to-skip)
│   ├── /onboarding/12-summary      (compacto, sin scroll)
│   ├── /onboarding/13-streak
│   ├── /onboarding/14-graph
│   ├── /onboarding/15-notifications (recordatorios de entrenamiento)
│   ├── /onboarding/16-icon         (icono de app, aplica al elegir)
│   ├── /onboarding/17-theme        (tema visual home, aplica al elegir)
│   ├── /onboarding/18-trial
│   ├── /onboarding/19-notification  (recordatorio del trial, solo permiso)
│   └── /onboarding/20-paywall      → guarda todo; revierte icono/tema a default si no premium → /(tabs)/home
│
└── Si onboarding completado → /(tabs)/home
    ├── /(tabs)/home           # Home inmersivo pantalla completa
    ├── /(tabs)/saved          # Guardadas (pestañas: Favoritas, Mis frases)
    ├── /settings              # Perfil unificado (acciones rápidas, racha, configuración, legal)
    └── /reminders             # Recordatorios: lista + editor bottom sheet
                               # Acceso: tarjeta rápida o ítem Notificaciones en /settings
```

---

## OnboardingSession

El onboarding usa `src/onboardingSession.ts` como almacén temporal con prefijo `ob_` en AsyncStorage.
Esto evita pérdida de datos cuando `router.replace` destruye el componente padre.

```ts
import { OnboardingSession } from "@/src/onboardingSession";

// Guardar:
await OnboardingSession.setName("Juan");
await OnboardingSession.setSport("running");
await OnboardingSession.setAge("26-35");
await OnboardingSession.setGender("male");
await OnboardingSession.setGoal("consistency");
await OnboardingSession.setFrequency("4-5");
await OnboardingSession.setBarrier("motivation");
await OnboardingSession.setCommitment("ready");
await OnboardingSession.setRecommendedMode("impulso");
await OnboardingSession.setNotifCount(3);

// Leer:
const name = await OnboardingSession.getName();
const sport = await OnboardingSession.getSport();
const mode = await OnboardingSession.getRecommendedMode();

// Limpieza al finalizar onboarding (llamado en 20-paywall):
await OnboardingSession.clear();
```

Claves `ob_name`, `ob_sport`, `ob_age`, `ob_gender`, `ob_goal`, `ob_frequency`, `ob_barrier`, `ob_commitment`, `ob_mode`, `ob_notif_count`. Se borran todas al llamar `clear()`. El icono y el tema visual no pasan por OnboardingSession: las pantallas `15-icon`/`16-theme` los aplican directo a `Storage` al elegir.

La pantalla 20 (paywall) es la única que persiste el resto de datos definitivos (nombre, deporte, modos, racha…).

---

## Componentes de onboarding

- **`OnboardingButton`** — `variant: 'primary' | 'secondary' | 'text'`, `disabled` desactiva con color gris
- **`OnboardingProgress`** — barra lineal `current/total` (total=20 por defecto), naranja `#D4521C`

---

## Features implementadas

- Onboarding completo — 20 pantallas con diseño tierra:
  - `01-problem` → gancho emocional con animación secuencial palabra a palabra + haptics (stagger 500ms)
  - `02-solution` → propuesta de valor en fondo oscuro `#1C1510`, misma animación (stagger 500ms)
  - `03-name` → input nombre con KeyboardAvoidingView, borde naranja al focus
  - `04-sport` → grid 2×2 con tarjetas animadas (spring scale), selección única
  - `05-age` → rango de edad en grid de pills, avance automático (`setAge`)
  - `06-gender` → identidad (3 opciones), avance automático (`setGender`)
  - `07-goal` → objetivo principal (cards icono+título+desc), avance automático (`setGoal`)
  - `08-frequency` → frecuencia objetivo (3 cards), avance automático (`setFrequency`)
  - `09-barrier` → barrera principal (5 opciones), avance automático a 600ms, sin scroll
  - `10-commitment` → compromiso (5 opciones), avance automático, guarda `commitment` + `recommendedMode`
  - `11-loading` → círculo porcentaje animado (3s) + 7 checks + tap-to-skip + haptics
  - `12-summary` → resumen compacto sin scroll: grid 2×2 (deporte, modo, objetivo, frecuencia) + tarjeta de reto personalizado
  - `13-streak` → círculo naranja con aura pulsante + rayos giratorios + mini calendario
  - `14-graph` → gráfico SVG con 2 líneas animadas (react-native-svg) + pills flotantes
  - `15-notifications` → recordatorios de entrenamiento: stepper 1-5 + rango horario desde/hasta + switch racha; guarda `notif_count`, pide permiso y programa `scheduleReminders`
  - `16-icon` → selector de icono de app (grid 3×3, sin candados); aplica al instante con `setAppIcon`
  - `17-theme` → selector de tema visual del home (noche/crema/carbón/…, sin candados); aplica al instante con `Storage.setTheme`
  - `18-trial` → fondo oscuro `#1C1510`, icono 🎁, 3 checks con fade secuencial
  - `19-notification` → recordatorio del trial: preview mock + permiso para avisar antes de que termine la prueba (NO configura entrenamientos)
  - `20-paywall` → cronología vertical 3 pasos (Hoy/Día 2/Día 4) + CTA prueba gratuita → `finishOnboarding()`
- Icono (`15-icon`) y tema (`16-theme`) se eligen libremente y se aplican al instante; si el usuario no es premium, `finishOnboarding` (y `enforceFreeLimit` en arranque) los revierte a default (`icon=default`, `theme=noche`)
- `finishOnboarding()` en `20-paywall`: guarda nombre, deporte, modos, racha=1, fecha, vistas=0; si no premium revierte icono/tema a free defaults → navega a `/(tabs)/home`
- Selección de deporte con estado activo
- TimePicker nativo iOS para hora de notificación
- Home inmersivo pantalla completa fondo `#1C1510`
- Scroll vertical de frases con swipe (solo anima la frase, header estático)
- Animación fade + slide al cambiar frase
- Botón pill flotante guardar/guardada
- Botón bookmark en header → navega a guardadas
- Botón perfil/ajustes en header → navega a settings
- Racha estilo Duolingo con llama y bottom sheet con calendario
- Persistencia completa con AsyncStorage
- Notificaciones locales diarias programadas
- Internacionalización ES + EN
- Banco de frases por deporte con campos: id, intensity, tone, context, enabled
- Anti-repetición de frases con seen_quotes
- **Perfil unificado** (`/settings`) — pantalla única con:
  - Grid 2×2 acciones rápidas: Guardadas, Icono app, Recordatorios, Widgets
  - Tarjeta racha oscura con llama + calendario
  - Lista CONFIGURACIÓN (tarjeta única): Nombre, Deporte, Modo, Tema, Idioma, Notificaciones
  - Lista LEGAL: Política de privacidad, Términos de uso, Valorar app, Versión
  - Bottom sheets para: editar nombre, deporte, modo, tema (claro/oscuro/sistema), idioma
- **Sistema de temas** — `ThemeContext` (`src/ThemeContext.tsx`) con `ThemeProvider` + hook `useTheme()`. 3 opciones (`light`/`dark`/`system`), persiste en `app_color_scheme`. `ThemeProvider` envuelve la app en `_layout.tsx`. Dos paletas exportadas en `src/theme.ts`: `LightTheme` y `DarkTheme`. Hook: `const { theme, themeMode, setThemeMode, isDark } = useTheme()`
- Sistema de modos: intensidad (suave/intenso/bestia) + tono (general/humor/filosofia)
- Hub grid de guardadas con 4 tarjetas: Favoritas, Mis frases, Historial, Colecciones (próximamente)
- Favoritas: tarjetas claras con búsqueda en tiempo real, like, share, pill "Mostrar en el feed" → favoritesfeed
- FavoritesFeed: feed de swipe solo con frases favoritas, mismo diseño que home, botón × para salir
- QuoteDetail: pantalla inmersiva #1C1510 igual que home — muestra frase guardada con like + share
- Mis frases: rediseño consistente con Favoritas — búsqueda, orden reciente/antiguo, tarjetas claras con fecha y autor (italic), menú ··· por tarjeta (editar/eliminar), menú ··· en header (seleccionar todo/eliminar todas), iconos like+bookmark+share, pill "Añadir frase" fijo abajo
- Editar frase propia: `addquote` detecta param `id` → modo edición (precarga campos, botón "Guardar cambios", llama `updateMyQuote`)
- QuoteDetail: detecta param `myQuoteId` → oculta etiqueta deporte, muestra autor italic si existe
- Historial: últimas 100 frases vistas (se añaden al hacer swipe en home) con opción a limpiar
- Sección "Recientes" horizontal en hub con las 5 últimas frases guardadas

---

## Features implementadas (continuación)

- **Modo sesión** — botones circulares en home arriba derecha (topRightButtons, posición absoluta)
  - Botón corona (`ribbon`) — solo visible para usuarios free, navega a `/paywall`
  - Botón entrenar — barbell-outline si premium (abre session sheet), lock-closed si free (navega a paywall)
  - Cuando sesión activa: botón entrenar muestra stop-circle-outline con borde pulsante naranja → abre stop sheet
  - Ambos botones en `topRightButtons` View absoluto `top: 56, right: 20`
  - Bottom sheet de inicio: selector de intervalo 5/10/15 min, llama `scheduleSessionNotifications`
  - Bottom sheet de finalizar: confirmación con opción de continuar, cancela notificaciones
  - Racha sube al finalizar sesión si `streakMode === 'session'` (animación spring scale 1→1.3→1)
  - Ajustes → sección SESIÓN: intervalo y switch "Contar racha con sesión"
  - `scheduleSessionNotifications` programa 20 notificaciones `during` sin cancelar recordatorios

---

## Features implementadas (continuación 2)

- **Recordatorios** — pantalla `/reminders` accesible desde la tarjeta "Recordatorios" en settings
  - Lista de hasta 5 recordatorios con tarjetas: pills de días, texto "X avisos · HH:MM – HH:MM", switch on/off, icono trash
  - Editor bottom sheet: días (L-D + accesos rápidos), avisos al día (1/3/5), rango horario DESDE/HASTA con DateTimePicker
  - Validación: rango de tiempo obligatorio para count > 1; mínimo 1 día seleccionado
  - Migración: si hay `notification_hour` pero no `reminders`, crea un recordatorio por defecto (L-V, 1 aviso)
  - `scheduleReminders(reminders, sport)` — cancela todas las `type:'reminder'`, reprograma semanalmente
  - Tarjeta "Recordatorios" en settings muestra el conteo de recordatorios activos con `useFocusEffect`
  - Onboarding crea un Reminder L-V con el count y rango horario elegidos por el usuario

---

## Features implementadas (continuación 3)

- **Selección de icono de app** — `expo-dynamic-app-icon@1.2.0` instalado y configurado en `app.json`
  - El plugin declara los 9 iconos (`default` + 8 alternativos) mapeados a `assets/icons/icon-*.png`
  - Los ids del plugin coinciden con `AppIconId` en `src/appIcon.ts` (`setAppIcon(id)`)
  - Solo funciona en build nativo (prebuild + Xcode / EAS dev build); **en Expo Go el módulo nativo no existe** y `setAppIcon` cae al fallback (guarda la preferencia, no cambia el icono)
  - Tras editar el set de iconos hay que reconstruir (`npx expo prebuild` + build nativo)

- **Feedback** — `app/feedback.tsx` accesible desde Legal en settings
  - Pills de tipo: Sugerencia / Error / Elogio / Otro
  - Envío por `mailto:thrivefitness.app@gmail.com` vía `Linking.openURL`
  - Fallback: copia el email al portapapeles con `expo-clipboard` si no hay app de correo
  - Pantalla de éxito animada tras abrir el cliente de correo
  - Incluye deporte y estado premium en el cuerpo del email automáticamente

- **Tutorial de primera vez** — overlay de 4 pasos sobre `app/(tabs)/home.tsx`
  - Componente `components/TutorialOverlay.tsx` con fade-in por paso + flecha pulsante animada
  - 4 pasos: swipe (frase central), entrenar (botón top-right), guardar (corazón), perfil/racha (nav button)
  - `Storage.getTutorialDone()` / `Storage.setTutorialDone()` — clave `tutorial_done`
  - Se muestra solo la primera vez; tooltip arriba o abajo según el paso
  - Textos en i18n bajo la clave `tutorial.*` (ES + EN)

---

## Features implementadas (continuación 4)

- **Prompt de valoración** — `src/review.ts` con `maybeRequestReview(streak)`
  - Usa `expo-store-review`; pide la reseña nativa al alcanzar 3 días de racha
  - Clave AsyncStorage `review_requested` para no volver a pedirla
  - Se invoca desde `app/(tabs)/home.tsx` en un `useEffect` cuando `streak >= 3`
  - Analítica: `track('review_requested', { streak })`

- **Milestone de racha** — `components/StreakMilestone.tsx` (modal de celebración con reanimated + haptics)
  - Milestones en 7/30/100/365 días (`isMilestone(streak)`); emoji y título según el hito
  - Clave AsyncStorage `milestone_shown_${streak}` para mostrarlo solo una vez por hito
  - Se controla desde `home.tsx`; recibe `theme={uiTheme}` (light/dark) para colores
  - Textos en i18n bajo la clave `milestone.*` (ES + EN)
  - Analítica: `track('streak_milestone_reached', { streak })`

- **Splash screen animado** — `app/splash.tsx` (reanimated: logo 🔥 + THRIVE + tagline)
  - Se muestra una sola vez por arranque; `app/index.tsx` usa un flag de módulo (`splashShown`) y redirige a `/splash`, que tras ~1.8s navega a `/` (evita bucle index↔splash)
  - Registrado en `app/_layout.tsx` como `Stack.Screen name="splash"`
  - Analítica: `track('splash_viewed')`

---

## RevenueCat

- **API Key iOS:** `process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY` (producción)
- **Entitlement:** `premium`
- **Product ID:** `com.jon.thrive.annual`
- **Inicialización:** `initRevenueCat()` llamado en `app/_layout.tsx` al arrancar
- **Hook:** `usePremium()` en `src/usePremium.ts` — lee local primero, luego verifica con RC
- **Paywall in-app:** `app/paywall.tsx` — modal accesible desde cualquier punto de la app (`router.push('/paywall')`)
- **Nota:** RevenueCat requiere Development Build — **no funciona en Expo Go**

---

## Sistema freemium — enforcement ✅

- **`src/premiumGuard.ts`** — `enforceFreeLimit()` corrige los datos del usuario al perder o no tener premium
  - Free defaults: `sport=running`, `modes=['impulso']`, `colorScheme=system`, `icon=default`
  - Se llama en `app/_layout.tsx` al arrancar la app
  - Se llama en `src/usePremium.ts` al detectar pérdida de premium (local=true pero RC=false)
- **`src/usePremium.ts`** — verifica RC si hay premium local; si RC dice false, llama `enforceFreeLimit()` y baja a free
- **`app/onboarding/20-paywall.tsx`** — `finishOnboarding(hasPremium)`; si `hasPremium=false` revierte a free defaults el color scheme (`system`), icono (`default`) y tema visual del home (`noche`). El icono y tema ya se aplicaron al elegirlos en `15-icon`/`16-theme`

---

## Features pendientes (por orden de prioridad)

1. ~~**Modo sesión**~~ — implementado ✅
2. **Widget iOS** — pendiente de integración nativa con Xcode; los archivos Swift están en `widgets/` listos para añadir manualmente al proyecto Xcode; `src/widgetData.ts` con App Group configurado
3. ~~**Compartir frase como imagen**~~ — implementado ✅ (`ShareCard` + `captureAndShare`; disponible en home y favoritas)
4. ~~**Paywall**~~ — implementado ✅ con RevenueCat (`/paywall` modal + onboarding `20-paywall`)
5. **Icono de app** — `expo-dynamic-app-icon` configurado en `app.json`; funciona en build nativo (no en Expo Go)
6. **Supabase** — sincronización en la nube cuando haya usuarios reales

---

## Producción — Checklist ✅

- ✅ Debug buttons eliminados de `app/settings.tsx`
- ✅ `src/revenue.ts` usa `process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY` sin fallback
- ✅ `src/analytics.ts` usa `process.env.EXPO_PUBLIC_POSTHOG_API_KEY` sin fallback
- ✅ URLs legales apuntan a `https://project-tr21h.vercel.app/`
- ✅ Precios en paywall se obtienen dinámicamente de RevenueCat
- ✅ No hay referencias a MotivaApp, test_Jx, ni URLs locales
- ✅ `src/widgetData.ts` tiene APP_GROUP configurado
- ✅ `app.json` tiene bundleIdentifier, buildNumber y supportsTablet
- ✅ `eas.json` con perfiles development, preview y production listos
- ✅ Todos los console.log removeidos o son error logs aceptables
- ✅ Textos siempre con `t()` — nunca strings hardcodeados

## Reglas importantes

- **Textos siempre con `t()`** — nunca strings hardcodeados visibles al usuario
- **Frases siempre desde `locales/{lang}/sports/{sport}.json`** — nunca hardcodeadas en componentes
- **Colores siempre desde `theme.*`** — usar `const { theme } = useTheme()` y aplicar colores vía inline styles (`{ backgroundColor: theme.background }`). Nunca hex hardcodeados en props de color
- **StyleSheet solo para geometría** — `borderRadius`, `padding`, `flex`, `fontSize` en `StyleSheet.create`. Colores siempre inline
- **Nuevas pantallas** importan `useTheme` y aplican `theme.background` al `SafeAreaView`
- **Excepción onboarding** — siempre usa la paleta clara fija, no usa `useTheme`
- **Excepción home background** — siempre `#1C1510` fijo independientemente del tema
- **Dos sistemas de tema separados**: `useTheme()` → UI light/dark (ThemeContext); `THEMES[themeId]` → tema visual del home (HomeTheme) — no mezclar. En home.tsx usar `uiTheme` para el contexto y `theme` para HomeTheme
- **Bottom sheets** usan siempre el patrón `Animated.parallel` con fade + spring coordinados
- **Siempre ES + EN** — al añadir frases nuevas o textos de UI, actualizar ambos idiomas
- **Anti-repetición** — usar siempre `getNextQuote()` de `src/quotes.ts`, nunca elegir frases aleatoriamente en el componente
- **SafeAreaView** en todas las pantallas

---

## Comandos útiles

```bash
# Arrancar el proyecto
npx expo start

# Arrancar limpiando caché (usar cuando hay cambios de configuración)
npx expo start --clear

# Recargar la app en el iPhone (desde la terminal con Expo corriendo)
# Pulsa: r

# Commit de cambios
git add .
git commit -m "descripción del cambio"
```
