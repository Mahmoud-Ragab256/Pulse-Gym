import ts from 'typescript-eslint'
import hooks from 'eslint-plugin-react-hooks'
export default [{ignores:['**/.next/**','**/dist/**','**/node_modules/**','.data/**','**/next-env.d.ts']},{files:['apps/**/*.{ts,tsx}'],languageOptions:{parser:ts.parser,parserOptions:{ecmaFeatures:{jsx:true}}},plugins:{'react-hooks':hooks},rules:{'react-hooks/rules-of-hooks':'error','no-debugger':'error','no-duplicate-imports':'error'}}]
