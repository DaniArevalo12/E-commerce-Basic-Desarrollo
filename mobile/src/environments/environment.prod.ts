// Build de produccion generico (`ng build --configuration production`). Esta
// prueba tecnica no tiene un dominio de produccion real desplegado; para el APK
// especificamente se usa environment.android.ts (ver angular.json,
// configuration "android"), no este archivo. Se deja documentado aqui para que
// quede explicito y no se asuma silenciosamente que apunta a un servidor real.
export const environment = {
  production: true,
  apiUrl: 'http://localhost:5080/api',
};
