import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "dist",
      "coverage",
      "vendor",
      "src/api/__generated__",
      "public/mockServiceWorker.js",
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-hooks/set-state-in-effect": "error",
      "react-hooks/immutability": "error",
      "react-hooks/purity": "error",
      "react-hooks/refs": "error",
      "react-refresh/only-export-components": [
        "error",
        {
          allowConstantExport: true,
          // These custom hooks deliberately share a module with their provider
          // or slot components. No other non-component exports are exempted.
          allowExportNames: [
            "useAuth",
            "usePermissions",
            "useTenant",
            "useExtensions",
            "useExtensionsOptional",
            "useSlots",
            "useExtensionSession",
            "useSdkSlotContext",
            "useClusterTabSlots",
            "useExtensionFormWidgets",
            "useOrgCapabilities",
          ],
        },
      ],
    },
  },
);
