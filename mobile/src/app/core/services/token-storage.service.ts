import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';

const TOKEN_KEY = 'auth_token';

/**
 * Unico lugar que toca Ionic Storage directamente -ningun componente ni otro
 * servicio debe inyectar Storage por su cuenta.
 *
 * IMPORTANTE - limitaciones de Ionic Storage (documentado tambien en
 * docs/frontend-authentication.md):
 * En navegador, Ionic Storage usa IndexedDB (via el driver de @ionic/storage),
 * que NO es almacenamiento seguro/cifrado -cualquier script con acceso al origen
 * puede leerlo, igual que localStorage. Dentro de una app Cordova empaquetada,
 * usa SQLite nativo, que tampoco es un "secure enclave" (no equivale a
 * Keychain/Keystore). Es aceptable para el JWT de esta prueba tecnica (el token
 * ya expira en un plazo corto, ver Jwt:ExpiresMinutes en el backend), pero NO es
 * el mecanismo que se usaria para credenciales de produccion sensibles -ahi
 * corresponderia un plugin de almacenamiento seguro nativo (ej.
 * cordova-plugin-secure-storage-echo), fuera de alcance de esta prueba.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly storageReady: Promise<Storage>;

  constructor(private readonly storage: Storage) {
    this.storageReady = this.storage.create();
  }

  async saveToken(token: string): Promise<void> {
    const store = await this.storageReady;
    await store.set(TOKEN_KEY, token);
  }

  async getToken(): Promise<string | null> {
    const store = await this.storageReady;
    const token = await store.get(TOKEN_KEY);
    return token ?? null;
  }

  async removeToken(): Promise<void> {
    const store = await this.storageReady;
    await store.remove(TOKEN_KEY);
  }

  async hasToken(): Promise<boolean> {
    return (await this.getToken()) !== null;
  }
}
