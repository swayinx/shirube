import { defineConfig, mergeConfig, configDefaults } from 'vitest/config';
import appConfig from './vite.config.ts';

export default mergeConfig(appConfig, defineConfig({
  test: { exclude: [...configDefaults.exclude, 'output/**', 'dist/**', 'src/generated/**', 'src/course/lesson-payloads/**', 'src/course/level-shards/**'] },
}));
