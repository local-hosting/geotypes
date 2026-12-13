import { defineConfig, loadEnv } from 'vite';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  waystoneConsumerOptimizeDepsEsbuildAliases,
  waystoneConsumerViteResolveAliases,
  waystoneConsumerViteResolvePlugin,
} from '@local-hosting/waystone/ui/bootstrap/vite-consumer-resolve';

const root = dirname(fileURLToPath(import.meta.url));

/** Installed `@local-hosting/waystone` package root, found from its public `./core` export. */
function waystoneRoot(): string {
  let dir = dirname(fileURLToPath(import.meta.resolve('@local-hosting/waystone/core')));
  while (dirname(dir) !== dir) {
    const manifest = join(dir, 'package.json');
    if (existsSync(manifest) && packageName(manifest) === '@local-hosting/waystone') return dir;
    dir = dirname(dir);
  }
  throw new Error('Install @local-hosting/waystone before running the demo');
}

function packageName(manifest: string): string | undefined {
  return (JSON.parse(readFileSync(manifest, 'utf8')) as { name?: string }).name;
}

function maptilerKeyFrom(env: Record<string, string>): string {
  return env.MAPTILER_KEY || env.WAYSTONE_MAPTILER_KEY || env.VITE_MAPTILER_KEY || '';
}

function proxyPrefix(prefix: string, upstreamOrigin: string) {
  return async (request: { url?: string }, response: import('node:http').ServerResponse) => {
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
  const waystone = waystoneRoot();
  const env = { ...loadEnv(mode, waystone, ''), ...loadEnv(mode, root, '') };
  return {
    root,
    plugins: [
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
    },
    define: {
      'import.meta.env.MAPTILER_KEY': JSON.stringify(maptilerKeyFrom(env)),
    },
  };
});
