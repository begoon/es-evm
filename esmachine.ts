// ЕС ЭВМ processor (System/360 problem state, BC-mode PSW) with a small
// ОС ЕС-style supervisor that loads one program and services its SVCs.

import { decode, encodeLenient } from "./esdkoi";
import { pack, unpack } from "./esfloat";
import { byOpcode, disassemble, hex } from "./esisa";
import { loadModule, readDeck, type ObjectModule } from "./esobj";

export const MEMORY_SIZE = 0x10000;
export const LOAD_ADDRESS = 0x1000;
export const EXIT_STUB = 0x0100;
export const GET_STUB = 0x0108;
export const PUT_STUB = 0x0110;
export const SAVE_AREA = 0x0200;
export const PARM_LIST = 0x0280;

export const interruptNames: Record<number, string> = {
  1: "operation exception",
  2: "privileged-operation exception",
  3: "execute exception",
  4: "protection exception",
  5: "addressing exception",
  6: "specification exception",
  7: "data exception",
  8: "fixed-point-overflow exception",
  9: "fixed-point-divide exception",
  10: "decimal-overflow exception",
  11: "decimal-divide exception",
  12: "exponent-overflow exception",
  13: "exponent-underflow exception",
  14: "significance exception",
  15: "floating-point-divide exception",
};

const privileged = new Set([0x08, 0x09, 0x80, 0x82, 0x83, 0x84, 0x85, 0x9c, 0x9d, 0x9e, 0x9f]);

export class ProgramInterrupt extends Error {
  constructor(readonly code: number) {
    super(interruptNames[code]);
  }
}

export class Abend extends Error {
  constructor(readonly code: string, readonly reason: string) {
    super(`ABEND ${code}: ${reason}`);
  }
}

export interface MachineOptions {
  /** Next input record as host text, or undefined at end of file. */
  readLine?: () => string | undefined;
  /** One output record or console message as host text. */
  writeLine?: (text: string) => void;
  /** Raw bytes of each PUT record, before conversion to text. */
  writeRecord?: (bytes: Uint8Array) => void;
  /** Execution trace and dump lines. */
  diagnostic?: (text: string) => void;
  trace?: boolean;
  maxSteps?: number;
}

interface DataSet {
  output: boolean;
  lrecl: number;
  asa: boolean;
}

export type Outcome =
  | { kind: "exit"; returnCode: number }
  | { kind: "abend"; code: string; reason: string }
  | { kind: "limit" };

const TWO31 = 2 ** 31;
const MASK60 = (1n << 60n) - 1n;

export class Machine {
  readonly memory = new Uint8Array(MEMORY_SIZE);
  readonly gpr = new Int32Array(16);
  /** Floating-point registers 0, 2, 4 and 6 as 64-bit values. */
  readonly fpr: bigint[] = [0n, 0n, 0n, 0n];
  cc = 0;
  programMask = 0;
  address = 0;
  ilc = 0;
  interruptCode = 0;
  steps = 0;
  outcome: Outcome | undefined;
  entry = 0;
  private dataSets = new Map<number, DataSet>();
  private executing = false;

  constructor(readonly options: MachineOptions = {}) {}

  /** Load an object deck (or a parsed module) and set up the ОС ЕС entry conventions. */
  load(deck: Uint8Array | ObjectModule) {
    const module = deck instanceof Uint8Array ? readDeck(deck) : deck;
    this.memory.fill(0);
    this.entry = loadModule(module, this.memory, LOAD_ADDRESS);
    this.memory.set([0x0a, 0x03], EXIT_STUB); // SVC 3 (EXIT)
    this.memory.set([0x0a, 0xfa, 0x07, 0xfe], GET_STUB); // SVC 250; BR 14
    this.memory.set([0x0a, 0xfb, 0x07, 0xfe], PUT_STUB); // SVC 251; BR 14
    // R1 points to a parameter list with one address, the empty PARM field.
    this.write32(PARM_LIST, (0x80000000 | (PARM_LIST + 4)) | 0);
    this.gpr.fill(0);
    this.gpr[1] = PARM_LIST;
    this.gpr[13] = SAVE_AREA;
    this.gpr[14] = EXIT_STUB;
    this.gpr[15] = this.entry;
    this.fpr.fill(0n);
    this.address = this.entry;
    this.cc = 0;
    this.programMask = 0;
    this.steps = 0;
    this.outcome = undefined;
    this.dataSets.clear();
    return this;
  }

  /** Run until the program ends, abends or reaches the step limit. */
  run(): Outcome {
    const limit = this.options.maxSteps ?? Infinity;
    while (!this.outcome) {
      if (this.steps >= limit) {
        this.outcome = { kind: "limit" };
        break;
      }
      this.step();
    }
    return this.outcome;
  }

  step() {
    if (this.outcome) return;
    const at = this.address;
    try {
      this.steps++;
      this.execute(at);
      if (this.options.trace) this.traceLine(at);
    } catch (error) {
      if (error instanceof ProgramInterrupt) {
        this.interruptCode = error.code;
        if (this.options.trace) this.traceLine(at);
        this.outcome = { kind: "abend", code: `S0C${hex(error.code, 1)}`, reason: `${error.message} at ${hex(at, 6)}` };
      } else if (error instanceof Abend) {
        this.outcome = { kind: "abend", code: error.code, reason: error.reason };
      } else throw error;
      if (this.outcome?.kind === "abend") this.dump();
    }
  }

  psw() {
    const word = ((this.ilc & 3) << 30) | (this.cc << 28) | (this.programMask << 24) | (this.address & 0xffffff);
    return `FF05${hex(this.interruptCode, 4)} ${hex(word, 8)}`;
  }

  private traceLine(at: number) {
    const length = byOpcode[this.memory[at]]?.length ?? 2;
    const bytes = Array.from(this.memory.subarray(at, at + length), byte => hex(byte, 2)).join("");
    const text = disassemble(this.memory.subarray(at, at + 6)).text;
    this.options.diagnostic?.(`${hex(at, 6)}  ${bytes.padEnd(12)}  ${text.padEnd(28)} CC=${this.cc}`);
  }

  /** PSW, general and floating-point registers as printable lines. */
  registerDump() {
    const lines = [`PSW ${this.psw()}`];
    for (let row = 0; row < 16; row += 4) {
      lines.push(Array.from({ length: 4 }, (_, i) => `R${String(row + i).padEnd(2)} ${hex(this.gpr[row + i], 8)}`).join("  "));
    }
    lines.push(this.fpr.map((value, i) => `F${i * 2} ${value.toString(16).toUpperCase().padStart(16, "0")}`).join("  "));
    return lines;
  }

  private dump() {
    const say = this.options.diagnostic;
    if (!say || this.outcome?.kind !== "abend") return;
    say(`ABEND ${this.outcome.code}  ${this.outcome.reason}`);
    for (const line of this.registerDump()) say(line);
  }

  // -------------------------------------------------------------------------
  // Storage

  private check(address: number, length: number) {
    if (address < 0 || address + length > MEMORY_SIZE) throw new ProgramInterrupt(5);
  }

  private aligned(address: number, boundary: number) {
    if (address % boundary) throw new ProgramInterrupt(6);
  }

  read8(address: number) {
    this.check(address, 1);
    return this.memory[address];
  }

  read16(address: number) {
    this.check(address, 2);
    return (this.memory[address] << 8) | this.memory[address + 1];
  }

  read32(address: number) {
    this.check(address, 4);
    const m = this.memory;
    return ((m[address] << 24) | (m[address + 1] << 16) | (m[address + 2] << 8) | m[address + 3]) | 0;
  }

  read64(address: number) {
    return (BigInt(this.read32(address) >>> 0) << 32n) | BigInt(this.read32(address + 4) >>> 0);
  }

  write8(address: number, value: number) {
    this.check(address, 1);
    this.memory[address] = value & 255;
  }

  write16(address: number, value: number) {
    this.check(address, 2);
    this.memory[address] = (value >> 8) & 255;
    this.memory[address + 1] = value & 255;
  }

  write32(address: number, value: number) {
    this.check(address, 4);
    this.memory[address] = (value >>> 24) & 255;
    this.memory[address + 1] = (value >>> 16) & 255;
    this.memory[address + 2] = (value >>> 8) & 255;
    this.memory[address + 3] = value & 255;
  }

  write64(address: number, value: bigint) {
    this.write32(address, Number((value >> 32n) & 0xffffffffn) | 0);
    this.write32(address + 4, Number(value & 0xffffffffn) | 0);
  }

  // -------------------------------------------------------------------------
  // Execution

  private execute(at: number, executeMask = 0, fromExecute = false) {
    if (at & 1) throw new ProgramInterrupt(6);
    const opcode = this.read8(at);
    const instruction = byOpcode[opcode];
    if (privileged.has(opcode)) throw new ProgramInterrupt(2);
    if (!instruction) throw new ProgramInterrupt(1);
    const length = instruction.length;
    this.check(at, length);
    const m = this.memory;
    const b1 = m[at + 1] | executeMask;
    if (!fromExecute) {
      this.ilc = length / 2;
      this.address = at + length;
    }
    const r1 = b1 >> 4;
    const r2 = b1 & 15;
    const g = this.gpr;
    const base = (b: number) => (b ? g[b] : 0);
    const storage = (offset: number) => {
      const word = (m[at + offset] << 8) | m[at + offset + 1];
      return (base(word >> 12) + (word & 0xfff)) & 0xffffff;
    };
    let ea = 0;
    if (instruction.format === "RX") ea = (base(r2) + storage(2)) & 0xffffff;
    else if (instruction.format === "RS" || instruction.format === "SI") ea = storage(2);

    const word = (address: number) => { this.aligned(address, 4); return this.read32(address); };
    const half = (address: number) => { this.aligned(address, 2); return (this.read16(address) << 16) >> 16; };
    const even = (r: number) => { if (r & 1) throw new ProgramInterrupt(6); };
    const fpReg = (r: number) => { if (r & 9) throw new ProgramInterrupt(6); return r >> 1; };

    switch (opcode) {
      // ---- Fixed point: load and store
      case 0x18: g[r1] = g[r2]; break; // LR
      case 0x58: g[r1] = word(ea); break; // L
      case 0x48: g[r1] = half(ea); break; // LH
      case 0x41: g[r1] = ea; break; // LA
      case 0x12: g[r1] = g[r2]; this.cc = this.sign(g[r1]); break; // LTR
      case 0x13: this.loadComplement(r1, -g[r2]); break; // LCR
      case 0x10: this.loadComplement(r1, Math.abs(g[r2])); break; // LPR
      case 0x11: g[r1] = -Math.abs(g[r2]) | 0; this.cc = g[r1] ? 1 : 0; break; // LNR
      case 0x98: { // LM
        this.aligned(ea, 4);
        for (let r = r1, a = ea; ; r = (r + 1) & 15, a += 4) {
          g[r] = this.read32(a);
          if (r === r2) break;
        }
        break;
      }
      case 0x50: this.aligned(ea, 4); this.write32(ea, g[r1]); break; // ST
      case 0x40: this.aligned(ea, 2); this.write16(ea, g[r1]); break; // STH
      case 0x90: { // STM
        this.aligned(ea, 4);
        for (let r = r1, a = ea; ; r = (r + 1) & 15, a += 4) {
          this.write32(a, g[r]);
          if (r === r2) break;
        }
        break;
      }
      case 0x43: g[r1] = (g[r1] & ~255) | this.read8(ea); break; // IC
      case 0x42: this.write8(ea, g[r1]); break; // STC

      // ---- Fixed point: arithmetic
      case 0x1a: this.add(r1, g[r2]); break; // AR
      case 0x5a: this.add(r1, word(ea)); break; // A
      case 0x4a: this.add(r1, half(ea)); break; // AH
      case 0x1b: this.add(r1, g[r2], true); break; // SR
      case 0x5b: this.add(r1, word(ea), true); break; // S
      case 0x4b: this.add(r1, half(ea), true); break; // SH
      case 0x1e: this.addLogical(r1, g[r2]); break; // ALR
      case 0x5e: this.addLogical(r1, word(ea)); break; // AL
      case 0x1f: this.addLogical(r1, g[r2], true); break; // SLR
      case 0x5f: this.addLogical(r1, word(ea), true); break; // SL
      case 0x1c: even(r1); this.multiply(r1, g[r2]); break; // MR
      case 0x5c: even(r1); this.multiply(r1, word(ea)); break; // M
      case 0x4c: g[r1] = Number(BigInt.asIntN(32, BigInt(g[r1]) * BigInt(half(ea)))); break; // MH
      case 0x1d: even(r1); this.divide(r1, g[r2]); break; // DR
      case 0x5d: even(r1); this.divide(r1, word(ea)); break; // D
      case 0x19: this.cc = this.compare(g[r1], g[r2]); break; // CR
      case 0x59: this.cc = this.compare(g[r1], word(ea)); break; // C
      case 0x49: this.cc = this.compare(g[r1], half(ea)); break; // CH
      case 0x4f: { // CVB
        this.aligned(ea, 8);
        const value = this.readPacked(ea, 8);
        g[r1] = Number(BigInt.asIntN(32, value));
        if (value >= BigInt(TWO31) || value < -BigInt(TWO31)) throw new ProgramInterrupt(9);
        break;
      }
      case 0x4e: this.aligned(ea, 8); this.writePacked(ea, 8, BigInt(g[r1])); break; // CVD

      // ---- Shifts
      case 0x8b: this.shiftLeftArithmetic(r1, ea & 63, false); break; // SLA
      case 0x8f: even(r1); this.shiftLeftArithmetic(r1, ea & 63, true); break; // SLDA
      case 0x8a: { // SRA
        const n = ea & 63;
        g[r1] = n > 31 ? g[r1] >> 31 : g[r1] >> n;
        this.cc = this.sign(g[r1]);
        break;
      }
      case 0x8e: { // SRDA
        even(r1);
        const value = this.pair(r1) >> BigInt(ea & 63);
        this.setPair(r1, value);
        this.cc = value === 0n ? 0 : value < 0n ? 1 : 2;
        break;
      }
      case 0x89: { const n = ea & 63; g[r1] = n > 31 ? 0 : g[r1] << n; break; } // SLL
      case 0x88: { const n = ea & 63; g[r1] = n > 31 ? 0 : g[r1] >>> n; break; } // SRL
      case 0x8d: even(r1); this.setPair(r1, BigInt.asUintN(64, this.pair(r1) << BigInt(ea & 63))); break; // SLDL
      case 0x8c: even(r1); this.setPair(r1, BigInt.asUintN(64, this.pair(r1)) >> BigInt(ea & 63)); break; // SRDL

      // ---- Logical
      case 0x14: g[r1] &= g[r2]; this.cc = g[r1] ? 1 : 0; break; // NR
      case 0x54: g[r1] &= word(ea); this.cc = g[r1] ? 1 : 0; break; // N
      case 0x16: g[r1] |= g[r2]; this.cc = g[r1] ? 1 : 0; break; // OR
      case 0x56: g[r1] |= word(ea); this.cc = g[r1] ? 1 : 0; break; // O
      case 0x17: g[r1] ^= g[r2]; this.cc = g[r1] ? 1 : 0; break; // XR
      case 0x57: g[r1] ^= word(ea); this.cc = g[r1] ? 1 : 0; break; // X
      case 0x15: this.cc = this.compare(g[r1] >>> 0, g[r2] >>> 0); break; // CLR
      case 0x55: this.cc = this.compare(g[r1] >>> 0, word(ea) >>> 0); break; // CL
      case 0x94: this.immediate(ea, value => value & b1); break; // NI
      case 0x96: this.immediate(ea, value => value | b1); break; // OI
      case 0x97: this.immediate(ea, value => value ^ b1); break; // XI
      case 0x92: this.write8(ea, b1); break; // MVI
      case 0x95: this.cc = this.compare(this.read8(ea), b1); break; // CLI
      case 0x91: { // TM
        const selected = this.read8(ea) & b1;
        this.cc = selected === 0 ? 0 : selected === b1 ? 3 : 1;
        break;
      }
      case 0x93: { // TS
        const value = this.read8(ea);
        this.cc = value >> 7;
        this.write8(ea, 0xff);
        break;
      }

      // ---- Branching
      case 0x07: if (r2 && this.taken(r1)) this.branch(g[r2]); break; // BCR
      case 0x47: if (this.taken(r1)) this.branch(ea); break; // BC
      case 0x05: { // BALR
        const target = g[r2];
        g[r1] = this.linkInformation();
        if (r2) this.branch(target);
        break;
      }
      case 0x45: g[r1] = this.linkInformation(); this.branch(ea); break; // BAL
      case 0x06: { // BCTR
        const target = g[r2];
        g[r1] = (g[r1] - 1) | 0;
        if (r2 && g[r1] !== 0) this.branch(target);
        break;
      }
      case 0x46: g[r1] = (g[r1] - 1) | 0; if (g[r1] !== 0) this.branch(ea); break; // BCT
      case 0x86:
      case 0x87: { // BXH, BXLE
        const increment = g[r2];
        const comparand = g[r2 | 1];
        g[r1] = (g[r1] + increment) | 0;
        if (opcode === 0x86 ? g[r1] > comparand : g[r1] <= comparand) this.branch(ea);
        break;
      }
      case 0x44: { // EX
        if (ea & 1) throw new ProgramInterrupt(6);
        if (this.read8(ea) === 0x44) throw new ProgramInterrupt(3);
        this.executing = true;
        try {
          this.execute(ea, r1 ? g[r1] & 255 : 0, true);
        } finally {
          this.executing = false;
        }
        break;
      }
      case 0x0a: this.supervisor(b1); break; // SVC
      case 0x04: this.cc = (g[r1] >> 28) & 3; this.programMask = (g[r1] >> 24) & 15; break; // SPM

      // ---- Storage to storage, one length
      case 0xd2: { // MVC
        const [a1, a2, length] = this.ss1(at, b1);
        for (let i = 0; i < length; i++) this.memory[a1 + i] = this.memory[a2 + i];
        break;
      }
      case 0xd1: case 0xd3: { // MVN, MVZ
        const [a1, a2, length] = this.ss1(at, b1);
        const keep = opcode === 0xd1 ? 0xf0 : 0x0f;
        for (let i = 0; i < length; i++) {
          this.memory[a1 + i] = (this.memory[a1 + i] & keep) | (this.memory[a2 + i] & ~keep & 255);
        }
        break;
      }
      case 0xd4: case 0xd6: case 0xd7: { // NC, OC, XC
        const [a1, a2, length] = this.ss1(at, b1);
        let any = 0;
        for (let i = 0; i < length; i++) {
          const a = this.memory[a1 + i];
          const b = this.memory[a2 + i];
          const value = opcode === 0xd4 ? a & b : opcode === 0xd6 ? a | b : a ^ b;
          this.memory[a1 + i] = value;
          any |= value;
        }
        this.cc = any ? 1 : 0;
        break;
      }
      case 0xd5: { // CLC
        const [a1, a2, length] = this.ss1(at, b1);
        this.cc = 0;
        for (let i = 0; i < length; i++) {
          const difference = this.memory[a1 + i] - this.memory[a2 + i];
          if (difference) { this.cc = difference < 0 ? 1 : 2; break; }
        }
        break;
      }
      case 0xdc: { // TR
        const [a1, a2, length] = this.ss1(at, b1);
        for (let i = 0; i < length; i++) this.memory[a1 + i] = this.read8(a2 + this.memory[a1 + i]);
        break;
      }
      case 0xdd: { // TRT
        const [a1, a2, length] = this.ss1(at, b1);
        this.cc = 0;
        for (let i = 0; i < length; i++) {
          const function_ = this.read8(a2 + this.memory[a1 + i]);
          if (function_) {
            g[1] = (g[1] & 0xff000000) | (a1 + i);
            g[2] = (g[2] & ~255) | function_;
            this.cc = i === length - 1 ? 2 : 1;
            break;
          }
        }
        break;
      }
      case 0xde: case 0xdf: this.edit(at, b1, opcode === 0xdf); break; // ED, EDMK

      // ---- Decimal
      case 0xfa: case 0xfb: case 0xf8: { // AP, SP, ZAP
        const [a1, l1, a2, l2] = this.ss2(at, b1);
        const second = this.readPacked(a2, l2);
        const first = opcode === 0xf8 ? 0n : this.readPacked(a1, l1);
        const result = opcode === 0xfb ? first - second : first + second;
        const overflow = this.writePacked(a1, l1, result);
        this.cc = overflow ? 3 : result === 0n ? 0 : result < 0n ? 1 : 2;
        if (overflow && this.programMask & 4) throw new ProgramInterrupt(10);
        break;
      }
      case 0xf9: { // CP
        const [a1, l1, a2, l2] = this.ss2(at, b1);
        const first = this.readPacked(a1, l1);
        const second = this.readPacked(a2, l2);
        this.cc = first === second ? 0 : first < second ? 1 : 2;
        break;
      }
      case 0xfc: { // MP
        const [a1, l1, a2, l2] = this.ss2(at, b1);
        if (l2 > 8 || l2 >= l1) throw new ProgramInterrupt(6);
        const second = this.readPacked(a2, l2);
        const first = this.readPacked(a1, l1);
        for (let i = 0; i < l2; i++) if (this.memory[a1 + i]) throw new ProgramInterrupt(7);
        this.writePacked(a1, l1, first * second);
        break;
      }
      case 0xfd: { // DP
        const [a1, l1, a2, l2] = this.ss2(at, b1);
        if (l2 > 8 || l2 >= l1) throw new ProgramInterrupt(6);
        const divisor = this.readPacked(a2, l2);
        const dividend = this.readPacked(a1, l1);
        if (divisor === 0n) throw new ProgramInterrupt(11);
        const quotient = dividend / divisor;
        const remainder = dividend % divisor;
        if ((quotient < 0n ? -quotient : quotient) >= 10n ** BigInt(2 * (l1 - l2) - 1)) throw new ProgramInterrupt(11);
        const negativeDividend = (this.memory[a1 + l1 - 1] & 15) === 0xb || (this.memory[a1 + l1 - 1] & 15) === 0xd;
        const negativeDivisor = (this.memory[a2 + l2 - 1] & 15) === 0xb || (this.memory[a2 + l2 - 1] & 15) === 0xd;
        this.writePacked(a1, l1 - l2, quotient, negativeDividend !== negativeDivisor);
        this.writePacked(a1 + l1 - l2, l2, remainder, negativeDividend);
        break;
      }
      case 0xf2: { // PACK
        const [a1, l1, a2, l2] = this.ss2(at, b1);
        const source = Array.from(this.memory.subarray(a2, a2 + l2));
        const last = source[l2 - 1];
        // The rightmost byte swaps halves: its zone becomes the sign.
        const digits: number[] = [];
        for (let i = l2 - 2; i >= 0; i--) digits.push(source[i] & 15);
        this.memory[a1 + l1 - 1] = ((last & 15) << 4) | (last >> 4);
        for (let i = l1 - 2, n = 0; i >= 0; i--, n += 2) this.memory[a1 + i] = ((digits[n + 1] ?? 0) << 4) | (digits[n] ?? 0);
        break;
      }
      case 0xf3: { // UNPK
        const [a1, l1, a2, l2] = this.ss2(at, b1);
        const source = Array.from(this.memory.subarray(a2, a2 + l2));
        const last = source[l2 - 1];
        const digits: number[] = [];
        for (let i = l2 - 2; i >= 0; i--) digits.push(source[i] & 15, source[i] >> 4);
        this.memory[a1 + l1 - 1] = ((last & 15) << 4) | (last >> 4);
        for (let i = l1 - 2, n = 0; i >= 0; i--, n++) this.memory[a1 + i] = 0xf0 | (digits[n] ?? 0);
        break;
      }
      case 0xf1: { // MVO
        const [a1, l1, a2, l2] = this.ss2(at, b1);
        const sign = this.memory[a1 + l1 - 1] & 15;
        const nibbles: number[] = [];
        for (let i = l2 - 1; i >= 0; i--) nibbles.push(this.memory[a2 + i] & 15, this.memory[a2 + i] >> 4);
        const all = [sign, ...nibbles];
        for (let i = l1 - 1, n = 0; i >= 0; i--, n += 2) this.memory[a1 + i] = ((all[n + 1] ?? 0) << 4) | (all[n] ?? 0);
        break;
      }

      default:
        if (instruction.registers === "F") this.floating(opcode, r1, r2, ea, fpReg);
        else throw new ProgramInterrupt(1);
    }
  }

  private taken(mask: number) {
    return (mask & (8 >> this.cc)) !== 0;
  }

  private branch(target: number) {
    this.address = target & 0xffffff;
  }

  private linkInformation() {
    return ((this.ilc & 3) << 30) | (this.cc << 28) | (this.programMask << 24) | this.address;
  }

  private sign(value: number) {
    return value === 0 ? 0 : value < 0 ? 1 : 2;
  }

  private compare(a: number | bigint, b: number | bigint) {
    return a === b ? 0 : a < b ? 1 : 2;
  }

  private overflow() {
    this.cc = 3;
    if (this.programMask & 8) throw new ProgramInterrupt(8);
  }

  private loadComplement(r1: number, value: number) {
    this.gpr[r1] = value | 0;
    if (value >= TWO31) this.overflow();
    else this.cc = this.sign(this.gpr[r1]);
  }

  private add(r1: number, operand: number, subtract = false) {
    const sum = subtract ? this.gpr[r1] - operand : this.gpr[r1] + operand;
    this.gpr[r1] = sum | 0;
    if (sum >= TWO31 || sum < -TWO31) this.overflow();
    else this.cc = this.sign(sum);
  }

  private addLogical(r1: number, operand: number, subtract = false) {
    const a = this.gpr[r1] >>> 0;
    const sum = subtract ? a + ((~operand) >>> 0) + 1 : a + (operand >>> 0);
    const result = sum >>> 0;
    this.gpr[r1] = result | 0;
    this.cc = (result ? 1 : 0) | (sum > 0xffffffff ? 2 : 0);
  }

  private pair(r1: number) {
    return (BigInt(this.gpr[r1]) << 32n) | BigInt(this.gpr[r1 + 1] >>> 0);
  }

  private setPair(r1: number, value: bigint) {
    this.gpr[r1] = Number(BigInt.asIntN(32, value >> 32n));
    this.gpr[r1 + 1] = Number(BigInt.asIntN(32, value));
  }

  private multiply(r1: number, operand: number) {
    this.setPair(r1, BigInt(this.gpr[r1 + 1]) * BigInt(operand));
  }

  private divide(r1: number, divisor: number) {
    if (divisor === 0) throw new ProgramInterrupt(9);
    const dividend = this.pair(r1);
    const quotient = dividend / BigInt(divisor);
    if (quotient >= BigInt(TWO31) || quotient < -BigInt(TWO31)) throw new ProgramInterrupt(9);
    this.gpr[r1] = Number(dividend % BigInt(divisor));
    this.gpr[r1 + 1] = Number(quotient);
  }

  private shiftLeftArithmetic(r1: number, count: number, double: boolean) {
    const bits = double ? 64n : 32n;
    const value = double ? this.pair(r1) : BigInt(this.gpr[r1]);
    const shifted = value << BigInt(count);
    const limit = 1n << (bits - 1n);
    const overflow = shifted >= limit || shifted < -limit;
    const magnitude = shifted & (limit - 1n);
    const result = value < 0n ? magnitude - limit : magnitude;
    if (double) this.setPair(r1, result);
    else this.gpr[r1] = Number(result);
    if (overflow) this.overflow();
    else this.cc = result === 0n ? 0 : result < 0n ? 1 : 2;
  }

  private immediate(address: number, operation: (value: number) => number) {
    const value = operation(this.read8(address)) & 255;
    this.write8(address, value);
    this.cc = value ? 1 : 0;
  }

  /** Operand addresses and length of an SS instruction with one length field. */
  private ss1(at: number, lengthCode: number): [number, number, number] {
    const m = this.memory;
    const address = (offset: number) => {
      const word = (m[at + offset] << 8) | m[at + offset + 1];
      return ((word >> 12 ? this.gpr[word >> 12] : 0) + (word & 0xfff)) & 0xffffff;
    };
    const length = lengthCode + 1;
    const a1 = address(2);
    const a2 = address(4);
    this.check(a1, length);
    // TR and TRT read the table at a2 byte by byte; the others need a2..a2+length.
    if (m[at] !== 0xdc && m[at] !== 0xdd) this.check(a2, length);
    return [a1, a2, length];
  }

  private ss2(at: number, lengths: number): [number, number, number, number] {
    const m = this.memory;
    const address = (offset: number) => {
      const word = (m[at + offset] << 8) | m[at + offset + 1];
      return ((word >> 12 ? this.gpr[word >> 12] : 0) + (word & 0xfff)) & 0xffffff;
    };
    const l1 = (lengths >> 4) + 1;
    const l2 = (lengths & 15) + 1;
    const a1 = address(2);
    const a2 = address(4);
    this.check(a1, l1);
    this.check(a2, l2);
    return [a1, l1, a2, l2];
  }

  // -------------------------------------------------------------------------
  // Decimal

  readPacked(address: number, length: number): bigint {
    this.check(address, length);
    let value = 0n;
    for (let i = 0; i < length; i++) {
      const byte = this.memory[address + i];
      const high = byte >> 4;
      const low = byte & 15;
      if (high > 9) throw new ProgramInterrupt(7);
      value = value * 10n + BigInt(high);
      if (i < length - 1) {
        if (low > 9) throw new ProgramInterrupt(7);
        value = value * 10n + BigInt(low);
      } else if (low < 10) throw new ProgramInterrupt(7);
      else if (low === 0xb || low === 0xd) value = -value;
    }
    return value;
  }

  /** Store a packed value; returns true when significant digits were lost. */
  writePacked(address: number, length: number, value: bigint, negative = value < 0n): boolean {
    this.check(address, length);
    let magnitude = value < 0n ? -value : value;
    const limit = 10n ** BigInt(2 * length - 1);
    const overflow = magnitude >= limit;
    magnitude %= limit;
    const sign = negative && (magnitude !== 0n || overflow) ? 0xd : 0xc;
    const nibbles = [sign];
    for (let i = 0; i < 2 * length - 1; i++) {
      nibbles.push(Number(magnitude % 10n));
      magnitude /= 10n;
    }
    for (let i = 0; i < length; i++) {
      this.memory[address + length - 1 - i] = (nibbles[2 * i + 1] << 4) | nibbles[2 * i];
    }
    return overflow;
  }

  private edit(at: number, lengthCode: number, mark: boolean) {
    const [a1, a2, length] = this.ss1(at, lengthCode);
    const m = this.memory;
    const fill = m[a1];
    let significance = false;
    let zero = true;
    let source = a2;
    let right = false; // next digit comes from the right half of the source byte
    for (let i = 0; i < length; i++) {
      const pattern = m[a1 + i];
      let result: number;
      if (pattern === 0x20 || pattern === 0x21) {
        const byte = this.read8(source);
        const digit = right ? byte & 15 : byte >> 4;
        if (digit > 9) throw new ProgramInterrupt(7);
        if (digit) zero = false;
        if (significance || digit) {
          if (!significance && mark) this.gpr[1] = (this.gpr[1] & 0xff000000) | (a1 + i);
          result = 0xf0 | digit;
          significance = true;
        } else {
          result = fill;
          if (pattern === 0x21) significance = true;
        }
        if (right) {
          right = false;
          source++;
        } else if ((byte & 15) > 9) {
          // The right half is a sign: plus turns significance off.
          const sign = byte & 15;
          if (sign !== 0xb && sign !== 0xd) significance = false;
          source++;
        } else right = true;
      } else if (pattern === 0x22) {
        result = fill;
        significance = false;
        zero = true;
      } else {
        result = significance ? pattern : fill;
      }
      m[a1 + i] = result;
    }
    this.cc = zero ? 0 : significance ? 1 : 2;
  }

  // -------------------------------------------------------------------------
  // Floating point

  private floating(opcode: number, r1: number, r2: number, ea: number, fpReg: (r: number) => number) {
    const rr = opcode < 0x40;
    const long = (opcode & 0xf0) === 0x20 || (opcode & 0xf0) === 0x60;
    const operation = opcode & 15;
    const f1 = fpReg(r1);
    const HIGH = 0xffffffff00000000n;
    const operand = (): bigint => {
      if (rr) {
        const value = this.fpr[fpReg(r2)];
        return long ? value : value & HIGH;
      }
      if (long) { this.aligned(ea, 8); return this.read64(ea); }
      this.aligned(ea, 4);
      return BigInt(this.read32(ea) >>> 0) << 32n;
    };
    const set = (value: bigint) => {
      this.fpr[f1] = long ? value : (value & HIGH) | (this.fpr[f1] & 0xffffffffn);
    };
    const first = () => (long ? this.fpr[f1] : this.fpr[f1] & HIGH);
    const ccOf = (value: bigint) => {
      const { sign, fraction } = unpack(value);
      return fraction === 0n ? 0 : sign ? 1 : 2;
    };

    if (!rr && operation === 0) { // STD, STE
      if (long) { this.aligned(ea, 8); this.write64(ea, this.fpr[f1]); }
      else { this.aligned(ea, 4); this.write32(ea, Number(this.fpr[f1] >> 32n) | 0); }
      return;
    }
    switch (operation) {
      case 0: { const v = operand(); set(v & ~(1n << 63n)); this.cc = ccOf(v) ? 2 : 0; break; } // LPxR
      case 1: { const v = operand(); set(v | (1n << 63n)); this.cc = ccOf(v) ? 1 : 0; break; } // LNxR
      case 2: { const v = operand(); set(v); this.cc = ccOf(v); break; } // LTxR
      case 3: { const v = operand() ^ (1n << 63n); set(v); this.cc = ccOf(v); break; } // LCxR
      case 4: set(this.halve(operand(), long)); break; // HxR
      case 8: set(operand()); break; // LxR, Lx
      case 9: this.cc = this.fpAdd(first(), operand(), long, true, true, true).cc; break; // Cx
      case 10: case 11: case 14: case 15: { // Ax, Sx (normalized), AW/AU, SW/SU
        const { value, cc } = this.fpAdd(first(), operand(), long, operation < 14, operation === 11 || operation === 15, false);
        set(value);
        this.cc = cc;
        break;
      }
      case 12: { // Mx: short multiply gives a long result
        const value = this.fpMultiply(first(), operand(), long);
        this.fpr[f1] = value;
        break;
      }
      case 13: set(this.fpDivide(first(), operand(), long)); break; // Dx
      default: throw new ProgramInterrupt(1);
    }
    // Exponent overflow, underflow and significance interrupt after the result is stored.
    this.raisePending();
  }

  /** Finish a working result: `fraction` has a guard digit (60 bits). */
  private fpResult(sign: number, exponent: number, fraction: bigint, long: boolean, normalize: boolean) {
    if (fraction === 0n) {
      if (this.programMask & 1) {
        this.fpPending = 14;
      }
      return 0n;
    }
    if (normalize) {
      while ((fraction >> 56n) === 0n) { fraction <<= 4n; exponent--; }
    }
    fraction >>= 4n;
    if (!long) fraction &= 0xffffff00000000n;
    if (!normalize && fraction === 0n) {
      if (this.programMask & 1) this.fpPending = 14;
      return 0n;
    }
    if (exponent > 127) {
      this.fpPending = 12;
      return pack({ sign: sign as 0 | 1, exponent: exponent & 127, fraction });
    }
    if (exponent < 0) {
      if (this.programMask & 2) {
        this.fpPending = 13;
        return pack({ sign: sign as 0 | 1, exponent: exponent & 127, fraction });
      }
      return 0n;
    }
    return pack({ sign: sign as 0 | 1, exponent, fraction });
  }

  private fpPending = 0;

  private raisePending() {
    const code = this.fpPending;
    this.fpPending = 0;
    if (code) throw new ProgramInterrupt(code);
  }

  private fpAdd(a: bigint, b: bigint, long: boolean, normalize: boolean, subtract: boolean, compareOnly: boolean) {
    const x = unpack(a);
    const y = unpack(b);
    let fx = x.fraction << 4n;
    let fy = y.fraction << 4n;
    let exponent = Math.max(x.exponent, y.exponent);
    const shift = (fraction: bigint, digits: number) => {
      if (digits > 15) return 0n;
      let shifted = fraction >> BigInt(4 * digits);
      if (!long) shifted &= ~((1n << 32n) - 1n); // short keeps 6 digits and a guard digit
      return shifted;
    };
    fx = shift(fx, exponent - x.exponent);
    fy = shift(fy, exponent - y.exponent);
    const signY = subtract ? 1 - y.sign : y.sign;
    let sum = (x.sign ? -fx : fx) + (signY ? -fy : fy);
    const sign = sum < 0n ? 1 : 0;
    if (sum < 0n) sum = -sum;
    if (sum > MASK60) { sum >>= 4n; exponent++; }
    if (compareOnly) return { value: 0n, cc: sum === 0n ? 0 : sign ? 1 : 2 };
    const value = this.fpResult(sign, exponent, sum, long, normalize);
    const cc = unpack(value).fraction === 0n ? 0 : sign ? 1 : 2;
    return { value, cc };
  }

  private prenormalize(value: bigint) {
    let { sign, exponent, fraction } = unpack(value);
    if (fraction === 0n) return undefined;
    while ((fraction >> 52n) === 0n) { fraction <<= 4n; exponent--; }
    return { sign, exponent, fraction };
  }

  private fpMultiply(a: bigint, b: bigint, long: boolean) {
    const x = this.prenormalize(a);
    const y = this.prenormalize(b);
    if (!x || !y) return 0n;
    const product = x.fraction * y.fraction; // 112 bits
    const fraction = (product >> 52n) & MASK60; // keep a guard digit
    return this.fpResult(x.sign ^ y.sign, x.exponent + y.exponent - 64, fraction, true, true);
  }

  private fpDivide(a: bigint, b: bigint, long: boolean) {
    const y = this.prenormalize(b);
    if (!y) throw new ProgramInterrupt(15);
    const x = this.prenormalize(a);
    if (!x) return 0n;
    let exponent = x.exponent - y.exponent + 64;
    let quotient = (x.fraction << 60n) / y.fraction; // 60 or 64 bits
    if (quotient > MASK60) { quotient >>= 4n; exponent++; }
    return this.fpResult(x.sign ^ y.sign, exponent, quotient, long, true);
  }

  private halve(value: bigint, long: boolean) {
    const { sign, exponent, fraction } = unpack(value);
    return this.fpResult(sign, exponent, (fraction << 4n) >> 1n, long, true);
  }

  // -------------------------------------------------------------------------
  // Supervisor

  private supervisor(number: number) {
    const g = this.gpr;
    switch (number) {
      case 3: // EXIT
        this.outcome = { kind: "exit", returnCode: g[15] };
        return;
      case 13: { // ABEND
        const code = g[1] & 0xffffff;
        const system = (code >> 12) & 0xfff;
        const user = code & 0xfff;
        throw new Abend(system ? `S${hex(system, 3)}` : `U${String(user).padStart(4, "0")}`, "requested by the program");
      }
      case 19: // OPEN
      case 20: { // CLOSE
        for (let entry = g[1] & 0xffffff; ; entry += 4) {
          const value = this.read32(entry);
          const dcb = value & 0xffffff;
          this.aligned(dcb, 4);
          this.check(dcb, 96);
          if (number === 19) {
            const output = ((value >> 24) & 15) === 0x0f;
            const lrecl = this.read16(dcb + 82);
            if (lrecl < 1 || lrecl > 32760) throw new Abend("S013", `invalid LRECL ${lrecl} in DCB at ${hex(dcb, 6)}`);
            this.dataSets.set(dcb, { output, lrecl, asa: (this.read8(dcb + 36) & 0x04) !== 0 });
            this.write32(dcb + 48, (0x10 << 24) | (output ? PUT_STUB : GET_STUB));
          } else {
            this.dataSets.delete(dcb);
            this.write32(dcb + 48, 0);
          }
          if (value < 0) break;
        }
        g[15] = 0;
        return;
      }
      case 35: { // WTO
        const address = g[1] & 0xffffff;
        const length = this.read16(address) - 4;
        this.check(address + 4, Math.max(length, 0));
        this.options.writeLine?.(decode(this.memory.subarray(address + 4, address + 4 + length)));
        return;
      }
      case 250: { // GET (move mode), entered through the DCB's GET routine
        const dcb = g[1] & 0xffffff;
        const dataSet = this.dataSets.get(dcb);
        if (!dataSet || dataSet.output) throw new Abend("S001", `GET for a DCB not open for input at ${hex(dcb, 6)}`);
        const area = g[0] & 0xffffff;
        this.check(area, dataSet.lrecl);
        const text = this.options.readLine?.();
        if (text === undefined) {
          const eodad = this.read32(dcb + 32) & 0xffffff;
          if (!eodad) throw new Abend("S337", "end of data with no EODAD routine");
          this.branch(eodad);
          return;
        }
        const record = encodeLenient(text).slice(0, dataSet.lrecl);
        while (record.length < dataSet.lrecl) record.push(0x40);
        this.memory.set(record, area);
        g[1] = area;
        return;
      }
      case 251: { // PUT (move mode)
        const dcb = g[1] & 0xffffff;
        const dataSet = this.dataSets.get(dcb);
        if (!dataSet || !dataSet.output) throw new Abend("S001", `PUT for a DCB not open for output at ${hex(dcb, 6)}`);
        const area = g[0] & 0xffffff;
        this.check(area, dataSet.lrecl);
        this.options.writeRecord?.(this.memory.slice(area, area + dataSet.lrecl));
        let record = Array.from(this.memory.subarray(area, area + dataSet.lrecl));
        if (dataSet.asa) {
          const control = record[0];
          record = record.slice(1);
          if (control === 0xf0) this.options.writeLine?.(""); // 0: double space
          else if (control === 0x60) { this.options.writeLine?.(""); this.options.writeLine?.(""); } // -: triple
        }
        this.options.writeLine?.(decode(record.map(byte => (byte === 0 ? 0x40 : byte))).trimEnd());
        return;
      }
      default:
        throw new Abend(`S0${hex(number & 0xff, 2)}`.slice(0, 4), `unsupported supervisor call SVC ${number}`);
    }
  }
}

export function machineSummary(machine: Machine) {
  return {
    psw: machine.psw(),
    gpr: Array.from(machine.gpr),
    fpr: [...machine.fpr],
  };
}
