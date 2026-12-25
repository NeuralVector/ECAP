import { defineConfig } from 'rolldown';

export default defineConfig({
	input: 'src/server.ts',
	platform: 'node',
	tsconfig: './tsconfig.json',
	external: ['next'],
	output: {
		dir: 'dist',
		format: 'esm',
		cleanDir: true,
		sourcemap: true
	}
});
