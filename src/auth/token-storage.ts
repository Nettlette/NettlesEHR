// Native: the session token is kept in the iOS Keychain / Android Keystore.
import * as SecureStore from 'expo-secure-store';

const KEY = 'session-token';

export const getToken = () => SecureStore.getItemAsync(KEY);
export const setToken = (token: string) => SecureStore.setItemAsync(KEY, token);
export const clearToken = () => SecureStore.deleteItemAsync(KEY);
