// Compare the text of two object decks byte by byte.
// usage: bun tests/compare-deck.ts ours.obj reference.obj
import { readFileSync } from "node:fs";
import { readDeck, type ObjectModule } from "../esobj";
import { hex } from "../esisa";

export function textBytes(module: ObjectModule) {
  const bytes = new Map<number, number>();
  for (const { address, bytes: data } of module.text) data.forEach((byte, i) => bytes.set(address + i, byte));
  return bytes;
}

export function compareDecks(ours: Uint8Array, reference: Uint8Array) {
  const a = readDeck(ours);
  const b = readDeck(reference);
  const x = textBytes(a);
  const y = textBytes(b);
  const differences: string[] = [];
  const addresses = [...new Set([...x.keys(), ...y.keys()])].sort((p, q) => p - q);
  for (const address of addresses) {
    // z390 writes zero bytes for DS areas; treat missing as zero.
    const left = x.get(address) ?? 0;
    const right = y.get(address) ?? 0;
    if (left !== right) differences.push(`${hex(address, 6)}: ours ${hex(left, 2)} reference ${hex(right, 2)}`);
  }
  if (a.length !== b.length) differences.push(`length: ours ${hex(a.length, 6)} reference ${hex(b.length, 6)}`);
  if (a.entry !== b.entry) differences.push(`entry: ours ${hex(a.entry, 6)} reference ${hex(b.entry, 6)}`);
  const relocations = (module: ObjectModule) => module.relocations.map(r => `${hex(r.address, 6)}/${r.length}`).join(" ");
  if (relocations(a) !== relocations(b)) differences.push(`RLD: ours ${relocations(a)}\n     reference ${relocations(b)}`);
  return differences;
}

if (import.meta.main) {
  const [ours, reference] = process.argv.slice(2);
  const differences = compareDecks(new Uint8Array(readFileSync(ours)), new Uint8Array(readFileSync(reference)));
  console.log(differences.length ? differences.join("\n") : "identical");
  process.exitCode = differences.length ? 1 : 0;
}
