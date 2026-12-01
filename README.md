# Vital Code 2.0 — proyecto preparado para Capacitor / Android (debug)

Este proyecto contiene la aplicación web, la configuración de Capacitor y recursos gráficos nativos.
La carpeta `android/` se crea en tu computador al ejecutar `npx cap add android`; el APK no viene
precompilado dentro de este ZIP.

## Requisitos

- Windows 10/11.
- Node.js 20 LTS o superior compatible con Capacitor 7 (recomendado: Node 22 LTS).
- Android Studio 2024.2.1 o posterior.
- Android SDK: instala una plataforma API 23 o superior, Android SDK Build-Tools, Platform-Tools
  y Android SDK Command-line Tools desde Tools > SDK Manager.
- Usa el JDK integrado de Android Studio (Gradle JDK / Embedded JDK).

Descargas:
- Node.js: https://nodejs.org/
- Android Studio: https://developer.android.com/studio

## Compilar en Windows — pasos exactos

1. Extrae `Vital_Code_2.0_Capacitor_Debug.zip`, por ejemplo en `C:\Proyectos\VitalCode2`.
2. Abre PowerShell en la carpeta donde está `package.json`.
3. Comprueba las herramientas:

   ```powershell
   node --version
   npm --version
   ```

4. Instala las dependencias:

   ```powershell
   npm install
   ```

5. Crea el proyecto nativo Android (solo la primera vez):

   ```powershell
   npx cap add android
   ```

6. Genera el icono adaptativo y los recursos de pantalla de inicio:

   ```powershell
   npx capacitor-assets generate --android
   ```

7. Copia los recursos web y los recursos nativos:

   ```powershell
   npx cap sync android
   ```

8. Abre Android Studio:

   ```powershell
   npx cap open android
   ```

9. En Android Studio:
   - Espera a que termine Gradle Sync.
   - En Tools > Device Manager crea un emulador, o conecta tu teléfono con Depuración USB.
   - Selecciona el dispositivo y pulsa Run (▶) para probar.

## Generar el APK debug

En Android Studio:
1. Build > Build Bundle(s) / APK(s) > Build APK(s).
2. Espera el mensaje de compilación exitosa.
3. Pulsa `locate` en la notificación para abrir la carpeta del APK.

O desde PowerShell:

   ```powershell
   cd android
   .\gradlew.bat assembleDebug
   ```

Archivo esperado:

   `android\app\build\outputs\apk\debug\app-debug.apk`

El APK debug se firma automáticamente con la clave de depuración local. Es apropiado para pruebas
y distribución interna limitada; no es el formato firmado de publicación para Google Play.

## Instalar en el teléfono

Puedes copiar `app-debug.apk` al teléfono y abrirlo. Android podría solicitar permiso para instalar
aplicaciones desde esa fuente. Alternativamente, con ADB configurado:

   ```powershell
   adb install -r android\app\build\outputs\apk\debug\app-debug.apk
   ```

## Cuando edites la aplicación

Los archivos HTML, CSS y JavaScript están dentro de `www/`. Después de modificarlos:

   ```powershell
   npx cap sync android
   ```

Luego vuelve a ejecutar `assembleDebug` o Build APK(s) desde Android Studio.

## Identidad visual

- Nombre visible: Vital Code 2.0
- Identificador Android: `cl.vitalcode.app`
- Icono: `resources/icon-only.png`, `resources/icon-foreground.png` y `resources/icon-background.png`
- Pantalla de inicio: `resources/splash.png`

No cambies `appId` después de distribuir la aplicación si quieres que futuras versiones actualicen
la misma instalación. Guarda de forma segura cualquier clave de firma que crees para futuras versiones
release; el APK debug usa una clave de depuración local.

## Alcance

La aplicación incluye navegación, modo claro/oscuro, cinco series guiadas y temporizadores. La sección
Orientación y estabilización emocional incorpora tres herramientas breves: anclaje sensorial 5-4-3-2-1
para ansiedad, hacer espacio a la emoción para angustia y descarga mental/división de tareas para
sobrecarga académica. Cada herramienta tiene una guía interactiva secuencial con un paso visible a la vez,
indicador de avance, navegación anterior/siguiente y campos opcionales para organizar ideas. Las anotaciones
se mantienen solo en memoria durante la sesión y no se envían a un servidor. Las guías no usan un cronómetro
obligatorio: el estudiante avanza cuando realiza cada paso. La sección Información explica el fundamento y
enlaza fuentes sanitarias y universitarias. Estadísticas, ¿Cómo te sientes? y Recursos de ayuda siguen
identificadas como en desarrollo.

Las herramientas de orientación son material psicoeducativo de autocuidado para momentos puntuales; no
diagnostican ni sustituyen atención médica o psicológica. Si el malestar es persistente, intenso o afecta
la vida diaria, se recomienda buscar apoyo profesional o institucional. Ante peligro inmediato, busca ayuda
urgente.

## Contenido y fuentes de orientación

Las prácticas son adaptaciones educativas de recursos publicados por:
- Organización Mundial de la Salud, *En tiempos de estrés, haz lo que importa*: https://www.who.int/spain/publications/i/item/9789240003910
- Kent Community Health NHS Foundation Trust, *Panic attacks*: https://www.kentcht.nhs.uk/leaflet/panic-attacks/
- South Tees Hospitals NHS Foundation Trust, *Brief techniques to manage anxiety*: https://www.southtees.nhs.uk/resources/brief-techniques-to-manage-anxiety/
- Monash University, *Break down and track your tasks*: https://www.monash.edu/student-academic-success/goal-setting-and-time-management/manage-complex-tasks
- University of Iowa, *Procrastination Self-help Workshop*: https://counseling.uiowa.edu/procrastination-self-help-workshop
- NHS, *Stress*: https://www.nhs.uk/every-mind-matters/mental-health-issues/stress/

La explicación del fundamento y los enlaces también están disponibles dentro de la sección Información de la app.
