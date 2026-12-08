import { readFileSync, writeFileSync } from "node:fs";
import { assemble } from "./esassembler";

export { assemble } from "./esassembler";

export function main(args: string[], command = "bun esasm.ts") {
  try {
    const usage = `usage: ${command} source.asm [output.obj] [--list[=file]]`;
    const paths: string[] = [];
    let list: string | true | undefined;
    for (const arg of args) {
      if (arg === "--list") list = true;
      else if (arg.startsWith("--list=")) list = arg.slice(7);
      else if (arg.startsWith("--")) throw new Error(usage);
      else paths.push(arg);
    }
    const [source, output, ...extra] = paths;
    if (!source || extra.length) throw new Error(usage);
    const target = output ?? source.replace(/\.asm$/i, "") + ".obj";
    const result = assemble(readFileSync(source, "utf8"));
    writeFileSync(target, result.deck);
    if (list === true) process.stdout.write(result.listing);
    else if (list) writeFileSync(list, result.listing);
  } catch (error) {
    console.error(`${args.find(arg => !arg.startsWith("--")) ?? ""}: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) main(process.argv.slice(2));
