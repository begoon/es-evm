// Object deck: 80-byte card images in ДКОИ, as produced by the ОС ЕС
// assembler. ESD names the control section, TXT carries text, RLD lists the
// address constants to relocate, and END gives the entry point.
//
// Card layout (columns are 1-based):
//   1      X'02'
//   2-4    ESD | TXT | RLD | END
//   6-8    TXT and END: 24-bit address
//   11-12  ESD, TXT and RLD: byte count of the data field
//   15-16  ESD: first ESDID; TXT and END: ESDID
//   17-72  data
//   73-80  deck identifier and sequence number

import { decode, encode } from "./esdkoi";

export interface ObjectModule {
  name: string;
  /** Assembled address of the control section's first byte. */
  origin: number;
  length: number;
  text: { address: number; bytes: number[] }[];
  /** Assembled addresses of relocatable constants and their lengths. */
  relocations: { address: number; length: number }[];
  entry: number;
}

const CARD = 80;

function card(kind: string, deck: string, sequence: number) {
  const bytes = new Uint8Array(CARD).fill(0x40);
  bytes[0] = 0x02;
  bytes.set(encode(kind), 1);
  bytes.set(encode((deck.slice(0, 4).padEnd(4) + String(sequence).padStart(4, "0")).slice(0, 8)), 72);
  return bytes;
}

function put(bytes: Uint8Array, offset: number, value: number, length: number) {
  for (let i = length - 1; i >= 0; i--, value = Math.floor(value / 256)) bytes[offset + i] = value & 255;
}

function get(bytes: Uint8Array, offset: number, length: number) {
  let value = 0;
  for (let i = 0; i < length; i++) value = value * 256 + bytes[offset + i];
  return value;
}

export function writeDeck(module: ObjectModule): Uint8Array {
  const cards: Uint8Array[] = [];
  const deck = module.name.replace(/[^A-Z0-9$#@]/g, "") || "ES";
  const next = (kind: string) => {
    const current = card(kind, deck, cards.length + 1);
    cards.push(current);
    return current;
  };

  const esd = next("ESD");
  put(esd, 10, 16, 2);
  put(esd, 14, 1, 2);
  esd.set(encode(module.name.padEnd(8).slice(0, 8)), 16);
  esd[24] = 0x00; // SD
  put(esd, 25, module.origin, 3);
  esd[28] = 0x40;
  put(esd, 29, module.length, 3);

  for (const { address, bytes } of module.text) {
    for (let offset = 0; offset < bytes.length; offset += 56) {
      const chunk = bytes.slice(offset, offset + 56);
      const txt = next("TXT");
      put(txt, 5, address + offset, 3);
      put(txt, 10, chunk.length, 2);
      put(txt, 14, 1, 2);
      txt.set(chunk, 16);
    }
  }

  for (let i = 0; i < module.relocations.length; i += 7) {
    const group = module.relocations.slice(i, i + 7);
    const rld = next("RLD");
    put(rld, 10, group.length * 8, 2);
    group.forEach(({ address, length }, index) => {
      const at = 16 + index * 8;
      put(rld, at, 1, 2); // relocation ESDID
      put(rld, at + 2, 1, 2); // position ESDID
      rld[at + 4] = ((length - 1) << 2) & 0x0c;
      put(rld, at + 5, address, 3);
    });
  }

  const end = next("END");
  put(end, 5, module.entry, 3);
  put(end, 14, 1, 2);

  const result = new Uint8Array(cards.length * CARD);
  cards.forEach((current, index) => result.set(current, index * CARD));
  return result;
}

export function readDeck(deck: Uint8Array): ObjectModule {
  if (deck.length === 0 || deck.length % CARD) throw new Error("object deck is not a sequence of 80-byte cards");
  const module: ObjectModule = { name: "", origin: 0, length: 0, text: [], relocations: [], entry: -1 };
  let ended = false;
  for (let offset = 0; offset < deck.length; offset += CARD) {
    const current = deck.subarray(offset, offset + CARD);
    const number = offset / CARD + 1;
    if (current[0] !== 0x02) throw new Error(`card ${number}: not an object card`);
    const kind = decode(current.subarray(1, 4));
    if (ended) throw new Error(`card ${number}: ${kind} after END`);
    switch (kind) {
      case "ESD":
        module.name = decode(current.subarray(16, 24)).trimEnd();
        module.origin = get(current, 25, 3);
        module.length = get(current, 29, 3);
        break;
      case "TXT": {
        const count = get(current, 10, 2);
        if (count > 56) throw new Error(`card ${number}: TXT byte count ${count} exceeds 56`);
        module.text.push({ address: get(current, 5, 3), bytes: [...current.subarray(16, 16 + count)] });
        break;
      }
      case "RLD": {
        const count = get(current, 10, 2);
        for (let at = 16; at < 16 + count; at += 8) {
          module.relocations.push({ address: get(current, at + 5, 3), length: ((current[at + 4] >> 2) & 3) + 1 });
        }
        break;
      }
      case "END":
        module.entry = get(current, 5, 3);
        ended = true;
        break;
      default:
        throw new Error(`card ${number}: unknown card type ${kind}`);
    }
  }
  if (!ended) throw new Error("object deck has no END card");
  return module;
}

/** Load a module at `address`, applying its relocations. Returns the entry point. */
export function loadModule(module: ObjectModule, memory: Uint8Array, address: number) {
  const factor = address - module.origin;
  if (address + module.length > memory.length) throw new Error("program does not fit in storage");
  for (const { address: at, bytes } of module.text) memory.set(bytes, at + factor);
  for (const { address: at, length } of module.relocations) {
    const where = at + factor;
    const value = get(memory, where, length) + factor;
    put(memory, where, value, length);
  }
  return module.entry + factor;
}
