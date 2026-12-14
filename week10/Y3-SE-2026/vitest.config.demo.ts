import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

// npm run test:demo: the Activity 1 "bad tests" from slide 9 (demo/*.demo.ts).
// Kept apart from npm test so the normal suite stays clean.
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['demo/**/*.demo.ts'],
  },
});
