/** Byte helpers shared by trail tokens and map links. */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export type ByteCursor = { offset: number };

export function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

export function writeVarint(out: number[], value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`varint out of range: ${value}`);
  let rest = value;
  while (rest >= 0x80) {
    out.push((rest % 0x80) | 0x80);
    rest = Math.floor(rest / 0x80);
  }
  out.push(rest);
}

export function readVarint(bytes: Uint8Array, cursor: ByteCursor): number {
  let value = 0;
  let scale = 1;
  for (;;) {
    const byte = bytes[cursor.offset];
    if (byte === undefined) throw new Error('truncated varint');
    cursor.offset += 1;
    value += (byte & 0x7f) * scale;
    if (byte < 0x80) return value;
    scale *= 0x80;
    if (scale > Number.MAX_SAFE_INTEGER) throw new Error('varint too long');
  }
}

export function writeSigned(out: number[], value: number): void {
  writeVarint(out, value < 0 ? -value * 2 - 1 : value * 2);
}

export function readSigned(bytes: Uint8Array, cursor: ByteCursor): number {
  const raw = readVarint(bytes, cursor);
  return raw % 2 === 0 ? raw / 2 : -(raw + 1) / 2;
}

export function writeText(out: number[], value: string): void {
  const bytes = textEncoder.encode(value);
  writeVarint(out, bytes.length);
  for (const byte of bytes) out.push(byte);
}

export function readText(bytes: Uint8Array, cursor: ByteCursor): string {
  const length = readVarint(bytes, cursor);
  const end = cursor.offset + length;
  if (end > bytes.length) throw new Error('truncated text');
  const text = textDecoder.decode(bytes.subarray(cursor.offset, end));
  cursor.offset = end;
  return text;
}
