// Standard Nand2Tetris Add program
// Computes RAM[2] = RAM[0] + RAM[1]

@0
D=M
@1
D=D+M
@2
M=D
