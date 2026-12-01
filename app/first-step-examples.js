export const compiledFirstSteps = {
  "values": {
    "c": "#include <stdio.h>\n\nint main(void) {\n    int score = 2;\n    printf(\"%d\\n\", score);\n}",
    "rust": "fn main() {\n    let score = 2;\n    println!(\"{}\", score);\n}",
    "go": "package main\nimport \"fmt\"\n\nfunc main() {\n    score := 2\n    fmt.Println(score)\n}"
  },
  "variables": {
    "c": "#include <stdio.h>\n\nint main(void) {\n    int count = 2;\n    count++;\n    printf(\"%d\\n\", count);\n}",
    "rust": "fn main() {\n    let mut count = 2;\n    count += 1;\n    println!(\"{}\", count);\n}",
    "go": "package main\nimport \"fmt\"\n\nfunc main() {\n    count := 2\n    count++\n    fmt.Println(count)\n}"
  },
  "list": {
    "c": "#include <stdio.h>\n\nint main(void) {\n    int nums[] = {4,7,4};\n    printf(\"%d\\n\", nums[0]);\n}",
    "rust": "fn main() {\n    let nums = [4,7,4];\n    println!(\"{}\", nums[0]);\n}",
    "go": "package main\nimport \"fmt\"\n\nfunc main() {\n    nums := []int{4,7,4}\n    fmt.Println(nums[0])\n}"
  },
  "loop": {
    "c": "#include <stdio.h>\n\nint main(void) {\n    int total = 0, nums[] = {2,3};\n    for(int i=0; i<2; ++i) {\n        // Add nums[i] to total\n    }\n    printf(\"%d\\n\", total);\n}",
    "rust": "fn main() {\n    let mut total = 0;\n    for n in [2,3] {\n        // Add n to total\n    }\n    println!(\"{}\", total);\n}",
    "go": "package main\nimport \"fmt\"\n\nfunc main() {\n    total := 0\n    for _, n := range []int{2,3} {\n        _ = n // Add n to total\n    }\n    fmt.Println(total)\n}"
  },
  "maps": {
    "c": "#include <stdio.h>\n\nint main(void) {\n    int positions[8] = {[2]=0,[7]=1};\n    printf(\"%d\\n\", positions[2]);\n}",
    "rust": "fn main() {\n    let positions = std::collections::HashMap::from([(2,0),(7,1)]);\n    println!(\"{}\", positions[&2]);\n}",
    "go": "package main\nimport \"fmt\"\n\nfunc main() {\n    positions := map[int]int{2:0,7:1}\n    fmt.Println(positions[2])\n}"
  },
  "functions": {
    "c": "#include <stdio.h>\nint twice(int n) { return n; }\nint main(void) { printf(\"%d\\n\", twice(3)); }",
    "rust": "fn double(n: i32) -> i32 { n }\nfn main() { println!(\"{}\", double(3)); }",
    "go": "package main\nimport \"fmt\"\nfunc double(n int) int { return n }\nfunc main() { fmt.Println(double(3)) }"
  }
};
