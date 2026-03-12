const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.problem.deleteMany({});

  const problems = [
    {
      slug: 'add-two-numbers',
      title: 'Add Two Numbers',
      difficulty: 'EASY',
      topics: ['Math'],
      description: 'Add two positive integers.',
      examples: [
        { input: '5 3', output: '8' },
        { input: '10 20', output: '30' },
      ],
      constraints: ['Numbers between 0 and 10000'],
      testCases: [
        { input: '5 3', expectedOutput: '8' },
        { input: '10 20', expectedOutput: '30' },
        { input: '1 1', expectedOutput: '2' },
        { input: '100 200', expectedOutput: '300' },
        { input: '0 5', expectedOutput: '5' },
      ],
      starterCode: {
        javascript: 'function add(a, b) {\n  return a + b;\n}\nconst fs = require("fs");\nconst [a, b] = fs.readFileSync(0, "utf8").trim().split(" ").map(Number);\nconsole.log(add(a, b));',
        python: 'def add(a, b):\n    return a + b\nimport sys\na, b = map(int, sys.stdin.read().strip().split())\nprint(add(a, b))',
        java: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    int a = sc.nextInt();\n    int b = sc.nextInt();\n    System.out.println(a + b);\n  }\n}',
        cpp: '#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n  int a, b;\n  cin >> a >> b;\n  cout << a + b;\n  return 0;\n}',
        go: 'package main\nimport "fmt"\nfunc main() {\n  var a, b int\n  fmt.Scan(&a, &b)\n  fmt.Println(a + b)\n}',
        typescript: 'function add(a: number, b: number): number {\n  return a + b;\n}\nimport * as fs from "fs";\nconst [a, b] = fs.readFileSync(0, "utf8").trim().split(" ").map(Number);\nconsole.log(add(a, b));',
      },
      timeLimitMs: 2000,
    },
    {
      slug: 'echo-input',
      title: 'Echo Input',
      difficulty: 'EASY',
      topics: ['Strings'],
      description: 'Read a string and echo it back.',
      examples: [
        { input: 'hello', output: 'hello' },
        { input: 'world', output: 'world' },
      ],
      constraints: ['Input is a single line string'],
      testCases: [
        { input: 'hello', expectedOutput: 'hello' },
        { input: 'world', expectedOutput: 'world' },
        { input: 'echo', expectedOutput: 'echo' },
        { input: 'test', expectedOutput: 'test' },
        { input: 'coding', expectedOutput: 'coding' },
      ],
      starterCode: {
        javascript: 'const fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim();\nconsole.log(input);',
        python: 'import sys\ninput_str = sys.stdin.read().strip()\nprint(input_str)',
        java: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String input = sc.nextLine();\n    System.out.println(input);\n  }\n}',
        cpp: '#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n  string input;\n  getline(cin, input);\n  cout << input;\n  return 0;\n}',
        go: 'package main\nimport (\n  "fmt"\n  "bufio"\n  "os"\n  "strings"\n)\nfunc main() {\n  reader := bufio.NewReader(os.Stdin)\n  input, _ := reader.ReadString(\'\\n\')\n  fmt.Print(strings.TrimSpace(input))\n}',
        typescript: 'const fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim();\nconsole.log(input);',
      },
      timeLimitMs: 2000,
    },
  ];

  for (const problem of problems) {
    await prisma.problem.create({ data: problem });
  }

  console.log('✅ Seeded 2 problems successfully');
}

main()
  .catch(e => {
    console.error('Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
