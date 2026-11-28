# Nand to Tetris-I Capstone Report

**Name:** Ashish Maurya  
**Roll No.:** 2501730492  
**Course:** BTech CSE - AI & ML  
**Year:** 2nd Year  
**Subject:** Nand to Tetris - I  
**Teacher:** Dr. Kishore Ayyala  
**K:** 92

## Objective

The objective of this project is to build the Hack computer, create a simple Python assembler, and run a keyboard-controlled box program on the Hack screen.

<div style="page-break-after: always;"></div>

## Part A: Hack Computer

The CPU follows the normal Hack architecture. It separates A-instructions from C-instructions, loads values into the A and D registers, uses the ALU, writes memory when required, and changes the program counter when a jump condition is true.

The Memory chip connects RAM16K, Screen memory and Keyboard memory. Addresses from 0 to 16383 use RAM16K. Addresses from 16384 to 24575 use the Screen chip. Address 24576 reads the Keyboard chip.

The Computer chip connects the ROM32K, CPU and Memory. It sends the current program counter value to the ROM, sends the instruction to the CPU, and exchanges memory data with the CPU.

The A-register holds current A-instruction values and C-instruction targets. The D-register stores one ALU operand. The ALU computes the selected operation and produces zero and negative flags for jump decisions. The PC normally increments, loads the A-register value for a satisfied jump, and resets to zero when reset is asserted.

The memory map is:

- RAM: 0–16383
- SCREEN: 16384–24575
- KBD: 24576

### Official Test Status

The official HDL test files and an Nand2Tetris emulator/test tool were not present in the workspace, so CPU, Memory and Computer HDL official tests were **not performed**.

No screenshot evidence is included for these tests.

<div style="page-break-after: always;"></div>

## Part B: Python Assembler

The assembler converts a Hack `.asm` file into 16-bit binary instructions.

In the first pass, it removes comments and blank lines. Labels such as `(LOOP)` are stored in a symbol table together with the address of the next instruction. Labels do not increase the instruction address.

In the second pass, A-instructions are converted to binary. A value such as `@10` becomes a 16-bit address. Labels and predefined symbols are resolved from the symbol table. New variables begin at RAM address 16 and receive the next unused address.

C-instructions are divided into `dest`, `comp` and `jump` parts. Tables translate these parts into the standard binary fields.

For K mod 3 = 2, the assembler prints a warning if the same label is written twice. It keeps the first label address, so the assembly can continue normally.

The intended tests are `Add.asm`, `Max.asm`, `Rect.asm` and `Pong.asm`. Their generated `.hack` files must match the official assembler output exactly.

<div style="page-break-after: always;"></div>

## Part C: Keyboard-Controlled Box

The calculations are:

- K = 92
- Starting row = 92
- Height = 20 rows
- 92 mod 4 = 0
- Width = 16 x ((92 mod 4) + 1) = 16 pixels
- Words in each row = 16 / 16 = 1

The first screen word is at:

`16384 + (32 x 92) = 19328`

The program checks the keyboard memory location `KBD = 24576`. When the value is zero, it executes the clear loop and writes `0` to every row. When a key is pressed, it writes `-1` to every row. Since each row is 32 words apart, the program adds 32 after drawing or erasing one word.

### CPU Emulator Screenshot

No real box screenshot is available. The file `evidence/Box_working.png` is not present and was not fabricated.

### Testing

The following local checks were performed:

- `assembler.py` compiled successfully with `python -m py_compile`.
- A focused temporary assembly test checked forward labels, predefined symbols, variable allocation and 16-bit C/A instruction output.
- A focused temporary duplicate-label test verified the exact warning format and confirmed assembly continued.
- `Box.asm` was assembled with the project assembler to regenerate `Box.hack`.
- Every generated Box instruction was checked as exactly 16 binary characters.

The following tests were **not available**:

- Official `CPU.tst` / `CPU.cmp`
- Official `Memory.tst` / `Memory.cmp`
- Official `Computer.tst` / `Computer.cmp`
- Official `Add.asm`, `Max.asm`, `Rect.asm` and `Pong.asm`
- Nand2Tetris emulator testing and screenshots

## Mistake and Correction

**Issue identified during final verification:**  
The original Memory.hdl used `address[14]` as the only split between RAM/Screen and Keyboard. This did not correctly distinguish the complete Screen region from the Keyboard location.

**Correction:**  
The memory now detects the exact Keyboard address 24576 and routes RAM, Screen and Keyboard reads/writes appropriately. The assembler also received source-line-aware errors, while preserving the existing standard instruction tables and project style.

## Conclusion

The project now contains a standard Hack CPU, a memory implementation with the required address regions, a complete ROM/CPU/Memory computer connection, a two-pass assembler, and a keyboard-controlled 16-pixel-wide box program. The source and generated machine code are consistent, but official HDL, assembler and CPU Emulator results remain unavailable until the missing course test assets and emulator tool are present.
