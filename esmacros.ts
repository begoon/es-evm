// Built-in versions of the ОС ЕС system macros used in the book's programs
// (chapter 11). Each expands to ordinary assembler statements that appear in
// the listing marked with "+". Services are requested with SVC; the
// simulator's supervisor implements them (see ES-ARCH.md).

import { splitOperands } from "./esassembler";

export const macros = new Set(["SAVE", "RETURN", "OPEN", "CLOSE", "GET", "PUT", "DCB", "WTO", "ABEND", "YREGS"]);

/** Format one statement in the book's columns: label 1, operation 10, operands 16. */
function line(label: string, operation: string, operands = "") {
  const head = label.padEnd(8) + " " + operation.padEnd(5) + " " + operands;
  if (head.length <= 71) return head.trimEnd();
  // Continue long operand fields at column 16.
  const lines: string[] = [];
  let rest = head;
  while (rest.length > 71) {
    const cut = rest.lastIndexOf(",", 70) + 1;
    lines.push(rest.slice(0, cut).padEnd(71) + "X");
    rest = " ".repeat(15) + rest.slice(cut);
  }
  lines.push(rest);
  return lines.join("\n");
}

function registerPair(operand: string) {
  const match = /^\((\d+)(?:,(\d+))?\)$/.exec(operand ?? "");
  if (!match) throw new Error(`expected a register range such as (14,12), got ${operand || "nothing"}`);
  const first = Number(match[1]);
  const last = Number(match[2] ?? match[1]);
  if (first > 15 || last > 15) throw new Error("register outside 0..15");
  return { first, last };
}

/** Operands in register notation, such as (1), name a register holding the address. */
function loadAddress(target: number, operand: string) {
  const match = /^\((\d+)\)$/.exec(operand);
  if (match) return Number(match[1]) === target ? [] : [line("", "LR", `${target},${match[1]}`)];
  return [line("", "LA", `${target},${operand}`)];
}

function keywords(operands: string[], allowed: string[], macro: string) {
  const values = new Map<string, string>();
  for (const operand of operands) {
    if (!operand) continue;
    const match = /^([A-Z]+)=(.*)$/i.exec(operand);
    if (!match) throw new Error(`${macro} takes keyword operands, got ${operand}`);
    const key = match[1].toUpperCase();
    if (!allowed.includes(key)) throw new Error(`${macro} does not support ${key}=`);
    values.set(key, match[2]);
  }
  return values;
}

function unparen(text: string) {
  return text.startsWith("(") && text.endsWith(")") ? text.slice(1, -1) : text;
}

const recordFormats: Record<string, number> = { F: 0x80, V: 0x40, U: 0xc0 };

export function expandMacro(name: string, label: string | undefined, field: string): string {
  const operands = splitOperands(field);
  const out: string[] = [];
  let pendingLabel = label ?? "";
  const emit = (operation: string, text = "") => {
    out.push(line(pendingLabel, operation, text));
    pendingLabel = "";
  };

  switch (name) {
    case "YREGS":
      if (pendingLabel) emit("DS", "0H");
      for (let i = 0; i < 16; i++) out.push(line(`R${i}`, "EQU", String(i)));
      break;

    case "SAVE": {
      const { first, last } = registerPair(operands[0]);
      const identifier = operands[2];
      if (identifier) {
        const text = identifier === "*" ? (label ?? "") : identifier;
        if (!text) throw new Error("SAVE identifier * needs a label");
        const size = text.length;
        const skip = Math.ceil((5 + size) / 2) * 2;
        emit("B", `${skip}(0,15)`);
        out.push(line("", "DC", `AL1(${size})`));
        out.push(line("", "DC", `CL${size}'${text}'`));
      }
      emit("STM", `${first},${last},${12 + 4 * ((first + 2) % 16)}(13)`);
      break;
    }

    case "RETURN": {
      const positional = operands.filter(operand => !/^RC=/i.test(operand));
      const rc = operands.find(operand => /^RC=/i.test(operand))?.slice(3);
      if (positional[0]) {
        const { first, last } = registerPair(positional[0]);
        emit("LM", `${first},${last},${12 + 4 * ((first + 2) % 16)}(13)`);
      }
      if (positional[1]?.toUpperCase() === "T") emit("MVI", "12(13),X'FF'");
      else if (positional[1]) throw new Error(`RETURN does not support ${positional[1]}`);
      if (rc !== undefined && rc !== "(15)") emit("LA", `15,${rc}`);
      emit("BR", "14");
      break;
    }

    case "OPEN":
    case "CLOSE": {
      const list = splitOperands(unparen(operands[0] ?? ""));
      const entries: { dcb: string; option: number }[] = [];
      for (let i = 0; i < list.length; i += 2) {
        const dcb = list[i];
        if (!dcb) throw new Error(`${name} needs a DCB name`);
        const option = unparen(list[i + 1] ?? "").toUpperCase();
        let code = 0;
        if (name === "OPEN") {
          if (option === "OUTPUT") code = 0x0f;
          else if (option !== "" && option !== "INPUT") throw new Error(`OPEN option ${option} is not supported`);
        }
        entries.push({ dcb, option: code });
      }
      if (!entries.length) throw new Error(`${name} needs a DCB name`);
      emit("CNOP", "0,4");
      out.push(line("", "BAL", `1,*+${4 + 4 * entries.length}`));
      entries.forEach(({ dcb, option }, index) => {
        const flag = index === entries.length - 1 ? 0x80 | option : option;
        out.push(line("", "DC", `AL1(${flag}),AL3(${dcb})`));
      });
      out.push(line("", "SVC", name === "OPEN" ? "19" : "20"));
      break;
    }

    case "GET":
    case "PUT": {
      const [dcb, area] = operands;
      if (!dcb) throw new Error(`${name} needs a DCB name`);
      if (!area) throw new Error(`${name} needs a work area (move mode)`);
      const loads = [...loadAddress(1, dcb), ...loadAddress(0, area)];
      if (/^\(1\)$/.test(area)) throw new Error(`${name} area cannot be in register 1`);
      for (const statement of loads) {
        const [, operation, text] = /^\s+(\S+)\s+(\S+)$/.exec(statement)!;
        emit(operation, text);
      }
      emit("L", "15,48(0,1)");
      out.push(line("", "BALR", "14,15"));
      break;
    }

    case "DCB": {
      const values = keywords(operands, ["DSORG", "MACRF", "RECFM", "LRECL", "BLKSIZE", "DDNAME", "EODAD"], "DCB");
      const ddname = values.get("DDNAME");
      if (!ddname) throw new Error("DCB needs DDNAME=");
      if (ddname.length > 8 || !/^[A-Z$#@][A-Z0-9$#@]*$/i.test(ddname)) throw new Error(`invalid DDNAME ${ddname}`);
      const dsorg = values.get("DSORG")?.toUpperCase() ?? "PS";
      if (dsorg !== "PS") throw new Error(`DSORG=${dsorg} is not supported; use PS`);
      const macrf = unparen(values.get("MACRF")?.toUpperCase() ?? "");
      const macrfCode = ({ GM: 0x4800, PM: 0x0048, GL: 0x4400, PL: 0x0044 } as Record<string, number>)[macrf];
      if (macrfCode === undefined) throw new Error("DCB needs MACRF=(GM) or MACRF=(PM)");
      if (macrf === "GL" || macrf === "PL") throw new Error("locate mode (GL, PL) is not supported; use GM or PM");
      const recfm = values.get("RECFM")?.toUpperCase() ?? "F";
      const recfmMatch = /^([FVU])(B?)(A?)$/.exec(recfm);
      if (!recfmMatch) throw new Error(`RECFM=${recfm} is not supported`);
      if (recfmMatch[1] !== "F") throw new Error("only fixed-length records (RECFM=F, FB, FA, FBA) are supported");
      const recfmCode = recordFormats[recfmMatch[1]] | (recfmMatch[2] ? 0x10 : 0) | (recfmMatch[3] ? 0x04 : 0);
      const lrecl = values.get("LRECL") ?? "80";
      const blksize = values.get("BLKSIZE") ?? lrecl;
      const eodad = values.get("EODAD") ?? "0";
      emit("DS", "0F");
      out.push(line("", "DC", "XL26'00'"));
      out.push(line("", "DC", "AL2(X'4000')"));
      out.push(line("", "DC", "XL4'00'"));
      out.push(line("", "DC", `A(${eodad})`));
      out.push(line("", "DC", `AL1(${recfmCode}),XL3'00'`));
      out.push(line("", "DC", `CL8'${ddname.toUpperCase()}'`));
      out.push(line("", "DC", "A(0)"));
      out.push(line("", "DC", `AL2(${macrfCode}),XL8'00'`));
      out.push(line("", "DC", `AL2(${blksize}),XL18'00'`));
      out.push(line("", "DC", `AL2(${lrecl}),XL12'00'`));
      break;
    }

    case "WTO": {
      const message = operands[0] ?? "";
      const match = /^'((?:[^']|'')*)'$/.exec(message);
      if (!match || operands.length > 1) throw new Error("WTO takes one quoted message");
      const text = match[1];
      const size = text.replace(/''/g, "'").replace(/&&/g, "&").length;
      if (!size) throw new Error("WTO message is empty");
      const skip = Math.ceil((4 + 4 + size) / 2) * 2;
      emit("CNOP", "0,4");
      out.push(line("", "BAL", `1,*+${skip}`));
      out.push(line("", "DC", `AL2(${size + 4}),AL2(0)`));
      out.push(line("", "DC", `C'${text}'`));
      out.push(line("", "DS", "0H"));
      out.push(line("", "SVC", "35"));
      break;
    }

    case "ABEND": {
      const [code, dump] = operands;
      if (!code) throw new Error("ABEND needs a completion code");
      if (dump && dump.toUpperCase() !== "DUMP") throw new Error(`ABEND does not support ${dump}`);
      emit("LA", `1,${code}`);
      out.push(line("", "SVC", "13"));
      break;
    }
  }
  return out.join("\n");
}
