// Web: expo-secure-store isn't available, so the token lives in localStorage.
const KEY = 'session-token';

export const getToken = async () => (typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY));
export const setToken = async (token: string) => localStorage.setItem(KEY, token);
export const clearToken = async () => localStorage.removeItem(KEY);
