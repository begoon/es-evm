// The ЕС ЭВМ problem-state instruction set (Vostrikova, Appendix 1), which
// matches IBM System/360. Privileged and I/O instructions are left out.

export type Format = "RR" | "RX" | "RS" | "SI" | "SS";

/**
 * Operand shapes:
 * RR   R1,R2      RRm  M1,R2   RR1  R1   RRi  I (SVC)
 * RX   R1,D2(X2,B2)            RXm  M1,D2(X2,B2)
 * RS   R1,R3,D2(B2)            RSs  R1,D2(B2) (shifts)
 * SI   D1(B1),I2               SI0  D1(B1) (TS)
 * SS1  D1(L,B1),D2(B2)         SS2  D1(L1,B1),D2(L2,B2)
 */
export type Shape = "RR" | "RRm" | "RR1" | "RRi" | "RX" | "RXm" | "RS" | "RSs" | "SI" | "SI0" | "SS1" | "SS2";

export interface Instruction {
  mnemonic: string;
  opcode: number;
  shape: Shape;
  format: Format;
  length: 2 | 4 | 6;
  name: string;
  /** Russian name from Appendix 1. */
  russian: string;
  /** Possible condition codes, as in Appendix 1. "" when CC is unchanged. */
  cc: string;
  /** "F" when register operands name floating-point registers. */
  registers?: "F";
}

export interface Extended {
  mnemonic: string;
  base: string;
  mask: number;
  shape: Shape;
}

const formatOf: Record<Shape, Format> = {
  RR: "RR", RRm: "RR", RR1: "RR", RRi: "RR", RX: "RX", RXm: "RX", RS: "RS", RSs: "RS",
  SI: "SI", SI0: "SI", SS1: "SS", SS2: "SS",
};
const lengthOf: Record<Format, 2 | 4 | 6> = { RR: 2, RX: 4, RS: 4, SI: 4, SS: 6 };

export const instructions: Instruction[] = [];
export const byMnemonic = new Map<string, Instruction>();
export const byOpcode: (Instruction | undefined)[] = new Array(256);

function define(mnemonic: string, opcode: number, shape: Shape, name: string, russian: string, cc: string, registers?: "F") {
  const format = formatOf[shape];
  const instruction: Instruction = { mnemonic, opcode, shape, format, length: lengthOf[format], name, russian, cc, registers };
  instructions.push(instruction);
  byMnemonic.set(mnemonic, instruction);
  byOpcode[opcode] = instruction;
}

// Fixed point (chapter 4).
define("LR", 0x18, "RR", "Load", "загрузка", "");
define("L", 0x58, "RX", "Load", "загрузка", "");
define("LH", 0x48, "RX", "Load Halfword", "загрузка полуслова", "");
define("LA", 0x41, "RX", "Load Address", "загрузка адреса", "");
define("LTR", 0x12, "RR", "Load and Test", "загрузка и проверка", "0,1,2");
define("LCR", 0x13, "RR", "Load Complement", "загрузка дополнения", "0,1,2,3");
define("LPR", 0x10, "RR", "Load Positive", "загрузка положительная", "0,2,3");
define("LNR", 0x11, "RR", "Load Negative", "загрузка отрицательная", "0,1");
define("LM", 0x98, "RS", "Load Multiple", "загрузка групповая", "");
define("ST", 0x50, "RX", "Store", "запись в память", "");
define("STH", 0x40, "RX", "Store Halfword", "запись в память полуслова", "");
define("STM", 0x90, "RS", "Store Multiple", "запись в память групповая", "");
define("AR", 0x1a, "RR", "Add", "сложение", "0,1,2,3");
define("A", 0x5a, "RX", "Add", "сложение", "0,1,2,3");
define("AH", 0x4a, "RX", "Add Halfword", "сложение полуслова", "0,1,2,3");
define("ALR", 0x1e, "RR", "Add Logical", "сложение кодов", "0,1,2,3");
define("AL", 0x5e, "RX", "Add Logical", "сложение кодов", "0,1,2,3");
define("SR", 0x1b, "RR", "Subtract", "вычитание", "0,1,2,3");
define("S", 0x5b, "RX", "Subtract", "вычитание", "0,1,2,3");
define("SH", 0x4b, "RX", "Subtract Halfword", "вычитание полуслова", "0,1,2,3");
define("SLR", 0x1f, "RR", "Subtract Logical", "вычитание кодов", "1,2,3");
define("SL", 0x5f, "RX", "Subtract Logical", "вычитание кодов", "1,2,3");
define("MR", 0x1c, "RR", "Multiply", "умножение", "");
define("M", 0x5c, "RX", "Multiply", "умножение", "");
define("MH", 0x4c, "RX", "Multiply Halfword", "умножение полуслова", "");
define("DR", 0x1d, "RR", "Divide", "деление", "");
define("D", 0x5d, "RX", "Divide", "деление", "");
define("CR", 0x19, "RR", "Compare", "сравнение", "0,1,2");
define("C", 0x59, "RX", "Compare", "сравнение алгебраическое", "0,1,2");
define("CH", 0x49, "RX", "Compare Halfword", "сравнение полуслова", "0,1,2");
define("CVB", 0x4f, "RX", "Convert to Binary", "преобразование в двоичную", "");
define("CVD", 0x4e, "RX", "Convert to Decimal", "преобразование в десятичную", "");
define("SLA", 0x8b, "RSs", "Shift Left Single", "сдвиг влево арифметический", "0,1,2,3");
define("SRA", 0x8a, "RSs", "Shift Right Single", "сдвиг вправо арифметический", "0,1,2");
define("SLDA", 0x8f, "RSs", "Shift Left Double", "сдвиг влево двойной арифметический", "0,1,2,3");
define("SRDA", 0x8e, "RSs", "Shift Right Double", "сдвиг вправо двойной арифметический", "0,1,2");

// Decimal (chapter 5).
define("AP", 0xfa, "SS2", "Add Decimal", "сложение десятичное", "0,1,2,3");
define("SP", 0xfb, "SS2", "Subtract Decimal", "вычитание десятичное", "0,1,2,3");
define("ZAP", 0xf8, "SS2", "Zero and Add", "сложение с очисткой", "0,1,2,3");
define("CP", 0xf9, "SS2", "Compare Decimal", "сравнение десятичное", "0,1,2");
define("MP", 0xfc, "SS2", "Multiply Decimal", "умножение десятичное", "");
define("DP", 0xfd, "SS2", "Divide Decimal", "деление десятичное", "");
define("PACK", 0xf2, "SS2", "Pack", "упаковать", "");
define("UNPK", 0xf3, "SS2", "Unpack", "распаковать", "");
define("MVO", 0xf1, "SS2", "Move with Offset", "пересылка со сдвигом", "");
define("ED", 0xde, "SS1", "Edit", "отредактировать", "0,1,2");
define("EDMK", 0xdf, "SS1", "Edit and Mark", "отредактировать и отметить", "0,1,2");

// Floating point (chapter 6).
for (const [suffix, base, long, russian] of [["D", 0x60, "Long", "длинное"], ["E", 0x70, "Short", "короткое"]] as const) {
  const rr = base - 0x40;
  define(`LP${suffix}R`, rr, "RR", `Load Positive, ${long}`, `загрузка положительная, ${russian}`, "0,2", "F");
  define(`LN${suffix}R`, rr + 1, "RR", `Load Negative, ${long}`, `загрузка отрицательная, ${russian}`, "0,1", "F");
  define(`LT${suffix}R`, rr + 2, "RR", `Load and Test, ${long}`, `загрузка и проверка, ${russian}`, "0,1,2", "F");
  define(`LC${suffix}R`, rr + 3, "RR", `Load Complement, ${long}`, `загрузка дополнения, ${russian}`, "0,1,2", "F");
  define(`H${suffix}R`, rr + 4, "RR", `Halve, ${long}`, `пополам, ${russian}`, "", "F");
  define(`L${suffix}R`, rr + 8, "RR", `Load, ${long}`, `загрузка, ${russian}`, "", "F");
  define(`C${suffix}R`, rr + 9, "RR", `Compare, ${long}`, `сравнение, ${russian}`, "0,1,2", "F");
  define(`A${suffix}R`, rr + 10, "RR", `Add Normalized, ${long}`, `сложение с нормализацией, ${russian}`, "0,1,2,3", "F");
  define(`S${suffix}R`, rr + 11, "RR", `Subtract Normalized, ${long}`, `вычитание с нормализацией, ${russian}`, "0,1,2,3", "F");
  define(`M${suffix}R`, rr + 12, "RR", `Multiply, ${long}`, `умножение, ${russian}`, "", "F");
  define(`D${suffix}R`, rr + 13, "RR", `Divide, ${long}`, `деление, ${russian}`, "", "F");
  const u = suffix === "D" ? "W" : "U";
  define(`A${u}R`, rr + 14, "RR", `Add Unnormalized, ${long}`, `сложение без нормализации, ${russian}`, "0,1,2,3", "F");
  define(`S${u}R`, rr + 15, "RR", `Subtract Unnormalized, ${long}`, `вычитание без нормализации, ${russian}`, "0,1,2,3", "F");
  define(`ST${suffix}`, base, "RX", `Store, ${long}`, `запись в память, ${russian}`, "", "F");
  define(`L${suffix}`, base + 8, "RX", `Load, ${long}`, `загрузка, ${russian}`, "", "F");
  define(`C${suffix}`, base + 9, "RX", `Compare, ${long}`, `сравнение, ${russian}`, "0,1,2", "F");
  define(`A${suffix}`, base + 10, "RX", `Add Normalized, ${long}`, `сложение с нормализацией, ${russian}`, "0,1,2,3", "F");
  define(`S${suffix}`, base + 11, "RX", `Subtract Normalized, ${long}`, `вычитание с нормализацией, ${russian}`, "0,1,2,3", "F");
  define(`M${suffix}`, base + 12, "RX", `Multiply, ${long}`, `умножение, ${russian}`, "", "F");
  define(`D${suffix}`, base + 13, "RX", `Divide, ${long}`, `деление, ${russian}`, "", "F");
  define(`A${u}`, base + 14, "RX", `Add Unnormalized, ${long}`, `сложение без нормализации, ${russian}`, "0,1,2,3", "F");
  define(`S${u}`, base + 15, "RX", `Subtract Unnormalized, ${long}`, `вычитание без нормализации, ${russian}`, "0,1,2,3", "F");
}

// Logical (chapter 7).
define("NR", 0x14, "RR", "And", "И логическое", "0,1");
define("N", 0x54, "RX", "And", "И логическое", "0,1");
define("NI", 0x94, "SI", "And Immediate", "И логическое, непосредственное", "0,1");
define("NC", 0xd4, "SS1", "And Characters", "И логическое", "0,1");
define("OR", 0x16, "RR", "Or", "логическое ИЛИ", "0,1");
define("O", 0x56, "RX", "Or", "логическое ИЛИ", "0,1");
define("OI", 0x96, "SI", "Or Immediate", "логическое ИЛИ, непосредственное", "0,1");
define("OC", 0xd6, "SS1", "Or Characters", "логическое ИЛИ", "0,1");
define("XR", 0x17, "RR", "Exclusive Or", "исключающее ИЛИ", "0,1");
define("X", 0x57, "RX", "Exclusive Or", "исключающее ИЛИ", "0,1");
define("XI", 0x97, "SI", "Exclusive Or Immediate", "исключающее ИЛИ непосредственное", "0,1");
define("XC", 0xd7, "SS1", "Exclusive Or Characters", "исключающее ИЛИ", "0,1");
define("CLR", 0x15, "RR", "Compare Logical", "сравнение кодов", "0,1,2");
define("CL", 0x55, "RX", "Compare Logical", "сравнение кодов", "0,1,2");
define("CLI", 0x95, "SI", "Compare Logical Immediate", "сравнение непосредственное", "0,1,2");
define("CLC", 0xd5, "SS1", "Compare Logical Characters", "сравнение кодов", "0,1,2");
define("MVC", 0xd2, "SS1", "Move Characters", "пересылка символов", "");
define("MVI", 0x92, "SI", "Move Immediate", "пересылка непосредственная", "");
define("MVN", 0xd1, "SS1", "Move Numerics", "пересылка цифр", "");
define("MVZ", 0xd3, "SS1", "Move Zones", "пересылка зон", "");
define("IC", 0x43, "RX", "Insert Character", "прочитать символ", "");
define("STC", 0x42, "RX", "Store Character", "запись в память символа", "");
define("TM", 0x91, "SI", "Test under Mask", "проверить по маске", "0,1,3");
define("TS", 0x93, "SI0", "Test and Set", "проверить и установить", "0,1");
define("TR", 0xdc, "SS1", "Translate", "перекодировать", "");
define("TRT", 0xdd, "SS1", "Translate and Test", "перекодировать и проверить", "0,1,2");
define("SLL", 0x89, "RSs", "Shift Left Single Logical", "сдвиг влево кода", "");
define("SRL", 0x88, "RSs", "Shift Right Single Logical", "сдвиг вправо кода", "");
define("SLDL", 0x8d, "RSs", "Shift Left Double Logical", "сдвиг влево двойной кода", "");
define("SRDL", 0x8c, "RSs", "Shift Right Double Logical", "сдвиг вправо двойной кода", "");

// Branching and control (chapter 8).
define("BCR", 0x07, "RRm", "Branch on Condition", "условный переход", "");
define("BC", 0x47, "RXm", "Branch on Condition", "условный переход", "");
define("BALR", 0x05, "RR", "Branch and Link", "переход с возвратом", "");
define("BAL", 0x45, "RX", "Branch and Link", "переход с возвратом", "");
define("BCTR", 0x06, "RR", "Branch on Count", "переход по счетчику", "");
define("BCT", 0x46, "RX", "Branch on Count", "переход по счетчику", "");
define("BXH", 0x86, "RS", "Branch on Index High", "переход по индексу «больше»", "");
define("BXLE", 0x87, "RS", "Branch on Index Low or Equal", "переход по индексу «меньше или равно»", "");
define("EX", 0x44, "RX", "Execute", "выполнить", "");
define("SVC", 0x0a, "RRi", "Supervisor Call", "обращение к супервизору", "");
define("SPM", 0x04, "RR1", "Set Program Mask", "установить маску программы", "0,1,2,3");

export const extended: Extended[] = [];
export const extendedByMnemonic = new Map<string, Extended>();
for (const [mask, ...names] of [
  [15, "B"], [0, "NOP"],
  [2, "BH", "BP"], [4, "BL", "BM"], [8, "BE", "BZ"], [1, "BO"],
  [13, "BNH", "BNP"], [11, "BNL", "BNM"], [7, "BNE", "BNZ"], [14, "BNO"],
] as const) {
  for (const name of names) {
    for (const [mnemonic, base, shape] of [[name, "BC", "RX"], [name === "NOP" ? "NOPR" : name + "R", "BCR", "RR1"]] as const) {
      const entry: Extended = { mnemonic, base, mask, shape };
      extended.push(entry);
      extendedByMnemonic.set(mnemonic, entry);
    }
  }
}

export function hex(value: number, digits: number) {
  return (value >>> 0).toString(16).toUpperCase().padStart(digits, "0").slice(-digits);
}

const branchNames = new Map<number, string>([
  [15, "B"], [0, "NOP"], [2, "BH"], [4, "BL"], [8, "BE"], [1, "BO"], [13, "BNH"], [11, "BNL"], [7, "BNE"], [14, "BNO"],
]);

/** Disassemble the instruction whose bytes start at `bytes[0]`. */
export function disassemble(bytes: ArrayLike<number>): { text: string; length: number } {
  const instruction = byOpcode[bytes[0]];
  if (!instruction) return { text: `DC    X'${hex(bytes[0], 2)}'`, length: 2 };
  const { mnemonic, shape, length } = instruction;
  const b1 = bytes[1] ?? 0;
  const r1 = b1 >> 4, r2 = b1 & 15;
  const address = (offset: number) => {
    const word = ((bytes[offset] ?? 0) << 8) | (bytes[offset + 1] ?? 0);
    return { base: word >> 12, disp: word & 0xfff };
  };
  const pad = (name: string) => name.padEnd(6);
  let text: string;
  switch (shape) {
    case "RR": text = `${pad(mnemonic)}${r1},${r2}`; break;
    case "RRm": {
      const alias = branchNames.get(r1);
      text = alias ? `${pad(alias === "NOP" ? "NOPR" : alias + "R")}${r2}` : `${pad(mnemonic)}${r1},${r2}`;
      break;
    }
    case "RR1": text = `${pad(mnemonic)}${r1}`; break;
    case "RRi": text = `${pad(mnemonic)}${b1}`; break;
    case "RX":
    case "RXm": {
      const { base, disp } = address(2);
      const location = r2 || base ? `${disp}(${r2 ? r2 : ""}${base ? "," + base : ""})` : String(disp);
      const alias = shape === "RXm" ? branchNames.get(r1) : undefined;
      text = alias ? `${pad(alias)}${location}` : `${pad(mnemonic)}${r1},${location}`;
      break;
    }
    case "RS":
    case "RSs": {
      const { base, disp } = address(2);
      const location = base ? `${disp}(${base})` : String(disp);
      text = shape === "RS" ? `${pad(mnemonic)}${r1},${r2},${location}` : `${pad(mnemonic)}${r1},${location}`;
      break;
    }
    case "SI":
    case "SI0": {
      const { base, disp } = address(2);
      const location = base ? `${disp}(${base})` : String(disp);
      text = shape === "SI" ? `${pad(mnemonic)}${location},X'${hex(b1, 2)}'` : `${pad(mnemonic)}${location}`;
      break;
    }
    case "SS1":
    case "SS2": {
      const first = address(2), second = address(4);
      if (shape === "SS1") {
        text = `${pad(mnemonic)}${first.disp}(${b1 + 1},${first.base}),${second.disp}(${second.base})`;
      } else {
        text = `${pad(mnemonic)}${first.disp}(${r1 + 1},${first.base}),${second.disp}(${r2 + 1},${second.base})`;
      }
      break;
    }
  }
  return { text, length };
}
