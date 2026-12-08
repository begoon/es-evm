// Instruction-semantics cases. Each case leaves results in R1, R2 and R3 and
// the condition code; the generated program records 16 bytes per case and
// writes them as 80-byte records. The same program runs on z390 to produce
// tests/semantics.z390.bin (see tests/README.md).

const cases: string[][] = [];
const c = (...lines: string[]) => cases.push(lines);
const word = (value: number) => `=F'${value}'`;

// Fixed-point add and subtract, including overflow (program mask is zero).
for (const [a, b] of [[1, 2], [2147483647, 1], [-2147483648, -1], [-5, 5], [0, 0], [100, -300]]) {
  c(`L 1,${word(a)}`, `A 1,${word(b)}`);
  c(`L 1,${word(a)}`, `S 1,${word(b)}`);
  c(`L 1,${word(a)}`, `AL 1,${word(b)}`);
  c(`L 1,${word(a)}`, `SL 1,${word(b)}`);
}
c("LH 1,=H'-7'", "AH 1,=H'3'");
c("L 1,=F'-2147483648'", "LCR 1,1");
c("L 2,=F'-2147483648'", "LPR 1,2");
c("L 2,=F'-9'", "LPR 1,2");
c("L 2,=F'9'", "LNR 1,2");
c("SR 2,2", "LNR 1,2");
c("L 2,=F'-3'", "LTR 1,2");
c("L 3,=F'123456'", "M 2,=F'-7890'", "LR 1,2", "LR 2,3");
c("L 3,=F'100000'", "MR 2,3", "LR 1,2", "LR 2,3");
c("L 1,=F'12345'", "MH 1,=H'-3'");
c("SR 2,2", "L 3,=F'1000'", "D 2,=F'7'", "LR 1,2", "LR 2,3");
c("L 2,=F'-1'", "L 3,=F'-1000'", "D 2,=F'7'", "LR 1,2", "LR 2,3");
c("L 1,=F'5'", "C 1,=F'7'");
c("L 1,=F'-5'", "CL 1,=F'7'");
c("LH 1,=H'5'", "CH 1,=H'5'");
c("L 1,=F'-1'", "CLR 1,1");
// Shifts.
for (const [op, value, count] of [
  ["SLA", 1, 30], ["SLA", 1, 31], ["SLA", -1, 31], ["SLA", 0x40000000, 1], ["SRA", -8, 2], ["SRA", -8, 40],
  ["SLL", -1, 4], ["SRL", -1, 4], ["SRL", 1, 33],
] as const) c(`L 1,${word(value)}`, `${op} 1,${count}`);
c("L 2,=F'1'", "L 3,=F'-1'", "SLDA 2,31", "LR 1,2", "LR 2,3");
c("L 2,=F'-1'", "L 3,=F'0'", "SRDA 2,36", "LR 1,2", "LR 2,3");
c("L 2,=F'1'", "L 3,=F'-1'", "SLDL 2,4", "LR 1,2", "LR 2,3");
c("L 2,=F'-1'", "L 3,=F'0'", "SRDL 2,8", "LR 1,2", "LR 2,3");
// Logical and character operations.
c("L 1,=X'F0F0F0F0'", "N 1,=X'0FF00FF0'");
c("L 1,=X'F0F0F0F0'", "O 1,=X'0FF00FF0'");
c("L 1,=X'F0F0F0F0'", "X 1,=X'F0F0F0F0'");
c("MVC WORK(8),=C'ABCDEFGH'", "NC WORK(4),=X'FFBF00FF'", "L 1,WORK", "L 2,WORK+4");
c("MVC WORK(8),=C'ABCDEFGH'", "OC WORK(4),=X'40404040'", "L 1,WORK");
c("MVC WORK(8),=C'ABCDEFGH'", "XC WORK(8),WORK", "L 1,WORK", "L 2,WORK+4");
c("MVC WORK(8),=C'ABCDEFGH'", "CLC WORK(3),=C'ABD'");
c("MVC WORK(8),=C'ABCDEFGH'", "CLC WORK(3),=C'ABC'");
c("MVI WORK,C'*'", "MVC WORK+1(7),WORK", "L 1,WORK", "L 2,WORK+4");
c("MVC WORK(8),=C'12345678'", "MVN WORK(4),=X'0A0B0C0D'", "MVZ WORK+4(4),=X'A0B0C0D0'", "L 1,WORK", "L 2,WORK+4");
c("MVI WORK,X'A5'", "TM WORK,X'81'");
c("MVI WORK,X'A5'", "TM WORK,X'5A'");
c("MVI WORK,X'A5'", "TM WORK,X'A4'");
c("MVI WORK,X'A5'", "CLI WORK,X'A6'");
c("MVI WORK,X'A5'", "NI WORK,X'0F'", "IC 1,WORK");
c("MVI WORK,X'A5'", "OI WORK,X'0F'", "IC 1,WORK");
c("MVI WORK,X'A5'", "XI WORK,X'A5'", "IC 1,WORK");
c("MVI WORK,X'05'", "TS WORK", "IC 1,WORK");
c("L 1,=F'-1'", "IC 1,=X'42'");
c("L 1,=F'258'", "STC 1,WORK", "IC 2,WORK");
c("MVC WORK(8),=C'abcdefgh'", "TR WORK(8),UPPER", "L 1,WORK", "L 2,WORK+4");
c("MVC WORK(8),=C'ab, cd.e'", "SR 1,1", "SR 2,2", "TRT WORK(8),STOPS", "S 1,=A(WORK)");
c("MVC WORK(8),=C'abcdefg.'", "SR 1,1", "SR 2,2", "TRT WORK(8),STOPS", "S 1,=A(WORK)");
c("MVC WORK(8),=C'abcdefgh'", "SR 1,1", "SR 2,2", "TRT WORK(8),STOPS");
// Load address and branching.
c("LA 1,4095", "LA 2,1(1,1)");
c("L 1,=F'3'", "SR 2,2", "LOOPBCT AH 2,=H'10'", "BCT 1,LOOPBCT");
c("LA 1,1", "LA 2,1", "LA 3,10", "SR 0,0", "LOOPBX AR 0,1", "BXLE 1,2,LOOPBX", "LR 2,0");
c("LA 1,10", "L 2,=F'-3'", "LA 3,0", "SR 0,0", "LOOPBH AH 0,=H'1'", "BXH 1,2,LOOPBH", "LR 2,0");
c("LA 1,5", "BCTR 1,0", "BCTR 1,0");
c("LA 1,3", "EX 1,EXMVC", "L 2,WORK");
c("MVC WORK(8),=C'ABCDEFGH'", "EX 0,EXMVC", "L 2,WORK");
c("LA 1,2", "MVC WORK(8),=C'ABCDEFGH'", "EX 1,EXMVC", "L 1,WORK", "L 2,WORK+4");
c("L 1,=X'2F000000'", "SPM 1", "LA 1,0", "BALR 2,0", "N 2,=X'3F000000'", "SPM 1");
// Conversions.
c("L 1,=F'-1234567'", "CVD 1,DEC", "L 1,DEC", "L 2,DEC+4");
c("L 1,=F'2147483647'", "CVD 1,DEC", "L 1,DEC", "L 2,DEC+4");
c("CVB 1,=PL8'987654'", "CVB 2,=PL8'-55'");
// Decimal arithmetic.
for (const [op, a, b] of [
  ["AP", "99", "1"], ["AP", "999", "1"], ["SP", "5", "12"], ["AP", "-5", "5"], ["SP", "0", "0"], ["AP", "-999", "-1"],
] as const) c("MVI P3W,0", `ZAP P3,=P'${a}'`, `${op} P3,=P'${b}'`, "L 2,P3W");
c("ZAP DEC,=P'12345'", "MP DEC,=P'-25'", "L 1,DEC", "L 2,DEC+4");
c("ZAP DEC,=P'1000'", "DP DEC,=P'7'", "L 1,DEC", "L 2,DEC+4");
c("ZAP DEC,=P'-1000'", "DP DEC,=P'7'", "L 1,DEC", "L 2,DEC+4");
c("ZAP DEC,=P'5'", "CP DEC,=P'-5'");
c("ZAP DEC,=P'-5'", "CP DEC,=P'5'");
c("ZAP DEC,=P'5'", "CP DEC,=P'5'");
c("XC DEC,DEC", "PACK DEC,=C'12345'", "L 1,DEC", "L 2,DEC+4");
c("XC DEC,DEC", "PACK DEC(3),=Z'-987'", "L 1,DEC");
c("MVC WORK(8),=8C'X'", "UNPK WORK(6),=P'-123'", "L 1,WORK", "L 2,WORK+4");
c("MVC DEC(4),=X'7788999C'", "MVO DEC(4),=X'12345'", "L 1,DEC");
// Edit.
for (const [pattern, value] of [
  ["4020202020214B2020", "0012345C"], ["4020202020214B2020", "0000005D"], ["4020202020214B2020", "0000000C"],
  ["5C206B2020206B2021", "1234567C"], ["40202120C3D9", "00012D"], ["40202120C3D9", "00012C"],
  ["40202021222020202021", "123C04567C"],
] as const) {
  const length = pattern.length / 2;
  const source = value.length / 2;
  c(`MVC WORK(${length}),=X'${pattern}'`, `ED WORK(${length}),=XL${source}'${value}'`, "L 1,WORK", "L 2,WORK+4", "IC 3,WORK+8");
}
c("MVC WORK(9),=X'4020202020214B2020'", "LA 1,999", "EDMK WORK(9),=X'0012345C'", "S 1,=A(WORK)", "L 2,WORK+4");
c("MVC WORK(9),=X'4020202020214B2020'", "LA 1,999", "EDMK WORK(9),=X'0000005C'", "L 2,WORK+4");
// Floating point.
const longPairs: [string, string][] = [["1.5", "2.25"], ["1", "-1"], ["0.1", "0.2"], ["1E20", "1"], ["-3.75", "0.0001"], ["100", "-99.9"]];
for (const [a, b] of longPairs) {
  for (const op of ["AD", "SD", "MD", "DD", "AW", "SW"]) c(`LD 0,=D'${a}'`, `${op} 0,=D'${b}'`, "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
  for (const op of ["AE", "SE", "ME", "DE", "AU", "SU"]) c(`LD 0,=D'0'`, `LE 0,=E'${a}'`, `${op} 0,=E'${b}'`, "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
  c(`LD 0,=D'${a}'`, `CD 0,=D'${b}'`);
  c(`LE 0,=E'${a}'`, `CE 0,=E'${b}'`);
}
c("LD 2,=D'-7.5'", "LPDR 0,2", "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
c("LD 2,=D'7.5'", "LNDR 0,2", "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
c("LD 2,=D'7.5'", "LCDR 0,2", "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
c("LD 2,=D'0'", "LTDR 0,2");
c("LD 2,=D'-1'", "LTER 0,2");
c("LD 2,=D'7.5'", "HDR 0,2", "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
c("LD 2,=D'0.0625'", "HER 0,2", "STD 0,FLT", "L 1,FLT");
c("LD 0,=X'4110000000000000'", "AW 0,=X'4E00000000000000'", "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
c("LD 0,=X'0000000000000000'", "AD 0,=X'4100000000000000'", "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
c("LD 0,=X'4100000000000001'", "AD 0,=X'C100000000000000'", "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
c("LD 0,=X'0100000000000001'", "AD 0,=X'0000000000000000'", "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
c("LD 0,=X'4110000000000000'", "AD 0,=X'C110000000000000'", "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");
c("LD 0,=D'2'", "LD 2,=D'3'", "MDR 0,2", "DDR 0,2", "ADR 0,2", "SDR 0,2", "STD 0,FLT", "L 1,FLT", "L 2,FLT+4");

const lines: string[] = [];
const emit = (label: string, op: string, operands = "") => lines.push(`${label.padEnd(8)} ${op.padEnd(5)} ${operands}`.trimEnd());
lines.push("* Generated by tests/semantics.ts. Do not edit.");
emit("SEMANTIC", "START", "0");
emit("", "BALR", "12,0");
emit("", "USING", "*,12,8,7,6");
for (const [next, previous] of [[8, 12], [7, 8], [6, 7]]) {
  emit("", "LA", `${next},4095(${previous})`);
  emit("", "LA", `${next},1(${next})`);
}
emit("", "ST", "14,RETURN");
emit("", "LA", "11,RESULTS");
for (const register of [1, 2, 3]) emit("", "SR", `${register},${register}`);
cases.forEach((body, index) => {
  lines.push(`* case ${index + 1}`);
  for (const statement of body) {
    const [first, ...rest] = statement.split(" ");
    // "LABEL OP operands" in a few loop cases.
    if (rest.length > 1 && /^(?:AH|AR)$/.test(rest[0])) {
      emit(first, rest[0], rest.slice(1).join(" "));
      continue;
    }
    emit("", first, rest.join(" "));
  }
  emit("", "BAL", "10,RECORD");
});
emit("", "OPEN", "(OUT,(OUTPUT))");
emit("", "LA", "9,RESULTS");
emit("LOOP", "PUT", "OUT,0(9)");
emit("", "LA", "9,80(9)");
emit("", "CR", "9,11");
emit("", "BL", "LOOP");
emit("", "CLOSE", "(OUT)");
emit("", "L", "14,RETURN");
emit("", "SR", "15,15");
emit("", "BR", "14");
// The condition code is read with branches: BAL records it only in 24-bit mode.
emit("RECORD", "ST", "1,0(11)");
emit("", "ST", "2,4(11)");
emit("", "ST", "3,8(11)");
emit("", "LA", "0,3");
emit("", "BC", "1,RECCC");
emit("", "LA", "0,2");
emit("", "BC", "2,RECCC");
emit("", "LA", "0,1");
emit("", "BC", "4,RECCC");
emit("", "LA", "0,0");
emit("RECCC", "ST", "0,12(11)");
emit("", "SR", "1,1");
emit("", "SR", "2,2");
emit("", "SR", "3,3");
emit("", "LA", "11,16(11)");
emit("", "BR", "10");
emit("EXMVC", "MVC", "WORK(0),=C'ZZZZZZZZ'");
emit("", "LTORG");
emit("RETURN", "DS", "F");
emit("", "DS", "0D");
emit("DEC", "DS", "PL8");
emit("FLT", "DS", "D");
emit("WORK", "DS", "CL16");
emit("P3W", "DS", "F");
emit("P3", "EQU", "P3W+1,3");
for (let row = 0; row < 256; row += 16) {
  const bytes = Array.from({ length: 16 }, (_, i) => (row + i).toString(16).toUpperCase().padStart(2, "0")).join("");
  emit(row ? "" : "UPPER", "DC", `X'${bytes}'`);
}
emit("", "ORG", "UPPER+X'81'");
emit("", "DC", "C'ABCDEFGHI'");
emit("", "ORG", "UPPER+X'91'");
emit("", "DC", "C'JKLMNOPQR'");
emit("", "ORG", "UPPER+X'A2'");
emit("", "DC", "C'STUVWXYZ'");
emit("", "ORG");
emit("STOPS", "DC", "256X'00'");
emit("", "ORG", "STOPS+C' '");
emit("", "DC", "X'04'");
emit("", "ORG", "STOPS+C','");
emit("", "DC", "X'08'");
emit("", "ORG", "STOPS+C'.'");
emit("", "DC", "X'0C'");
emit("", "ORG");
emit("OUT", "DCB", "MACRF=(PM),RECFM=FB,LRECL=80,DDNAME=OUT");
emit("", "DS", "0D");
emit("RESULTS", "DS", `${Math.ceil((cases.length * 16) / 80) * 80}X`);
emit("", "END", "SEMANTIC");

export const source = lines.join("\n") + "\n";
export const caseCount = cases.length;
export const caseSource = cases;

if (import.meta.main) process.stdout.write(source);
