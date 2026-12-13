/**
 * Waykit draws the browser page. It is the waystone map element.
 */
import { configure } from '@local-hosting/waystone/ui';
import { createMapTilerDevTransformRequest } from '@local-hosting/waystone/ui/dev-proxy/maptiler';

export async function loadWaykit(): Promise<void> {
  const maptilerKey = (import.meta.env as { MAPTILER_KEY?: string }).MAPTILER_KEY || '';
  configure({
    maptiler: {
      apiKey: maptilerKey,
      transformRequest: createMapTilerDevTransformRequest({ enabled: true }),
      styleUrls: {
        light: 'dataviz',
        dark: 'dataviz-dark',
      },
    },
  });
  await import('@local-hosting/waystone/ui/theme.css');
  await import('@local-hosting/waystone/ui');
}
