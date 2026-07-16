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
| `posthog-react-native`                      | Analítica de producto (eventos, funnels)       |

---

## Estructura de archivos

```
MotivaApp/
├── app/
│   ├── _layout.tsx              # Layout raíz con Stack, headerShown: false
│   ├── index.tsx                # Entrada — redirige a onboarding o home según AsyncStorage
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
│       ├── 05-age.tsx           # Pantalla 5 — rango de edad
│       ├── 06-gender.tsx        # Pantalla 6 — sexo/identidad
│       ├── 07-goal.tsx          # Pantalla 7 — objetivo principal
│       ├── 08-frequency.tsx     # Pantalla 8 — frecuencia de entrenamiento objetivo
│       ├── 09-barrier.tsx       # Pantalla 9 — barrera + nivel de compromiso (fusionadas)
│       ├── 10-loading.tsx       # Pantalla 10 — loading/personalización (animado, 3s, tap-to-skip)
│       ├── 11-summary.tsx       # Pantalla 11 — resumen del perfil creado (deporte, objetivo, frecuencia, modo, reto)
│       ├── 12-streak.tsx        # Pantalla 12 — explicación de racha
│       ├── 13-graph.tsx         # Pantalla 13 — gráfico social proof
│       ├── 14-style.tsx         # Pantalla 14 — elige tema visual + icono de app
│       ├── 15-trial.tsx         # Pantalla 15 — prueba gratuita 3 días
│       ├── 16-notification.tsx  # Pantalla 16 — recordatorio antes de que termine la prueba
│       └── 17-paywall.tsx       # Pantalla 17 — paywall con cronología (freemium)
├── components/
│   ├── OnboardingButton.tsx     # Botón reutilizable del onboarding (primary/secondary/text)
│   ├── OnboardingProgress.tsx   # Barra de progreso superior del onboarding (1-17)
│   ├── ProgressDots.tsx         # Indicador de progreso del onboarding (legacy, puede eliminarse)
│   ├── ScreenHeader.tsx         # Header compartido: ← título centrado + slot derecha opcional (usado en settings, saved)
│   ├── ShareCard.tsx            # Tarjeta cuadrada 1:1 para compartir frase como imagen (capturada con ViewShot)
│   └── StreakCalendar.tsx       # Calendario de racha (bottom sheet)
├── src/
│   ├── i18n.ts                  # Configuración i18n, detecta idioma guardado o del sistema
│   ├── storage.ts               # Helpers de AsyncStorage (todas las operaciones)
│   ├── quotes.ts                # Lógica de frases: filtrado, anti-repetición, modo sesión
│   ├── notifications.ts        # Programar/cancelar notificaciones locales diarias
│   ├── analytics.ts             # Cliente PostHog compartido + track()/identify()/screen()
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
│   ├── /onboarding/09-barrier        (barrera + compromiso fusionados)
│   ├── /onboarding/10-loading        (animado, 3s, tap-to-skip, no back)
│   ├── /onboarding/11-summary
│   ├── /onboarding/12-streak
│   ├── /onboarding/13-graph
│   ├── /onboarding/14-style          (tema visual + icono de app)
│   ├── /onboarding/15-trial          (prueba gratuita 3 días)
│   ├── /onboarding/16-notification   (recordatorio antes de que termine la prueba)
│   └── /onboarding/17-paywall        → guarda todo → /(tabs)/home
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
await OnboardingSession.setPreferredTheme("oceano");
await OnboardingSession.setPreferredIcon("thrive-naranja");
await OnboardingSession.setNotifCount(3);

// Leer:
const name = await OnboardingSession.getName();
const sport = await OnboardingSession.getSport();
const mode = await OnboardingSession.getRecommendedMode();

// Limpieza al finalizar onboarding (llamado en 17-paywall):
await OnboardingSession.clear();
```

Claves `ob_name`, `ob_sport`, `ob_age`, `ob_gender`, `ob_goal`, `ob_frequency`, `ob_barrier`, `ob_commitment`, `ob_mode`, `ob_theme`, `ob_icon`, `ob_notif_count`. Se borran todas al llamar `clear()`.

La pantalla 17 (paywall) es la única que llama a `Storage` y persiste los datos definitivos. `preferredTheme`/`preferredIcon` (elegidos en `14-style`) solo se aplican a `Storage` si el usuario se suscribe; si no, se descartan y el home usa los valores por defecto (`noche` / `default`).

---

## Componentes de onboarding

- **`OnboardingButton`** — `variant: 'primary' | 'secondary' | 'text'`, `disabled` desactiva con color gris
- **`OnboardingProgress`** — barra lineal `current/total` (total=17 por defecto), naranja `#D4521C`

---

## Features implementadas

- Onboarding completo — 17 pantallas con diseño tierra, personalización profunda y paywall de 3 pasos:
  - `01-problem` → gancho emocional con animación secuencial palabra a palabra + haptics (delays 500ms)
  - `02-solution` → propuesta de valor en fondo oscuro `#1C1510`, misma animación (delays 500ms)
  - `03-name` → input nombre con KeyboardAvoidingView, borde naranja al focus
  - `04-sport` → grid 2×2 con tarjetas animadas (spring scale), selección única
  - `05-age` → pills de rango de edad (grid 2 columnas), avance automático
  - `06-gender` → 3 opciones horizontales, avance automático
  - `07-goal` → tarjetas verticales icono + título + descripción, avance automático
  - `08-frequency` → 3 tarjetas grandes (2-3/4-5/diaria), avance automático
  - `09-barrier` → barrera + nivel de compromiso fusionados en una sola pantalla; el botón Continuar aparece tras seleccionar ambas
  - `10-loading` → círculo porcentaje animado (3s) + checks secuenciales actualizados + tap-to-skip
  - `11-summary` → tarjetas animadas con deporte, objetivo, frecuencia, modo y reto personalizados
  - `12-streak` → círculo naranja con aura pulsante + rayos giratorios + mini calendario
  - `13-graph` → gráfico SVG con 2 líneas animadas (react-native-svg) + pills flotantes
  - `14-style` → selector de tema visual (8 temas de `THEMES`, sin candados) + icono de app (9 iconos de `APP_ICONS`); guarda preferencia en `OnboardingSession`, se aplica solo si el usuario se suscribe
  - `15-trial` → fondo oscuro, checklist de beneficios de la prueba de 3 días, CTA "Empezar mi prueba"
  - `16-notification` → permiso de notificaciones + recordatorio antes de que termine la prueba (día 2); también guarda el `Reminder` diario por defecto
  - `17-paywall` → cronología vertical de 3 pasos (Hoy/Día 2/Día 4) + CTA único (sin botón "continuar sin premium", solo icono × de cierre) → `finishOnboarding()`
- `finishOnboarding()` en `17-paywall`: guarda nombre, deporte, modos, racha=1, fecha, vistas=0; aplica `preferredTheme`/`preferredIcon` solo si `hasPremium` → navega a `/(tabs)/home`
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

- **Modo sesión** — pill en home (grid | sesión | perfil) para iniciar/finalizar sesión de entrenamiento
  - Bottom sheet de inicio: selector de intervalo 5/10/15 min, llama `scheduleSessionNotifications`
  - Bottom sheet de finalizar: confirmación con opción de continuar, cancela notificaciones
  - Dot parpadeante naranja (pulseAnim loop 1.5 s) mientras sesión activa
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
  - Onboarding (`16-notification`) crea un Reminder por defecto L-V, 3 avisos, 09:00–21:00

---

## Features implementadas (continuación 3)

- **Selección de icono de app** — pendiente, requiere `expo-dynamic-app-icon` estable
  - Los assets siguen en `assets/icons/` (8 variantes generadas con `scripts/generate-icons.js`)
  - La tarjeta "Icono app" en settings muestra badge "Próximamente" (sin navegación por ahora)
  - `expo-dynamic-app-icon` desinstalado hasta que haya soporte estable con el stack actual

- **Feedback** — `app/feedback.tsx` accesible desde Legal en settings
  - Pills de tipo: Sugerencia / Error / Elogio / Otro
  - Envío por `mailto:thrivefitness.app@gmail.com` vía `Linking.openURL`
  - Fallback: copia el email al portapapeles con `expo-clipboard` si no hay app de correo
  - Pantalla de éxito animada tras abrir el cliente de correo
  - Incluye deporte y estado premium en el cuerpo del email automáticamente

---

## RevenueCat

- **API Key iOS:** `test_JxfMMgEdfnzhtqCsnbbfosAxbvo`
- **Entitlement:** `premium`
- **Product ID:** `com.jon.thrive.annual`
- **Inicialización:** `initRevenueCat()` llamado en `app/_layout.tsx` al arrancar
- **Hook:** `usePremium()` en `src/usePremium.ts` — lee local primero, luego verifica con RC
- **Paywall in-app:** `app/paywall.tsx` — modal accesible desde cualquier punto de la app (`router.push('/paywall')`)
- **Nota:** RevenueCat requiere Development Build — **no funciona en Expo Go**

---

## Sistema freemium — enforcement

- **`src/premiumGuard.ts`** — `enforceFreeLimit()` corrige los datos del usuario al perder o no tener premium
  - Free defaults: `sport=running`, `modes=['impulso']`, `colorScheme=system`, `icon=default`
  - Se llama en `app/_layout.tsx` al arrancar la app
  - Se llama en `src/usePremium.ts` al detectar pérdida de premium (local=true pero RC=false)
- **`src/usePremium.ts`** — verifica RC si hay premium local; si RC dice false, llama `enforceFreeLimit()` y baja a free
- **`app/onboarding/17-paywall.tsx`** — `finishOnboarding(hasPremium)` aplica free defaults si `hasPremium=false`; si `hasPremium=true` aplica `preferredTheme`/`preferredIcon` guardados en `14-style`

---

## Analytics (PostHog)

- **`src/analytics.ts`** — cliente `posthogClient` compartido (host `eu.i.posthog.com`) + helpers `track(event, props)`, `identify(userId, props)`, `screen(name, props)`
- **`app/_layout.tsx`** — envuelve la app en `<PostHogProvider client={posthogClient}>` (fuera de `ThemeProvider`)
- API key vía `process.env.EXPO_PUBLIC_POSTHOG_API_KEY`, con fallback hardcodeado para builds nativos
- Eventos de onboarding: `onboarding_age_selected`, `onboarding_gender_selected`, `onboarding_goal_selected`, `onboarding_frequency_selected`, `onboarding_style_viewed`, `onboarding_style_theme_selected`, `onboarding_style_icon_selected`, `onboarding_trial_viewed`, `onboarding_trial_reminder_enabled`, `onboarding_trial_reminder_skipped`, `onboarding_paywall_viewed`, `onboarding_paywall_trial_started`, `onboarding_paywall_dismissed`

---

## Features pendientes (por orden de prioridad)

1. ~~**Modo sesión**~~ — implementado
2. **Widget iOS** — pendiente de integración nativa con Xcode; los archivos Swift están en `widgets/` listos para añadir manualmente al proyecto Xcode; `src/widgetData.ts` simplificado (AsyncStorage, sin App Groups)
3. ~~**Compartir frase como imagen**~~ — implementado (`ShareCard` + `captureAndShare`; disponible en home y favoritas)
4. ~~**Paywall**~~ — implementado con RevenueCat (`/paywall` modal + onboarding `17-paywall`)
5. **Icono de app** — pendiente, requiere `expo-dynamic-app-icon` estable; tarjeta en settings muestra "Próximamente" (se puede elegir en el onboarding `14-style`, pero solo se aplica de verdad si se reinstala el paquete)
6. **Supabase** — sincronización en la nube cuando haya usuarios reales

---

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
