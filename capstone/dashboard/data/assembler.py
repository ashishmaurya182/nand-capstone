import sys


predefined = {
    "SP": 0, "LCL": 1, "ARG": 2, "THIS": 3, "THAT": 4,
    "SCREEN": 16384, "KBD": 24576
}

for i in range(16):
    predefined["R" + str(i)] = i

for i in range(16384):
    predefined["RAM" + str(i)] = i


comp_table = {
    "0": "0101010", "1": "0111111", "-1": "0111010",
    "D": "0001100", "A": "0110000", "!D": "0001101",
    "!A": "0110001", "-D": "0001111", "-A": "0110011",
    "D+1": "0011111", "A+1": "0110111", "D-1": "0001110",
    "A-1": "0110010", "D+A": "0000010", "D-A": "0010011",
    "A-D": "0000111", "D&A": "0000000", "D|A": "0010101",
    "M": "1110000", "!M": "1110001", "-M": "1110011",
    "M+1": "1110111", "M-1": "1110010", "D+M": "1000010",
    "D-M": "1010011", "M-D": "1000111", "D&M": "1000000",
    "D|M": "1010101"
}

dest_table = {
    "": "000", "M": "001", "D": "010", "MD": "011",
    "A": "100", "AM": "101", "AD": "110", "AMD": "111"
}

jump_table = {
    "": "000", "JGT": "001", "JEQ": "010", "JGE": "011",
    "JLT": "100", "JNE": "101", "JLE": "110", "JMP": "111"
}


def clean_line(line):
    if "//" in line:
        line = line.split("//", 1)[0]
    return line.strip()


def first_pass(lines):
    symbols = dict(predefined)
    instructions = []
    address = 0
    label_lines = {}

    for line_number, source_line in enumerate(lines, start=1):
        line = source_line
        line = clean_line(line)
        if line == "":
            continue
        if line.startswith("(") and line.endswith(")"):
            label = line[1:-1].strip()
            if label == "":
                raise ValueError("Empty label at line " + str(line_number))
            if label in label_lines:
                print(
                    "Warning: duplicate label '" + label
                    + "' at line " + str(line_number)
                    + ". Previously defined at line "
                    + str(label_lines[label]) + "."
                )
            elif label in symbols:
                print(
                    "Warning: duplicate label '" + label
                    + "' at line " + str(line_number)
                    + ". Previously defined as a predefined symbol."
                )
            else:
                symbols[label] = address
                label_lines[label] = line_number
        else:
            instructions.append(line)
            address += 1

    return instructions, symbols


def source_line_numbers(lines):
    line_numbers = []
    for line_number, source_line in enumerate(lines, start=1):
        line = clean_line(source_line)
        if line == "":
            continue
        if line.startswith("(") and line.endswith(")"):
            continue
        line_numbers.append(line_number)
    return line_numbers


def a_instruction(symbol, symbols, next_variable, line_number=None):
    prefix = "Line " + str(line_number) + ": " if line_number is not None else ""
    symbol = symbol.strip()
    if symbol == "":
        raise ValueError(prefix + "A-instruction requires a value or symbol after @")
    if symbol.isdigit():
        value = int(symbol)
    elif symbol in symbols:
        value = symbols[symbol]
    else:
        value = next_variable[0]
        symbols[symbol] = value
        next_variable[0] += 1
    if value < 0 or value > 32767:
        raise ValueError(prefix + "A-instruction value is outside the 15-bit address range: @" + symbol)
    return format(value, "016b")


def c_instruction(instruction, line_number=None):
    prefix = "Line " + str(line_number) + ": " if line_number is not None else ""
    if instruction.count("=") > 1 or instruction.count(";") > 1:
        raise ValueError(prefix + "malformed C-instruction: " + instruction)

    if "=" in instruction:
        dest, rest = instruction.split("=", 1)
    else:
        dest, rest = "", instruction
    dest = dest.strip()

    if ";" in rest:
        comp, jump = rest.split(";", 1)
    else:
        comp, jump = rest, ""
    comp = comp.strip()
    jump = jump.strip()

    if dest not in dest_table:
        raise ValueError(prefix + "unknown destination '" + dest + "'")
    if comp not in comp_table:
        raise ValueError(prefix + "unknown computation '" + comp + "'")
    if jump not in jump_table:
        raise ValueError(prefix + "unknown jump '" + jump + "'")

    return "111" + comp_table[comp] + dest_table[dest] + jump_table[jump]


def assemble(input_file, output_file):
    with open(input_file, "r") as file:
        lines = file.readlines()

    instructions, symbols = first_pass(lines)
    line_numbers = source_line_numbers(lines)
    if len(instructions) != len(line_numbers):
        raise ValueError("Internal source-line mapping error")
    next_variable = [16]
    output = []

    for instruction, line_number in zip(instructions, line_numbers):
        if instruction.startswith("@"):
            output.append(a_instruction(instruction[1:], symbols, next_variable, line_number))
        else:
            output.append(c_instruction(instruction, line_number))

    with open(output_file, "w") as file:
        for code in output:
            file.write(code + "\n")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: python assembler.py input.asm output.hack")
    else:
        try:
            assemble(sys.argv[1], sys.argv[2])
        except (OSError, ValueError) as error:
            print("Error: " + str(error))
