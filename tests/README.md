# z390 fixtures

[z390](https://github.com/z390development/z390), a portable HLASM-compatible
assembler and emulator, is the reference for these tests. Its output is
checked in, so `bun test` does not need z390. Regenerate the fixtures only
when `corpus.asm` or `semantics.ts` changes.

z390 runs in 31-bit mode with the 370 opcode table. Use `optable(370)`;
`optable(360-20)` lacks most instructions. In the commands below, `Z390`
is the z390 installation directory, and they run from the repository root.

## Instruction corpus

`corpus.asm` contains every instruction form and constant type. z390
assembles it into `corpus.z390.obj`. The test assembles the same source and
expects the identical deck: TXT, RLD, the section length and the entry
point.

```sh
cp tests/corpus.asm corpus.mlc
bash "$Z390/bash/asm" corpus.mlc 'optable(370)'
cp corpus.obj tests/corpus.z390.obj
bun esasm.ts tests/corpus.asm corpus.es.obj
bun tests/compare-deck.ts corpus.es.obj tests/corpus.z390.obj    # prints "identical"
```

z390 pads an odd-length literal to a halfword in the pool, but HLASM does
not. The corpus therefore keeps one 1-byte literal only, at the end of its
group.

## Instruction semantics

`semantics.ts` generates a program of about 200 small cases. Each case:

- sets registers and storage;
- runs one instruction;
- records R1, R2, R3 and the condition code in a 16-byte entry.

Entries are written as 80-byte records to DDNAME=OUT. z390's raw output is
`semantics.z390.bin`.

```sh
bun tests/semantics.ts > semantics.mlc
OUT=$PWD/semantics.out bash "$Z390/bash/asmlg" semantics.mlc 'optable(370)'
cp semantics.out tests/semantics.z390.bin
bun tests/semantics-compare.ts tests/semantics.z390.bin    # lists the differing cases
```

The comparison lists each case where the results differ. A difference must be in
`knownDifferences` in `es.test.ts` with its explanation and the
hand-checked value. These are z390 behaviours that depart from the 360:

- BAL and BALR in 31-bit mode store the address without ILC and CC.
- Hex floating multiply and divide round through decimal instead of
  truncating. The truncated values were checked with an exact model.
- XI with a zero result sets CC 1.
- Exponent underflow with a zero result sets CC 2.
