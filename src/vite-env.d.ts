/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SHIRUBE_DEFAULT_PROFILE?: string;
  readonly VITE_SHIRUBE_SYNC_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
