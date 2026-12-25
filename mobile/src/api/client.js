import { create } from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
const defaultHost = Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api';
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || defaultHost;
const TOKEN_KEY = 'local-services-token';
export const api = create({ baseURL: API_BASE_URL, timeout: 15000, headers: { Accept: 'application/json' } });
export const readToken = () => Platform.OS === 'web' ? Promise.resolve(globalThis.localStorage?.getItem(TOKEN_KEY) || null) : SecureStore.getItemAsync(TOKEN_KEY);
export const writeToken = (token) => Platform.OS === 'web' ? Promise.resolve(globalThis.localStorage?.setItem(TOKEN_KEY, token)) : SecureStore.setItemAsync(TOKEN_KEY, token);
export const clearToken = () => Platform.OS === 'web' ? Promise.resolve(globalThis.localStorage?.removeItem(TOKEN_KEY)) : SecureStore.deleteItemAsync(TOKEN_KEY);
api.interceptors.request.use(async (config) => { const token = await readToken(); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });
export function errorMessage(error, fallback = 'Something went wrong. Please try again.') { return error?.response?.data?.message || error?.message || fallback; }
