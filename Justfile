set positional-arguments

default:
    @just --list

# Assemble a source file. Pass an optional deck path and --list[=file].
assemble source *arguments:
    bun esasm.ts "$@"

# Run a deck or a source file. Pass simulator options after the program.
run program *options:
    bun essim.ts "$@"

# Run a program with instruction tracing on stderr.
trace program *options:
    program=$1; shift; bun essim.ts "$program" --trace "$@"

# Run the assembler, simulator and z390 comparison tests.
test:
    bun test

# Rebuild the browser bundles served from docs/.
build-playground:
    bun build playground/app.ts playground/worker.ts --target browser --loader .asm:text --loader .txt:text --outdir docs --minify

# Run the playground locally. Set PORT to choose another port.
playground: build-playground
    bun playground/serve.ts

# Run every example and print its output.
demo:
    #!/usr/bin/env sh
    set -eu
    for example in addtwo sumarray expression; do
        printf '== %s (result in storage; registers at exit)\n' "$example"
        bun essim.ts "examples/$example.asm" --regs
    done
    for example in hello factorial sqrt sort gcd; do
        printf '== %s\n' "$example"
        bun essim.ts "examples/$example.asm"
    done
    printf '== invoice\n'
    bun essim.ts examples/invoice.asm < examples/invoice.txt
    printf '== upper\n'
    bun essim.ts examples/upper.asm < examples/upper.txt
