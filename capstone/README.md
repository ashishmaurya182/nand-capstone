# Make the Computer Draw a Box

## Student Information

- Name: Ashish Maurya
- Roll Number: 2501730492
- Course: BTech CSE - AI & ML
- Year: 2nd Year
- Semester: 3rd Semester
- Subject: Nand to Tetris - I
- Course Code: ETCCNTC301
- Teacher: Dr. Kishore Ayyala

## Personal Value

The last two digits of the roll number are 92, so K = 92.

- 92 mod 3 = 2
- 92 mod 4 = 0
- Box width = 16 x (0 + 1) = 16 pixels
- Screen words per row = 16 / 16 = 1
- Extra assembler feature: print a warning when the same label is written twice

## Project Structure

- `Part_A_Hack_Computer/` contains the CPU, Memory and Computer HDL.
- `Part_B_Assembler/` contains the Python assembler and test folders.
- `Part_C_Box/` contains `Box.asm` and `Box.hack`.
- `evidence/` is for real test screenshots.
- `report/` contains the project report.

## Hack Memory Mapping

- RAM: 0–16383
- SCREEN: 16384–24575
- KBD: 24576

`Box.asm` writes only at the left-edge screen word for row 92 and subsequent rows.

## Run the Assembler

The assembler requires no external packages:

```text
python Part_B_Assembler/assembler.py input.asm output.hack
```

Generate the box machine code:

```text
python Part_B_Assembler/assembler.py Part_C_Box/Box.asm Part_C_Box/Box.hack
```

## Test the Assembler

When the official test programs are available, place `Add.asm`, `Max.asm`, `Rect.asm` and `Pong.asm` in `Part_B_Assembler/test_programs/`, then run:

```text
python Part_B_Assembler/assembler.py Part_B_Assembler/test_programs/Add.asm Part_B_Assembler/output/Add.hack
```

Repeat this command for `Max.asm`, `Rect.asm` and `Pong.asm`. Compare the output with the official `.hack` files or run the official CPU Emulator tests.

## Run the Box

1. Open the Nand to Tetris CPU Emulator.
2. Load `Part_A_Hack_Computer/Computer.hdl` as the computer implementation.
3. Load `Part_C_Box/Box.hack`.
4. Run the program.
5. Press any keyboard key to show the box.
6. Release the key to erase the box.

## Box Details

- Starting row: 92
- Height: 20 rows
- Width: 16 pixels
- Screen address of the starting word: 16384 + (32 x 92) = 19328
- The program adds 32 to move to the next row.
- `-1` fills a screen word with black pixels.
- `0` erases a screen word.

## Verification Status

**VERIFIED**

- The assembler source compiles with the local Python interpreter.
- Duplicate-label warning behavior was exercised with a temporary test input.
- Variable allocation and forward-label behavior were exercised with a temporary test input.
- `Box.asm` was assembled with `Part_B_Assembler/assembler.py`.
- `Box.hack` contains 54 16-bit binary lines and corresponds to the current `Box.asm`.
- CPU.hdl, Memory.hdl and Computer.hdl were inspected for the required connections.

**NOT AVAILABLE**

- Official `CPU.tst`/`CPU.cmp`, `Memory.tst`/`Memory.cmp` and `Computer.tst`/`Computer.cmp` files are absent.
- Official `Add.asm`, `Max.asm`, `Rect.asm`, `Pong.asm`, or official reference `.hack` files are absent.
- A Nand2Tetris HDL emulator/test tool was not available in the workspace.
- No CPU Emulator box screenshot is present.

No fake evidence or test results have been generated. Place real official test files in `Part_B_Assembler/test_programs/` and run them before submission if the course toolchain becomes available.
