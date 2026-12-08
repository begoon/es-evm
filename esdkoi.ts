// ДКОИ, the ЕС ЭВМ character code (Vostrikova, Appendix 2). Latin letters,
// digits and punctuation sit where EBCDIC puts them; Cyrillic letters fill
// the gaps. Codes the table leaves empty decode as "·" and are not encodable.

const layout: [number, string][] = [
  [0x40, " "], [0x4a, "["], [0x4b, "."], [0x4c, "<"], [0x4d, "("], [0x4e, "+"], [0x4f, "!"],
  [0x50, "&"], [0x5a, "]"], [0x5b, "¤"], [0x5c, "*"], [0x5d, ")"], [0x5e, ";"], [0x5f, "¬"],
  [0x60, "-"], [0x61, "/"], [0x6a, "|"], [0x6b, ","], [0x6c, "%"], [0x6d, "_"], [0x6e, ">"], [0x6f, "?"],
  [0x76, "ю"], [0x77, "а"], [0x78, "б"], [0x79, "`"], [0x7a, ":"], [0x7b, "#"], [0x7c, "@"],
  [0x7d, "'"], [0x7e, "="], [0x7f, "\""],
  [0x80, "ц"], [0x81, "abcdefghi"], [0x8a, "дефгхи"],
  [0x90, "й"], [0x91, "jklmnopqr"], [0x9a, "клмноп"],
  [0xa0, "я"], [0xa1, "‾"], [0xa2, "stuvwxyz"], [0xaa, "рстужв"],
  [0xb0, "ьызшэщчъЮАБЦДЕФГ"],
  [0xc0, "{"], [0xc1, "ABCDEFGHI"], [0xca, "ХИЙКЛМ"],
  [0xd0, "}"], [0xd1, "JKLMNOPQR"], [0xda, "НОПЯРС"],
  [0xe0, "\\"], [0xe2, "STUVWXYZ"], [0xea, "ТУЖВЬЫ"],
  [0xf0, "0123456789"], [0xfa, "ЗШЭЩЧ"],
];

export const toUnicode: string[] = new Array(256).fill("");
for (const [start, text] of layout) [...text].forEach((char, i) => { toUnicode[start + i] = char; });

const fromUnicode = new Map<string, number>();
toUnicode.forEach((char, code) => { if (char) fromUnicode.set(char, code); });
// Note 2 of Appendix 2 allows the capital Ъ at B7 (shared with ъ); Ё and ё
// are absent from the table, so they fold to Е and е.
for (const [alias, char] of [["Ъ", "ъ"], ["Ё", "Е"], ["ё", "е"], ["^", "¬"], ["~", "‾"]]) {
  fromUnicode.set(alias, fromUnicode.get(char)!);
}

export function encodeChar(char: string) {
  return fromUnicode.get(char);
}

export function encode(text: string) {
  return [...text].map(char => {
    const code = fromUnicode.get(char);
    if (code === undefined) throw new Error(`character ${JSON.stringify(char)} has no ДКОИ code`);
    return code;
  });
}

export function decode(bytes: ArrayLike<number>, unknown = "·") {
  let text = "";
  for (let i = 0; i < bytes.length; i++) text += toUnicode[bytes[i]] || unknown;
  return text;
}

/** Encode host text leniently: characters outside ДКОИ become "?". */
export function encodeLenient(text: string) {
  return [...text].map(char => fromUnicode.get(char) ?? 0x6f);
}
