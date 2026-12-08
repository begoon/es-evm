import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { assemble, AssemblyDiagnostic } from "./esassembler";
import { decode, encode, toUnicode } from "./esdkoi";
import { fromDecimal } from "./esfloat";
import { disassemble, hex } from "./esisa";
import { LOAD_ADDRESS, Machine } from "./esmachine";
import { readDeck, writeDeck } from "./esobj";
import { compareDecks } from "./tests/compare-deck";
import { compareSemantics, runSemantics } from "./tests/semantics-compare";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

function run(source: string, input: string[] = []) {
  const output: string[] = [];
  const assembly = assemble(source);
  let cursor = 0;
  const machine = new Machine({ readLine: () => input[cursor++], writeLine: line => output.push(line), maxSteps: 1_000_000 });
  machine.load(assembly.deck);
  const outcome = machine.run();
  const word = (name: string) => {
    const symbol = assembly.symbols.find(entry => entry.name === name)!;
    const at = LOAD_ADDRESS + symbol.value - assembly.module.origin;
    return new DataView(machine.memory.buffer).getInt32(at);
  };
  return { output, outcome, machine, word, assembly };
}

function program(body: string) {
  return ["TEST     START 0", "         BALR  12,0", "         USING *,12", body, "         END   TEST"].join("\n");
}

describe("encoding", () => {
  test("every instruction form matches z390 byte for byte", () => {
    const ours = assemble(read("tests/corpus.asm")).deck;
    const reference = new Uint8Array(readFileSync(new URL("tests/corpus.z390.obj", import.meta.url)));
    expect(compareDecks(ours, reference)).toEqual([]);
  });

  test("long floating-point constants are converted exactly", () => {
    expect(hex(Number(fromDecimal("0.1", true) >> 32n), 8)).toBe("40199999");
    expect(fromDecimal("-99.9", true).toString(16).toUpperCase()).toBe("C263E66666666666");
    expect(fromDecimal("0.1", false).toString(16).toUpperCase()).toBe("4019999A00000000");
    expect(fromDecimal("1E6", true).toString(16).toUpperCase()).toBe("45F4240000000000");
  });

  test("disassembler round-trips the basic forms", () => {
    expect(disassemble([0x90, 0xec, 0xd0, 0x0c]).text).toBe("STM   14,12,12(13)");
    expect(disassemble([0x07, 0xfe]).text).toBe("BR    14");
    expect(disassemble([0x47, 0x80, 0xc0, 0x10]).text).toBe("BE    16(,12)");
    expect(disassemble([0xd2, 0x07, 0xc0, 0x10, 0xc0, 0x20]).text).toBe("MVC   16(8,12),32(12)");
    expect(disassemble([0xfa, 0x31, 0xc0, 0x10, 0xc0, 0x20]).text).toBe("AP    16(4,12),32(2,12)");
  });
});

// Cases where z390 differs from System/360 and ЕС ЭВМ hardware. z390 rounds
// hexadecimal floating point through decimal arithmetic and runs in 31-bit
// mode; the hardware truncates with a guard digit. Values here were checked
// against exact arithmetic with truncation (Principles of Operation).
const knownDifferences: Record<string, string> = {
  // XI with a zero result sets CC 0.
  "MVI WORK,X'A5'; XI WORK,X'A5'; IC 1,WORK": "00000000 00000000 00000000 00000000",
  // BALR stores ILC, CC and program mask in 24-bit (BC-mode) linkage.
  "L 1,=X'2F000000'; SPM 1; LA 1,0; BALR 2,0; N 2,=X'3F000000'; SPM 1": "00000000 2F000000 00000000 00000000",
  "LD 0,=D'1.5'; DD 0,=D'2.25'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "40AAAAAA AAAAAAAA 00000000 00000000",
  "LD 0,=D'0'; LE 0,=E'1.5'; DE 0,=E'2.25'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "40AAAAAA 00000000 00000000 00000000",
  "LD 0,=D'0.1'; MD 0,=D'0.2'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "3F51EB85 1EB851EC 00000000 00000000",
  "LD 0,=D'0'; LE 0,=E'0.1'; ME 0,=E'0.2'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "3F51EB86 147AE000 00000000 00000000",
  "LD 0,=D'0'; LE 0,=E'0.1'; DE 0,=E'0.2'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "40800002 00000000 00000000 00000000",
  "LD 0,=D'1E20'; AW 0,=D'1'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "5156BC75 E2D63100 00000000 00000002",
  "LD 0,=D'1E20'; SW 0,=D'1'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "5156BC75 E2D63100 00000000 00000002",
  "LD 0,=D'0'; LE 0,=E'1E20'; ME 0,=E'1'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "5156BC76 00000000 00000000 00000000",
  "LD 0,=D'0'; LE 0,=E'1E20'; AU 0,=E'1'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "5156BC76 00000000 00000000 00000002",
  "LD 0,=D'0'; LE 0,=E'1E20'; SU 0,=E'1'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "5156BC76 00000000 00000000 00000002",
  "LD 0,=D'-3.75'; MD 0,=D'0.0001'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "BE189374 BC6A7EF9 00000000 00000000",
  "LD 0,=D'0'; LE 0,=E'-3.75'; SE 0,=E'0.0001'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "C13C0068 00000000 00000000 00000001",
  "LD 0,=D'0'; LE 0,=E'-3.75'; ME 0,=E'0.0001'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "BE189374 D0000000 00000000 00000000",
  "LD 0,=D'0'; LE 0,=E'-3.75'; DE 0,=E'0.0001'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "C4927BFF 00000000 00000000 00000000",
  "LD 0,=D'0'; LE 0,=E'-3.75'; AU 0,=E'0.0001'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "C13BFF97 00000000 00000000 00000001",
  "LD 0,=D'100'; MD 0,=D'-99.9'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "C42705FF FFFFFFFF 00000000 00000000",
  "LD 0,=D'100'; DD 0,=D'-99.9'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "C1100419 A0290041 00000000 00000000",
  "LD 0,=D'0'; LE 0,=E'100'; ME 0,=E'-99.9'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "C42705FF D8000000 00000000 00000000",
  "LD 0,=D'0'; LE 0,=E'100'; DE 0,=E'-99.9'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "C1100419 00000000 00000000 00000000",
  // Exponent underflow with the mask off gives a true zero and CC 0.
  "LD 0,=X'0100000000000001'; AD 0,=X'0000000000000000'; STD 0,FLT; L 1,FLT; L 2,FLT+4": "00000000 00000000 00000000 00000000",
};

describe("instruction semantics", () => {
  test("match z390 except where z390 departs from the hardware", () => {
    const reference = new Uint8Array(readFileSync(new URL("tests/semantics.z390.bin", import.meta.url)));
    const unexplained: string[] = [];
    for (const difference of compareSemantics(runSemantics(), reference)) {
      const [, text, ours] = /^case \d+: (.*)\n {2}ours {6}(.*)\n/.exec(difference)!;
      if (knownDifferences[text] !== ours) unexplained.push(difference);
    }
    expect(unexplained).toEqual([]);
  });

  const abend = (body: string) => run(program(body)).outcome;
  test.each([
    ["S0C1", "         DC    H'0'"],
    ["S0C6", "         L     1,ODD\n         BR    14\nODD      EQU   *+1"],
    ["S0C7", "         AP    P,P\n         BR    14\nP        DC    X'1234'"],
    ["S0C9", "         SR    2,2\n         LA    3,1\n         DR    2,2"],
    ["S0C8", "         L     1,=X'08000000'\n         SPM   1\n         L     1,=F'2147483647'\n         A     1,=F'1'"],
    ["S0CB", "         DP    P,=P'0'\n         BR    14\nP        DC    PL4'10'"],
    ["S0C5", "         L     1,=F'16777212'\n         L     2,0(,1)"],
    ["S0CF", "         SDR   0,0\n         DDR   0,0"],
    ["U0100", "         ABEND 100"],
  ])("%s", (code, body) => {
    expect(abend(body)).toMatchObject({ kind: "abend", code });
  });

  test("fixed-point overflow sets CC 3 when the mask is off", () => {
    const { machine } = run(program("         L     1,=F'2147483647'\n         A     1,=F'1'\n         SVC   3"));
    expect(machine.cc).toBe(3);
  });
});

describe("examples", () => {
  const lines = (text: string) => text.split("\n").filter((line, index, all) => line || index < all.length - 1);
  test("addtwo stores 40", () => expect(run(read("examples/addtwo.asm")).word("RESULT")).toBe(40));
  test("sumarray stores 43", () => expect(run(read("examples/sumarray.asm")).word("RESULT")).toBe(43));
  test("expression (book example 4.35) stores 39", () => {
    const { word, machine } = run(read("examples/expression.asm"));
    expect(word("Y")).toBe(39);
    expect(machine.gpr[2]).toBe(5);
  });
  test("hello", () => expect(run(read("examples/hello.asm")).output).toEqual(["Hello, EC!"]));
  test("factorial", () => {
    const { output } = run(read("examples/factorial.asm"));
    expect(output).toHaveLength(12);
    expect(output[0]).toBe("   1! =               1");
    expect(output[11]).toBe("  12! =       479001600");
  });
  test("invoice", () => {
    const { output } = run(read("examples/invoice.asm"), lines(read("examples/invoice.txt")));
    expect(output.at(-1)).toBe("ИТОГО                                        15 255,00");
    expect(output[1]).toBe("Тетрадь 48 листов      120        45,50       5 460,00");
  });
  test("sqrt", () => {
    expect(run(read("examples/sqrt.asm")).output).toEqual([
      "SQRT(     2) =   1.414213",
      "SQRT(     3) =   1.732050",
      "SQRT(    10) =   3.162277",
      "SQRT(   144) =  12.000000",
      "SQRT(  1000) =  31.622776",
      "SQRT( 12345) = 111.108055",
    ]);
  });
  test("upper", () => {
    expect(run(read("examples/upper.asm"), lines(read("examples/upper.txt"))).output).toEqual([
      "ПРОГРАММИРОВАНИЕ НА ЯЗЫКЕ АССЕМБЛЕРА ЕС ЭВМ",
      "  СЛОВ:   6",
      "   HELLO,   WORLD",
      "  СЛОВ:   2",
      "МОСКВА 1981",
      "  СЛОВ:   2",
    ]);
  });
  test("sort", () => {
    expect(run(read("examples/sort.asm")).output).toEqual([
      "    31      4-    15      9      0     27-  1981      2    100      1-",
      "    27-     4-     1-     0      2      9     15     31    100   1981",
    ]);
  });
  test("gcd", () => {
    expect(run(read("examples/gcd.asm")).output).toEqual([
      "НОД(    48,   180) =    12",
      "НОД(  1071,   462) =    21",
      "НОД(    17,     5) =     1",
      "НОД(  1981,     0) =  1981",
    ]);
  });
  test("every example returns code 0", () => {
    for (const name of ["addtwo", "sumarray", "expression", "hello", "factorial", "sqrt", "sort", "gcd"]) {
      expect(run(read(`examples/${name}.asm`)).outcome).toEqual({ kind: "exit", returnCode: 0 });
    }
  });
});

describe("assembler", () => {
  const diagnostic = (source: string) => {
    try {
      assemble(source);
    } catch (error) {
      if (error instanceof AssemblyDiagnostic) return { line: error.line, column: error.column, detail: error.detail };
      throw error;
    }
    throw new Error("assembled without error");
  };

  test("reports an unknown operation", () => {
    expect(diagnostic(program("         LOAD  1,2"))).toMatchObject({ line: 4, detail: "unknown operation LOAD" });
  });
  test("reports an undefined symbol with its column", () => {
    expect(diagnostic(program("         L     1,NOWHERE"))).toEqual({ line: 4, column: 18, detail: "undefined symbol NOWHERE" });
  });
  test("points errors in a macro expansion at the macro call", () => {
    expect(diagnostic(program("         GET   NOWHERE,AREA\nAREA     DS    CL80"))).toEqual({ line: 4, column: 16, detail: "undefined symbol NOWHERE" });
  });
  test("requires a USING for relocatable addresses", () => {
    const source = ["TEST     START 0", "         L     1,WORD", "WORD     DC    F'1'", "         END"].join("\n");
    expect(diagnostic(source).detail).toBe("address is not covered by an active USING");
  });
  test("rejects duplicate symbols", () => {
    expect(diagnostic(program("A        DS    F\nA        DS    F")).detail).toContain("duplicate symbol A");
  });
  test("rejects symbols longer than eight characters", () => {
    expect(diagnostic(program("TOOLONGNAME DS F")).detail).toContain("longer than 8 characters");
  });
  test("requires END", () => {
    expect(diagnostic("TEST     START 0\n         BR    14").detail).toBe("missing END statement");
  });

  test("continuation in column 72 joins operands and drops remarks", () => {
    const source = [
      "TEST     START 0",
      "X        DC    F'1',".padEnd(71) + "X",
      "               F'2'                remark",
      "         END",
    ].join("\n");
    expect(assemble(source).module.text[0].bytes).toEqual([0, 0, 0, 1, 0, 0, 0, 2]);
  });

  test("literals are pooled by alignment at END", () => {
    const { module, listing } = assemble(program("         MVC   0(1,1),=C'A'\n         L     1,=F'1'\n         LD    0,=D'1'"));
    expect(listing).toContain("=D'1'");
    const bytes = module.text.flatMap(part => part.bytes);
    expect(hex(bytes[bytes.length - 13], 2)).toBe("41"); // D'1' first, on a doubleword
    expect(bytes.slice(-5, -1)).toEqual([0, 0, 0, 1]);
    expect(bytes.at(-1)).toBe(0xc1); // C'A' last
  });

  test("the listing shows macro expansions with +", () => {
    const { listing } = assemble(read("examples/hello.asm"));
    expect(listing).toMatch(/^000000 90EC D00C\s+3 \+\s+STM   14,12,12\(13\)$/m);
    expect(listing).toContain("SYMBOL    LENGTH  VALUE   SECTION");
  });

  test("relocatable address constants are relocated at load time", () => {
    const { machine, word, assembly } = run(program("         SR    15,15\n         SVC   3\nADDR     DC    A(ADDR)"));
    const address = assembly.symbols.find(symbol => symbol.name === "ADDR")!.value;
    expect(word("ADDR")).toBe(LOAD_ADDRESS + address);
    expect(machine.outcome).toEqual({ kind: "exit", returnCode: 0 });
  });
});

describe("ДКОИ and object decks", () => {
  test("every table character round-trips", () => {
    const characters = toUnicode.filter(Boolean).join("");
    expect(decode(encode(characters))).toBe(characters);
    expect(encode("АБВ abc 019")).toEqual([0xb9, 0xba, 0xed, 0x40, 0x81, 0x82, 0x83, 0x40, 0xf0, 0xf1, 0xf9]);
    expect(encode("Ёё")).toEqual(encode("Ее"));
  });

  test("decks are 80-byte cards that read back", () => {
    const module = { name: "DECK", origin: 0, length: 70, text: [{ address: 4, bytes: Array.from({ length: 66 }, (_, i) => i) }], relocations: [{ address: 8, length: 4 }], entry: 4 };
    const deck = writeDeck(module);
    expect(deck.length % 80).toBe(0);
    expect(readDeck(deck)).toEqual({ ...module, text: [{ address: 4, bytes: module.text[0].bytes.slice(0, 56) }, { address: 60, bytes: module.text[0].bytes.slice(56) }] });
  });
});
