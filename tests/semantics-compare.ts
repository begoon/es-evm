// Run the semantics program and compare each case's R1, R2, R3 and CC with
// a reference output (raw 80-byte records from z390).
// usage: bun tests/semantics-compare.ts reference.bin
import { readFileSync } from "node:fs";
import { assemble } from "../esassembler";
import { hex } from "../esisa";
import { Machine } from "../esmachine";
import { caseCount, caseSource, source } from "./semantics";

export function runSemantics() {
  const records: Uint8Array[] = [];
  const machine = new Machine({ writeRecord: bytes => records.push(bytes) }).load(assemble(source).deck);
  const outcome = machine.run();
  if (outcome.kind !== "exit") throw new Error(`semantics program ended with ${JSON.stringify(outcome)}`);
  const all = new Uint8Array(records.length * 80);
  records.forEach((record, i) => all.set(record, i * 80));
  return all;
}

export function compareSemantics(ours: Uint8Array, reference: Uint8Array) {
  const differences: string[] = [];
  const words = (bytes: Uint8Array, at: number) =>
    Array.from({ length: 4 }, (_, i) => hex(((bytes[at + 4 * i] << 24) | (bytes[at + 4 * i + 1] << 16) | (bytes[at + 4 * i + 2] << 8) | bytes[at + 4 * i + 3]) >>> 0, 8));
  for (let i = 0; i < caseCount; i++) {
    const a = words(ours, i * 16).join(" ");
    const b = words(reference, i * 16).join(" ");
    if (a !== b) differences.push(`case ${i + 1}: ${caseSource[i].join("; ")}\n  ours      ${a}\n  reference ${b}`);
  }
  return differences;
}

if (import.meta.main) {
  const reference = new Uint8Array(readFileSync(process.argv[2]));
  const differences = compareSemantics(runSemantics(), reference);
  console.log(differences.length ? differences.join("\n") : `all ${caseCount} cases match`);
  process.exitCode = differences.length ? 1 : 0;
}
