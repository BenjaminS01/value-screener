/**
 * Operator contact shown in the Impressum and the privacy policy. The values are not in the repository: they come
 * from VITE_OPERATOR_* at build time (locally frontend/.env.local, in the deploy workflow GitHub secrets). A
 * production build fails when one is missing (vite.config.ts).
 */
export const OPERATOR = {
  name: import.meta.env.VITE_OPERATOR_NAME ?? '',
  street: import.meta.env.VITE_OPERATOR_STREET ?? '',
  city: import.meta.env.VITE_OPERATOR_CITY ?? '',
  email: import.meta.env.VITE_OPERATOR_EMAIL ?? '',
}
