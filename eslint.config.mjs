// The linter of the server and the runtime adapters (server/, runtimes/): JavaScript run by Node, never bundled.
// The rules are ESLint's recommended set, with one more demand: an error is never swallowed in silence. A `catch`
// that does nothing says why in a comment (or logs), so a reader knows the failure was expected.
import js from "@eslint/js";
import globals from "globals";

export default [
  // Only the server and the runtime adapters for now; the rest of the repository is checked by tsc and its tests.
  { ignores: ["*/", "*.*", "!server/", "!runtimes/"] },
  {
    files: ["server/**/*.mjs", "runtimes/**/*.mjs"],
    ...js.configs.recommended,
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: { ...globals.node } },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      ...js.configs.recommended.rules,
      "no-empty": ["error", { allowEmptyCatch: false }],
      // Terminal output is cleaned of its escape codes on purpose: a control character in a pattern is meant.
      "no-control-regex": "off",
      "no-unused-vars": ["error", { args: "after-used", argsIgnorePattern: "^_", caughtErrors: "none", destructuredArrayIgnorePattern: "^_", ignoreRestSiblings: true }],
    },
  },
];
