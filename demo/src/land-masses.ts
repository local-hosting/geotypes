/**
 * Land as one bit per 1° cell, packed into bytes for each continent.
 * A bit is set only when that whole cell, plus a quarter-degree ring around it, is land.
 * Eight cells share a byte. The high bit is the western cell. Rows run west to east from the southwest corner.
 */

export type LandMass = {
  west: number;
  south: number;
  width: number;
  height: number;
  mask: Uint8Array;
};

const masses: readonly LandMass[] = [
  // africa: 2283 cells, 578 bytes
  {
    west: -16,
    south: -34,
    width: 66,
    height: 70,
    mask: bytes(
      'AAAAABwAAAAAAAAAB/gAAAAAAAAB/wAAAAAAAAD/8AAAAAAAAD/8AAAAAAAAH/+AAAAAAAAP//AAAAAA' +
      'AAP//AAAAAAAAP//AAAAAAAAf//gAQAAAAAf//4A4AAAAAf//4A4AAAAAf//wAYAAAAA///wAcAAAAA/' +
      '//wAcAAAAB///4AcAAAAD///8AeAAAAD////AGAAAAB////gCAAAAB////wBAAAAA////wAAAAAA////' +
      'wAAAAAA////wAAAAAA////gAAAAAA////gAAAAAA////gAAAAAA////gAAAAAA////AAAAAAA////AAA' +
      'AAAB////AAAAAAD////gAAAAAH////wAAAAAP////wAAAAAP////4AAAAAP////8AAAAAP////+AAAAA' +
      'H/////AAAAAH/////wAAAAP/////4AIAD//////8Af8D//////8B/////////+D/////////+D//////' +
      '////H////////+DP////////8Af///////wAA////////wAA////////wAA////////wAA////////wA' +
      'Af///////wAAf///////wAA////////wAA////////wAA////////wAA////////wAAf///////wAAP/' +
      '//////wAAP///////wAAH///////gAAB///////gAAA///////AAAAf//////AAAAf///4fiAAAAf///' +
      'gYAAAAAP//4AAAAAAAD//gAAAAAAADn/gAAAAAAAAB/wAAAAAAA=',
    ),
  },
  // asia: 3483 cells, 1064 bytes
  {
    west: 34,
    south: -8,
    width: 127,
    height: 67,
    mask: bytes(
      'AAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAB+AAAAAAAAAAAAAAQAAAA' +
      'B+AAAAAAAAAAAAAAYAAAAB4AAAAAAAAAAAAAAYAYAAAAAAAAAAAAAAAAAAYB8AAAAAAAAAAAAAAAAAAM' +
      'A+AAAAAAAAAAAAAAAAAAMA/gAAAAAAAAAAAAAAAAAEAHwAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAA' +
      'AAAAQAYAAAAAAAAAAAAAAAAAAYACAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
      'AAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAA' +
      'AAAAAAAAAMAAABwAAAAAAAAP8AAAAAOAAAB+AAAAAAAAH8AAAAAPAAAB/AAAAAAAAD4OAAAAHgAAH/AA' +
      'AAAAAAB8H4AAADwAAH/gAAAAAAAA8H/AAAD8AAD/AAAAAAAAAeD/wAAB/gAJ/gACAAAAAAOD/+AAA/4A' +
      'H/gAAAAAAAAHB//gAAf+AD/wAAAAAAAADh//4AAP/wD/4AAAAAAAABh//+AAP/4D/+AAAAAAAAAg///A' +
      'AH/+D///AAAAAAAAQf/CAAP//7///0AAAAAAAAf/AAAf///////gAAAAAAAf/AAA////////4AAAAAAA' +
      'f/gD/////////+AAAAAAAP/gR//////////gAAAAAAP/w///////////wAAAAAAH/w///////////8AA' +
      'AAAAP/8f//////////8AAAAAAD/////////////+AAAAAAA//////////////AAAAAAAf///////////' +
      '//gAAAAAAH/////////////gAAAAAAD/////////////wAAIAAAAP/B//////////4AgBAAAAH+A////' +
      '//////4AAAAAAAD/Af/////////4AAAAAAAB/gP/////////8AQAAAAAAf4H//////////hYAAAAAAH4' +
      'D//////////9/AAAAAAD4B////////////gAAAAAB8D////////////8AEAAAD8D/////////////4AA' +
      'AAB+Af////////////+AAAAA/wP/////////////gAAAAf+H/////////////4AAAAP/////////////' +
      '//+AAAAH////////////////gAAAD////////////////wAAAB////////////////4AAAA/////////' +
      '///////+gAEAf///////////////gAACAP///////////////gAABgH///////////////wAAB8D////' +
      '///////////+AAAeB////////////////gAADA////////////////8AAAg=',
    ),
  },
  // europe: 532 cells, 141 bytes
  {
    west: -9,
    south: 36,
    width: 49,
    height: 23,
    mask: bytes(
      'AAAAAAADjgAAAAH/38AAAAH/7+AAAED/9/AAACAHw/wAADyAAf+AAB/AAAHAED/gAAD/CH/4AAA//D/+' +
      'AEAf////gAAf/////wAP//////gA//////wAP/////4BB/////8DAf/////ggAI////AAAAAf//gAAAA' +
      'P//wAAAgE//4AAAcAf/8AAAeAP/+',
    ),
  },
  // north-america: 1544 cells, 459 bytes
  {
    west: -133,
    south: 12,
    width: 78,
    height: 47,
    mask: bytes(
      'AAAAAAABgAAAAAAAAAAADgAAAAAAAAAAAfgAAAAAAAAAABwAAAAAAAAAAADwAAAAAAAAAAD/wAAAAAAA' +
      'AAAPAQAAAAAAAAAA/AYAAAAAAAAAD+AYAAAAAAAAAD+AAAAAAAAAAAD+AAAAAAAAAAAD+AAAAAAAAAAA' +
      'H+AAAAAAAAAAAP+AAAAAAAAAAA/+AAAAAAAAAAA/+AAAAAAAAAAB/+AAAAAAAAAAD//gAAAAAAAAAH//' +
      'zAIAAAAAABH////4AAAAAAB/////4AAAAAAD/////+AAAAAAH//////AAAAAAf//////wAAAAA//////' +
      '/wAAAAA///////wAAAAB///////gAAAAD///////wAAAAD///////8AAAAD///////+AAAAH////////' +
      'gAAAD////////wAAAD////////4AAAD///////8+AAAD////////ngAAB////////jAAAB////////wA' +
      'DAB////////8AAAD////////+AAAf//////4f//gA///////wf//8A///////wf//AB///////wf//gD' +
      '//////4AH/+AH/////8AAH/8Af/////8AAH84A//////wAAH4IAA',
    ),
  },
  // oceania: 587 cells, 256 bytes
  {
    west: 114,
    south: -46,
    width: 62,
    height: 33,
    mask: bytes(
      'AAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
      'AAEAAAAMgAAAAAAAAP+AAAAAAAAD/wAAAAAAAB/8AAAAOAAAf/gAAAD/ABn/4AAAA/+A///AAAAP////' +
      '/wAAAD/////+AAAB//////gAAAf/////4AAAH/////8AAAB//////AAAA//////gAAAP/////wAAAB//' +
      '///4AAAAH////8AAAAAH///+AAAAAA////AAAAAAH///gAAAAAA//w4AAAAAAH/wOAAAAAAAj4DgAAAA' +
      'AAA+AgAAAAAAAHgIAAAAAA==',
    ),
  },
  // south-america: 1341 cells, 392 bytes
  {
    west: -85,
    south: -52,
    width: 49,
    height: 64,
    mask: bytes(
      'AAYAAAAAAAcAAAAAAAPAAAAAAAHwAAAAAAD4AAAAAAB8AAAAAAAeAAAAAAAPgAAAAAAH4AAAAAAD8AAA' +
      'AAAB+AAAAAAB/AAAAAAA/8AAAAAAf+AAAAAAP/+AAAAAD//AAAAAB//gAAAAAf/gAAAAAP/zgAAAAH/5' +
      '4AAAAD//8AAAAB///AAAAA///wAAAAP//8AAAAH///AAAAD///gAAAB///wAAAA///4AAAAf///AAAAP' +
      '///4AAAD////gAAB////wAAB////8AAA/////AAAf////gAAf////wAA/////4AB/////8AB/////+AA' +
      '//////gAf/////4Af/////8Af//////AP//////wH//////4H//////8H//////4D//////4A/////9g' +
      'Af///+eAAP///+EAAH////AAAD////gAAA////4AAAP///4AAAD///8AAAB///8AAAB///AAAAA///AA' +
      'AAAP//AAAAAHv+AAAAABjyAAAAAARAAAAAEAAAAAAAA=',
    ),
  },
];

const counts = masses.map((mass) => countBits(mass));

/** How many inland cells the masks contain. */
export const landCellCount = counts.reduce((sum, count) => sum + count, 0);

/** Center of the nth inland cell. The same index always returns the same place. */
export function landPoint(index: number): { lng: number; lat: number } {
  let cursor = index % landCellCount;
  if (cursor < 0) cursor += landCellCount;
  for (let massIndex = 0; massIndex < masses.length; massIndex += 1) {
    const count = counts[massIndex] ?? 0;
    const mass = masses[massIndex];
    if (!mass || cursor >= count) {
      cursor -= count;
      continue;
    }
    return cellAt(mass, cursor);
  }
  throw new Error('land cell is missing');
}

/** True when the cell containing this point is inland on every side. */
export function isLand(lng: number, lat: number): boolean {
  const col = Math.floor(lng);
  const row = Math.floor(lat);
  for (const mass of masses) {
    const x = col - mass.west;
    const y = row - mass.south;
    if (x < 0 || y < 0 || x >= mass.width || y >= mass.height) continue;
    if (bitOn(mass.mask, y * mass.width + x)) return true;
  }
  return false;
}

function cellAt(mass: LandMass, nth: number): { lng: number; lat: number } {
  let seen = 0;
  const bits = mass.width * mass.height;
  for (let index = 0; index < bits; index += 1) {
    if (!bitOn(mass.mask, index)) continue;
    if (seen === nth) {
      const x = index % mass.width;
      const y = Math.floor(index / mass.width);
      return { lng: mass.west + x + 0.5, lat: mass.south + y + 0.5 };
    }
    seen += 1;
  }
  throw new Error('land cell is missing');
}

function countBits(mass: LandMass): number {
  let count = 0;
  const bits = mass.width * mass.height;
  for (let index = 0; index < bits; index += 1) {
    if (bitOn(mass.mask, index)) count += 1;
  }
  return count;
}

function bitOn(mask: Uint8Array, index: number): boolean {
  const byte = mask[index >> 3] ?? 0;
  return (byte & (0x80 >> (index & 7))) !== 0;
}

function bytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const mask = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) mask[index] = binary.charCodeAt(index);
  return mask;
}

