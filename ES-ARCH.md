# The simulated ЕС ЭВМ

The simulator runs problem-state programs for a ЕС ЭВМ (ЕС-1020 class)
machine, which is System/360 compatible. It runs one program under a small
stand-in for the ОС ЕС supervisor. There are no channels, no I/O
instructions and no interrupt handlers of the program's own.

## Processor

- **Registers.** 16 general registers of 32 bits and 4 floating-point
  registers (0, 2, 4, 6) of 64 bits.
- **PSW.** BC mode, shown as `FF05iiii ilcc+mask+address`:
  - `iiii` is the last interrupt code.
  - The second word holds the ILC (2 bits), the CC (2 bits), the program
    mask (4 bits) and a 24-bit instruction address.
  - The program mask starts at 0, so fixed-point overflow, decimal overflow,
    exponent underflow and significance raise no interrupt until SPM sets
    it.
- **Addressing.** Addresses are 24 bits; memory is 64 KiB. An address
  beyond memory raises an addressing exception (S0C5).
- **Alignment.** Alignment is checked as on the 360: a fullword operand of
  L, ST, A and so on must be on a word boundary, or the instruction raises
  a specification exception (S0C6).
- **Instruction set.** The full 360 problem-state set:
  - fixed point, logical, branching;
  - EX;
  - TR and TRT;
  - decimal (AP SP ZAP CP MP DP), PACK, UNPK, MVO, ED and EDMK;
  - short and long hex floating point.
  - Privileged instructions raise a privileged-operation exception (S0C2).
- **Floating point.** Arithmetic truncates with one guard digit as the
  hardware does. Short results keep 6 hex digits.
- **Program interrupts** end the run with an abend `S0Cx`, where x is the
  interrupt code: 1 operation, 2 privileged operation, 3 execute, 5 addressing, 6 specification,
  7 data, 8 fixed-point overflow, 9 fixed-point divide, A decimal overflow,
  B decimal divide, C exponent overflow, D exponent underflow, E
  significance, F floating-point divide.

## Memory map

| Address | Contents |
| --- | --- |
| `000100` | EXIT stub: `SVC 3`. R14 points here on entry. |
| `000108` | GET routine: `SVC 250; BR 14` |
| `000110` | PUT routine: `SVC 251; BR 14` |
| `000200` | 72-byte save area. R13 points here on entry. |
| `000280` | Parameter list: one address with the end bit, pointing at an empty PARM field. R1 points here on entry. |
| `001000` | The program, relocated from its object deck. R15 holds the entry point. |

The loader applies the deck's RLD entries, so A-type constants hold real
addresses.

## Supervisor services

| SVC | Service | Behaviour |
| --- | --- | --- |
| 3 | EXIT | Ends the program. The return code is R15. |
| 13 | ABEND | R1 holds the code. A user code `Unnnn` is in the low 12 bits; a system code `Sxxx` is in bits 8–19. |
| 19 | OPEN | R1 → list of words `opt,AL3(dcb)`; the last one has bit 0 set. Option X'0F' means output. Fills DCB+48 with the GET or PUT routine. |
| 20 | CLOSE | Same list. Clears DCB+48. |
| 35 | WTO | R1 → `AL2(length+4),AL2(0),text`. Writes one line. |
| 250 | GET | Move mode. R1 = DCB, R0 = area. Reads the next input line, ДКОИ-encoded, blank-padded to LRECL. At end of data it branches to EODAD, or abends S337 if there is none. |
| 251 | PUT | Move mode. R1 = DCB, R0 = area. Writes LRECL bytes as a line, trailing blanks removed. |

Any other SVC abends. Abends from the services:

- S001: GET or PUT on a DCB that is not open the right way.
- S013: OPEN with LRECL out of range.
- S337: end of data with no EODAD.

Every DCB reads the same input stream (stdin, or the playground's SYSIN
pane) and writes the same output stream; DDNAME is recorded but not used to
pick a file. With RECFM containing A, the first byte of each record is an
ASA control character:

- `0` writes one blank line first.
- `-` writes two blank lines first.
- Any other character writes none.

## DCB layout

The DCB macro generates 96 bytes. The simulator reads these fields:

| Offset | Field |
| --- | --- |
| +26 | DSORG (X'4000' for PS) |
| +32 | A(EODAD) |
| +36 | RECFM: X'80' F, X'10' B, X'04' A |
| +40 | DDNAME, 8 characters |
| +48 | Flags and the address of the GET or PUT routine, set by OPEN |
| +52 | MACRF: X'4800' GM, X'0048' PM |
| +62 | BLKSIZE |
| +82 | LRECL |

GET and PUT expand to `LA 1,dcb; LA 0,area; L 15,48(0,1); BALR 14,15`, as
in ОС ЕС.

## Character code

Character data is ДКОИ, from Appendix 2 of the book. It is EBCDIC with
Cyrillic letters in the places national variants used.

- Input text is encoded with characters that have no ДКОИ code replaced
  by `?`.
- A few characters are folded: Ё to Е, `^` to `¬`, `~` to `‾`. Capital Ъ
  shares code B7 with ъ, as Note 2 of the appendix allows.
- Output decodes ДКОИ back to Unicode.

## Assembler

- **Source layout.**
  - The name field starts in column 1, the operation follows after one or
    more blanks, then the operands.
  - A non-blank character in column 72 continues the statement on the next
    card, from column 16.
  - After a comma followed by a blank, the rest of a card is a remark.
  - Columns 73–80 are ignored.
- **Supported:**
  - START, CSECT, DSECT, END, USING, DROP, EQU, ORG, LTORG, CNOP, DC, DS;
  - TITLE, EJECT, SPACE, PRINT (accepted and ignored).
  - Constant types C X B F H P Z E D A Y, with duplication factors and
    length modifiers.
  - Literals.
  - Location counter `*`.
  - Length attribute `L'`.
- **Output.** An object deck in the standard 80-byte card format (z390
  can read it) and a listing.
- **System macros.** These are built in and expand into ordinary statements
  marked `+` in the listing: SAVE, RETURN, OPEN, CLOSE, GET, PUT, DCB, WTO,
  ABEND, YREGS.

## Deviations

- There is a single control section per program. External symbols (EXTRN,
  V-type constants) and linking several decks are not supported.
- The macro language (MACRO/MEND, SET symbols, AIF/AGO) is not implemented
  yet.
- Storage protection keys, the interval timer, and supervisor and I/O
  instructions are absent.
