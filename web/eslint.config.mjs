import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

const config = [
  { ignores: [".next/**", "test-results/**", "playwright-report/**", "scripts/.compare-stt.mjs", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals"),
];

export default config;
