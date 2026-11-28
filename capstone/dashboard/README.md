# Box Emulator dashboard

A static, no-build dashboard based on the supplied `Hack Computer Lab(1).html`,
connected to the repository's real HDL, assembler, Box assembly and machine-code
files. Its red glassmorphism theme is inline in `index.html`. The assembler runs
in the browser with pinned Pyodide 0.26.4; the CPU emulator is plain JavaScript.
No Python service or Netlify Functions are required.

## Run locally

From this directory, start Python's static file server:

```text
python -m http.server
```

Open <http://localhost:8000>. The browser needs an internet connection to load
the pinned Pyodide runtime from jsDelivr. All project files are otherwise read
from this directory.

## Deploy to Vercel

The GitHub repository root contains the project in `capstone/`, and the
dashboard entry point is `capstone/dashboard/index.html`. The repository-root
`vercel.json` publishes `capstone/dashboard` as a static site without a build
step.

In Vercel, keep **Root Directory** set to the repository root (`.`) and remove
any conflicting build or output-directory overrides. No `package.json` or
SPA rewrite is needed; section navigation uses URL hashes.

After committing and pushing the configuration, trigger a new deployment.

## Deploy to Netlify

1. In Netlify, choose **Add new site → Deploy manually** (or drag-and-drop deploy).
2. Drag the `dashboard` folder onto the deploy area. It contains `index.html` at
   its root and needs no build command.
3. If connecting the repository instead, set the publish directory to
   `dashboard` and leave the build command empty.

The included `netlify.toml` uses `publish = "."`, appropriate when deploying
this folder itself. No secrets or server-side services are used.

## Keeping copies in sync

Files in `data/` are static copies for this site. When source files change,
recopy them from these canonical repository paths:

| Dashboard copy | Repository source |
| --- | --- |
| `index.html` | `Hack Computer Lab(1).html` (dashboard copy, customized) |
| `data/Box.asm` | `Part_C_Box/Box.asm` |
| `data/Box.hack` | `Part_C_Box/Box.hack` |
| `data/assembler.py` | `Part_B_Assembler/assembler.py` |
| `data/CPU.hdl` | `Part_A_Hack_Computer/CPU.hdl` |
| `data/Memory.hdl` | `Part_A_Hack_Computer/Memory.hdl` |
| `data/Computer.hdl` | `Part_A_Hack_Computer/Computer.hdl` |
| `data/README.md` | `README.md` |
| `data/Capstone_Report.md` | `report/Capstone_Report.md` |

`data/DuplicateLabelTest.asm` is a small dashboard-specific warning demo. Add
official `Add.asm`, `Max.asm`, `Rect.asm`, `Pong.asm` and their official `.hack`
files to `data/` when they are available; the dashboard detects them
automatically. Their sources and official machine code were not present when
this copy was made.

## Notes

- HDL test results and uploaded screenshots are never pre-marked as passed.
- Screenshot previews are held in browser memory only.
- The screen display is generated from the emulator's screen RAM; it is not
  evidence of running the official Hardware Simulator.
