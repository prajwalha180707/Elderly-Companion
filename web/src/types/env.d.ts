/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the FastAPI backend. Public value; never a secret. */
  readonly VITE_API_BASE_URL?: string;
}
