import { readFileSync, existsSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  waystoneConsumerOptimizeDepsEsbuildAliases,
  waystoneConsumerViteResolveAliases,
  waystoneConsumerViteResolvePlugin,
} from '../../waystone/src/ui/bootstrap/vite-consumer-resolve.ts';

const root = dirname(fileURLToPath(import.meta.url));
const waystone = resolve(root, '../../waystone');
const waystoneExports = JSON.parse(readFileSync(resolve(waystone, 'package.json'), 'utf8')).exports;

const DIST_TO_SRC = [
  ['src/core/dist/esm/', 'src/core/'],
  ['src/ui/dist/esm/', 'src/ui/'],
  ['src/env/dist/esm/', 'src/env/src/'],
  ['src/service/dist/esm/', 'src/service/src/'],
  ['src/h3/dist/esm/', 'src/h3/src/'],
  ['src/providers/foursquare/dist/esm/', 'src/providers/foursquare/src/'],
  ['src/crosswalk/dist/esm/', 'src/crosswalk/src/'],
];

function sourceForBuiltExport(relative) {
  const normalized = relative.replace(/^\.\//, '');
  for (const [dist, src] of DIST_TO_SRC) {
    if (!normalized.startsWith(dist) || !normalized.endsWith('.js')) continue;
    const rel = normalized.slice(dist.length).replace(/\.js$/, '.ts');
    const candidate = resolve(waystone, src, rel);
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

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
      return existsSync(file) ? file : sourceForBuiltExport(relative);
    },
  };
}

function maptilerKeyFrom(env) {
  return env.MAPTILER_KEY || env.WAYSTONE_MAPTILER_KEY || env.VITE_MAPTILER_KEY || '';
}

function proxyPrefix(prefix, upstreamOrigin) {
  return async (request, response) => {
    const requestUrl = request.url ?? '';
    const remainder = requestUrl.startsWith(prefix)
      ? requestUrl.slice(prefix.length)
      : requestUrl.replace(/^\/+/, '');
    try {
      const result = await fetch(`${upstreamOrigin}/${remainder}`);
      response.statusCode = result.status;
      const contentType = result.headers.get('content-type');
      if (contentType) response.setHeader('Content-Type', contentType);
      response.setHeader('Cache-Control', 'no-store');
      response.end(Buffer.from(await result.arrayBuffer()));
    } catch (error) {
      response.statusCode = 502;
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({
        error: error instanceof Error ? error.message : 'MapTiler proxy failed',
      }));
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = {
    ...loadEnv(mode, waystone, ''),
    ...loadEnv(mode, root, ''),
  };
  return {
  root,
  plugins: [
    waystonePackageResolve(),
    waystoneConsumerViteResolvePlugin(waystone),
    {
      name: 'trailmark-maptiler-proxy',
      configureServer(server) {
        server.middlewares.use('/__geo/maptiler-api/', proxyPrefix('/__geo/maptiler-api/', 'https://api.maptiler.com'));
        server.middlewares.use('/__geo/maptiler-cdn/', proxyPrefix('/__geo/maptiler-cdn/', 'https://cdn.maptiler.com'));
      },
    },
  ],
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
  define: {
    'import.meta.env.MAPTILER_KEY': JSON.stringify(maptilerKeyFrom(env)),
  },
  };
});
