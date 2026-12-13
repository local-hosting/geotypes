import {
  decodeMapReplayPlayback,
  encodeMapReplayPacked,
  encodeMapReplayTrack,
  isMapReplayUrl,
  replayEncodingFromMapUrl,
  toMapUrl,
} from '../../../waystone/src/core/utils/replay/index.ts';

export type MapCodec = 'snapshot' | 'packed' | 'binary';

export type MapCodecChoice = {
  active: MapCodec | null;
  snapshot: string;
  packed: string;
  /** Hex of the packed token: codec id plus payload, the LoRa frame body. */
  binary: string;
};

/** Both URL forms of one map. Snapshot is the protobuf document. Packed stores camera changes. */
export function mapCodecChoice(url: string): MapCodecChoice | null {
  const text = url.trim();
  if (!isMapReplayUrl(text)) return null;
  try {
    const track = decodeMapReplayPlayback(text);
    const code = replayEncodingFromMapUrl(text).code;
    const packedCode = encodeMapReplayPacked(track);
    return {
      active: activeCodec(code),
      snapshot: toMapUrl(encodeMapReplayTrack(track), track.frames),
      packed: toMapUrl(packedCode, track.frames),
      binary: packedTokenHex(packedCode),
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

/** `wsr4.` payload bytes, plus the one codec byte the map token puts on the air. */
function packedTokenHex(code: string): string {
  const payload = code.startsWith('wsr4.') ? code.slice('wsr4.'.length) : '';
  if (!payload) return '';
  const body = decodeBase64Url(payload);
  const bytes = new Uint8Array(body.length + 1);
  bytes[0] = 4;
  bytes.set(body, 1);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
