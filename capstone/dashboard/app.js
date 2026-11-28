(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const info = window.STUDENT;
  const k = Number(info.rollNumber.slice(-2));
  const width = 16 * ((k % 4) + 1);
  const height = 20;
  const firstWord = 16384 + 32 * k;
  const lastWord = 16384 + 32 * (k + height - 1);
  const files = new Map();
  const urls = [];
  const screenshotFiles = ["CPU_test.png", "Memory_test.png", "ComputerAdd_test.png", "ComputerMax_test.png", "ComputerRect_test.png"];
  const chips = [
    ["cpu", "CPU.hdl", "The CPU separates A-instructions from C-instructions, loads the A and D registers, runs the ALU, writes memory when required, and updates the program counter when a jump condition is true."],
    ["memory", "Memory.hdl", "Memory connects RAM16K, screen memory and keyboard memory. Addresses 0–16383 use RAM16K, 16384–24575 use Screen, and address 24576 reads Keyboard."],
    ["computer", "Computer.hdl", "Computer connects ROM32K, CPU and Memory: the current program counter selects an instruction, and CPU memory reads and writes pass through Memory."]
  ];
  const tests = [["cpu", "CPU.tst"], ["memory", "Memory.tst"], ["computer", "Computer.tst"]];
  const programs = ["Add", "Max", "Rect", "Pong"];
  let pyodidePromise;
  let pyodide;
  let assembled = null;
  let emulator;
  let timer = 0;
  let paused = true;
  let heldKey = false;
  let buttonHeld = false;
  let selfTestPassed = readCheck("verified:self-test");
  let comparison = readCheck("verified:box-comparison") ? "exact" : "not-run";

  const escape = (text) => String(text).replace(/[&<>"']/g, (c) =>
    ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);

  async function getFile(name, required = false) {
    if (files.has(name)) return files.get(name);
    try {
      const response = await fetch(`data/${name}`);
      if (!response.ok) {
        files.set(name, null);
        if (required) throw new Error(`${name} is unavailable (${response.status}).`);
        return null;
      }
      const text = await response.text();
      files.set(name, text);
      return text;
    } catch (error) {
      if (required) throw error;
      return null;
    }
  }

  function values() {
    const data = {
      name: info.name, roll: info.rollNumber, k, mod3: k % 3, mod4: k % 4,
      width, words: width / 16, height, startRow: k, endRow: k + height - 1,
      lastCol: width - 1, lastWord: width / 16 - 1,
      startAddr: firstWord, endAddr: lastWord
    };
    $$("[data-bind]").forEach((el) => {
      if (Object.hasOwn(data, el.dataset.bind)) el.textContent = data[el.dataset.bind];
    });
    const mini = $(".mini-box");
    mini.style.top = `${k / 256 * 100}%`;
    mini.style.width = `${width / 512 * 100}%`;
    mini.style.height = `${height / 256 * 100}%`;
    $(".mini-tag").textContent = `row ${k} · ${width} × ${height} px`;
    $(".mini-screen").setAttribute("aria-label", `Screen 512 by 256 pixels with a ${width} by ${height} pixel box starting at row ${k}`);
    const brandLine = $(".brand small");
    brandLine.textContent = `${info.subject} · ${info.courseCode}`;
    const headerProfile = document.createElement("div");
    headerProfile.className = "header-profile";
    headerProfile.innerHTML = `<b>${escape(info.name)}</b><span>Roll ${escape(info.rollNumber)} · K = ${k} · ${escape(info.courseCode)}</span>`;
    $(".nav").insertAdjacentElement("beforebegin", headerProfile);
    const homeLead = $(".hero .lede");
    homeLead.textContent = "This individual capstone brings together your Hack CPU, memory and computer HDL, your two-pass Python assembler, and the keyboard-controlled Box program.";
    const homeIntro = $(".hero .eyebrow");
    homeIntro.textContent = `${info.course} · ${info.subject} · ${info.courseCode}`;
    $("#view-part-b .page-head .lede").textContent = "The real project assembler.py runs in pinned Pyodide 0.26.4. It records labels on its first pass and writes 16-bit Hack instructions on its second pass.";
    $("#view-part-b .note").textContent = "Preset files are loaded from data/. Official programs and comparison binaries appear when added there.";
    $(".under span").textContent = "Edit your assembly, then run the Python assembler.";
    $("#view-part-c .lede").textContent = "Executes data/Box.hack on a JavaScript Hack CPU. The canvas is painted directly from emulator SCREEN memory (RAM 16384..24575).";
    const sectionCaption = $(".sec-head p:last-child");
    if (sectionCaption) sectionCaption.textContent = "Explore the hardware, assembler and Box emulator built for this individual capstone.";
    const record = document.createElement("div");
    record.className = "student-record";
    record.innerHTML = [
      ["Student", info.name], ["Roll number", info.rollNumber], ["Course", info.course],
      ["Subject", info.subject], ["Teacher", info.teacher], ["University", info.university]
    ].map(([label, text]) => `<span><small>${escape(label)}</small><br><b>${escape(text)}</b></span>`).join("");
    $(".hero").insertAdjacentElement("afterend", record);
    const tbody = $(".kv tbody");
    tbody.insertAdjacentHTML("beforeend", `<tr><td>Last screen word (row ${k + height - 1})</td><td class="m">16384 + 32 × ${k + height - 1}</td><td class="m">${lastWord}</td></tr>`);
    const heading = $("#view-submission h2");
    heading.textContent = "Submission Checklist";
    const homeMarks = [...$$(".sec-head")].find((node) => /Three Pillars/i.test(node.textContent));
    if (homeMarks) {
      homeMarks.querySelector("h2").textContent = "The Three Parts of the Hack Machine";
      homeMarks.querySelector("p:last-child").textContent = "Hardware, software and an emulator bring this capstone together.";
    }
    const footer = $(".foot");
    footer.insertAdjacentHTML("beforeend", `<div><h5>Student contact</h5><div class="record"><span>Name: <b>${escape(info.name)}</b></span><span>Roll: <b>${escape(info.rollNumber)}</b></span><span>Course: <b>${escape(info.course)}</b></span><span>Teacher: <b>${escape(info.teacher)}</b></span></div></div>`);
    $("#view-submission .page-head .lede").textContent = "Tick off verified work and review what remains before submission. Unrun tests and missing evidence stay pending.";
    const footerSubtitle = $(".foot .mono");
    if (footerSubtitle) footerSubtitle.textContent = `${info.courseCode} · ${info.subject}`;
    $$(".foot li").forEach((item) => { if (/Viva/i.test(item.textContent)) item.remove(); });
  }

  function route() {
    const valid = ["home", "part-a", "part-b", "part-c", "submission"];
    const current = valid.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
    valid.forEach((name) => { $(`#view-${name}`).hidden = name !== current; });
    $$(".nav a").forEach((link) => link.classList.toggle("on", link.hash === `#${current}`));
    if (current === "part-b") loadPython().catch((error) => showAssemblerError(error));
    if (current === "part-c") startEmulator();
    else {
      pauseEmulator();
      if (emulator) setKeyboard();
    }
    window.scrollTo(0, 0);
  }

  function highlighted(source, language = "hdl") {
    return source.split("\n").map((line) => {
      const marker = language === "py" ? "#" : "//";
      const split = line.indexOf(marker);
      const code = split < 0 ? line : line.slice(0, split);
      const comment = split < 0 ? "" : line.slice(split);
      let html = escape(code);
      if (language === "hdl") html = html.replace(/\b(CHIP|IN|OUT|PARTS)\b/g, '<span class="k">$1</span>');
      if (language === "asm") html = html.replace(/^(\s*)(\([^)]*\))/, '$1<span class="l">$2</span>').replace(/(@[A-Za-z0-9_.$]+)/g, '<span class="a">$1</span>');
      if (language === "py") html = html.replace(/\b(def|class|import|from|return|if|else|elif|for|in|try|except|raise|while|and|or|not|with|as)\b/g, '<span class="k">$1</span>');
      return `<li><span>${html}${comment ? `<span class="c">${escape(comment)}</span>` : ""}</span></li>`;
    }).join("");
  }

  function readCheck(key) {
    try { return localStorage.getItem(`box-dashboard:${key}`) === "true"; }
    catch (error) { console.warn("Checklist storage unavailable:", error); return false; }
  }

  function saveCheck(key, on) {
    try { localStorage.setItem(`box-dashboard:${key}`, String(on)); }
    catch (error) { console.warn("Could not save checklist state:", error); }
  }

  async function renderPartA() {
    const panel = $("#chipMain");
    const tabHost = $("#chipTabs");
    let active = chips[0][0];
    async function showChip(id) {
      active = id;
      const [, file, description] = chips.find(([key]) => key === id);
      const source = await getFile(file, true);
      tabHost.innerHTML = chips.map(([key, name]) =>
        `<button type="button" role="tab" data-chip="${key}" class="${key === active ? "on" : ""}">${name}</button>`
      ).join("");
      panel.innerHTML = `<div class="cardhead"><span class="eyebrow">${escape(file)} · Project source</span><button class="btn dark" id="copyHdl" type="button">Copy HDL</button></div><h3 style="margin-top:10px">${escape(file.replace(".hdl", ""))}</h3><p class="lede">${escape(description)}</p><div class="codebox"><div class="codebar"><span><b>${escape(file)}</b></span><span>${source.split("\n").length} lines · loaded from data/</span></div><ol class="src">${highlighted(source)}</ol></div>`;
      $("#copyHdl").onclick = async () => {
        try { await navigator.clipboard.writeText(source); $("#copyHdl").textContent = "Copied"; }
        catch (error) { $("#copyHdl").textContent = `Copy failed: ${error.message}`; }
      };
      $("#chipHl").innerHTML = description.split(". ").slice(0, 4).map((text, index) => `<div><b>${index + 1}.</b>${escape(text)}.</div>`).join("");
    }
    tabHost.addEventListener("click", (event) => {
      const button = event.target.closest("[data-chip]");
      if (button) showChip(button.dataset.chip).catch(showPageError);
    });
    await showChip(active);
    const board = $("#board");
    const optional = await Promise.all(programs.map(async (name) =>
      [name, await getFile(`${name}.asm`), await getFile(`${name}.hack`)]
    ));
    const entries = [...tests.map(([id, name]) => ({ id, name, optional: false }))];
    optional.forEach(([name, asm, hack]) => {
      if (asm || hack) entries.push({ id: name.toLowerCase(), name: `${name} official program`, optional: true });
    });
    board.classList.add("test-record");
    board.innerHTML = entries.map(({ id, name, optional: isOptional }) =>
      `<label class="test-row"><input type="checkbox" data-test="${id}" ${readCheck(`test:${id}`) ? "checked" : ""}><span><b>${escape(name)}</b><small>${isOptional ? "Program assets are present in data/." : "Official Hardware Simulator test; tick only after you run it."}</small></span><strong class="${readCheck(`test:${id}`) ? "is-passed" : ""}">${readCheck(`test:${id}`) ? "Passed" : "Not run yet"}</strong></label>`
    ).join("");
    board.addEventListener("change", (event) => {
      const input = event.target.closest("[data-test]");
      if (!input) return;
      saveCheck(`test:${input.dataset.test}`, input.checked);
      const status = input.closest(".test-row").querySelector("strong");
      status.textContent = input.checked ? "Passed" : "Not run yet";
      status.classList.toggle("is-passed", input.checked);
      renderSubmission();
    });
    const evidence = document.createElement("section");
    evidence.className = "card";
    evidence.innerHTML = `<h3>Test screenshots</h3><p class="note">Upload actual Hardware Simulator results. These previews remain in memory and are not saved or sent anywhere.</p><div class="evidence-grid" id="evidence-grid"></div>`;
    $("#view-part-a").appendChild(evidence);
    const gallery = $("#evidence-grid");
    gallery.innerHTML = screenshotFiles.map((name) =>
      `<div class="evidence-card"><strong>${escape(name)}</strong><small>Expected: evidence/${escape(name)}</small><input type="file" accept="image/*" aria-label="Upload ${escape(name)}"><img alt="Preview of ${escape(name)}" hidden></div>`
    ).join("");
    $$("input[type=file]", gallery).forEach((input) => input.addEventListener("change", () => {
      const card = input.closest(".evidence-card");
      const file = input.files?.[0];
      if (!file) return;
      const old = card.dataset.url;
      if (old) URL.revokeObjectURL(old);
      const url = URL.createObjectURL(file);
      urls.push(url);
      card.dataset.url = url;
      const img = $("img", card);
      img.src = url;
      img.hidden = false;
      renderSubmission();
    }));
    $("#view-part-a").insertAdjacentHTML("beforeend", '<div class="red-note"><b>Verification boundary:</b> the HDL is verified by official Hardware Simulator tests, not by this site. The Part C screen is a JavaScript implementation of the standard Hack CPU spec.</div>');
  }

  async function loadPython() {
    if (pyodidePromise) return pyodidePromise;
    $("#asmStatus").className = "status";
    $("#asmStatus").textContent = "Loading Pyodide 0.26.4…";
    pyodidePromise = (async () => {
      try {
        if (!window.loadPyodide) {
          await new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
            script.onload = resolve;
            script.onerror = () => reject(new Error("Could not load Pyodide 0.26.4 from jsDelivr."));
            document.head.appendChild(script);
          });
        }
        pyodide = await window.loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/" });
        pyodide.FS.writeFile("/assembler.py", await getFile("assembler.py", true));
        await pyodide.runPythonAsync("import sys; sys.path.insert(0, '/'); import assembler");
        $("#asmStatus").className = "status ok";
        $("#asmStatus").textContent = "Python ready · assembler.py loaded";
        return pyodide;
      } catch (error) {
        pyodidePromise = null;
        $("#asmStatus").className = "status err";
        $("#asmStatus").textContent = `Python error: ${error.message}`;
        throw error;
      }
    })();
    return pyodidePromise;
  }

  function renderAssemblyOutput(result, outputCode) {
    const body = $("#outBody");
    const activeTab = $("#outTabs .on")?.dataset.t || "hack";
    $("#outTabs").innerHTML = [
      ["hack", "Machine code"], ["sym", "Symbol table"],
      ["py", "assembler.py"], ["warnings", "Warnings & output"]
    ].map(([key, label]) => `<button type="button" data-t="${key}" class="${activeTab === key ? "on" : ""}">${label}</button>`).join("");
    const officialButton = $("#downloadHack");
    if (officialButton) officialButton.disabled = !outputCode;
    const warnHtml = result.stdout ? `<ul class="warnlist">${result.stdout.split(/\r?\n/).filter(Boolean).map((line) => `<li>${escape(line)}</li>`).join("")}</ul>` : "";
    if (activeTab === "py") {
      body.innerHTML = `<ol class="src" style="max-height:none;padding:0">${highlighted(files.get("assembler.py") || "", "py")}</ol>`;
    } else if (activeTab === "warnings") {
      body.innerHTML = `<pre class="console-text">${escape([result.stdout, result.error ? `Error: ${result.error}` : ""].filter(Boolean).join("\n") || "No Python warnings or console output.")}</pre>`;
    } else if (activeTab === "sym") {
      const rows = Object.entries(result.symbols || {}).map(([symbol, entry]) =>
        `<tr><td>${escape(symbol)}</td><td>${escape(entry[0])}</td><td>${escape(entry[1])}</td></tr>`
      ).join("");
      body.innerHTML = `${warnHtml}<table class="symtab"><thead><tr><th>Symbol</th><th>Address</th><th>Kind</th></tr></thead><tbody>${rows || "<tr><td colspan=3>No labels or variables.</td></tr>"}</tbody></table>`;
    } else if (result.error) {
      body.innerHTML = `<div class="errbox">Error: ${escape(result.error)}</div>`;
    } else {
      const lines = outputCode.trim().split(/\r?\n/).filter(Boolean);
      body.innerHTML = `${warnHtml}${lines.map((line, address) => `<div class="hrow"><i>${address + 1}</i><code>${escape(line)}</code><s>${address}</s></div>`).join("")}`;
    }
    $("#asmStats").innerHTML = result.error
      ? `<span class="error-text">Assembly failed: ${escape(result.error)}</span>`
      : `<span>ROM instructions: <b>${outputCode.trim().split(/\r?\n/).filter(Boolean).length}</b></span><span>Python warnings: <b>${(result.stdout.match(/Warning:/g) || []).length}</b></span>`;
    $("#outTabs").onclick = (event) => {
      const button = event.target.closest("[data-t]");
      if (!button) return;
      $$("#outTabs button").forEach((item) => item.classList.toggle("on", item === button));
      renderAssemblyOutput(result, outputCode || "");
    };
  }

  async function assembleFromEditor() {
    const button = $("#assembleButton");
    button.disabled = true;
    $("#asmStatus").textContent = "Assembling with Python…";
    let result = { stdout: "", symbols: {}, error: "" };
    let code = "";
    try {
      const runtime = await loadPython();
      runtime.FS.writeFile("/input.asm", $("#asmEditor").value);
      await runtime.runPythonAsync(`
import contextlib, io, json
_out = io.StringIO()
_symbols = {}
_error = ""
with contextlib.redirect_stdout(_out), contextlib.redirect_stderr(_out):
    try:
        assembler.assemble("/input.asm", "/output.hack")
        with open("/input.asm") as _f:
            _lines = _f.readlines()
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            _instructions, _table = assembler.first_pass(_lines)
        _known = dict(_table)
        for _line in _lines:
            _clean = assembler.clean_line(_line)
            if _clean.startswith("(") and _clean.endswith(")"):
                _label = _clean[1:-1].strip()
                if _label in _table:
                    _symbols[_label] = [_table[_label], "label"]
        _next = [16]
        for _instruction in _instructions:
            if _instruction.startswith("@"):
                _symbol = _instruction[1:].strip()
                if _symbol and not _symbol.isdigit() and _symbol not in _known:
                    _known[_symbol] = _next[0]
                    _symbols[_symbol] = [_next[0], "variable"]
                    _next[0] += 1
    except Exception as _exc:
        _error = str(_exc)
_result_json = json.dumps({"stdout": _out.getvalue(), "symbols": _symbols, "error": _error})
`);
      const raw = runtime.runPython("_result_json");
      result = JSON.parse(typeof raw === "string" ? raw : raw.toString());
      if (!result.error) code = runtime.FS.readFile("/output.hack", { encoding: "utf8" });
      renderAssemblyOutput(result, code);
      if (result.error) {
        assembled = null;
        comparison = "not-run";
        $("#asmStatus").className = "status err";
        $("#asmStatus").textContent = `Error: ${result.error}`;
      } else {
        assembled = { code, program: $("#asmEditor").dataset.program || "" };
        const warnings = (result.stdout.match(/Warning:/g) || []).length;
        $("#asmStatus").className = warnings ? "status warn" : "status ok";
        $("#asmStatus").textContent = warnings ? `Assembled with ${warnings} warning${warnings === 1 ? "" : "s"}` : "Assembled cleanly";
        await compareOutput(assembled.program, code);
      }
    } catch (error) {
      result.error = error.message || String(error);
      result.stdout = $("#asmStatus").textContent.includes("Warning") ? $("#asmStatus").textContent : "";
      renderAssemblyOutput(result, "");
      $("#asmStatus").className = "status err";
      $("#asmStatus").textContent = `Error: ${result.error}`;
      assembled = null;
      comparison = "not-run";
      $("#comparisonOutput").textContent = "Comparison not run because assembly failed.";
    } finally {
      button.disabled = false;
      renderSubmission();
    }
  }

  async function compareOutput(program, code) {
    const output = $("#comparisonOutput");
    const official = program ? await getFile(`${program}.hack`) : null;
    if (official === null) {
      comparison = "missing";
      output.textContent = "Official comparison file not present; comparison not run.";
      return;
    }
    const mine = code.trim().split(/\r?\n/).filter(Boolean);
    const theirs = official.trim().split(/\r?\n/).filter(Boolean);
    const diffs = [];
    for (let i = 0; i < Math.max(mine.length, theirs.length); i++) {
      if (mine[i] !== theirs[i]) diffs.push(`line ${i + 1}: mine ${mine[i] ?? "(missing)"} | official ${theirs[i] ?? "(missing)"}`);
    }
    comparison = diffs.length ? "different" : "exact";
    saveCheck("verified:box-comparison", comparison === "exact");
    output.innerHTML = diffs.length
      ? `<b>${diffs.length} differing line${diffs.length === 1 ? "" : "s"}</b><pre>${escape(diffs.join("\n"))}</pre>`
      : `<b class="exact">Exact match</b> · ${mine.length} lines compared.`;
  }

  function download(name, text) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function setupAssembler() {
    const candidates = ["Box.asm", ...programs.map((name) => `${name}.asm`), "DuplicateLabelTest.asm"];
    const loaded = await Promise.all(candidates.map(async (name) => [name, await getFile(name)]));
    let activePreset = "Box.asm";
    const host = $("#presetBtns");
    host.innerHTML = loaded.filter(([, text]) => text !== null).map(([name]) =>
      `<button type="button" data-preset="${escape(name)}">${escape(name === "DuplicateLabelTest.asm" ? "Duplicate Label Test" : name)}</button>`
    ).join("");
    const setEditor = (name, source) => {
      activePreset = name;
      $("#asmEditor").value = source;
      $("#asmEditor").dataset.program = name.replace(/\.asm$/i, "");
      $("#lineCount").textContent = `${source.split("\n").length} lines`;
      $$("#presetBtns button").forEach((button) => button.classList.toggle("on", button.dataset.preset === name));
      assembled = null;
      if (name !== "Box.asm") {
        comparison = "not-run";
        $("#comparisonOutput").textContent = "Assemble to compare with the official output.";
      }
      $("#asmStatus").textContent = "Not run yet";
      $("#asmStatus").className = "status warn";
    };
    const comparisonBox = document.createElement("div");
    comparisonBox.id = "comparisonOutput";
    comparisonBox.className = "compare-box";
    comparisonBox.textContent = "Assemble to compare with the official output.";
    $(".outpanel").appendChild(comparisonBox);
    setEditor("Box.asm", await getFile("Box.asm", true));
    host.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-preset]");
      if (!button) return;
      setEditor(button.dataset.preset, await getFile(button.dataset.preset, true));
    });
    $("#asmEditor").addEventListener("input", () => {
      $("#lineCount").textContent = `${$("#asmEditor").value.split("\n").length} lines`;
      assembled = null;
      comparison = "not-run";
      $("#asmStatus").textContent = "Edited · assemble to run";
      $("#asmStatus").className = "status warn";
      renderSubmission();
    });
    const under = $(".under");
    under.insertAdjacentHTML("afterbegin", '<button class="btn dark" id="assembleButton" type="button">Assemble</button>');
    under.insertAdjacentHTML("beforeend", '<button class="btn ghost" id="downloadHack" type="button" disabled>Download .hack</button><button class="btn ghost" id="downloadPython" type="button">Download assembler.py</button>');
    const outputTabs = $("#outTabs");
    outputTabs.insertAdjacentHTML("beforeend", '<button type="button" data-t="warnings">Warnings &amp; output</button>');
    $("#assembleButton").addEventListener("click", assembleFromEditor);
    $("#downloadHack").addEventListener("click", () => {
      if (assembled) download(`${assembled.program || "output"}.hack`, assembled.code);
    });
    $("#downloadPython").addEventListener("click", async () => download("assembler.py", await getFile("assembler.py", true)));
    $("#resetPreset").addEventListener("click", async () => {
      const source = await getFile(activePreset, true);
      setEditor(activePreset, source);
    });
    $("#copyOut").addEventListener("click", async () => {
      const active = $("#outTabs .on")?.dataset.t;
      const text = active === "py" ? await getFile("assembler.py", true) : active === "hack" && assembled ? assembled.code : "";
      if (!text) { $("#asmStatus").textContent = "Nothing to copy yet."; return; }
      try { await navigator.clipboard.writeText(text); $("#copyOut").textContent = "Copied"; }
      catch (error) { $("#asmStatus").textContent = `Copy failed: ${error.message}`; }
    });
    await getFile("assembler.py", true);
  }

  function signed16(value) { return (value << 16) >> 16; }
  const comp = {
    "0101010": () => 0, "0111111": () => 1, "0111010": () => -1,
    "0001100": (d, a) => d, "0110000": (d, a) => a, "0001101": (d, a) => ~d,
    "0110001": (d, a) => ~a, "0001111": (d, a) => -d, "0110011": (d, a) => -a,
    "0011111": (d, a) => d + 1, "0110111": (d, a) => a + 1,
    "0001110": (d, a) => d - 1, "0110010": (d, a) => a - 1,
    "0000010": (d, a) => d + a, "0010011": (d, a) => d - a,
    "0000111": (d, a) => a - d, "0000000": (d, a) => d & a, "0010101": (d, a) => d | a,
    "1110000": (d, a, m) => m, "1110001": (d, a, m) => ~m, "1110011": (d, a, m) => -m,
    "1110111": (d, a, m) => m + 1, "1110010": (d, a, m) => m - 1,
    "1000010": (d, a, m) => d + m, "1010011": (d, a, m) => d - m,
    "1000111": (d, a, m) => m - d, "1000000": (d, a, m) => d & m, "1010101": (d, a, m) => d | m
  };

  class HackCpu {
    constructor(rom) { this.rom = rom; this.reset(); }
    reset() {
      this.ram = new Int16Array(32768);
      this.a = 0; this.d = 0; this.pc = 0; this.cycles = 0; this.dirty = true;
    }
    step() {
      const instruction = this.rom[this.pc] || 0;
      if ((instruction & 0x8000) === 0) {
        this.a = instruction & 0x7fff;
        this.pc = (this.pc + 1) & 0x7fff;
      } else {
        const oldA = this.a;
        const bits = ((instruction >> 6) & 0x7f).toString(2).padStart(7, "0");
        const operation = comp[bits];
        if (!operation) throw new Error(`Unknown comp bits: ${bits}`);
        const result = signed16(operation(this.d, oldA, this.ram[oldA & 0x7fff]));
        const dest = (instruction >> 3) & 7;
        if ((dest & 1) && (oldA & 0x7fff) !== 24576) {
          this.ram[oldA & 0x7fff] = result;
          if ((oldA & 0x7fff) >= 16384 && (oldA & 0x7fff) < 24576) this.dirty = true;
        }
        if (dest & 4) this.a = result;
        if (dest & 2) this.d = result;
        const jump = instruction & 7;
        const take = (jump === 1 && result > 0) || (jump === 2 && result === 0) ||
          (jump === 3 && result >= 0) || (jump === 4 && result < 0) ||
          (jump === 5 && result !== 0) || (jump === 6 && result <= 0) || jump === 7;
        this.pc = take ? oldA & 0x7fff : (this.pc + 1) & 0x7fff;
      }
      this.cycles += 1;
    }
  }

  function parseHack(text) {
    return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line, i) => {
      if (!/^[01]{16}$/.test(line)) throw new Error(`Invalid .hack instruction on line ${i + 1}.`);
      return Number.parseInt(line, 2);
    });
  }

  function paint() {
    const canvas = $("#screen");
    const context = canvas.getContext("2d", { alpha: false });
    const image = context.createImageData(512, 256);
    image.data.fill(255);
    for (let row = 0; row < 256; row += 1) {
      for (let word = 0; word < 32; word += 1) {
        const value = emulator.ram[16384 + row * 32 + word] & 0xffff;
        for (let bit = 0; bit < 16; bit += 1) {
          if (value & (1 << bit)) {
            const pixel = (row * 512 + word * 16 + bit) * 4;
            image.data[pixel] = 30; image.data[pixel + 1] = 5; image.data[pixel + 2] = 12;
          }
        }
      }
    }
    context.putImageData(image, 0, 0);
    emulator.dirty = false;
  }

  function makeMonitor() {
    const rows = [[firstWord, `Row ${k} · first word`], [firstWord + 32, `Row ${k + 1} · first word`], [lastWord, `Row ${k + height - 1} · last row`]];
    $("#memMon").innerHTML = rows.map(([address, label]) =>
      `<div class="memory-row"><b>RAM[${address}] <small>${escape(label)}</small></b><span id="memory-${address}">0 (erased)</span></div>`
    ).join("");
  }

  function updateCpuUi() {
    if (!emulator) return;
    $("#rPC").textContent = `PC = ${emulator.pc}`;
    $("#rA").textContent = `A = ${emulator.a}`;
    $("#rD").textContent = `D = ${emulator.d}`;
    $("#rK").textContent = `RAM[24576] = ${emulator.ram[24576]}`;
    $("#rI").textContent = (emulator.rom[emulator.pc] || 0).toString(2).padStart(16, "0");
    $("#cycles").textContent = `Cycle ${emulator.cycles.toLocaleString()}`;
    for (const address of [firstWord, firstWord + 32, lastWord]) {
      const value = emulator.ram[address];
      const node = $(`#memory-${address}`);
      if (node) node.textContent = value === -1 ? "-1 (black)" : value === 0 ? "0 (erased)" : String(value);
    }
    const pressed = emulator.ram[24576] !== 0;
    $("#keyLive").classList.toggle("held", pressed);
    $("#keyText").textContent = pressed ? "Key Pressed - Box Drawn" : "Key Released - Box Erased";
    if (emulator.dirty) paint();
  }

  async function loadBox() {
    const program = parseHack(await getFile("Box.hack", true));
    emulator = new HackCpu(program);
    updateCpuUi();
  }

  function pauseEmulator() {
    if (timer) clearInterval(timer);
    timer = 0;
    paused = true;
    if ($("#pauseBtn")) $("#pauseBtn").textContent = "Run";
  }

  function startEmulator() {
    if (!emulator) { loadBox().then(startEmulator).catch(showPageError); return; }
    if (timer) return;
    paused = false;
    if ($("#pauseBtn")) $("#pauseBtn").textContent = "Pause";
    let remainder = 0;
    timer = window.setInterval(() => {
      if (paused) return;
      remainder += Number($("#speed").value) / 60;
      const count = Math.floor(remainder);
      remainder -= count;
      try {
        for (let i = 0; i < count; i += 1) emulator.step();
        setKeyboard();
        updateCpuUi();
      } catch (error) { pauseEmulator(); showPageError(error); }
    }, 16);
  }

  function setKeyboard() {
    if (!emulator) return;
    emulator.ram[24576] = heldKey || buttonHeld ? 1 : 0;
  }

  async function runSelfTest() {
    const status = $("#selfTestResult");
    status.textContent = "Checking no-key, held-key and release behavior…";
    try {
      const cpu = new HackCpu(parseHack(await getFile("Box.hack", true)));
      const rows = Array.from({ length: height }, (_, row) => firstWord + row * 32);
      const advance = (n) => { for (let i = 0; i < n; i += 1) cpu.step(); };
      advance(12000);
      const erased = rows.every((address) => cpu.ram[address] === 0);
      cpu.ram[24576] = 1; advance(12000);
      const drawn = rows.every((address) => cpu.ram[address] === -1);
      cpu.ram[24576] = 0; advance(12000);
      const released = rows.every((address) => cpu.ram[address] === 0);
      selfTestPassed = erased && drawn && released;
      saveCheck("verified:self-test", selfTestPassed);
      status.textContent = `${selfTestPassed ? "PASS" : "FAIL"} · no key ${erased ? "PASS" : "FAIL"} · held ${drawn ? "PASS" : "FAIL"} · released ${released ? "PASS" : "FAIL"}`;
      status.className = selfTestPassed ? "self-test-result pass" : "self-test-result fail";
    } catch (error) {
      selfTestPassed = false;
      status.textContent = `FAIL · ${error.message}`;
      status.className = "self-test-result fail";
    }
    renderSubmission();
  }

  function setupEmulator() {
    makeMonitor();
    const controls = $(".controls");
    controls.insertAdjacentHTML("afterbegin", '<button class="btn dark" id="loadRunBtn" type="button">Load and Run Box.hack</button>');
    controls.insertAdjacentHTML("beforeend", '<button class="btn ghost" id="selfTestBtn" type="button">Run self-test</button>');
    controls.insertAdjacentHTML("afterend", '<p class="self-test-result" id="selfTestResult">Self-test not run yet.</p>');
    $("#speed").min = "1";
    $("#speed").max = "3000";
    $("#speed").step = "1";
    $("#speed").value = "800";
    $("#speedVal").textContent = "800 Hz";
    $("#speed").addEventListener("input", () => { $("#speedVal").textContent = `${$("#speed").value} Hz`; });
    $("#loadRunBtn").addEventListener("click", async () => {
      try { pauseEmulator(); await loadBox(); startEmulator(); $("#pauseBtn").textContent = "Pause"; }
      catch (error) { showPageError(error); }
    });
    $("#pauseBtn").textContent = "Pause";
    $("#pauseBtn").addEventListener("click", () => {
      if (paused) startEmulator(); else pauseEmulator();
      $("#pauseBtn").textContent = paused ? "Run" : "Pause";
    });
    $("#stepBtn").disabled = false;
    $("#stepBtn").addEventListener("click", async () => {
      try {
        if (!emulator) await loadBox();
        pauseEmulator();
        emulator.step();
        setKeyboard();
        updateCpuUi();
        window.setTimeout(() => { $("#pauseBtn").textContent = "Run"; }, 0);
      } catch (error) { showPageError(error); }
    });
    $("#resetBtn").addEventListener("click", () => {
      pauseEmulator();
      if (emulator) { emulator.reset(); updateCpuUi(); }
      window.setTimeout(() => { $("#pauseBtn").textContent = "Run"; }, 0);
      window.setTimeout(() => { $("#pauseBtn").textContent = "Run"; }, 500);
    });
    $("#selfTestBtn").addEventListener("click", runSelfTest);
    const hold = $("#holdBtn");
    hold.textContent = "HOLD TO PRESS KEY";
    hold.addEventListener("pointerdown", (event) => { event.preventDefault(); buttonHeld = true; hold.classList.add("down"); setKeyboard(); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => hold.addEventListener(name, () => { buttonHeld = false; hold.classList.remove("down"); setKeyboard(); }));
    window.addEventListener("keydown", (event) => {
      if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName) || ["Control", "Alt", "Meta"].includes(event.key)) return;
      heldKey = true;
      setKeyboard();
    });
    window.addEventListener("keyup", () => { heldKey = false; setKeyboard(); });
    window.addEventListener("blur", () => { heldKey = false; buttonHeld = false; setKeyboard(); });
    $("#buildCheck").textContent = "Run the Part B assembler to compare Box.asm with its committed Box.hack file. The emulator below loads data/Box.hack.";
    $("#boxSrc").innerHTML = "<li><span>Load Box.asm from the project data folder in Part B to inspect it.</span></li>";
    loadBox().catch(showPageError);
  }

  async function renderReportWarning() {
    const report = await getFile("Capstone_Report.md", true);
    const screenshotMissing = /\[Insert the actual CPU Emulator screenshot after testing here\.\]|No real box screenshot is available|Box_working\.png is not present/i.test(report);
    const mistakeMissing = /\[Write the actual mistake after testing\.\]/i.test(report);
    const box = document.createElement("div");
    box.className = "red-note";
    box.innerHTML = `<b>Report status:</b> ${screenshotMissing || mistakeMissing ? `Needs update — ${[screenshotMissing && "CPU Emulator screenshot", mistakeMissing && "mistake after testing"].filter(Boolean).join(" and ")} still missing.` : "Placeholders appear filled."} Screenshots must be genuine test results.`;
    $("#view-submission .page-head").insertAdjacentElement("afterend", box);
  }

  async function renderInventory() {
    const names = ["Box.asm", "Box.hack", "assembler.py", "CPU.hdl", "Memory.hdl", "Computer.hdl", "Add.asm", "Add.hack", "Max.asm", "Max.hack", "Rect.asm", "Rect.hack", "Pong.asm", "Pong.hack", "DuplicateLabelTest.asm", "Capstone_Report.md"];
    const statuses = await Promise.all(names.map(async (name) => [name, await getFile(name)]));
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `<h3>Dashboard file inventory</h3><div class="inventory-list">${statuses.map(([name, text]) => `<div><code>data/${escape(name)}</code><b class="${text === null ? "missing" : "present"}">${text === null ? "Missing" : "Present"}</b></div>`).join("")}</div>`;
    $("#view-submission").appendChild(card);
  }

  function renderSubmission() {
    const items = [
      ...tests.map(([key, name]) => ({ name: `Part A · ${name}`, done: readCheck(`test:${key}`), pending: "not run yet" })),
      { name: "Part B · Box.asm exactly matches data/Box.hack", done: comparison === "exact", pending: comparison === "not-run" ? "not run yet" : comparison === "missing" ? "official file missing" : "not matched" },
      { name: "Part C · emulator self-test", done: selfTestPassed, pending: "not run yet" },
      { name: `Part A screenshots · ${$$(".evidence-card img:not([hidden])").length}/${screenshotFiles.length}`, done: $$(".evidence-card img:not([hidden])").length === screenshotFiles.length, pending: "evidence not complete" }
    ];
    const host = $("#checklist");
    host.innerHTML = items.map((item) =>
      `<label class="${item.done ? "done" : ""}"><span>${escape(item.name)}</span><b class="submission-state ${item.done ? "is-passed" : ""}">${item.done ? "Complete" : escape(item.pending)}</b></label>`
    ).join("");
    $("#chkCount").textContent = `${items.filter((item) => item.done).length} of ${items.length} complete`;
    $("#chkBar").style.width = `${Math.round(items.filter((item) => item.done).length / items.length * 100)}%`;
  }

  function showAssemblerError(error) {
    $("#asmStatus").className = "status err";
    $("#asmStatus").textContent = `Error: ${error.message || error}`;
  }

  function showPageError(error) {
    console.error(error);
    const target = $("#selfTestResult") || $("#buildCheck");
    if (target) target.textContent = `Error: ${error.message || error}`;
  }

  async function start() {
    values();
    await renderPartA();
    await setupAssembler();
    setupEmulator();
    await renderReportWarning();
    await renderInventory();
    renderSubmission();
    window.addEventListener("hashchange", route);
    route();
  }

  start().catch(showPageError);
})();
