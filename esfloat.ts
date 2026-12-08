// Hexadecimal floating point as used by ЕС ЭВМ and System/360: a sign bit,
// a 7-bit characteristic in excess-64 notation (a power of 16), and a 24-bit
// (short) or 56-bit (long) fraction. Values are kept as 64-bit BigInts; a
// short value occupies the high 32 bits.

export const FRACTION_BITS = 56n;
const MASK56 = (1n << 56n) - 1n;

export interface Unpacked {
  sign: 0 | 1;
  exponent: number; // characteristic, 0..127 for a stored value
  fraction: bigint; // 56-bit fraction, with the short form's low 32 bits zero
}

export function unpack(word: bigint): Unpacked {
  return {
    sign: Number((word >> 63n) & 1n) as 0 | 1,
    exponent: Number((word >> 56n) & 0x7fn),
    fraction: word & MASK56,
  };
}

export function pack({ sign, exponent, fraction }: Unpacked): bigint {
  return (BigInt(sign) << 63n) | (BigInt(exponent & 0x7f) << 56n) | (fraction & MASK56);
}

export function toNumber(word: bigint) {
  const { sign, exponent, fraction } = unpack(word);
  const value = Number(fraction) / 2 ** 56 * 16 ** (exponent - 64);
  return sign ? -value : value;
}

/**
 * Convert a decimal constant such as "-99.9" or "1.5E-3" to hex float exactly,
 * rounding to the fraction width (a double has too few bits for long form).
 */
export function fromDecimal(text: string, long: boolean): bigint {
  const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:E([+-]?\d+))?$/i.exec(text.trim());
  if (!match || !(match[2] + (match[3] ?? ""))) throw new Error(`invalid floating-point constant ${text}`);
  const sign = match[1] === "-" ? 1 : 0;
  const digits = (match[2] || "0") + (match[3] ?? "");
  const scale = Number(match[4] ?? 0) - (match[3]?.length ?? 0);
  let numerator = BigInt(digits);
  let denominator = 1n;
  if (scale >= 0) numerator *= 10n ** BigInt(scale);
  else denominator = 10n ** BigInt(-scale);
  if (numerator === 0n) return sign ? 1n << 63n : 0n;
  // Find the exponent e with 1/16 <= value / 16^e < 1.
  let exponent = 64;
  while (numerator >= denominator) { denominator *= 16n; exponent++; }
  while (numerator * 16n < denominator) { numerator *= 16n; exponent--; }
  const bits = long ? 56n : 24n;
  const scaled = numerator << bits;
  let fraction = scaled / denominator;
  if ((scaled % denominator) * 2n >= denominator) fraction++;
  if (fraction >> bits) { fraction >>= 4n; exponent++; }
  if (exponent > 127 || exponent < 0) throw new Error(`floating-point constant ${text} out of range`);
  return pack({ sign, exponent, fraction: fraction << (56n - bits) });
}

/** Convert a JavaScript number to hex float, rounding to the given fraction width. */
export function fromNumber(value: number, long: boolean): bigint {
  if (!Number.isFinite(value)) throw new Error("floating-point constant out of range");
  if (value === 0) return Object.is(value, -0) ? 1n << 63n : 0n;
  const sign = value < 0 ? 1 : 0;
  let magnitude = Math.abs(value);
  let exponent = 64;
  while (magnitude >= 1) { magnitude /= 16; exponent++; }
  while (magnitude < 1 / 16) { magnitude *= 16; exponent--; }
  const bits = long ? 56 : 24;
  // magnitude is in [1/16, 1); scale exactly with powers of two.
  let fraction = BigInt(Math.round(magnitude * 2 ** bits));
  if (fraction >= 1n << BigInt(bits)) { fraction >>= 4n; exponent++; }
  if (exponent > 127 || exponent < 0) throw new Error("floating-point constant out of range");
  return pack({ sign, exponent, fraction: fraction << BigInt(56 - bits) });
}
