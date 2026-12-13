import { readFileSync, existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  waystoneConsumerOptimizeDepsEsbuildAliases,
  waystoneConsumerViteResolveAliases,
  waystoneConsumerViteResolvePlugin,
} from '../waystone/src/ui/bootstrap/vite-consumer-resolve.ts';

const root = dirname(fileURLToPath(import.meta.url));
const waystone = resolve(root, '../waystone');
const waystoneExports = JSON.parse(readFileSync(resolve(waystone, 'package.json'), 'utf8')).exports;

function waystonePackageResolve() {
  return {
    name: 'waystone-package-resolve',
    enforce: 'pre',
    resolveId(id) {
      if (id !== '@local-hosting/waystone' && !id.startsWith('@local-hosting/waystone/')) return null;
      const key = id === '@local-hosting/waystone' ? '.' : `./${id.slice('@local-hosting/waystone/'.length)}`;
      const entry = waystoneExports[key];
      if (!entry || typeof entry === 'string') return null;
      if (key === './core') return resolve(waystone, 'src/core/index.ts');
      const relative = entry.import || entry.default || entry.development;
      if (typeof relative !== 'string') return null;
      const file = resolve(waystone, relative);
      return existsSync(file) ? file : null;
    },
  };
}

export default defineConfig({
  root,
  plugins: [waystonePackageResolve(), waystoneConsumerViteResolvePlugin(waystone)],
  resolve: {
    alias: waystoneConsumerViteResolveAliases(waystone),
  },
  optimizeDeps: {
    include: ['@maptiler/sdk', 'events'],
    exclude: ['maplibre-gl', '@protomaps/basemaps', 'pmtiles'],
    esbuildOptions: {
      alias: waystoneConsumerOptimizeDepsEsbuildAliases(waystone),
    },
  },
  server: {
    port: 3020,
    host: true,
    fs: { allow: [root, waystone] },
  },
});
