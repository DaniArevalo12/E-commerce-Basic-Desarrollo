// Desarrollo en navegador (`ionic serve` / `ng serve`). La API corre en Docker
// expuesta en el host (ver ../../../docker-compose.yml, puerto 5080).
export const environment = {
  production: false,
  apiUrl: 'http://localhost:5080/api',
};
