# Vital Code 2.0 — ejercicios guiados y sección de información

## Estructura
- `www/data/exercises.js`: catálogo de series, duración, nivel, recomendaciones, cantidad de ejercicios, instrucciones y fases.
- `www/app.js`: navegación, temporizador, progreso, orbe respiratorio y contenido de Información.
- `www/styles.css`: interfaz, animación del orbe y estilos.
- `www/assets/exercises/illustrations/`: cinco ilustraciones SVG originales, locales y disponibles sin conexión.

## Cambios de esta versión
- Se reemplazaron las ilustraciones anteriores por guías visuales nuevas: respiración diafragmática, respiración cuadrada, relajación muscular, escaneo corporal y postura para una pausa consciente.
- Las ilustraciones muestran el movimiento o la secuencia que debe seguir la persona. No son fotografías decorativas.
- Se añadió un orbe que se sincroniza con las fases respiratorias en ejercicios de respiración guiada. En ejercicios de atención corporal o relajación, permanece estable y funciona solo como indicador de fase.
- El orbe muestra el nombre de la fase y los segundos restantes de esa fase; el temporizador principal muestra el tiempo restante del ejercicio.
- Se conserva la navegación anterior/siguiente, el reinicio y la confirmación para salir.
- Cada serie muestra su cantidad de ejercicios, duración y nivel.
- La sección Estadísticas muestra únicamente «En desarrollo».
- Se eliminó el registro de series completadas. La aplicación también elimina del almacenamiento local el historial creado por versiones anteriores.
- Se añadió Información con un botón desplegable que explica, en lenguaje cotidiano, cómo pueden ayudar la respiración diafragmática, la respiración cuadrada, la relajación muscular guiada, el escaneo corporal y la pausa consciente.
- El encabezado principal se simplificó a «Bienestar» y los conceptos «Bienestar · Orientación · Autocontrol».
- Se mantienen Configuración y modo oscuro.

## Editar el catálogo
Abre `www/data/exercises.js`. Cada serie contiene:
- `id`, `title`, `duration`, `level`, `desc`
- `recommendedFor`: síntomas o situaciones orientativas, no diagnósticos.
- `cover`, `coverAlt`: imagen local de portada.
- `steps`: ejercicios que componen la serie.

Cada ejercicio contiene `name`, `seconds`, `description`, `image`, `imageAlt`, `orbMode`, `repeatPhases` y `phases`.

- `orbMode: "breathing"` activa la guía respiratoria. `orbMode: "awareness"` mantiene el orbe estable y lo usa solo como indicador de la fase.
- `repeatPhases: true` repite el ciclo hasta completar la duración del paso. `false` ejecuta las fases una sola vez; en ese caso, la suma de sus segundos debe coincidir con `seconds`.
- Cada fase usa `[nombre, segundos, instrucción, movimiento]`. El cuarto campo es obligatorio para ejercicios con `orbMode: "breathing"`: `inhale`, `exhale`, `hold` o `neutral`. No se infiere el movimiento a partir del texto visible.
- El temporizador usa `performance.now()` y `requestAnimationFrame` para calcular el tiempo transcurrido y la escala del orbe desde la misma referencia temporal. Se pausa al ocultar la aplicación para no seguir mostrando una guía respiratoria fuera de pantalla.

## Compilar en Windows
Desde la carpeta raíz del proyecto (donde está `package.json`):
```powershell
npx cap sync android
cd android
.\\gradlew.bat assembleDebug
```
APK:
`android\\app\\build\\outputs\\apk\\debug\\app-debug.apk`

## Nota de uso responsable
Los ejercicios son herramientas generales de bienestar y no tratamientos médicos. No fuerces la respiración ni las retenciones. Si aparece mareo, sensación de ahogo o malestar, detén la práctica y vuelve a respirar naturalmente.

## Orientación y estabilización emocional — guías interactivas
- `www/data/orientation.js` mantiene las tres herramientas (ansiedad, angustia y sobrecarga académica) y ahora define `guideSteps` para cada recorrido.
- Cada `guideSteps` contiene `title`, `instruction` y, cuando corresponde, `action` e `input`.
- La interfaz muestra un paso a la vez, progreso, navegación anterior/siguiente y una pantalla de cierre al finalizar.
- Los campos de texto son opcionales. Permiten registrar estímulos observados, nombrar una emoción o preparar una lista de tareas y prioridades.
- El avance es manual: no existe un temporizador obligatorio para estas guías porque la persona debe completar la observación o actividad antes de continuar.
- Las anotaciones se mantienen en memoria durante la sesión de la aplicación; no se escriben en `localStorage` ni se envían a un servidor.
