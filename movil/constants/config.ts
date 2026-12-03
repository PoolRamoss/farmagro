import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Expo inlines EXPO_PUBLIC_* variables at bundle time, so each environment sets the backend URL in .env
// (see .env.example) instead of editing source code.
const BACKEND_PORT = 8080;
const API_PATH = '/api/v1';

/**
 * Backend URL used when EXPO_PUBLIC_API_URL is not set. "localhost" only works on web and the iOS
 * simulator: on a phone or the Android emulator it is the device itself, so every request failed.
 * In development the backend runs on the same machine as Metro, whose address Expo already knows.
 */
function resolveDefaultApiUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return `http://${window.location.hostname}:${BACKEND_PORT}${API_PATH}`;
  }
  // hostUri is "<host>:<metro port>" of the computer that serves the bundle (Expo Go / dev client).
  const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (metroHost) return `http://${metroHost}:${BACKEND_PORT}${API_PATH}`;
  // 10.0.2.2 is the host computer as seen from the Android emulator.
  const host = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${host}:${BACKEND_PORT}${API_PATH}`;
}

export const BASE_URL = process.env.EXPO_PUBLIC_API_URL || resolveDefaultApiUrl();

export const API_TIMEOUT_MS = 10_000;

// The backend issues an opaque token without expiry, so the app enforces its own session lifetime.
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export const DEFAULT_PAGE_SIZE = 100;

export const SEARCH_MIN_LENGTH = 2;

export const SEARCH_DEBOUNCE_MS = 250;
