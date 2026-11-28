// Standard Nand2Tetris Max program
// Computes RAM[2] = max(RAM[0], RAM[1])

@0
D=M
@1
D=D-M
@OUTPUT_FIRST
D;JGT

@1
D=M
@OUTPUT_D
0;JMP

(OUTPUT_FIRST)
@0
D=M

(OUTPUT_D)
@2
M=D
