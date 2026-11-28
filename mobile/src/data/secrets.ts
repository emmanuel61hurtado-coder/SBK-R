// Android e iOS: almacén seguro del sistema (Keystore / Keychain).
import * as SecureStore from 'expo-secure-store';

const KEY = 'trazada.session';

export const secrets = {
  read: () => SecureStore.getItemAsync(KEY),
  write: (value: string) => SecureStore.setItemAsync(KEY, value),
  clear: () => SecureStore.deleteItemAsync(KEY),
};
