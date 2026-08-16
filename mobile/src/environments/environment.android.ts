// Para el APK (Cordova, corriendo en el emulador de Android Studio). Preparado
// desde ahora aunque la plataforma Android todavia no se agrega en esta etapa
// (ver docs/frontend-architecture.md, seccion "localhost vs 10.0.2.2").
//
// IMPORTANTE: dentro del emulador de Android, "localhost" se refiere al propio
// dispositivo virtual, NO a la maquina host donde corre Docker. "10.0.2.2" es el
// alias estandar que el emulador de Android provee para alcanzar el host.
// Un dispositivo fisico en la misma red necesitaria en cambio la IP de LAN del
// host (no un valor fijo aqui, se documenta como paso manual al generar el APK).
export const environment = {
  production: true,
  apiUrl: 'http://10.0.2.2:5080/api',
};
