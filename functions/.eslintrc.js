module.exports = {
  root: true,
  env: {
    es6: true,
    node: true,
  },
  extends: [
    "eslint:recommended",
    "plugin:import/errors",
    "plugin:import/warnings",
    "plugin:import/typescript",
    "google",
    "plugin:@typescript-eslint/recommended",
  ],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    project: ["tsconfig.json", "tsconfig.dev.json"],
    sourceType: "module",
  },
  ignorePatterns: [
    "/lib/**/*", // Ignore built files.
  ],
  plugins: ["@typescript-eslint", "import"],
  rules: {
    "quotes": ["error", "double"],
    "import/no-unresolved": 0,
    "indent": ["error", 2],
    "object-curly-spacing": ["error", "always"],
    "no-unused-vars": "off", // Desativa a regra padrão
    "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }], // Usa a regra do TS para unused vars
    "require-jsdoc": "off", // Desativa a exigência de JSDoc
    "max-len": ["error", { "code": 120 }], // Limita o comprimento da linha para 120 caracteres
  },
};