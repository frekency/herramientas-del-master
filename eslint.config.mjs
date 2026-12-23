// Linter (npm run lint): errores que se escapan a los tests sin abrir el navegador y código muerto (variables e importaciones sin usar).
// Solo los módulos ES de js/: los scripts clásicos (*-core.js, store.js, capa.js, idioma.js, pwa.js) declaran globales que usan otros archivos y
// darían avisos falsos de «sin usar».
import globals from 'globals';

export default [
  {ignores: ['js/**/*-core.js', 'js/nucleo/store.js', 'js/nucleo/capa.js', 'js/idioma.js', 'js/pwa.js']},
  {
    files: ['js/**/*.js'],
    languageOptions: {ecmaVersion: 'latest', sourceType: 'module', globals: {...globals.browser}},
    rules: {
      'no-unused-vars': ['error', {args: 'none', caughtErrors: 'none', varsIgnorePattern: '^_'}],
      'no-dupe-keys': 'error',
      'no-duplicate-case': 'error',
      'no-dupe-else-if': 'error',
      'no-unreachable': 'error',
      'no-self-assign': 'error',
      'no-const-assign': 'error',
      'use-isnan': 'error',
      'valid-typeof': 'error',
      'no-cond-assign': ['error', 'except-parens'],
    },
  },
];
