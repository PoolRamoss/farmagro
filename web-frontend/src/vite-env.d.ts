/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the backend API (defaults to `/api/v1`, proxied by Vite and Nginx). */
  readonly VITE_API_BASE_URL?: string;
  /** Base URL of the analytics API (defaults to `/api/v1/analytics`). */
  readonly VITE_ANALYTICS_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
