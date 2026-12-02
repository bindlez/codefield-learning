const bodies = {
  "welcome": "puts(\"Ready to learn\");\nputs(\"Lesson 1\");",
  "reading-code": "int a = 3;\nint b = a + 2;\na = b * 2;\nprintf(\"%d\\n\", a + b);",
  "values-types": "const char *item = \"tea\";\nint price = 120, count = 3;\nprintf(\"%s x %d = %d\\n\", item, count, price * count);",
  "functions-scope": "describe(\"Ada\", 2);",
  "arrays-loops": "int prices[] = {3, 5, 7, 11};\nint total = 0;\nfor (size_t i = 0; i < sizeof prices / sizeof prices[0]; ++i) total += prices[i];\nprintf(\"%d\\n\", total);",
  "problem-contract": "int readings[] = {4, -2, 7, 0, 5};\nint count = 0;\nfor (size_t i = 0; i < sizeof readings / sizeof readings[0]; ++i) if (readings[i] >= 3) ++count;\nprintf(\"%d\\n\", count);",
  "objects-maps": "const char *words[] = {\"go\", \"stop\", \"go\", \"go\", \"wait\"};\nint distinct = 0, go = 0;\nfor (int i = 0; i < 5; ++i) {\n    int j = 0;\n    while (j < i && strcmp(words[i], words[j]) != 0) ++j;\n    distinct += j == i;\n    go += strcmp(words[i], \"go\") == 0;\n}\nprintf(\"go=%d\\ndistinct=%d\\n\", go, distinct);",
  "strings-regex": "const char *text = \"AB-42-x9\";\nfor (; *text; ++text) if (*text >= '0' && *text <= '9') putchar(*text);\nputchar('\\n');",
  "hash-maps": "const char *ids[] = {\"k3\",\"p1\",\"k3\",\"z9\",\"p1\"};\nfor (int i = 0; i < 5; ++i) {\n    for (int j = 0; j < i; ++j) {\n        if (strcmp(ids[i], ids[j]) == 0) { puts(ids[i]); return 0; }\n    }\n}",
  "two-pointers": "int a[] = {1,4,7,12,15};\nint left = 0, right = 4;\nwhile (left < right) {\n    int sum = a[left] + a[right];\n    if (sum == 19) { printf(\"%d,%d\\n\", a[left], a[right]); break; }\n    if (sum < 19) ++left; else --right;\n}",
  "sliding-window": "int a[] = {2,1,5,1,3,2};\nint sum = a[0]+a[1]+a[2], best = sum;\nfor (int i = 3; i < 6; ++i) {\n    sum += a[i] - a[i-3];\n    if (sum > best) best = sum;\n}\nprintf(\"%d\\n\", best);",
  "binary-search": "int a[] = {2,4,4,6,10};\nint lo = 0, hi = 5;\nwhile (lo < hi) {\n    int mid = lo + (hi-lo)/2;\n    if (a[mid] < 5) lo = mid + 1; else hi = mid;\n}\nprintf(\"%d\\n\", lo);",
  "recursion": "printf(\"%d\\n\", factorial(5));",
  "dynamic-programming": "int ways[7] = {1,1,2};\nfor (int i = 3; i <= 6; ++i) ways[i] = ways[i-1]+ways[i-2]+ways[i-3];\nprintf(\"%d\\n\", ways[6]);",
  "trees-graphs": "int edges[][2] = {{0,1},{0,2},{2,3},{4,5}};\nint seen[6] = {1}, queue[6] = {0}, tail = 1;\nfor (int head = 0; head < tail; ++head) {\n    for (int i = 0; i < 4; ++i) {\n        int a = edges[i][0], b = edges[i][1];\n        int next = a == queue[head] ? b : b == queue[head] ? a : -1;\n        if (next >= 0 && !seen[next]) { seen[next] = 1; queue[tail++] = next; }\n    }\n}\nprintf(\"%d\\n\", tail);",
  "complexity": "int steps = 0;\nfor (int i = 0; i < 6; ++i)\n    for (int j = i+1; j < 6; ++j) ++steps;\nprintf(\"%d O(n^2)\\n\", steps);",
  "debugging-tests": "int a[] = {1,2,4,5,6}, count = 0;\nfor (int i = 0; i < 5; ++i) count += a[i] % 2 == 0;\nprintf(\"%d\\n\", count);"
};
const helpers={
  'functions-scope':'static void describe(const char *name, int count) { printf("%d tickets for %s\\n", count, name); }\n',
  recursion:'static int factorial(int n) { return n <= 1 ? 1 : n * factorial(n-1); }\n'
};
export const cLessonSolutions=Object.fromEntries(Object.entries(bodies).map(([id,body])=>[
  id,'#include <stdio.h>\n#include <string.h>\n\n'+(helpers[id]||'')+'int main(void) {\n    '+body.replaceAll('\n','\n    ')+'\n}\n'
]));
