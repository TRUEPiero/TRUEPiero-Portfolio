import { createConfigForNuxt } from '@nuxt/eslint-config/flat'

export default createConfigForNuxt(
  { features: { typescript: true } },
  {
    rules: {
      'vue/html-self-closing': ['error', { html: { void: 'always' } }],
      curly: ['error', 'all'],
      eqeqeq: 'error',
      'no-nested-ternary': 'error',
    },
  },
  {
    files: ['**/*.ts', '**/*.vue'],
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
    },
  },
)
