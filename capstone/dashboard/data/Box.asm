// Starting at row 92, draw a 16-pixel-wide and 20-row box.
(LOOP)
@KBD
D=M
@CLEAR
D;JEQ

(DRAW)
@19328
D=A
@address
M=D
@20
D=A
@height
M=D

(DRAW_LOOP)
@address
A=M
M=-1

@address
D=M
@32
D=D+A
@address
M=D

@height
D=M-1
@height
M=D
@DRAW_LOOP
D;JGT

@LOOP
0;JMP

(CLEAR)
@19328
D=A
@address
M=D
@20
D=A
@height
M=D

(CLEAR_LOOP)
@address
A=M
M=0

@address
D=M
@32
D=D+A
@address
M=D

@height
D=M-1
@height
M=D
@CLEAR_LOOP
D;JGT

@LOOP
0;JMP
