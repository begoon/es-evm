import { readFileSync, writeSync } from "node:fs";
import { assemble } from "./esassembler";
import { Machine } from "./esmachine";

export { Machine } from "./esmachine";

function readInput() {
  if (process.stdin.isTTY) return [];
  const text = readFileSync(0, "utf8");
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

export function main(args: string[], command = "bun essim.ts") {
  try {
    const [path, ...options] = args;
    const usage = `usage: ${command} program.obj|program.asm [--trace] [--regs] [--max-steps=N]`;
    if (!path || path.startsWith("--")) throw new Error(usage);
    let trace = false;
    let registers = false;
    let maxSteps = 10_000_000;
    for (const option of options) {
      if (option === "--trace") trace = true;
      else if (option === "--regs") registers = true;
      else if (/^--max-steps=[1-9]\d*$/.test(option)) maxSteps = Number(option.slice(12));
      else throw new Error(`unknown option ${option}\n${usage}`);
    }
    const deck = !path.toLowerCase().endsWith(".obj")
      ? assemble(readFileSync(path, "utf8")).deck
      : new Uint8Array(readFileSync(path));
    const input = readInput();
    let cursor = 0;
    const machine = new Machine({
      trace,
      maxSteps,
      readLine: () => input[cursor++],
      writeLine: text => {
        const bytes = Buffer.from(text + "\n");
        for (let offset = 0; offset < bytes.length;) offset += writeSync(1, bytes.subarray(offset));
      },
      diagnostic: text => console.error(text),
    }).load(deck);
    const outcome = machine.run();
    if (registers && outcome.kind !== "abend") {
      for (const line of machine.registerDump()) console.error(line);
    }
    if (outcome.kind === "exit") process.exitCode = outcome.returnCode & 255;
    else if (outcome.kind === "limit") {
      console.error(`stopped after ${machine.steps} instructions (--max-steps)`);
      process.exitCode = 124;
    } else process.exitCode = 13;
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}

if (import.meta.main) main(process.argv.slice(2));
