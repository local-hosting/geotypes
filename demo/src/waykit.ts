/**
 * Waykit draws the browser page. It is the waystone map element.
 */
import { createMapTilerDevTransformRequest } from '../../../waystone/src/ui/config/maptiler-dev-proxy.ts';
import { configure } from '../../../waystone/src/ui/providers/registry.ts';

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
  await import('../../../waystone/src/ui/theme.css');
  await import('../../../waystone/src/ui/components/controls/navigation-control.ts');
  await import('../../../waystone/src/ui/components/controls/fullscreen-control.ts');
  await import('../../../waystone/src/ui/components/elements/map/map.ts');
  await import('../../../waystone/src/ui/components/elements/marker.ts');
  await import('../../../waystone/src/ui/components/elements/route.ts');
}
