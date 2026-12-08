# ЕС ЭВМ

An assembler, a simulator and a browser playground for the assembly
language of the ЕС ЭВМ (Единая система ЭВМ), the Soviet System/360-compatible
mainframes. The language follows З. П. Вострикова, [«Программирование на языке
ассемблера ЕС ЭВМ» (1981)](<Вострикова З.П., Программирование на языке ассемблера ЕС ЭВМ (1981).pdf>).

**Playground: <https://demin.ws/es-evm/>**

![ЕС ЭВМ Playground](docs/screenshot.jpg)

## What is here

| File | Purpose |
| --- | --- |
| `esassembler.ts` | Two-pass assembler: fixed card columns, USING/DROP, literals, DC/DS, DSECT, ORG, CNOP, EQU, listing |
| `esmacros.ts` | Built-in system macros: SAVE, RETURN, OPEN, CLOSE, GET, PUT, DCB, WTO, ABEND, YREGS |
| `esmachine.ts` | Problem-state simulator: every RR/RX/RS/SI/SS instruction, hex floating point, packed decimal, ED/EDMK, program interrupts, a small ОС ЕС supervisor |
| `esisa.ts` | Instruction table, extended branch mnemonics and a disassembler |
| `esobj.ts` | 80-byte object decks (ESD/TXT/RLD/END), readable by z390 |
| `esdkoi.ts` | ДКОИ (EBCDIC with Cyrillic) character code |
| `esfloat.ts` | Hex floating-point conversion |
| `esasm.ts`, `essim.ts` | Command-line assembler and simulator |
| `playground/` | Browser playground, bundled into `docs/` for GitHub Pages |
| `examples/` | Example programs |
| `tests/` | z390-generated fixtures and their generators |

[ES-ARCH.md](ES-ARCH.md) describes the simulated machine, the supervisor
services, the DCB layout and where the simulator departs from real hardware.

## Usage

The tools need [Bun](https://bun.sh); the recipes use [just](https://just.systems).

```sh
bun install
just assemble examples/hello.asm hello.obj --list   # deck plus listing on stdout
just run hello.obj                                  # prints Hello, EC!
just run examples/invoice.asm < examples/invoice.txt  # sources are assembled on the fly
just trace examples/gcd.asm                         # instruction trace on stderr
just test
just playground                                     # http://127.0.0.1:4174
```

`essim` reads records for GET from stdin, writes PUT and WTO output to stdout
and exits with the program's return code (13 after an abend, 124 when the
step limit is reached). `--regs` prints the registers at the end and
`--max-steps=N` changes the limit.

## Writing programs

Statements use the book's card layout: name in column 1, operation from
column 10, operands from column 16, a continuation mark in column 72. A
program is loaded at X'1000' with the usual ОС ЕС linkage: R13 points to a
save area, R14 to the return address, R15 to the entry point and R1 to the
parameter list. A minimal program:

```
HELLO    START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         WTO   'Привет, ЕС ЭВМ!'
         RETURN (14,12),RC=0
         END   HELLO
```

Record input and output go through DCBs, OPEN, GET, PUT and CLOSE as in
chapter 11 of the book; see `examples/invoice.asm`. In the playground the
SYSIN pane supplies the input cards, one per line.

## Examples

| Example | Shows |
| --- | --- |
| `hello.asm` | OPEN, PUT, CLOSE |
| `addtwo.asm` | the smallest program: L, A, ST |
| `sumarray.asm` | a loop over an array with an index register |
| `expression.asm` | the book's example 4.35 |
| `factorial.asm` | MR, CVD and ED |
| `invoice.asm` | Cyrillic cards, PACK, MP, AP, ED with thousands separators |
| `sqrt.asm` | long hex floating point, Newton's method |
| `upper.asm` | TR tables built at run time, EX of TRT |
| `sort.asm` | bubble sort with BXLE |
| `gcd.asm` | a subroutine with standard linkage and a parameter list |

## Verification

The assembler and the instruction semantics are checked against
[z390](https://github.com/z390development/z390): the instruction corpus
assembles to the same object deck byte for byte, and about 200 instruction
cases produce the same registers and condition codes. The few places where
z390 departs from the 360 (its 31-bit BALR linkage, decimal rounding in hex
floating point) are listed in `es.test.ts`. See [tests/README.md](tests/README.md)
to regenerate the fixtures.

## Not yet

The macro language (MACRO/MEND, SET symbols, AIF/AGO) is planned as a
second phase; only the built-in system macros above are available today.
