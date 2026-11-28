# Plan General — App-Voley (Marcador Vóley)

Documento de planificación general de la aplicación móvil **App-Voley**, basado en la arquitectura y funcionalidades actuales del proyecto, junto con una hoja de ruta de ideas y mejoras a futuro.

---

## 1. Planeamiento General de la App

### 1.1. Propósito y Público Objetivo
**App-Voley** es una aplicación móvil multiplataforma (Android, iOS y Web vía Expo) diseñada para llevar el control completo de partidos de vóley de forma ágil, visual e intuitiva. Está pensada para árbitros, entrenadores, planilleros, jugadores y organizadores de partidos amistosos o torneos locales.

### 1.2. Stack Tecnológico
- **Framework:** React Native (`0.81.4`) con Expo (`^54.0.0`) y React (`19.1.0`).
- **Navegación:** `@react-navigation/native` y `@react-navigation/bottom-tabs`.
- **Persistencia local:** `@react-native-async-storage/async-storage`.
- **Multimedia y UI:** `expo-audio` (alertas sonoras), `@expo/vector-icons` (`Ionicons`, `FontAwesome5`), `react-native-safe-area-context`.
- **Configuración Cloud (preparada):** `config/FirebaseConfig.js` (proyecto `voley-app-ccc03`, pendiente de integración).

### 1.3. Arquitectura y Navegación
La aplicación se estructura en una pantalla de bienvenida seguida de una navegación principal por pestañas inferiores (`Tab.Navigator` en `App.js`):

1. **Bienvenida (`screens/Bienvenida/Entrada.jsx`):**
   - Carrusel de 5 diapositivas explicativas (*Marcador Vóley*, *Puntos & Sets*, *Tiempos Muertos*, *Historial*, *Personalización*).
   - Actualmente configurada para mostrarse en cada arranque de la app.

2. **Marcador (`screens/home/VolleyballScoreApp.jsx`):**
   - Pantalla central de operación durante el partido.
   - Gestiona el estado complejo del juego mediante `useReducer` y acciones definidas en `screens/home/Constants.js`.

3. **Equipos (`screens/players/PlayersAndCoachesScreen.jsx`):**
   - Gestión de planteles (jugadores y entrenadores) asociados a cada equipo del partido actual.

4. **Historial (`screens/history/HistoryScreen.jsx`):**
   - Registro y consulta de partidos finalizados, con detalle expandible set por set.

### 1.4. Funcionalidades Principales Implementadas
- **Control de Puntos y Sets:**
  - Suma y resta de puntos con un toque.
  - Reglas automáticas de fin de set: 25 puntos con diferencia mínima de 2 puntos; *tie-break* a 15 puntos en el set decisivo según el formato elegido (al mejor de 3 o mejor de 5 sets).
  - Intercambio de lados de cancha (`SWAP_SIDES`), reinicio de puntos y reinicio completo de partido.
- **Rotaciones y Saque:**
  - Seguimiento de la rotación de los 6 jugadores por equipo (`[1, 2, 3, 4, 5, 6]`).
  - Rotación automática al producirse un *side-out* (cuando anota el equipo que no estaba sacando) e indicador visual del jugador al saque.
  - Posibilidad de alternar manualmente el equipo que saca (`TOGGLE_SERVE`).
- **Tiempos Muertos y Cronómetro:**
  - Cronómetro de partido (`hooks/useTimer.js`) con controles de inicio, pausa y reinicio.
  - 2 tiempos muertos por equipo por set, con modal de cuenta regresiva (`hooks/useCountdown.js`) y alerta sonora al finalizar (`hooks/useSound.js` + `assets/sounds/alerta.mp3`).
- **Personalización y Temas:**
  - Edición de nombres y colores de ambos equipos.
  - Soporte para **Modo Claro y Modo Oscuro**, con detección automática del sistema y guardado manual en `AsyncStorage` (`AppTheme`).
- **Persistencia Local:**
  - Guardado automático del partido en curso (`gameState`), historial de partidos (`matchHistory`) y planteles (`playersCoachesData`).

### 1.5. Estado Técnico Actual y Puntos a Consolidar
Durante el análisis del repositorio se identifican oportunidades de ordenamiento técnico antes de escalar nuevas funciones:
- **Modularización:** `VolleyballScoreApp.jsx` concentra más de 1.300 líneas; los componentes `components/common/Config.jsx` y `components/common/Reloj.jsx` existen como archivos vacíos listos para extraer el modal de configuración y el cronómetro.
- **Centralización de Tema:** `context/ThemeContext.jsx` está definido, pero actualmente `App.js` y las pantallas replican hooks locales `useTheme`. Unificarlo evitará duplicación.
- **Control de Bienvenida:** `Entrada.jsx` guarda `hasSeenWelcome`, pero `App.js` fuerza `setShowWelcome(true)` en cada inicio. Conviene respetar la preferencia y ofrecer un acceso manual al tutorial desde Ajustes.
- **Integración Firebase:** `config/FirebaseConfig.js` contiene las credenciales comentadas; aún no se inicializa ni se utiliza ningún servicio en la nube.

---

## 2. Ideas a Futuro (Roadmap y Evolución)

### 2.1. Corto Plazo — Mejoras de UX y Refinamiento
- **Historial de acciones / Deshacer (*Undo*):** Permitir revertir la última jugada completa (punto, cambio de saque y rotación) para corregir errores rápidos en mesa de control sin desfasar la rotación.
- **Modo Horizontal (*Landscape*) para Tablets y Bancos:** Adaptar la vista del marcador para usar el dispositivo apoyado como tablero físico de mesa con números gigantes.
- **Feedback Háptico y Accesibilidad:** Vibración sutil al sumar puntos, finalizar un set o terminar un tiempo muerto.
- **Vinculación Equipos ↔ Rotación:** Mostrar en los círculos de rotación los nombres o dorsales reales cargados en la pestaña **Equipos**, en lugar de solo los números `1` al `6`.

### 2.2. Mediano Plazo — Funcionalidades Deportivas Avanzadas
- **Modalidades de Juego Configurables:**
  - Soporte para **Vóley Playa (2v2)** (sets a 21 puntos, cambio de cancha cada 7 puntos, sin rotación de 6).
  - Reglas personalizadas (puntos por set configurables, sets a ganar de 1, 3 o 5, tiempos muertos técnicos).
- **Gestión de Sustituciones, Líbero y Sanciones:**
  - Registro de cambios de jugadores por set (límite reglamentario) y control visual del jugador líbero.
  - Registro de tarjetas amarillas y rojas por equipo/jugador.
- **Estadísticas por Jugador y Equipo:**
  - Conteo rápido opcional de fundamentos (puntos de ataque, bloqueo, *aces*, errores propios/rivales).
  - Gráficos de evolución de puntos por set y rachas.
- **Exportación y Compartir:**
  - Generar un resumen visual (imagen o PDF tipo planilla oficial) al terminar un partido para compartir por WhatsApp o redes sociales.

### 2.3. Largo Plazo — Nube, Torneos y Comunidad (Firebase)
- **Cuentas de Usuario y Respaldo en la Nube:**
  - Activar `FirebaseConfig.js` (Auth + Firestore) para sincronizar equipos, planteles e historial de partidos entre distintos dispositivos.
- **Marcador en Vivo (*Live Score*):**
  - Compartir un enlace web o código de partido para que espectadores, familiares o entrenadores sigan el puntaje y los sets en tiempo real desde cualquier navegador.
- **Modo Torneos y Ligas:**
  - Creación de campeonatos con múltiples equipos, generación automática de *fixture* (grupos y llaves eliminatorias), tabla de posiciones y cálculo de diferencia de sets/puntos.
- **Multi-idioma:**
  - Soporte para Español, Inglés y Portugués para ampliar el alcance de la app.

