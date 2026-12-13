/**
 * Waykit draws the browser page. It is the waystone map element.
 */
export async function loadWaykit(): Promise<void> {
  await import('../../waystone/src/ui/components/elements/map/map.ts');
  await import('../../waystone/src/ui/components/elements/route.ts');
}
