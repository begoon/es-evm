// Two-pass assembler for the ЕС ЭВМ assembler language as described in
// Vostrikova's book (chapters 3, 10 and Appendices 4 and 5): fixed-column
// statements, one control section plus DSECTs, USING-based addressing,
// literals, DC/DS constants and the ОС ЕС macros the book's programs use.

import { encode } from "./esdkoi";
import { fromDecimal } from "./esfloat";
import { byMnemonic, extendedByMnemonic, hex, type Instruction, type Shape } from "./esisa";
import { expandMacro, macros } from "./esmacros";
import { writeDeck, type ObjectModule } from "./esobj";

export class AssemblyDiagnostic extends Error {
  constructor(readonly line: number, readonly column: number, readonly detail: string) {
    super(`line ${line}: ${detail}`);
  }
}

class Undefined extends Error {}

export const directives = new Set([
  "START", "CSECT", "DSECT", "END", "USING", "DROP", "EQU", "ORG", "LTORG", "CNOP", "DC", "DS",
  "TITLE", "EJECT", "SPACE", "PRINT",
]);

export function isOperation(name: string) {
  const key = name.toUpperCase();
  return byMnemonic.has(key) || extendedByMnemonic.has(key) || directives.has(key) || macros.has(key);
}

// ---------------------------------------------------------------------------
// Source statements

export interface Statement {
  label?: string;
  operation: string;
  operands: string;
  /** 1-based column of the operand field in the first source line. */
  operandColumn: number;
  operationColumn: number;
  line: number;
  /** Source lines as written; more than one with continuation. */
  text: string[];
  generated: boolean;
}

const symbolPattern = /^[A-Z$#@][A-Z0-9$#@_]*$/i;

/** Scan to the end of a field that ends at an unquoted blank. */
function fieldEnd(text: string, start: number) {
  let quoted = false;
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    const char = text[i];
    if (char === "'") {
      // L'SYMBOL is a length attribute, not a string.
      if (!quoted && isAttribute(text, i)) continue;
      quoted = !quoted;
    } else if (!quoted && char === "(") depth++;
    else if (!quoted && char === ")") depth--;
    else if (!quoted && char === " ") return i;
  }
  return text.length;
}

/** True when the quote at `index` belongs to a length attribute such as L'FIELD. */
function isAttribute(text: string, index: number) {
  return /L/i.test(text[index - 1] ?? "") && !/[A-Z0-9$#@_]/i.test(text[index - 2] ?? "") &&
    /[A-Z$#@]/i.test(text[index + 1] ?? "");
}

/** On a continued card the operands stop at a comma followed by a blank; the rest is a remark. */
function untilCommaBlank(segment: string) {
  let quoted = false;
  for (let i = 0; i < segment.length; i++) {
    if (segment[i] === "'" && !(!quoted && isAttribute(segment, i))) quoted = !quoted;
    else if (!quoted && segment[i] === "," && segment[i + 1] === " ") return segment.slice(0, i + 1);
  }
  return segment.trimEnd();
}

export function readStatements(source: string): Statement[] {
  const lines = source.split(/\r?\n/).map(line => line.replace(/\t/g, " "));
  const statements: Statement[] = [];
  for (let index = 0; index < lines.length; index++) {
    const first = lines[index];
    const line = index + 1;
    if (/^\s*$/.test(first) || first.startsWith("*") || first.startsWith(".*")) continue;
    const text = [first];
    let continued = first.length >= 72 && first[71] !== " ";
    let body = continued ? untilCommaBlank(first.slice(0, 71)) : first.slice(0, 71);
    while (continued) {
      const next = lines[++index];
      if (next === undefined) throw new AssemblyDiagnostic(line, 72, "continuation line missing");
      text.push(next);
      if (!/^ {15}\S/.test(next)) throw new AssemblyDiagnostic(index + 1, 1, "continuation must start in column 16");
      continued = next.length >= 72 && next[71] !== " ";
      const segment = next.slice(15, 71);
      body += continued ? untilCommaBlank(segment) : segment;
    }
    // Columns: label from 1, then operation, operands and remarks separated by blanks.
    let cursor = 0;
    let label: string | undefined;
    if (body[0] !== " ") {
      cursor = body.indexOf(" ");
      if (cursor < 0) cursor = body.length;
      label = body.slice(0, cursor);
    }
    while (body[cursor] === " ") cursor++;
    const operationColumn = cursor + 1;
    let end = body.indexOf(" ", cursor);
    if (end < 0) end = body.length;
    const operation = body.slice(cursor, end).toUpperCase();
    if (!operation) throw new AssemblyDiagnostic(line, 1, "statement has no operation");
    cursor = end;
    while (body[cursor] === " ") cursor++;
    let operands = "";
    const operandColumn = cursor + 1;
    // A statement whose operation takes no operands may still carry a remark.
    if (cursor < body.length && !["EJECT", "LTORG"].includes(operation)) {
      operands = body.slice(cursor, fieldEnd(body, cursor));
    }
    statements.push({ label, operation, operands, operandColumn, operationColumn, line, text, generated: false });
  }
  return statements;
}

/** Split an operand field at top-level commas. */
export function splitOperands(field: string): string[] {
  if (field === "") return [];
  const parts: string[] = [];
  let depth = 0;
  let quoted = false;
  let start = 0;
  for (let i = 0; i < field.length; i++) {
    const char = field[i];
    if (char === "'") {
      if (!quoted && isAttribute(field, i)) continue;
      quoted = !quoted;
    } else if (quoted) continue;
    else if (char === "(") depth++;
    else if (char === ")") depth--;
    else if (char === "," && depth === 0) {
      parts.push(field.slice(start, i));
      start = i + 1;
    }
  }
  if (quoted) throw new Error("unterminated quoted string");
  if (depth !== 0) throw new Error("unbalanced parentheses");
  parts.push(field.slice(start));
  return parts;
}

// ---------------------------------------------------------------------------
// Expressions

/** A value is absolute (section 0) or relative to a control section or DSECT. */
export interface Value {
  value: number;
  section: number;
  /** Length attribute of the expression's first term. */
  length?: number;
}

interface SymbolEntry {
  value: number;
  section: number;
  length: number;
  line: number;
}

interface Context {
  symbol(name: string): SymbolEntry | undefined;
  location: () => Value;
  literal?: (text: string) => Value;
}

function selfDefining(type: string, body: string): number {
  switch (type) {
    case "X":
      if (!/^[0-9A-F]{1,8}$/i.test(body)) throw new Error(`invalid hexadecimal term X'${body}'`);
      return parseInt(body, 16) | 0;
    case "B":
      if (!/^[01]{1,32}$/.test(body)) throw new Error(`invalid binary term B'${body}'`);
      return parseInt(body, 2) | 0;
    case "C": {
      const bytes = encode(body.replace(/''/g, "'").replace(/&&/g, "&"));
      if (!bytes.length || bytes.length > 4) throw new Error(`character term C'${body}' must have 1 to 4 characters`);
      return bytes.reduce((sum, byte) => sum * 256 + byte, 0) | 0;
    }
  }
  throw new Error(`invalid term ${type}'${body}'`);
}

export function evaluate(text: string, context: Context): Value {
  let position = 0;
  const peek = () => text[position];
  const fail = (message: string): never => { throw new Error(message); };

  function quoted() {
    // position is at the opening quote
    let end = position + 1;
    while (end < text.length) {
      if (text[end] === "'") {
        if (text[end + 1] === "'") { end += 2; continue; }
        break;
      }
      end++;
    }
    if (end >= text.length) fail("unterminated quoted term");
    const body = text.slice(position + 1, end);
    position = end + 1;
    return body;
  }

  function primary(): Value {
    const rest = text.slice(position);
    if (rest.startsWith("(")) {
      position++;
      const inner = expression();
      if (peek() !== ")") fail("missing )");
      position++;
      return { value: inner.value, section: inner.section, length: inner.length };
    }
    if (rest.startsWith("*")) {
      position++;
      return { ...context.location(), length: 1 };
    }
    let match = /^\d+/.exec(rest);
    if (match) {
      position += match[0].length;
      const value = Number(match[0]);
      if (value > 0x7fffffff) fail(`number ${match[0]} too large`);
      return { value, section: 0, length: 1 };
    }
    match = /^([XBC])'/i.exec(rest);
    if (match) {
      position++;
      const body = quoted();
      return { value: selfDefining(match[1].toUpperCase(), body), section: 0, length: 1 };
    }
    match = /^L'([A-Z$#@][A-Z0-9$#@_]*)/i.exec(rest);
    if (match) {
      position += match[0].length;
      const entry = context.symbol(match[1].toUpperCase());
      if (!entry) throw new Undefined(`undefined symbol ${match[1]}`);
      return { value: entry.length, section: 0, length: 1 };
    }
    if (rest.startsWith("=") && context.literal) {
      // A literal used as an expression term (only whole operands in practice).
      const literal = context.literal(rest);
      position = text.length;
      return literal;
    }
    match = /^[A-Z$#@][A-Z0-9$#@_]*/i.exec(rest);
    if (match) {
      position += match[0].length;
      const name = match[0].toUpperCase();
      const entry = context.symbol(name);
      if (!entry) throw new Undefined(`undefined symbol ${match[0]}`);
      return { value: entry.value, section: entry.section, length: entry.length };
    }
    return fail(rest ? `unexpected ${rest[0]} in expression` : "missing term");
  }

  function unary(): Value {
    if (peek() === "+") { position++; return unary(); }
    if (peek() === "-") {
      position++;
      const operand = unary();
      if (operand.section) fail("cannot negate a relocatable term");
      return { value: -operand.value | 0, section: 0, length: operand.length };
    }
    return primary();
  }

  function term(): Value {
    let left = unary();
    while (peek() === "*" || peek() === "/") {
      const operator = text[position++];
      const right = unary();
      if (left.section || right.section) fail("relocatable term in multiplication or division");
      if (operator === "*") left = { value: Math.imul(left.value, right.value), section: 0, length: left.length };
      else left = { value: right.value === 0 ? 0 : Math.trunc(left.value / right.value), section: 0, length: left.length };
    }
    return left;
  }

  function expression(): Value {
    let left = term();
    while (peek() === "+" || peek() === "-") {
      const operator = text[position++];
      const right = term();
      if (operator === "+") {
        if (left.section && right.section) fail("sum of two relocatable terms");
        left = { value: (left.value + right.value) | 0, section: left.section || right.section, length: left.length };
      } else {
        if (right.section && right.section !== left.section) fail("invalid relocatable difference");
        left = { value: (left.value - right.value) | 0, section: right.section ? 0 : left.section, length: left.length };
      }
    }
    return left;
  }

  if (!text) fail("missing expression");
  const result = expression();
  if (position !== text.length) fail(`unexpected ${text[position]} in expression`);
  return result;
}

/** Split `D(A,B)` into the displacement expression and the parenthesized parts. */
export function splitAddress(operand: string): { expression: string; inner?: string[] } {
  if (!operand.endsWith(")")) return { expression: operand };
  let depth = 0;
  let quoted = false;
  for (let i = operand.length - 1; i >= 0; i--) {
    const char = operand[i];
    if (char === "'") quoted = !quoted;
    if (quoted) continue;
    if (char === ")") depth++;
    else if (char === "(") {
      depth--;
      if (depth === 0) {
        if (i === 0) return { expression: operand };
        const before = operand.slice(0, i);
        // An operator before the parenthesis means it belongs to the expression.
        if (/[+\-*/(]$/.test(before)) return { expression: operand };
        return { expression: before, inner: splitOperands(operand.slice(i + 1, -1)) };
      }
    }
  }
  return { expression: operand };
}

// ---------------------------------------------------------------------------
// Constants (DC and DS)

interface Constant {
  type: string;
  duplication: number;
  length: number;
  explicitLength: boolean;
  alignment: number;
  /** Raw nominal values; empty for DS without a value. */
  values: string[];
  /** For C, X, B and P/Z with one nominal value: the value as written. */
  nominal?: string;
}

const defaultLengths: Record<string, number> = { C: 1, X: 1, B: 1, F: 4, H: 2, E: 4, D: 8, A: 4, Y: 2, P: 1, Z: 1 };
const alignments: Record<string, number> = { F: 4, H: 2, E: 4, D: 8, A: 4, Y: 2 };

function unquote(body: string) {
  return body.replace(/''/g, "'").replace(/&&/g, "&");
}

function decimalDigits(text: string) {
  const match = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(text.trim());
  if (!match || !(match[2] + (match[3] ?? ""))) throw new Error(`invalid decimal value ${text}`);
  return { negative: match[1] === "-", digits: (match[2] + (match[3] ?? "")).replace(/^0+(?=\d)/, "") };
}

function packedLength(value: string) {
  return Math.floor(decimalDigits(value).digits.length / 2) + 1;
}

export function parseConstant(operand: string, evaluateAbsolute: (text: string) => number, isDS: boolean): Constant {
  let rest = operand;
  let duplication = 1;
  let match = /^\d+/.exec(rest);
  if (match) {
    duplication = Number(match[0]);
    rest = rest.slice(match[0].length);
  } else if (rest.startsWith("(")) {
    const close = matchingParen(rest, 0);
    duplication = evaluateAbsolute(rest.slice(1, close));
    rest = rest.slice(close + 1);
  }
  if (duplication < 0) throw new Error("negative duplication factor");
  const type = rest[0]?.toUpperCase();
  if (!type || !(type in defaultLengths)) throw new Error(`unknown constant type in ${operand}`);
  rest = rest.slice(1);
  let length: number | undefined;
  if (/^L/i.test(rest)) {
    rest = rest.slice(1);
    match = /^\d+/.exec(rest);
    if (match) {
      length = Number(match[0]);
      rest = rest.slice(match[0].length);
    } else if (rest.startsWith("(")) {
      const close = matchingParen(rest, 0);
      length = evaluateAbsolute(rest.slice(1, close));
      rest = rest.slice(close + 1);
    } else throw new Error(`missing length after L in ${operand}`);
    if (length < 1 || length > (type === "C" || type === "X" || type === "B" ? 256 : type === "P" || type === "Z" ? 16 : 8)) {
      throw new Error(`length ${length} invalid for type ${type}`);
    }
  }
  const values: string[] = [];
  let nominal: string | undefined;
  if (rest.startsWith("'")) {
    let end = 1;
    while (end < rest.length) {
      if (rest[end] === "'") {
        if (rest[end + 1] === "'") { end += 2; continue; }
        break;
      }
      end++;
    }
    if (end >= rest.length) throw new Error("unterminated constant");
    if (end !== rest.length - 1) throw new Error(`unexpected text after constant in ${operand}`);
    nominal = rest.slice(1, end);
    if (type === "A" || type === "Y") throw new Error(`type ${type} takes a parenthesized value`);
    if (type === "C") values.push(nominal);
    else values.push(...nominal.split(","));
  } else if (rest.startsWith("(")) {
    if (type !== "A" && type !== "Y") throw new Error(`type ${type} takes a quoted value`);
    const close = matchingParen(rest, 0);
    if (close !== rest.length - 1) throw new Error(`unexpected text after constant in ${operand}`);
    values.push(...splitOperands(rest.slice(1, -1)));
  } else if (rest) {
    throw new Error(`invalid constant ${operand}`);
  } else if (!isDS) {
    throw new Error(`DC ${operand} needs a value`);
  }

  let implicit = defaultLengths[type];
  if (values.length) {
    switch (type) {
      case "C": implicit = encode(unquote(values[0])).length; break;
      case "X": implicit = Math.ceil(values[0].replace(/\s/g, "").length / 2); break;
      case "B": implicit = Math.ceil(values[0].length / 8); break;
      case "P": implicit = packedLength(values[0]); break;
      case "Z": implicit = decimalDigits(values[0]).digits.length; break;
    }
  }
  if (type === "C" && values.length && implicit === 0 && length === undefined) throw new Error("empty character constant");
  return {
    type,
    duplication,
    length: length ?? Math.max(implicit, 1),
    explicitLength: length !== undefined,
    alignment: length === undefined ? alignments[type] ?? 1 : 1,
    values,
    nominal,
  };
}

function matchingParen(text: string, open: number) {
  let depth = 0;
  let quoted = false;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "'") quoted = !quoted;
    if (quoted) continue;
    if (text[i] === "(") depth++;
    else if (text[i] === ")" && --depth === 0) return i;
  }
  throw new Error("unbalanced parentheses");
}

/** Size of every value of the constant times duplication. */
function constantSize(constant: Constant) {
  const perValue = constant.type === "C" || constant.type === "X" || constant.type === "B" || !constant.values.length ? 1 : constant.values.length;
  return constant.duplication * constant.length * perValue;
}

function integerBytes(value: number, length: number) {
  const bytes: number[] = [];
  for (let i = length - 1; i >= 0; i--) bytes.push(Number((BigInt(value) >> BigInt(8 * i)) & 255n));
  return bytes;
}

function packedBytes(text: string, length: number) {
  const { negative, digits } = decimalDigits(text);
  const nibbles = [...digits].map(Number);
  nibbles.push(negative ? 0xd : 0xc);
  if (nibbles.length % 2) nibbles.unshift(0);
  if (nibbles.length / 2 > length) {
    nibbles.splice(0, nibbles.length - length * 2);
  }
  while (nibbles.length < length * 2) nibbles.unshift(0, 0);
  const bytes: number[] = [];
  for (let i = 0; i < nibbles.length; i += 2) bytes.push((nibbles[i] << 4) | nibbles[i + 1]);
  return bytes;
}

function zonedBytes(text: string, length: number) {
  const { negative, digits } = decimalDigits(text);
  const bytes = [...digits.padStart(length, "0").slice(-length)].map(digit => 0xf0 | Number(digit));
  bytes[bytes.length - 1] = (negative ? 0xd0 : 0xc0) | (bytes[bytes.length - 1] & 15);
  return bytes;
}

/** Encode one copy of a constant. `address` resolves A/Y values. */
function constantBytes(
  constant: Constant,
  evaluateValue: (text: string, offset: number) => Value,
  relocate: (offset: number, length: number, section: number) => void,
): number[] {
  const { type, length } = constant;
  const bytes: number[] = [];
  for (const raw of constant.values) {
    const start = bytes.length;
    switch (type) {
      case "C": {
        const text = encode(unquote(raw));
        const padded = text.slice(0, length);
        while (padded.length < length) padded.push(0x40);
        bytes.push(...padded);
        break;
      }
      case "X": {
        const digits = raw.replace(/\s/g, "");
        if (!/^[0-9A-F]*$/i.test(digits)) throw new Error(`invalid hexadecimal constant X'${raw}'`);
        const padded = digits.padStart(length * 2, "0").slice(-length * 2);
        for (let i = 0; i < padded.length; i += 2) bytes.push(parseInt(padded.slice(i, i + 2), 16));
        break;
      }
      case "B": {
        if (!/^[01]+$/.test(raw)) throw new Error(`invalid binary constant B'${raw}'`);
        const padded = raw.padStart(length * 8, "0").slice(-length * 8);
        for (let i = 0; i < padded.length; i += 8) bytes.push(parseInt(padded.slice(i, i + 8), 2));
        break;
      }
      case "F":
      case "H": {
        // An exponent scales by a power of ten, as in the book's F'1E3'.
        const match = /^([+-]?\d+)(?:E\+?(\d+))?$/i.exec(raw.trim());
        if (!match) throw new Error(`invalid ${type} constant ${raw}`);
        const value = Number(match[1]) * 10 ** Number(match[2] ?? 0);
        const limit = 2 ** (length * 8 - 1);
        if (value < -limit || value >= limit) throw new Error(`${type} constant ${raw} does not fit in ${length} bytes`);
        bytes.push(...integerBytes(value, length));
        break;
      }
      case "P":
        bytes.push(...packedBytes(raw, length));
        break;
      case "Z":
        bytes.push(...zonedBytes(raw, length));
        break;
      case "E":
      case "D": {
        const text = raw.trim();
        if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d+)?$/i.test(text)) throw new Error(`invalid ${type} constant ${raw}`);
        const word = fromDecimal(text, type === "D");
        const full = integerBytes(0, 8).map((_, i) => Number((word >> BigInt(56 - 8 * i)) & 255n));
        const natural = full.slice(0, type === "D" ? 8 : 4);
        bytes.push(...natural.slice(0, length));
        while (bytes.length - start < length) bytes.push(0);
        break;
      }
      case "A":
      case "Y": {
        const value = evaluateValue(raw, start);
        if (value.section) {
          if (length < 2) throw new Error(`relocatable ${type}-constant needs a length of at least 2`);
          relocate(start, length, value.section);
        }
        const limit = 2 ** (length * 8);
        if (!value.section && (value.value < -(limit / 2) || value.value >= limit)) {
          throw new Error(`value ${value.value} does not fit in ${length} bytes`);
        }
        bytes.push(...integerBytes(value.value, length));
        break;
      }
    }
  }
  return bytes;
}

// ---------------------------------------------------------------------------
// Assembly

export interface Emission {
  line: number;
  address: number;
  length: number;
}

export interface Assembly {
  deck: Uint8Array;
  module: ObjectModule;
  listing: string;
  emissions: Emission[];
  symbols: { name: string; value: number; length: number; section: string }[];
}

interface Section {
  id: number;
  name: string;
  dummy: boolean;
  location: number;
  highest: number;
  origin: number;
}

interface Item {
  statement: Statement;
  section: Section;
  address: number;
  length: number;
  /** Listing value for EQU and USING-like statements. */
  display?: number;
}

interface Literal {
  text: string;
  constant: Constant;
  address?: number;
  section?: Section;
  item?: Item;
}

const MAX_STATEMENTS = 20000;

export function assemble(source: string): Assembly {
  const original = readStatements(source);
  const symbols = new Map<string, SymbolEntry>();
  const sections: Section[] = [];
  const literals = new Map<string, Literal>();
  let pendingLiterals: Literal[] = [];
  const items: Item[] = [];
  const pendingEqus: { statement: Statement; item: Item }[] = [];
  let control: Section | undefined;
  let current: Section | undefined;
  let entryText: { text: string; statement: Statement } | undefined;
  let ended = false;

  const fail = (statement: Statement, error: unknown, token?: string): never => {
    if (error instanceof AssemblyDiagnostic) throw error;
    const detail = (error as Error).message;
    const text = statement.text[0];
    let column = statement.operandColumn;
    const found = token ? text.toUpperCase().indexOf(token.toUpperCase(), statement.operandColumn - 1) : -1;
    if (statement.generated) column = 1;
    else if (found >= 0) column = found + 1;
    else if (!statement.operands) column = statement.operationColumn;
    throw new AssemblyDiagnostic(statement.line, column, detail);
  };

  const symbolContext = (section: Section | undefined, address: number): Context => ({
    symbol: name => symbols.get(name),
    location: () => ({ value: address, section: section?.id ?? 0 }),
  });

  function sectionFor(statement: Statement) {
    if (!current) {
      control = current = { id: 1, name: "", dummy: false, location: 0, highest: 0, origin: 0 };
      sections.push(control);
    }
    return current;
  }

  function define(statement: Statement, name: string, value: number, section: number, length: number) {
    if (!symbolPattern.test(name)) fail(statement, new Error(`invalid symbol ${name}`), name);
    if (name.length > 8) fail(statement, new Error(`symbol ${name} is longer than 8 characters`), name);
    const key = name.toUpperCase();
    const previous = symbols.get(key);
    if (previous) fail(statement, new Error(`duplicate symbol ${name} (first defined on line ${previous.line})`), name);
    symbols.set(key, { value, section, length, line: statement.line });
  }

  function align(section: Section, boundary: number) {
    section.location = Math.ceil(section.location / boundary) * boundary;
  }

  function advance(section: Section, length: number) {
    section.location += length;
    section.highest = Math.max(section.highest, section.location);
    if (section.location > 0xffffff) throw new Error("location counter exceeds 24 bits");
  }

  function literalFor(statement: Statement, text: string): Literal {
    const key = text;
    let literal = literals.get(key);
    if (!literal) {
      const body = text.slice(1);
      const constant = parseConstant(body, value => evaluateAbsoluteNow(statement, value), false);
      if (constant.duplication === 0) throw new Error("literal with zero duplication factor");
      literal = { text, constant };
      literals.set(key, literal);
      pendingLiterals.push(literal);
    }
    return literal;
  }

  function evaluateAbsoluteNow(statement: Statement, text: string) {
    const section = current;
    const value = evaluate(text, symbolContext(section, section?.location ?? 0));
    if (value.section) throw new Error(`${text} must be absolute`);
    return value.value;
  }

  function flushLiterals(statement: Statement) {
    if (!pendingLiterals.length) return;
    const section = sectionFor(statement);
    if (section.dummy) fail(statement, new Error("literal pool inside a DSECT"));
    align(section, 8);
    // Doubleword-sized literals first, then fullword, halfword and the rest,
    // so the pool needs no padding between literals.
    const boundary = (literal: Literal) => {
      const size = constantSize(literal.constant);
      return [8, 4, 2].find(b => literal.constant.alignment === b || size % b === 0) ?? 1;
    };
    // Within a group, types aligned by nature (F, A, E, H, ...) come first.
    const natural = (literal: Literal) => (literal.constant.alignment === boundary(literal) ? 0 : 1);
    const sorted = [...pendingLiterals].sort((a, b) => boundary(b) - boundary(a) || natural(a) - natural(b));
    for (const literal of sorted) {
      align(section, literal.constant.alignment);
      literal.address = section.location;
      literal.section = section;
      const item: Item = {
        statement: { ...statement, label: undefined, operation: "LITERAL", operands: literal.text, text: [`${" ".repeat(9)}${literal.text}`], generated: true },
        section,
        address: section.location,
        length: constantSize(literal.constant),
      };
      literal.item = item;
      items.push(item);
      advance(section, item.length);
    }
    pendingLiterals = [];
  }

  // Pass 1: expand macros, assign locations and define symbols.
  const queue = [...original];
  let processed = 0;
  while (queue.length) {
    const statement = queue.shift()!;
    if (++processed > MAX_STATEMENTS) fail(statement, new Error("too many statements"));
    if (ended) fail(statement, new Error("statement after END"));
    const { operation, label } = statement;
    try {
      if (macros.has(operation)) {
        const expansion = readStatements(expandMacro(operation, label, statement.operands)).map(generated => ({
          ...generated,
          line: statement.line,
          generated: true,
        }));
        items.push({ statement, section: current ?? sectionFor(statement), address: current?.location ?? 0, length: 0 });
        queue.unshift(...expansion);
        continue;
      }
      const instruction = byMnemonic.get(operation);
      const extended = extendedByMnemonic.get(operation);
      if (instruction || extended) {
        const section = sectionFor(statement);
        const length = instruction?.length ?? (extended!.base === "BCR" ? 2 : 4);
        align(section, 2);
        if (label) define(statement, label, section.location, section.id, length);
        items.push({ statement, section, address: section.location, length });
        // Register literals in pass 1 so their pool position is known.
        for (const operand of splitOperands(statement.operands)) {
          if (operand.startsWith("=")) literalFor(statement, operand);
        }
        advance(section, length);
        continue;
      }
      switch (operation) {
        case "START":
        case "CSECT": {
          const fresh = !control;
          const section = control ?? sectionFor(statement);
          if (operation === "START") {
            if (!fresh && (section.highest > 0 || section.name)) throw new Error("START must come before any other statement");
            if (statement.operands) {
              section.location = evaluateAbsoluteNow(statement, statement.operands);
              align(section, 8);
              section.origin = section.highest = section.location;
            }
          }
          if (label) {
            const key = label.toUpperCase();
            if (section.name && section.name !== key) throw new Error("only one control section is supported");
            if (!section.name) {
              section.name = key;
              define(statement, label, section.location, section.id, 1);
            }
          }
          current = section;
          items.push({ statement, section: control, address: control.location, length: 0 });
          break;
        }
        case "DSECT": {
          if (!label) throw new Error("DSECT needs a name");
          const key = label.toUpperCase();
          let section = sections.find(candidate => candidate.dummy && candidate.name === key);
          if (!section) {
            section = { id: sections.length + 1, name: key, dummy: true, location: 0, highest: 0, origin: 0 };
            sections.push(section);
            define(statement, label, 0, section.id, 1);
          }
          current = section;
          items.push({ statement, section, address: section.location, length: 0 });
          break;
        }
        case "EQU": {
          const section = current ?? sectionFor(statement);
          const item: Item = { statement, section, address: section.location, length: 0 };
          items.push(item);
          if (!label) throw new Error("EQU needs a label");
          try {
            const [expression, lengthText] = splitOperands(statement.operands);
            const value = evaluate(expression, symbolContext(section, section.location));
            const length = lengthText ? evaluateAbsoluteNow(statement, lengthText) : value.section ? value.length ?? 1 : 1;
            define(statement, label, value.value, value.section, length);
            item.display = value.value;
          } catch (error) {
            if (!(error instanceof Undefined)) throw error;
            pendingEqus.push({ statement, item });
          }
          break;
        }
        case "DC":
        case "DS": {
          const section = sectionFor(statement);
          const operands = splitOperands(statement.operands);
          if (!operands.length) throw new Error(`${operation} needs an operand`);
          let first = true;
          for (const operand of operands) {
            const constant = parseConstant(operand, text => evaluateAbsoluteNow(statement, text), operation === "DS");
            if (operation === "DC" && section.dummy) {
              // DC in a DSECT only reserves space.
            }
            align(section, constant.alignment);
            if (first) {
              if (label) define(statement, label, section.location, section.id, constant.length);
              first = false;
            }
            const size = constantSize(constant);
            items.push({ statement: { ...statement, operands: operand }, section, address: section.location, length: size });
            advance(section, size);
          }
          break;
        }
        case "ORG": {
          const section = sectionFor(statement);
          if (label) define(statement, label, section.location, section.id, 1);
          if (!statement.operands) section.location = section.highest;
          else {
            const value = evaluate(statement.operands, symbolContext(section, section.location));
            if (value.section !== section.id) throw new Error("ORG operand must be in the current section");
            if (value.value < 0) throw new Error("ORG below zero");
            section.location = value.value;
            section.highest = Math.max(section.highest, value.value);
          }
          items.push({ statement, section, address: section.location, length: 0 });
          break;
        }
        case "CNOP": {
          const section = sectionFor(statement);
          const [byteText, boundaryText] = splitOperands(statement.operands);
          const byte = evaluateAbsoluteNow(statement, byteText ?? "");
          const boundary = evaluateAbsoluteNow(statement, boundaryText ?? "");
          if (![4, 8].includes(boundary) || byte % 2 || byte < 0 || byte >= boundary) throw new Error("invalid CNOP operands");
          align(section, 2);
          const start = section.location;
          let target = Math.floor(start / boundary) * boundary + byte;
          if (target < start) target += boundary;
          items.push({ statement, section, address: start, length: target - start });
          advance(section, target - start);
          if (label) define(statement, label, section.location, section.id, 1);
          break;
        }
        case "LTORG": {
          const section = sectionFor(statement);
          flushLiterals(statement);
          items.push({ statement, section, address: section.location, length: 0 });
          if (label) define(statement, label, section.location, section.id, 1);
          break;
        }
        case "USING":
        case "DROP":
        case "TITLE":
        case "EJECT":
        case "SPACE":
        case "PRINT": {
          const section = current ?? sectionFor(statement);
          items.push({ statement, section, address: section.location, length: 0 });
          break;
        }
        case "END": {
          const section = control ?? sectionFor(statement);
          current = section;
          flushLiterals(statement);
          if (statement.operands) entryText = { text: statement.operands, statement };
          items.push({ statement, section, address: section.location, length: 0 });
          ended = true;
          break;
        }
        default:
          throw new Error(`unknown operation ${statement.operation}`);
      }
    } catch (error) {
      fail(statement, error, error instanceof Undefined ? /symbol (\S+)/.exec((error as Error).message)?.[1] : undefined);
    }
  }
  if (!ended) {
    const last = original.at(-1);
    if (!last) throw new AssemblyDiagnostic(1, 1, "empty program");
    throw new AssemblyDiagnostic(last.line, 1, "missing END statement");
  }

  // Resolve EQUs that referred forward.
  for (let progress = true; pendingEqus.length && progress;) {
    progress = false;
    for (const pending of [...pendingEqus]) {
      const { statement, item } = pending;
      try {
        const [expression, lengthText] = splitOperands(statement.operands);
        const value = evaluate(expression, symbolContext(item.section, item.address));
        const length = lengthText ? evaluate(lengthText, symbolContext(item.section, item.address)).value : 1;
        define(statement, statement.label!, value.value, value.section, length);
        item.display = value.value;
        pendingEqus.splice(pendingEqus.indexOf(pending), 1);
        progress = true;
      } catch (error) {
        if (!(error instanceof Undefined)) fail(statement, error);
      }
    }
  }
  if (pendingEqus.length) {
    const { statement } = pendingEqus[0];
    try {
      evaluate(splitOperands(statement.operands)[0], symbolContext(undefined, 0));
    } catch (error) {
      fail(statement, error, /symbol (\S+)/.exec((error as Error).message)?.[1]);
    }
  }

  const section = control!;
  const origin = section.origin;

  // Pass 2: generate code.
  const memory = new Map<number, number>();
  const relocations: { address: number; length: number }[] = [];
  const emissions: Emission[] = [];
  const listingRows: { item: Item; bytes: number[]; addr1?: number; addr2?: number }[] = [];
  type Using = { register: number; base: number; section: number };
  let usings: Using[] = [];

  function resolve(statement: Statement, value: Value): { base: number; displacement: number } {
    if (!value.section) {
      if (value.value >= 0 && value.value <= 4095) return { base: 0, displacement: value.value };
      throw new Error(`displacement ${value.value} outside 0..4095`);
    }
    let best: { base: number; displacement: number } | undefined;
    for (const using of usings) {
      if (using.section !== value.section) continue;
      const displacement = value.value - using.base;
      if (displacement < 0 || displacement > 4095) continue;
      if (!best || displacement < best.displacement || (displacement === best.displacement && using.register > best.base)) {
        best = { base: using.register, displacement };
      }
    }
    if (!best) throw new Error("address is not covered by an active USING");
    return best;
  }

  function context(item: Item, address = item.address): Context {
    return {
      symbol: name => symbols.get(name),
      location: () => ({ value: address, section: item.section.id }),
      literal: text => {
        const literal = literals.get(text);
        if (!literal || literal.address === undefined) throw new Error(`literal ${text} has no pool`);
        return { value: literal.address, section: literal.section!.id, length: literal.constant.length };
      },
    };
  }

  function valueOf(item: Item, text: string) {
    return evaluate(text, context(item));
  }

  /** In a constant, * is the address of the value being assembled. */
  function valueAt(item: Item, address: number, text: string) {
    return evaluate(text, context(item, address));
  }

  function absolute(item: Item, text: string, low: number, high: number, what: string) {
    const value = valueOf(item, text);
    if (value.section) throw new Error(`${what} ${text} must be absolute`);
    if (value.value < low || value.value > high) throw new Error(`${what} ${text} outside ${low}..${high}`);
    return value.value;
  }

  const register = (item: Item, text: string) => absolute(item, text, 0, 15, "register");

  /** Encode a storage operand: returns the halfword B|D, the index or length field, and the effective address. */
  function storage(item: Item, operand: string, kind: "index" | "length" | "none", implicitLength?: (value: Value) => number) {
    // A literal such as =A(X) ends in a parenthesis that is not a base.
    const { expression, inner } = operand.startsWith("=") ? { expression: operand, inner: undefined } : splitAddress(operand);
    const value = valueOf(item, expression);
    let field = 0;
    let base: number;
    let displacement: number;
    if (inner) {
      if (kind === "none" && inner.length > 1) throw new Error(`index not allowed in ${operand}`);
      if (inner.length > 2) throw new Error(`too many parenthesized values in ${operand}`);
      const [first, second] = inner.length === 1 && kind === "none" ? ["", inner[0]] : inner;
      if (kind === "index" && first !== "") field = register(item, first);
      if (kind === "length") {
        if (first === "") throw new Error(`missing length in ${operand}`);
        field = absolute(item, first, 0, 256, "length");
      }
      if (second !== undefined && second !== "") {
        base = register(item, second);
        if (value.section) throw new Error(`explicit base with relocatable displacement in ${operand}`);
        if (value.value < 0 || value.value > 4095) throw new Error(`displacement ${value.value} outside 0..4095`);
        displacement = value.value;
      } else {
        ({ base, displacement } = resolve(item.statement, value));
      }
    } else {
      ({ base, displacement } = resolve(item.statement, value));
      if (kind === "length") field = implicitLength ? implicitLength(value) : value.length ?? 1;
    }
    return { word: (base << 12) | displacement, field, address: value.section ? value.value : undefined };
  }

  function encodeInstruction(item: Item, mnemonic: string, instruction: Instruction, shape: Shape, mask?: number) {
    const operands = splitOperands(item.statement.operands);
    const expect = (count: number) => {
      if (operands.length !== count) throw new Error(`${mnemonic} expects ${count} operand${count === 1 ? "" : "s"}`);
    };
    const op = instruction.opcode;
    let addr1: number | undefined;
    let addr2: number | undefined;
    let bytes: number[];
    switch (shape) {
      case "RR": expect(2); bytes = [op, (register(item, operands[0]) << 4) | register(item, operands[1])]; break;
      case "RRm":
        if (mask !== undefined) { expect(1); bytes = [op, (mask << 4) | register(item, operands[0])]; }
        else { expect(2); bytes = [op, (absolute(item, operands[0], 0, 15, "mask") << 4) | register(item, operands[1])]; }
        break;
      case "RR1": expect(1); bytes = [op, register(item, operands[0]) << 4]; break;
      case "RRi": expect(1); bytes = [op, absolute(item, operands[0], 0, 255, "SVC number")]; break;
      case "RX":
      case "RXm": {
        let first: number;
        let operand: string;
        if (mask !== undefined) { expect(1); first = mask; operand = operands[0]; }
        else {
          expect(2);
          first = shape === "RXm" ? absolute(item, operands[0], 0, 15, "mask") : register(item, operands[0]);
          operand = operands[1];
        }
        const { word, field, address } = storage(item, operand, "index");
        addr2 = address;
        bytes = [op, (first << 4) | field, word >> 8, word & 255];
        break;
      }
      case "RS": {
        expect(3);
        const { word, address } = storage(item, operands[2], "none");
        addr2 = address;
        bytes = [op, (register(item, operands[0]) << 4) | register(item, operands[1]), word >> 8, word & 255];
        break;
      }
      case "RSs": {
        expect(2);
        const { word, address } = storage(item, operands[1], "none");
        addr2 = address;
        bytes = [op, register(item, operands[0]) << 4, word >> 8, word & 255];
        break;
      }
      case "SI":
      case "SI0": {
        expect(shape === "SI" ? 2 : 1);
        const { word, address } = storage(item, operands[0], "none");
        addr1 = address;
        const immediate = shape === "SI" ? valueOf(item, operands[1]) : { value: 0, section: 0 };
        if (immediate.section) throw new Error("immediate operand must be absolute");
        if (immediate.value < 0 || immediate.value > 255) {
          if (immediate.value >= -128 && immediate.value < 0) immediate.value &= 255;
          else throw new Error(`immediate operand ${operands[1]} outside 0..255`);
        }
        bytes = [op, immediate.value, word >> 8, word & 255];
        break;
      }
      case "SS1": {
        expect(2);
        const first = storage(item, operands[0], "length");
        const second = storage(item, operands[1], "none");
        addr1 = first.address;
        addr2 = second.address;
        if (first.field > 256) throw new Error(`length ${first.field} outside 0..256`);
        bytes = [op, Math.max(first.field - 1, 0), first.word >> 8, first.word & 255, second.word >> 8, second.word & 255];
        break;
      }
      case "SS2": {
        expect(2);
        const first = storage(item, operands[0], "length");
        const second = storage(item, operands[1], "length");
        addr1 = first.address;
        addr2 = second.address;
        for (const length of [first.field, second.field]) {
          if (length > 16) throw new Error(`length ${length} outside 0..16`);
        }
        bytes = [op, (Math.max(first.field - 1, 0) << 4) | Math.max(second.field - 1, 0), first.word >> 8, first.word & 255, second.word >> 8, second.word & 255];
        break;
      }
    }
    return { bytes, addr1, addr2 };
  }

  function emit(item: Item, address: number, bytes: number[]) {
    if (item.section.dummy) return;
    bytes.forEach((byte, index) => memory.set(address + index, byte));
    if (bytes.length) emissions.push({ line: item.statement.line, address, length: bytes.length });
  }

  for (const item of items) {
    const { statement } = item;
    const { operation } = statement;
    try {
      const instruction = byMnemonic.get(operation);
      const extended = extendedByMnemonic.get(operation);
      if (instruction || extended) {
        if (item.section.dummy) throw new Error("instructions are not allowed in a DSECT");
        const definition = instruction ?? byMnemonic.get(extended!.base)!;
        const shape = extended ? (extended.base === "BCR" ? "RRm" : "RXm") : definition.shape;
        const { bytes, addr1, addr2 } = encodeInstruction(item, operation, definition, shape, extended?.mask);
        emit(item, item.address, bytes);
        listingRows.push({ item, bytes, addr1, addr2 });
        continue;
      }
      switch (operation) {
        case "DC":
        case "DS": {
          const constant = parseConstant(statement.operands, text => absolute(item, text, -(2 ** 31), 2 ** 31 - 1, "value"), operation === "DS");
          if (operation === "DS" || item.section.dummy) {
            listingRows.push({ item, bytes: [] });
            break;
          }
          const bytes: number[] = [];
          for (let copy = 0; copy < constant.duplication; copy++) {
            const offset = bytes.length;
            bytes.push(...constantBytes(constant, (text, at) => valueAt(item, item.address + offset + at, text), (at, length, target) => {
              // Only addresses in the control section move when it is loaded.
              if (target === section.id) relocations.push({ address: item.address + offset + at, length });
            }));
          }
          emit(item, item.address, bytes);
          listingRows.push({ item, bytes });
          break;
        }
        case "LITERAL": {
          const literal = literals.get(statement.operands)!;
          const constant = literal.constant;
          const bytes: number[] = [];
          for (let copy = 0; copy < constant.duplication; copy++) {
            const offset = bytes.length;
            bytes.push(...constantBytes(constant, (text, at) => valueAt(item, item.address + offset + at, text), (at, length, target) => {
              // Only addresses in the control section move when it is loaded.
              if (target === section.id) relocations.push({ address: item.address + offset + at, length });
            }));
          }
          emit(item, item.address, bytes);
          listingRows.push({ item, bytes });
          break;
        }
        case "CNOP": {
          const bytes: number[] = [];
          for (let i = 0; i < item.length; i += 2) bytes.push(0x07, 0x00);
          emit(item, item.address, bytes);
          listingRows.push({ item, bytes });
          break;
        }
        case "USING": {
          const [baseText, ...registers] = splitOperands(statement.operands);
          if (!baseText || !registers.length) throw new Error("USING needs a base address and a register");
          const base = valueOf(item, baseText);
          const numbers = registers.map(text => register(item, text));
          for (const [index, number] of numbers.entries()) {
            usings = usings.filter(using => using.register !== number);
            if (number !== 0) usings.push({ register: number, base: base.value + 4096 * index, section: base.section });
          }
          listingRows.push({ item, bytes: [], addr2: base.section ? base.value : undefined });
          break;
        }
        case "DROP": {
          const registers = splitOperands(statement.operands).map(text => register(item, text));
          if (!registers.length) usings = [];
          for (const number of registers) {
            if (!usings.some(using => using.register === number)) throw new Error(`register ${number} has no USING`);
            usings = usings.filter(using => using.register !== number);
          }
          listingRows.push({ item, bytes: [] });
          break;
        }
        default:
          listingRows.push({ item, bytes: [] });
      }
    } catch (error) {
      fail(statement, error, /(?:symbol|register|operand) (\S+)/.exec((error as Error).message)?.[1]);
    }
  }

  // Entry point.
  let entry = origin;
  if (entryText) {
    const endItem = items.find(item => item.statement === entryText!.statement)!;
    try {
      const value = valueOf(endItem, entryText.text);
      if (value.section !== section.id) throw new Error("END operand must be an address in the control section");
      entry = value.value;
    } catch (error) {
      fail(entryText.statement, error);
    }
  }

  // Text records: runs of consecutive bytes.
  const addresses = [...memory.keys()].sort((a, b) => a - b);
  const text: ObjectModule["text"] = [];
  for (const address of addresses) {
    const last = text.at(-1);
    if (last && last.address + last.bytes.length === address) last.bytes.push(memory.get(address)!);
    else text.push({ address, bytes: [memory.get(address)!] });
  }
  // The section length is rounded up to a doubleword, the unit the loader allocates.
  const length = Math.ceil((section.highest - origin) / 8) * 8;
  const module: ObjectModule = {
    name: section.name || "ES",
    origin,
    length,
    text,
    relocations: relocations.sort((a, b) => a.address - b.address),
    entry,
  };

  const symbolList = [...symbols.entries()].map(([name, entry]) => ({
    name,
    value: entry.value,
    length: entry.length,
    section: entry.section === 0 ? "ABS" : sections[entry.section - 1].name || "(PC)",
  })).sort((a, b) => a.name.localeCompare(b.name));

  return {
    deck: writeDeck(module),
    module,
    listing: formatListing(listingRows, items, symbolList),
    emissions,
    symbols: symbolList,
  };
}

function formatListing(
  rows: { item: Item; bytes: number[]; addr1?: number; addr2?: number }[],
  items: Item[],
  symbols: Assembly["symbols"],
) {
  const byItem = new Map(rows.map(row => [row.item, row]));
  const lines = ["  LOC  OBJECT CODE      ADDR1 ADDR2  STMT   SOURCE STATEMENT"];
  let statementNumber = 0;
  let lastStatement: Statement | undefined;
  for (const item of items) {
    const row = byItem.get(item);
    const { statement } = item;
    // A DC with several operands becomes several items sharing one source text;
    // the source is listed once. Constants show their first 8 bytes (PRINT NODATA).
    const sameSource = lastStatement !== undefined && statement.text === lastStatement.text;
    lastStatement = statement;
    const bytes = row?.bytes ?? [];
    const hexBytes = (part: number[]) => {
      const digits = part.map(byte => hex(byte, 2)).join("");
      return statement.operation === "DC" || statement.operation === "LITERAL" || statement.operation === "CNOP"
        ? digits.slice(0, 16)
        : digits.replace(/^(.{4})(.{4})?(.{4})?$/, (_, a, b, c) => [a, b, c].filter(Boolean).join(" "));
    };
    const hasLocation = !["EQU", "USING", "DROP", "TITLE", "EJECT", "SPACE", "PRINT", "END"].includes(statement.operation) &&
      !macros.has(statement.operation);
    const location = hasLocation ? hex(item.address, 6) : "      ";
    const object = hexBytes(bytes.slice(0, 8)).padEnd(16);
    const addr1 = row?.addr1 !== undefined ? hex(row.addr1, 5) : "     ";
    let addr2 = row?.addr2 !== undefined ? hex(row.addr2, 5) : "     ";
    if (statement.operation === "EQU" && item.display !== undefined) addr2 = hex(item.display, 5);
    if (sameSource) {
      if (bytes.length) lines.push(`${location} ${object} ${addr1} ${addr2}`.trimEnd());
    } else {
      statementNumber++;
      const marker = statement.generated ? "+" : " ";
      statement.text.forEach((text, index) => {
        const prefix = index === 0
          ? `${location} ${object} ${addr1} ${addr2} ${String(statementNumber).padStart(5)} ${marker}`
          : `${" ".repeat(6)} ${" ".repeat(16)} ${" ".repeat(5)} ${" ".repeat(5)} ${" ".repeat(5)} ${marker}`;
        lines.push(`${prefix}${text}`.trimEnd());
      });
    }
  }
  lines.push("", "SYMBOL    LENGTH  VALUE   SECTION");
  for (const symbol of symbols) {
    lines.push(`${symbol.name.padEnd(8)} ${String(symbol.length).padStart(7)}  ${hex(symbol.value, 6)}  ${symbol.section}`);
  }
  return lines.join("\n") + "\n";
}
