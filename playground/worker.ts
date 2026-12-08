import { Machine } from "../esmachine";

export interface RunRequest {
  deck: Uint8Array;
  input: string;
}

export interface RunResult {
  memory: Uint8Array;
  gpr: number[];
  fpr: string[];
  psw: string;
  cc: number;
  output: string;
  diagnostics: string[];
  outcome: string;
  failed: boolean;
  steps: number;
}

self.onmessage = ({ data }: MessageEvent<RunRequest>) => {
  const lines = data.input.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  let cursor = 0;
  let output = "";
  const diagnostics: string[] = [];
  const machine = new Machine({
    maxSteps: 5_000_000,
    readLine: () => lines[cursor++],
    writeLine: line => {
      if (output.length > 262_144) throw new Error("output limit reached");
      output += line + "\n";
    },
    diagnostic: line => diagnostics.push(line),
  });
  let outcome: string;
  let failed = false;
  try {
    machine.load(data.deck);
    const result = machine.run();
    if (result.kind === "exit") {
      outcome = `Exited with return code ${result.returnCode}`;
      failed = result.returnCode !== 0;
    } else if (result.kind === "limit") {
      outcome = `Stopped after ${machine.steps.toLocaleString()} instructions`;
      failed = true;
    } else {
      outcome = `ABEND ${result.code} · ${result.reason}`;
      failed = true;
    }
  } catch (error) {
    outcome = (error as Error).message;
    failed = true;
  }
  const result: RunResult = {
    memory: machine.memory,
    gpr: Array.from(machine.gpr),
    fpr: machine.fpr.map(value => value.toString(16).toUpperCase().padStart(16, "0")),
    psw: machine.psw(),
    cc: machine.cc,
    output,
    diagnostics,
    outcome,
    failed,
    steps: machine.steps,
  };
  self.postMessage(result, { transfer: [machine.memory.buffer] });
};
