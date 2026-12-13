import {
  decodeMapReplayPlayback,
  encodeMapReplayPacked,
  encodeMapReplayTrack,
  isMapReplayUrl,
  replayEncodingFromMapUrl,
  toMapUrl,
} from '../../waystone/src/core/utils/replay/index.ts';

export type MapCodec = 'snapshot' | 'packed';

export type MapCodecChoice = {
  active: MapCodec | null;
  snapshot: string;
  packed: string;
};

/** Both URL forms of one map. Snapshot is the protobuf document. Packed stores camera changes. */
export function mapCodecChoice(url: string): MapCodecChoice | null {
  const text = url.trim();
  if (!isMapReplayUrl(text)) return null;
  try {
    const track = decodeMapReplayPlayback(text);
    const code = replayEncodingFromMapUrl(text).code;
    return {
      active: activeCodec(code),
      snapshot: toMapUrl(encodeMapReplayTrack(track), track.frames),
      packed: toMapUrl(encodeMapReplayPacked(track), track.frames),
    };
  } catch {
    return null;
  }
}

/** Seed for the map mark. Both encodings of one track share the snapshot URL. */
export function mapIconSeed(url: string): string {
  return mapCodecChoice(url)?.snapshot ?? url.trim();
}

function activeCodec(code: string): MapCodec | null {
  if (code.startsWith('wsr2.')) return 'snapshot';
  if (code.startsWith('wsr4.')) return 'packed';
  return null;
}
