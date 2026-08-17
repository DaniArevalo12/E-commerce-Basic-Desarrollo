# APK Android (debug) — build, entorno y emulador

Guía completa y reproducible para generar el APK debug de Merpes Shop con Cordova y probarlo en un Android Emulator, sin dispositivo físico. Cubre Stage 11 (build del APK) y el cierre de entorno posterior (Android Studio + AVD + validación E2E).

## Requisitos previos

| Componente | Versión usada | Notas |
|---|---|---|
| Node.js | 20/24 (via Volta) | Ya requerido por el resto del frontend |
| Android Studio | 2024.3.2.14 | Solo para tener el SDK gestionado de forma estándar; el build real se hace por CLI |
| Android SDK | `platforms;android-34`, `platforms;android-36`, `build-tools;34.0.0`/`36.0.0`, `platform-tools`, `emulator`, `system-images;android-34;google_apis;x86_64` | Ubicado en `D:\Android\sdk` en este equipo — puede ser cualquier ruta |
| JDK | Temurin 17.0.20 | Requerido por Gradle 8.14.2 / AGP 8.10.1 (cordova-android 15.1.0) |
| Gradle | 8.14.2 (via wrapper, ver más abajo) | Versión exacta que exige `cdv-gradle-config.json` de cordova-android 15.1.0 |

## Variables de entorno (persistentes, User scope en Windows)

```powershell
ANDROID_HOME=D:\Android\sdk
ANDROID_SDK_ROOT=D:\Android\sdk
JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-17.0.20.8-hotspot
Path += D:\Android\sdk\platform-tools;D:\Android\sdk\emulator;D:\Android\sdk\cmdline-tools\latest\bin
```

Configuradas una sola vez con `[Environment]::SetEnvironmentVariable(..., "User")` para que cualquier terminal nueva las tenga sin re-exportar.

## Android Studio + SDK

Android Studio se instaló únicamente para tener una gestión estándar del SDK (Setup Wizard, actualizaciones futuras); **todo el build real de este proyecto se hace por línea de comandos** (`ng build`, `cordova build`), no desde la IDE. El SDK existente en `D:\Android\sdk` se reutilizó tal cual — no se recreó ni se movió.

Componentes instalados sobre el SDK ya existente:

```
sdkmanager "emulator" "system-images;android-34;google_apis;x86_64"
```

## Creación del AVD

```
avdmanager create avd -n Pixel5_API34 -k "system-images;android-34;google_apis;x86_64" --force
```

> **Problema conocido:** pasar `-d pixel_5` (o su id numérico) a `avdmanager create avd` con esta versión de cmdline-tools falla con `Error: Could not load devices from .../system-images/android-34/google_apis/x86_64/devices.xml` — intenta leer un `devices.xml` que no existe dentro de la carpeta del system image en vez de usar la base de datos de dispositivos interna. **Solución:** crear el AVD sin `-d` y luego editar manualmente `%USERPROFILE%\.android\avd\Pixel5_API34.avd\config.ini` con el hardware profile real de Pixel 5:
>
> ```ini
> hw.lcd.width=1080
> hw.lcd.height=2340
> hw.lcd.density=440
> hw.ramSize=2048
> hw.mainKeys=no
> hw.device.name=pixel_5
> hw.device.manufacturer=Google
> skin.name=1080x2340
> ```

### Iniciar el AVD

```
emulator -avd Pixel5_API34 -no-boot-anim -gpu auto -no-snapshot
```

Esperar boot completo antes de instalar el APK:

```
adb wait-for-device
adb shell getprop sys.boot_completed   # debe devolver "1"
```

## Build del frontend (Angular) para Android

```
cd mobile
ng build --configuration=android
```

La configuración `android` en `angular.json` (`architect.build.configurations.android`):
- reemplaza `environment.ts` por `environment.android.ts` (`apiUrl: http://10.0.2.2:5080/api`)
- `"baseHref": "./"` — necesario porque Cordova sirve `index.html` desde `file://`/scheme local, no desde la raíz de un dominio; sin esto los assets no resuelven dentro del WebView.

## Build de Cordova / generación del APK

Cordova nunca se había inicializado realmente pese al `ionic start --cordova` original (`ionic.config.json` tenía `"integrations": {}` y no existía `config.xml`). Se corrigió una única vez con:

```
npx ionic integrations enable cordova
npx cordova platform add android
```

A partir de ahí, el build del APK debug es:

```
cordova prepare android
cordova build android --debug
```

(`cordova build` ya ejecuta `prepare` internamente; se listó por separado solo para dejar explícito que copia `resources/android/xml/network_security_config.xml` y el resto de `config.xml` hacia `platforms/android/app/src/main/`.)

### Problema conocido — Gradle wrapper ausente

`cordova platform add android` generó el proyecto en `platforms/android/` **sin** `gradlew`, `gradlew.bat` ni `gradle/wrapper/gradle-wrapper.jar`. Causa: `cordova-android` 15.1.0 no empaqueta un wrapper pre-generado en su plantilla — `lib/check_reqs.js` (`get_gradle_wrapper`) resuelve Gradle vía `which gradle` en el PATH del sistema, y usa ese binario para generar el wrapper la primera vez; no existía ningún Gradle instalado en este equipo.

**Solución (bootstrap único, después queda el wrapper para siempre):**

```
# Descargar Gradle 8.14.2 (la versión exacta que exige cdv-gradle-config.json) solo para bootstrapping
# Ejecutar dentro de platforms/android/, con ese Gradle temporal en el PATH:
gradle wrapper --gradle-version 8.14.2 --distribution-type bin
```

Esto crea `gradlew`, `gradlew.bat` y `gradle/wrapper/gradle-wrapper.jar` dentro de `platforms/android/`. Como `platforms/` está en `.gitignore` (carpeta generada, se recrea con `cordova platform add android`), **este paso debe repetirse cada vez que se borra y regenera `platforms/android/` desde cero** en una máquina sin Gradle en el PATH. Una vez que el wrapper existe, los builds subsiguientes usan `gradlew` normalmente y no requieren Gradle del sistema.

### Ubicación del APK generado

```
mobile/platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

(~4.68 MB)

## Instalación en el emulador

```
adb install -r mobile/platforms/android/app/build/outputs/apk/debug/app-debug.apk
adb shell monkey -p com.grupomerpes.ecommerce -c android.intent.category.LAUNCHER 1
```

## `10.0.2.2` — acceso a la API Docker desde el Android Emulator

El Android Emulator (QEMU) mapea `10.0.2.2` a `localhost` del host donde corre el emulador — es la dirección estándar para que una app dentro del emulador llegue a servicios corriendo en la máquina anfitriona (en este caso, la API en Docker Compose expuesta en el puerto `5080`). Por eso `environment.android.ts` usa `http://10.0.2.2:5080/api` en vez de `localhost:5080`. La API sigue corriendo igual que en desarrollo normal:

```
docker compose up -d db api
curl http://localhost:5080/api/products   # smoke test desde el host
```

### Problema conocido — CORS bloqueaba la app real (no era cleartext)

Al abrir el catálogo en el emulador, la UI mostraba "No pudimos conectarnos" incluso con la API arriba y accesible por `curl`. El diagnóstico inicial (cleartext HTTP bloqueado en Android 9+) llevó a agregar `10.0.2.2` a `network_security_config.xml` — cambio correcto y necesario en general, pero **no era la causa real** de este fallo puntual. El log real (`adb logcat`, tag `chromium [INFO:CONSOLE]`) mostró:

```
Access to XMLHttpRequest at 'http://10.0.2.2:5080/api/products' from origin 'http://localhost'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present.
```

Causa: `cordova-plugin-ionic-webview` sirve los assets de la app en el WebView desde el origin **`http://localhost` sin puerto** (su propio servidor local embebido), distinto de `http://localhost:8100` (`ionic serve`) o `:4200` (`ng serve`). El backend solo permitía esos dos origins con puerto.

**Solución:** agregar `http://localhost` (sin puerto) a `Cors:AllowedOrigins` en `appsettings.Development.json`, manteniendo la lista explícita (nunca `AllowAnyOrigin`):

```json
"Cors": {
  "AllowedOrigins": [ "http://localhost:8100", "http://localhost:4200", "http://localhost" ]
}
```

Y reconstruir el contenedor de la API para que tome el nuevo `appsettings.Development.json`:

```
docker compose build api
docker compose up -d api
```

## Problemas conocidos y soluciones — resumen

| Problema | Causa | Solución |
|---|---|---|
| Cordova nunca inicializado | `ionic start --cordova` no dejó `config.xml` ni integración activa | `ionic integrations enable cordova` + `cordova platform add android` |
| `ionic cordova build android` falla (`Unknown argument: platform`) | Target Angular `ionic-cordova-build` no registrado en `angular.json` | Flujo manual equivalente: `ng build --configuration=android` + `cordova build android --debug` |
| `avdmanager create avd -d pixel_5` falla (`devices.xml` no encontrado) | Bug de esta versión de cmdline-tools con esta system image | Crear AVD sin `-d`, setear hardware profile a mano en `config.ini` |
| `cordova build android` falla: "Could not find an installed version of Gradle" | `platforms/android/` generado sin `gradlew`/wrapper; sin Gradle en el PATH | Bootstrap único: Gradle 8.14.2 temporal en PATH → `gradle wrapper --gradle-version 8.14.2` dentro de `platforms/android/` |
| Catálogo no carga en el emulador ("No pudimos conectarnos") | CORS: origin real `http://localhost` (webview) no estaba permitido | Agregar `http://localhost` a `Cors:AllowedOrigins` + rebuild del contenedor `api` |
| No había forma de llegar a `/cart`, `/orders`, `/points`, `/auth/login` desde la UI | Home solo enlazaba a `/products` (gap heredado de Stages 6-10) | Enlaces mínimos agregados en `home.page.html`, mismo patrón `ion-button`/`routerLink` ya usado en el resto del proyecto |

## Comandos exactos para reproducir todo el proceso desde cero

```bash
# 1. SDK (asumiendo Android Studio ya instalado y ANDROID_HOME configurado)
sdkmanager "emulator" "system-images;android-34;google_apis;x86_64"

# 2. AVD
avdmanager create avd -n Pixel5_API34 -k "system-images;android-34;google_apis;x86_64" --force
# editar config.ini con el hardware profile Pixel 5 (ver sección arriba)

# 3. Emulador
emulator -avd Pixel5_API34 -no-boot-anim -gpu auto -no-snapshot &
adb wait-for-device

# 4. API
docker compose up -d db api

# 5. Frontend + Cordova
cd mobile
npm install
ng build --configuration=android
cordova platform add android            # si platforms/ no existe
# si es la primera vez que se crea platforms/android en esta máquina y no hay Gradle en PATH:
#   gradle wrapper --gradle-version 8.14.2 --distribution-type bin   (dentro de platforms/android/)
cordova build android --debug

# 6. Instalar y abrir
adb install -r platforms/android/app/build/outputs/apk/debug/app-debug.apk
adb shell monkey -p com.grupomerpes.ecommerce -c android.intent.category.LAUNCHER 1
```
