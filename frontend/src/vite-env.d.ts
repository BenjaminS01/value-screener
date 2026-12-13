interface ImportMetaEnv {
  readonly VITE_OPERATOR_NAME?: string
  readonly VITE_OPERATOR_STREET?: string
  readonly VITE_OPERATOR_CITY?: string
  readonly VITE_OPERATOR_EMAIL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
