import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import prettier from "eslint-plugin-prettier";
import prettierConfig from "eslint-config-prettier";

const LOOP_TYPES = new Set([
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "WhileStatement",
  "DoWhileStatement",
]);

const ITERATOR_METHODS = new Set([
  "map",
  "flatMap",
  "forEach",
  "reduce",
  "reduceRight",
  "filter",
  "some",
  "every",
  "find",
  "findIndex",
  "findLast",
  "findLastIndex",
]);

const isIteratorCallback = (node) =>
  (node.type === "ArrowFunctionExpression" || node.type === "FunctionExpression") &&
  node.parent?.type === "CallExpression" &&
  node.parent.arguments.includes(node) &&
  node.parent.callee.type === "MemberExpression" &&
  node.parent.callee.property.type === "Identifier" &&
  ITERATOR_METHODS.has(node.parent.callee.property.name);

const guantera = {
  rules: {
    "no-comments": {
      meta: {
        type: "problem",
        schema: [],
        messages: {
          noComment: "El código no lleva comentarios (ver CLAUDE.md).",
        },
      },
      create(context) {
        return {
          Program() {
            for (const comment of context.sourceCode.getAllComments()) {
              context.report({ loc: comment.loc, messageId: "noComment" });
            }
          },
        };
      },
    },
    "no-dao-in-loop": {
      meta: {
        type: "problem",
        schema: [],
        messages: {
          daoInLoop: "Ninguna consulta dentro de un bucle (research R6).",
        },
      },
      create(context) {
        return {
          CallExpression(node) {
            const callee = node.callee;
            if (callee.type !== "MemberExpression" || callee.object.type !== "Identifier") return;
            const name = callee.object.name;
            if (!name.endsWith("DAO") && name !== "Db") return;
            const ancestors = context.sourceCode.getAncestors(node);
            if (
              ancestors.some(
                (ancestor) => LOOP_TYPES.has(ancestor.type) || isIteratorCallback(ancestor)
              )
            ) {
              context.report({ node, messageId: "daoInLoop" });
            }
          },
        };
      },
    },
  },
};

export default [
  {
    ignores: ["dist/**", "node_modules/**", "coverage/**"],
  },

  js.configs.recommended,

  ...tseslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,

  prettierConfig,

  {
    files: ["**/*.ts"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.node,
        ...globals.es2022,
      },
      parserOptions: {
        project: ["./tsconfig.app.json", "./tsconfig.test.json"],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      prettier,
    },
    rules: {
      "prettier/prettier": "error",

      "@typescript-eslint/explicit-function-return-type": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/restrict-template-expressions": "off",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "@typescript-eslint/consistent-type-definitions": ["error", "interface"],
      "@typescript-eslint/no-non-null-assertion": "off",

      "no-debugger": "error",
      "prefer-const": "error",
      "no-var": "error",
      eqeqeq: ["error", "always"],
    },
  },

  {
    files: ["*.config.js"],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      ...tseslint.configs.disableTypeChecked.languageOptions,
      globals: globals.node,
    },
  },

  {
    files: ["load/**/*.js"],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      ...tseslint.configs.disableTypeChecked.languageOptions,
      globals: {
        __ENV: "readonly",
        __VU: "readonly",
        __ITER: "readonly",
        crypto: "readonly",
      },
    },
  },

  {
    files: ["**/*.{js,ts}"],
    plugins: {
      guantera,
    },
    rules: {
      "guantera/no-comments": "error",
      "no-await-in-loop": "error",
    },
  },

  {
    files: ["src/**/*.ts"],
    rules: {
      "guantera/no-dao-in-loop": "error",
      "no-console": "error",
      "no-restricted-syntax": [
        "error",
        "CallExpression[callee.name=/Sync$/]",
        "CallExpression[callee.property.name=/Sync$/]",
      ],
    },
  },

  {
    files: ["**/__tests__/**/*.ts", "**/*.test.ts"],
    languageOptions: {
      globals: {
        ...globals.jest,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/unbound-method": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "no-console": "off",
    },
  },
];
