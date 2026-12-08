import { assemble, AssemblyDiagnostic, directives, type Assembly } from "../esassembler";
import { toUnicode } from "../esdkoi";
import { toNumber } from "../esfloat";
import { byMnemonic, extendedByMnemonic, hex } from "../esisa";
import { LOAD_ADDRESS, Machine, MEMORY_SIZE } from "../esmachine";
import { macros } from "../esmacros";
import type { RunResult } from "./worker";
import addtwo from "../examples/addtwo.asm";
import expression from "../examples/expression.asm";
import factorial from "../examples/factorial.asm";
import gcd from "../examples/gcd.asm";
import hello from "../examples/hello.asm";
import invoice from "../examples/invoice.asm";
import invoiceInput from "../examples/invoice.txt";
import sort from "../examples/sort.asm";
import sqrt from "../examples/sqrt.asm";
import sumarray from "../examples/sumarray.asm";
import upper from "../examples/upper.asm";
import upperInput from "../examples/upper.txt";

interface Example {
  name: string;
  source: string;
  input: string;
}

const examples: Record<string, Example> = {
  hello: { name: "hello.asm", source: hello, input: "" },
  addtwo: { name: "addtwo.asm", source: addtwo, input: "" },
  sumarray: { name: "sumarray.asm", source: sumarray, input: "" },
  expression: { name: "expression.asm", source: expression, input: "" },
  factorial: { name: "factorial.asm", source: factorial, input: "" },
  invoice: { name: "invoice.asm", source: invoice, input: invoiceInput },
  sqrt: { name: "sqrt.asm", source: sqrt, input: "" },
  upper: { name: "upper.asm", source: upper, input: upperInput },
  sort: { name: "sort.asm", source: sort, input: "" },
  gcd: { name: "gcd.asm", source: gcd, input: "" },
};

interface SourceTab {
  id: string;
  name: string;
  source: string;
  input: string;
}

interface Workspace {
  tabs: SourceTab[];
  active: string;
}

interface CpuState {
  gpr: number[];
  fpr: string[];
  psw: string;
  cc: number;
}

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const sourceElement = get<HTMLTextAreaElement>("source");
const nameElement = get<HTMLInputElement>("file-name");
const inputElement = get<HTMLTextAreaElement>("input");
const outputElement = get("output");
const runElement = get<HTMLButtonElement>("run");
const errorButtonElement = get<HTMLButtonElement>("jump-error");
const diagnosticElement = get("diagnostic");
const runStatusElement = get("run-status");
const saveStatusElement = get("save-status");
const tabsElement = get("tabs");
const highlightElement = get("highlight");
const lineNumbersElement = get("line-numbers");
const editorElement = get("source-panel");
const scrollElement = get("memory-scroll");
const rowsElement = get("memory-rows");
const memoryViewElement = get("memory-view");
const listingElement = get("listing-view");
const memoryViewButtonElement = get<HTMLButtonElement>("view-memory");
const listingViewButtonElement = get<HTMLButtonElement>("view-listing");
const memoryJumpElement = get<HTMLFormElement>("memory-jump");
const resetMemoryElement = get<HTMLButtonElement>("reset-memory");
const loadInfoElement = get("load-info");
const pswElement = get("psw");
const ccElement = get("cc");
const gprElement = get("gpr");
const fprElement = get("fpr");
const followElement = get<HTMLInputElement>("follow");
const addressElement = get<HTMLInputElement>("address");
const examplesElement = get<HTMLSelectElement>("examples");
const themeElement = get<HTMLButtonElement>("theme");
const closeDialogElement = get<HTMLDialogElement>("close-tab-dialog");

const storageKey = "es-evm-playground.workspace.v1";
const themeKey = "es-evm-playground.theme";
const viewKey = "es-evm-playground.view";
let storageFailed = false;

function setTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  themeElement.setAttribute("aria-pressed", String(dark));
  themeElement.title = dark ? "Switch to light mode" : "Switch to dark mode";
  themeElement.firstElementChild!.textContent = dark ? "☀︎" : "☾";
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content =
    getComputedStyle(document.documentElement).getPropertyValue("--page").trim();
}

function loadWorkspace(): Workspace {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (saved && typeof saved === "object" && "tabs" in saved && "active" in saved && Array.isArray(saved.tabs)) {
      if (saved.tabs.every(tab => tab && ["id", "name", "source", "input"].every(field => typeof tab[field] === "string")) &&
          saved.tabs.some(tab => tab.id === saved.active)) return saved as Workspace;
    }
  } catch {
    storageFailed = true;
  }
  const tabs = ["hello", "invoice"].map(key => ({ id: crypto.randomUUID(), ...examples[key] }));
  return { tabs, active: tabs[0].id };
}

const workspace = loadWorkspace();
const active = () => workspace.tabs.find(tab => tab.id === workspace.active)!;
let assembled: { assembly: Assembly; memory: Uint8Array; cpu: CpuState; entry: number } | undefined;
let error: AssemblyDiagnostic | undefined;
let memory = new Uint8Array(MEMORY_SIZE);
let lastLoad: Uint8Array | undefined;
let selectedAddress = LOAD_ADDRESS;
let memoryMode = "Loaded program";
let worker: Worker | undefined;
let timeout: number | undefined;
let lineRanges = new Map<number, { address: number; length: number }>();
const addressLines = new Uint32Array(MEMORY_SIZE);
let linkedLine = 0;
let editorPointerY: number | undefined;
let hexPointer: { x: number; y: number } | undefined;
let pendingClose: SourceTab | undefined;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(workspace));
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
  saveStatusElement.textContent = storageFailed ? "Browser storage unavailable" : "Saved locally";
}

function uniqueName(name: string, except?: string) {
  const base = name.trim() || "untitled.asm";
  const used = new Set(workspace.tabs.filter(tab => tab.id !== except).map(tab => tab.name.toLowerCase()));
  if (!used.has(base.toLowerCase())) return base;
  const extension = /\.[^.]+$/.exec(base);
  const stem = extension && extension.index > 0 ? base.slice(0, extension.index) : base;
  const suffix = stem === base ? "" : extension![0];
  let index = 1;
  while (used.has(`${stem}_${index}${suffix}`.toLowerCase())) index++;
  return `${stem}_${index}${suffix}`;
}

function renderTabs() {
  tabsElement.replaceChildren(...workspace.tabs.map(tab => {
    const itemElement = document.createElement("div");
    itemElement.className = tab.id === workspace.active ? "tab-item active" : "tab-item";
    itemElement.role = "presentation";
    const buttonElement = document.createElement("button");
    buttonElement.className = "tab";
    buttonElement.id = "tab-" + tab.id;
    buttonElement.type = "button";
    buttonElement.role = "tab";
    buttonElement.setAttribute("aria-controls", "source-panel");
    buttonElement.setAttribute("aria-selected", String(tab.id === workspace.active));
    buttonElement.tabIndex = tab.id === workspace.active ? 0 : -1;
    buttonElement.textContent = tab.name;
    buttonElement.addEventListener("click", () => openTab(tab));
    buttonElement.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const index = workspace.tabs.indexOf(tab);
      const count = workspace.tabs.length;
      const next = event.key === "Home" ? 0 : event.key === "End" ? count - 1 :
        (index + (event.key === "ArrowRight" ? 1 : -1) + count) % count;
      openTab(workspace.tabs[next]);
      get("tab-" + workspace.active).focus();
    });
    const closeElement = document.createElement("button");
    closeElement.type = "button";
    closeElement.id = "close-" + tab.id;
    closeElement.className = "close-tab";
    closeElement.textContent = "×";
    closeElement.setAttribute("aria-label", `Close ${tab.name}`);
    closeElement.addEventListener("click", () => {
      pendingClose = tab;
      closeDialogElement.returnValue = "";
      get("close-tab-message").textContent = `Close ${tab.name} and remove its saved contents from this browser?`;
      closeDialogElement.showModal();
    });
    itemElement.append(buttonElement, closeElement);
    return itemElement;
  }));
  editorElement.setAttribute("aria-labelledby", "tab-" + workspace.active);
  const chosenElement = get("tab-" + workspace.active);
  const visible = tabsElement.getBoundingClientRect();
  const bounds = chosenElement.parentElement!.getBoundingClientRect();
  if (bounds.left < visible.left) tabsElement.scrollLeft += bounds.left - visible.left;
  if (bounds.right > visible.right) tabsElement.scrollLeft += bounds.right - visible.right;
}

function stopRun() {
  worker?.terminate();
  worker = undefined;
  window.clearTimeout(timeout);
}

function setRunStatus(text: string, failed = false) {
  runStatusElement.textContent = text;
  runStatusElement.dataset.kind = failed ? "error" : "";
  runElement.disabled = !assembled || Boolean(worker);
  resetMemoryElement.disabled = Boolean(worker);
}

function openTab(tab: SourceTab) {
  stopRun();
  workspace.active = tab.id;
  sourceElement.value = tab.source;
  sourceElement.setSelectionRange(0, 0);
  sourceElement.scrollTop = sourceElement.scrollLeft = 0;
  nameElement.value = tab.name;
  inputElement.value = tab.input;
  outputElement.textContent = "";
  renderTabs();
  compile(true);
  setRunStatus("Ready");
  save();
}

function addTab(example?: Example) {
  const tab = {
    id: crypto.randomUUID(),
    name: uniqueName(example?.name ?? "untitled.asm"),
    source: example?.source ?? "",
    input: example?.input ?? "",
  };
  workspace.tabs.push(tab);
  openTab(tab);
  if (!example) {
    nameElement.focus();
    nameElement.select();
  }
}

closeDialogElement.addEventListener("close", () => {
  const tab = pendingClose;
  pendingClose = undefined;
  if (!tab || closeDialogElement.returnValue !== "close") return;
  const index = workspace.tabs.indexOf(tab);
  if (index < 0) return;
  workspace.tabs.splice(index, 1);
  if (!workspace.tabs.length) {
    addTab();
    return;
  }
  if (workspace.active === tab.id) openTab(workspace.tabs[Math.min(index, workspace.tabs.length - 1)]);
  else {
    renderTabs();
    save();
  }
  get("tab-" + workspace.active).focus();
});

// ---------------------------------------------------------------------------
// Fixed-column highlighting: name in column 1, operation, operands, remarks,
// continuation mark in column 72 and the sequence field in 73-80.

function styled(text: string, style: string) {
  const spanElement = document.createElement("span");
  spanElement.className = style;
  spanElement.textContent = text;
  return spanElement;
}

const operandToken = /([LTKNIS]'(?=[A-Z$#@_]))|((?:\d*[A-Z]{1,2}(?:L\d+)?)?'(?:[^']|'')*'?)|([A-Z$#@_][A-Z0-9$#@_]*)|(\d+)|(=)|(\*)|( )|([^])/giy;
const noOperands = new Set(["LTORG", "EJECT", "YREGS"]);

function operationKind(name: string) {
  const key = name.toUpperCase();
  if (byMnemonic.has(key) || extendedByMnemonic.has(key)) return "mnemonic";
  if (directives.has(key)) return "directive";
  if (macros.has(key)) return "macro";
  return "";
}

/** Highlight one card; returns whether the next card continues this statement. */
function highlightLine(text: string, line: number, continued: boolean): [HTMLDivElement, boolean] {
  const rowElement = document.createElement("div");
  rowElement.className = "code-line";
  if (line === error?.line) rowElement.classList.add("error-line");
  const body = text.slice(0, 71);
  const mark = text.slice(71, 72);
  const sequence = text.slice(72);
  const errorColumn = line === error?.line ? error.column : 0;
  const pieces: [string, string][] = [];
  const add = (value: string, kind: string) => { if (value) pieces.push([value, kind]); };

  if (!continued && /^(\*|\.\*)/.test(body)) add(body, "comment");
  else {
    let at = 0;
    if (!continued) {
      const label = /^[^ ]*/.exec(body)![0];
      add(label, "label");
      at = label.length;
      const gap = /^ */.exec(body.slice(at))![0];
      add(gap, "");
      at += gap.length;
      const operation = /^[^ ]*/.exec(body.slice(at))![0];
      add(operation, operationKind(operation));
      at += operation.length;
      if (noOperands.has(operation.toUpperCase())) {
        add(body.slice(at), "comment");
        at = body.length;
      }
      const space = /^ */.exec(body.slice(at))![0];
      add(space, "");
      at += space.length;
    } else {
      const space = /^ */.exec(body)![0];
      add(space, "");
      at = space.length;
    }
    operandToken.lastIndex = at;
    let match: RegExpExecArray | null;
    while (at < body.length && (match = operandToken.exec(body))) {
      if (match[7]) break;
      const [value] = match;
      const kind = match[1] || match[6] ? "indirect" : match[2] ? "string" : match[4] || match[5] ? "literal" : "";
      add(value, kind);
      at = operandToken.lastIndex;
    }
    add(body.slice(at), "comment");
  }
  add(mark, "continuation");
  add(sequence, "comment");

  let column = 1;
  for (const [value, kind] of pieces) {
    const hit = errorColumn >= column && errorColumn < column + value.length;
    const style = hit ? `${kind} error-token`.trim() : kind;
    rowElement.append(style ? styled(value, style) : document.createTextNode(value));
    column += value.length;
  }
  return [rowElement, mark !== "" && mark !== " "];
}

function syncEditor() {
  highlightElement.style.transform = `translate(${-sourceElement.scrollLeft}px, ${-sourceElement.scrollTop}px)`;
  lineNumbersElement.style.transform = `translateY(${-sourceElement.scrollTop}px)`;
}

function renderEditor() {
  const lines = sourceElement.value.split("\n");
  const code = document.createDocumentFragment();
  const numbers = document.createDocumentFragment();
  let continued = false;
  for (let index = 0; index < lines.length; index++) {
    const [rowElement, next] = highlightLine(lines[index], index + 1, continued);
    continued = next;
    code.append(rowElement);
    const numberElement = document.createElement("div");
    numberElement.textContent = String(index + 1);
    if (index + 1 === error?.line) numberElement.className = "error-line";
    numbers.append(numberElement);
  }
  lineNumbersElement.replaceChildren(numbers);
  highlightElement.replaceChildren(code);
  syncEditor();
}

// ---------------------------------------------------------------------------
// Source ↔ memory linking

function markLine(line: number, marked: boolean) {
  highlightElement.children[line - 1]?.classList.toggle("linked-line", marked);
  lineNumbersElement.children[line - 1]?.classList.toggle("linked-line", marked);
}

function paintLinkedBytes() {
  for (const byteElement of rowsElement.querySelectorAll(".linked-byte")) byteElement.classList.remove("linked-byte");
  if (!linkedLine) return;
  for (const byteElement of rowsElement.querySelectorAll(`[data-source-line="${linkedLine}"]`)) byteElement.classList.add("linked-byte");
}

const rowHeight = () => parseFloat(getComputedStyle(rowsElement).getPropertyValue("--row"));

function linkLine(line: number, origin: "source" | "hex") {
  const range = followElement.checked ? lineRanges.get(line) : undefined;
  const next = range ? line : 0;
  if (next === linkedLine) return;
  markLine(linkedLine, false);
  linkedLine = next;
  markLine(linkedLine, true);
  paintLinkedBytes();
  if (!range) return;

  if (origin === "source") {
    const height = rowHeight();
    const first = Math.floor(range.address / 16) * height;
    const last = (Math.floor((range.address + range.length - 1) / 16) + 1) * height;
    if (first < scrollElement.scrollTop || last > scrollElement.scrollTop + scrollElement.clientHeight) {
      scrollElement.scrollTop = first < scrollElement.scrollTop || last - first > scrollElement.clientHeight ? first : last - scrollElement.clientHeight;
      renderMemory();
    }
  } else {
    const style = getComputedStyle(sourceElement);
    const height = parseFloat(style.lineHeight);
    const top = parseFloat(style.paddingTop) + (line - 1) * height;
    if (top < sourceElement.scrollTop || top + height > sourceElement.scrollTop + sourceElement.clientHeight) {
      sourceElement.scrollTop = Math.max(0, top - sourceElement.clientHeight / 2);
      syncEditor();
    }
  }
}

function linkAtEditorPointer() {
  if (editorPointerY === undefined) return;
  const style = getComputedStyle(sourceElement);
  const y = editorPointerY - sourceElement.getBoundingClientRect().top + sourceElement.scrollTop - parseFloat(style.paddingTop);
  linkLine(Math.floor(y / parseFloat(style.lineHeight)) + 1, "source");
}

function linkAtHexPointer() {
  if (!hexPointer) return;
  const target = document.elementFromPoint(hexPointer.x, hexPointer.y);
  const byteElement = target?.closest<HTMLElement>("[data-source-line]");
  linkLine(Number(byteElement?.dataset.sourceLine ?? 0), "hex");
}

function showCursor() {
  const before = sourceElement.value.slice(0, sourceElement.selectionStart);
  get("cursor").textContent = `Ln ${before.split("\n").length}, Col ${before.length - before.lastIndexOf("\n")}`;
}

// ---------------------------------------------------------------------------
// Registers and memory

function floatText(word: string) {
  const value = toNumber(BigInt("0x" + word));
  if (value === 0) return "0";
  const text = Math.abs(value) >= 1e-4 && Math.abs(value) < 1e10 ? String(Number(value.toPrecision(10))) : value.toExponential(6);
  return text;
}

function showCpu(state?: CpuState) {
  const base = assembled?.cpu;
  pswElement.textContent = state ? state.psw : "—";
  ccElement.textContent = state ? String(state.cc) : "—";
  gprElement.replaceChildren(...Array.from({ length: 16 }, (_, index) => {
    const value = state?.gpr[index];
    const cellElement = document.createElement("span");
    cellElement.append(styled(`R${String(index).padEnd(2)} `, "cpu-name"));
    const valueElement = styled(value === undefined ? "--------" : hex(value, 8), "");
    if (value !== undefined && base && state !== base && value !== base.gpr[index]) valueElement.className = "changed";
    cellElement.append(valueElement);
    if (value !== undefined) cellElement.title = `R${index} = ${value.toLocaleString()}`;
    return cellElement;
  }));
  fprElement.replaceChildren(...Array.from({ length: 4 }, (_, index) => {
    const word = state?.fpr[index];
    const cellElement = document.createElement("span");
    cellElement.append(styled(`F${index * 2} `, "cpu-name"));
    const valueElement = styled(word ? `${word.slice(0, 8)} ${word.slice(8)}` : "-------- --------", "");
    if (word && base && state !== base && word !== base.fpr[index]) valueElement.className = "changed";
    cellElement.append(valueElement);
    if (word) cellElement.append(styled(` ≈ ${floatText(word)}`, "cpu-name"));
    return cellElement;
  }));
}

const printable = (value: number) => (value >= 0x40 && toUnicode[value]) || (value === 0x40 ? " " : ".");

function renderMemory() {
  const height = rowHeight();
  const first = Math.max(0, Math.floor(scrollElement.scrollTop / height) - 2);
  const last = Math.min(MEMORY_SIZE / 16, first + Math.ceil(scrollElement.clientHeight / height) + 5);
  const fragment = document.createDocumentFragment();
  for (let row = first; row < last; row++) {
    const start = row * 16;
    const lineElement = document.createElement("div");
    lineElement.className = "memory-row";
    lineElement.style.top = `${row * height}px`;
    if (selectedAddress >= start && selectedAddress < start + 16) lineElement.classList.add("selected");
    const locationElement = document.createElement("span");
    locationElement.textContent = hex(start, 6);
    const bytesElement = document.createElement("span");
    let characters = "";
    for (let offset = 0; offset < 16; offset++) {
      const address = start + offset;
      const value = memory[address];
      if (offset) bytesElement.append(" ");
      const changed = assembled && value !== assembled.memory[address];
      const byteElement = styled(hex(value, 2), changed ? "changed" : value === 0 ? "zero" : "");
      if (addressLines[address]) byteElement.dataset.sourceLine = String(addressLines[address]);
      byteElement.title = hex(address, 6);
      bytesElement.append(byteElement);
      characters += printable(value);
    }
    const decodedElement = document.createElement("span");
    decodedElement.textContent = characters;
    lineElement.append(locationElement, bytesElement, decodedElement);
    fragment.append(lineElement);
  }
  rowsElement.replaceChildren(fragment);
  paintLinkedBytes();
  get("memory-state").textContent = memoryMode;
  resetMemoryElement.hidden = !assembled || memory === assembled.memory;
}

function jump(address: number) {
  selectedAddress = address;
  scrollElement.scrollTop = Math.max(0, (Math.floor(address / 16) - 2) * rowHeight());
  addressElement.value = hex(address, 6);
  renderMemory();
}

function renderListing(text: string) {
  const fragment = document.createDocumentFragment();
  for (const line of text.split("\n")) {
    const kind = /^\s+LOC\s+OBJECT CODE|^SYMBOL\s+LENGTH/.test(line) ? "heading" : /^.{34,44}\d \+/.test(line) ? "generated" : "";
    fragment.append(kind ? styled(line, kind) : document.createTextNode(line), "\n");
  }
  listingElement.replaceChildren(fragment);
}

function setView(view: "memory" | "listing") {
  const listing = view === "listing";
  memoryViewButtonElement.setAttribute("aria-selected", String(!listing));
  listingViewButtonElement.setAttribute("aria-selected", String(listing));
  memoryViewElement.hidden = listing;
  listingElement.hidden = !listing;
  memoryJumpElement.hidden = listing;
  try {
    localStorage.setItem(viewKey, view);
  } catch {
    // The choice still applies to the current page.
  }
  if (!listing) renderMemory();
}

// ---------------------------------------------------------------------------
// Assemble and run

function cpuOf(machine: Machine): CpuState {
  return {
    gpr: Array.from(machine.gpr),
    fpr: machine.fpr.map(value => value.toString(16).toUpperCase().padStart(16, "0")),
    psw: machine.psw(),
    cc: machine.cc,
  };
}

function compile(resetMemory = false) {
  error = undefined;
  linkedLine = 0;
  addressLines.fill(0);
  lineRanges.clear();
  if (resetMemory) {
    lastLoad = undefined;
    memory = new Uint8Array(MEMORY_SIZE);
  }
  try {
    const assembly = assemble(sourceElement.value);
    const machine = new Machine().load(assembly.deck);
    const loaded = machine.memory;
    const state = cpuOf(machine);
    assembled = { assembly, memory: loaded, cpu: state, entry: machine.entry };
    const origin = assembly.module.origin;
    lineRanges = new Map();
    for (const { line, address, length } of assembly.emissions) {
      const start = LOAD_ADDRESS + address - origin;
      if (start < 0 || start + length > MEMORY_SIZE) continue;
      addressLines.fill(line, start, start + length);
      const range = lineRanges.get(line);
      if (!range) lineRanges.set(line, { address: start, length });
      else {
        const end = Math.max(range.address + range.length, start + length);
        range.address = Math.min(range.address, start);
        range.length = end - range.address;
      }
    }
    memory = loaded;
    memoryMode = "Loaded program";
    showCpu(state);
    renderListing(assembly.listing);
    diagnosticElement.dataset.kind = "ok";
    diagnosticElement.textContent = `${assembly.module.length.toLocaleString()} bytes · ${assembly.module.name || "(private)"} loaded at ${hex(LOAD_ADDRESS, 6)} · entry ${hex(machine.entry, 6)}`;
    loadInfoElement.textContent = `${hex(LOAD_ADDRESS, 6)}–${hex(LOAD_ADDRESS + Math.max(assembly.module.length, 1) - 1, 6)}`;
    if (!lastLoad) jump(machine.entry);
    lastLoad = loaded;
  } catch (failure) {
    assembled = undefined;
    showCpu();
    error = failure instanceof AssemblyDiagnostic ? failure : undefined;
    if (lastLoad) memory = lastLoad;
    memoryMode = lastLoad ? "Last successful assembly" : "Nothing loaded";
    diagnosticElement.dataset.kind = "error";
    diagnosticElement.textContent = error ? `Line ${error.line}, Col ${error.column} · ${error.detail}` : (failure as Error).message;
    loadInfoElement.textContent = "";
    if (resetMemory) {
      listingElement.textContent = "";
      jump(LOAD_ADDRESS);
    }
  }
  errorButtonElement.hidden = !error;
  runElement.disabled = !assembled || Boolean(worker);
  renderEditor();
  renderMemory();
  showCursor();
}

function showOutput(text: string, diagnostics: string[] = []) {
  outputElement.replaceChildren(text);
  if (diagnostics.length) outputElement.append(styled(diagnostics.join("\n") + "\n", "diagnostic"));
}

function runProgram() {
  if (!assembled || worker) return;
  outputElement.textContent = "";
  const activeWorker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
  worker = activeWorker;
  setRunStatus("Running…");
  activeWorker.onmessage = ({ data }: MessageEvent<RunResult>) => {
    if (worker !== activeWorker) return;
    stopRun();
    showOutput(data.output, data.diagnostics);
    memory = data.memory;
    showCpu(data);
    memoryMode = data.failed ? "Memory at the end of the run" : "After run";
    setRunStatus(`${data.outcome} · ${data.steps.toLocaleString()} instructions`, data.failed);
    renderMemory();
  };
  activeWorker.onerror = event => {
    event.preventDefault();
    if (worker !== activeWorker) return;
    stopRun();
    setRunStatus(event.message || "Unable to start the simulator", true);
  };
  timeout = window.setTimeout(() => {
    if (worker !== activeWorker) return;
    stopRun();
    setRunStatus("Execution timed out", true);
  }, 5000);
  activeWorker.postMessage({ deck: assembled.assembly.deck, input: inputElement.value });
}

// ---------------------------------------------------------------------------
// Events

get("add-tab").addEventListener("click", () => addTab());
setTheme(document.documentElement.dataset.theme === "dark");
themeElement.addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  setTheme(dark);
  try {
    localStorage.setItem(themeKey, dark ? "dark" : "light");
  } catch {
    // The switch still applies to the current page when storage is unavailable.
  }
});
examplesElement.addEventListener("change", () => {
  if (examplesElement.value) addTab(examples[examplesElement.value]);
  examplesElement.value = "";
});
nameElement.addEventListener("input", () => {
  active().name = uniqueName(nameElement.value, workspace.active);
  get("tab-" + workspace.active).textContent = active().name;
  get("close-" + workspace.active).setAttribute("aria-label", `Close ${active().name}`);
  save();
});
nameElement.addEventListener("blur", () => { nameElement.value = active().name; });
nameElement.addEventListener("keydown", event => { if (event.key === "Enter") nameElement.blur(); });
inputElement.addEventListener("input", () => {
  active().input = inputElement.value;
  save();
});
sourceElement.addEventListener("input", () => {
  stopRun();
  active().source = sourceElement.value;
  save();
  compile();
  setRunStatus(outputElement.textContent ? "Output from last run" : "Ready");
});
editorElement.addEventListener("pointermove", event => {
  if (event.pointerType === "touch") return;
  editorPointerY = event.clientY;
  linkAtEditorPointer();
});
editorElement.addEventListener("pointerleave", () => {
  editorPointerY = undefined;
  linkLine(0, "source");
});
sourceElement.addEventListener("scroll", () => {
  syncEditor();
  linkAtEditorPointer();
});
for (const event of ["keyup", "click", "select", "focus"]) sourceElement.addEventListener(event, showCursor);
sourceElement.addEventListener("keydown", event => {
  if (event.key !== "Tab" || event.shiftKey) return;
  // Tab moves to the next standard field: operation (10), operands (16), remarks (36).
  event.preventDefault();
  const start = sourceElement.selectionStart;
  const column = start - sourceElement.value.lastIndexOf("\n", start - 1);
  const stop = [10, 16, 36, 72].find(field => field > column) ?? column + 1;
  document.execCommand("insertText", false, " ".repeat(stop - column));
});
document.addEventListener("keydown", event => {
  if (!closeDialogElement.open && (event.metaKey || event.ctrlKey) && event.key === "Enter") {
    event.preventDefault();
    runProgram();
  }
});
errorButtonElement.addEventListener("click", () => {
  if (!error) return;
  const lines = sourceElement.value.split("\n");
  const start = lines.slice(0, error.line - 1).reduce((size, line) => size + line.length + 1, 0);
  const at = start + Math.min(error.column - 1, lines[error.line - 1]?.length ?? 0);
  sourceElement.focus();
  sourceElement.setSelectionRange(at, at);
  sourceElement.scrollTop = Math.max(0, (error.line - 3) * parseFloat(getComputedStyle(sourceElement).lineHeight));
  syncEditor();
  showCursor();
});
memoryJumpElement.addEventListener("submit", event => {
  event.preventDefault();
  const value = addressElement.value.trim().replace(/^(0x|x')/i, "").replace(/'$/, "");
  if (!/^[0-9a-f]{1,6}$/i.test(value) || parseInt(value, 16) >= MEMORY_SIZE) {
    addressElement.setCustomValidity("Enter an address from 000000 to 00FFFF.");
    addressElement.reportValidity();
    return;
  }
  jump(parseInt(value, 16));
});
addressElement.addEventListener("input", () => addressElement.setCustomValidity(""));
followElement.checked = false;
followElement.addEventListener("change", () => {
  if (!followElement.checked) linkLine(0, "hex");
});
resetMemoryElement.addEventListener("click", () => {
  if (!assembled || worker) return;
  memory = assembled.memory;
  showCpu(assembled.cpu);
  memoryMode = "Loaded program";
  renderMemory();
  scrollElement.focus({ preventScroll: true });
});
scrollElement.addEventListener("pointermove", event => {
  if (event.pointerType === "touch") return;
  hexPointer = { x: event.clientX, y: event.clientY };
  linkAtHexPointer();
});
scrollElement.addEventListener("pointerleave", () => {
  hexPointer = undefined;
  linkLine(0, "hex");
});
scrollElement.addEventListener("scroll", () => {
  renderMemory();
  linkAtHexPointer();
});
memoryViewButtonElement.addEventListener("click", () => setView("memory"));
listingViewButtonElement.addEventListener("click", () => setView("listing"));
new ResizeObserver(renderMemory).observe(scrollElement);
runElement.addEventListener("click", runProgram);

let savedView: string | null = null;
try {
  savedView = localStorage.getItem(viewKey);
} catch {
  // Default to the memory view.
}
openTab(active());
setView(savedView === "listing" ? "listing" : "memory");
