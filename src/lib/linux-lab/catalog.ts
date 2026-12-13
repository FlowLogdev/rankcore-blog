import { exercises } from "./exercises";

export const learningPaths = [
  { id: "basics", name: "Shell basics", description: "Navigate directories and work with files, links, and permissions." },
  { id: "text", name: "Text and pipelines", description: "Filter logs, sort data, and combine commands into useful reports." },
  { id: "automation", name: "Scripting and system tools", description: "Write shell scripts, archive files, and inspect the Linux guest." },
] as const;

type LearningPath = (typeof learningPaths)[number]["id"];

export type LabExercise = {
  title: string;
  area: string;
  task: string;
  hint: string;
  check: string;
};

type CatalogLab = LabExercise & {
  id: string;
  path: LearningPath;
  commands: readonly string[];
};

export const catalog: readonly CatalogLab[] = [
  {
    id: "record-working-directory",
    path: "basics",
    title: "Find your working directory",
    area: "Navigation",
    commands: ["cd", "pwd", ">"],
    task: "Change to /root/lab and save the output of pwd to /root/lab/location.txt.",
    hint: "Use cd to change directory. The > operator writes a command’s output to a file.",
    check: "printf '/root/lab\\n' | cmp -s - /root/lab/location.txt",
  },
  { ...exercises[0], id: "create-project-tree", path: "basics", commands: ["mkdir", "touch"] },
  {
    id: "copy-and-rename",
    path: "basics",
    title: "Copy and rename a file",
    area: "File management",
    commands: ["cp", "mv", "ls"],
    task: "Copy /root/lab/events.log to /root/lab/draft.log, then rename the copy to backup.log in the same directory. Leave events.log in place.",
    hint: "Use cp with the original and draft names. Then use mv with the draft and backup names.",
    check: "test -f /root/lab/backup.log && test ! -e /root/lab/draft.log && cmp -s /root/lab/events.log /root/lab/backup.log",
  },
  { ...exercises[1], id: "restrict-configuration-file", path: "basics", commands: ["chmod", "ls"] },
  { ...exercises[4], id: "publish-symbolic-link", path: "basics", commands: ["ln", "readlink"] },
  {
    id: "list-top-level-files",
    path: "basics",
    title: "Find files by name",
    area: "File discovery",
    commands: ["find", "sort"],
    task: "Find the regular .log files directly inside /root/lab. Save their sorted absolute paths to /root/lab/log-paths.txt.",
    hint: "Supply /root/lab to find. Use -maxdepth 1, -type f and -name '*.log', then pipe the output to sort.",
    check: "find /root/lab -maxdepth 1 -type f -name '*.log' | sort | cmp -s - /root/lab/log-paths.txt",
  },
  {
    id: "preview-log-entries",
    path: "text",
    title: "Preview the first log entries",
    area: "Log inspection",
    commands: ["head", "cat", ">"],
    task: "Write the first two lines of /root/lab/events.log to /root/lab/preview.txt.",
    hint: "Use head -n 2 and redirect the result to preview.txt.",
    check: "head -n 2 /root/lab/events.log | cmp -s - /root/lab/preview.txt",
  },
  { ...exercises[2], id: "extract-service-failures", path: "text", commands: ["grep", ">"] },
  {
    id: "count-errors",
    path: "text",
    title: "Count error entries",
    area: "Log reporting",
    commands: ["grep", "wc", "|"],
    task: "Count the lines in /root/lab/events.log that begin with ERROR. Save just the number and a newline to /root/lab/error-count.txt.",
    hint: "Match ^ERROR with grep -c, or pipe matching lines into wc -l.",
    check: "grep -c '^ERROR' /root/lab/events.log | cmp -s - /root/lab/error-count.txt",
  },
  { ...exercises[3], id: "build-unique-host-list", path: "text", commands: ["sort", "uniq"] },
  {
    id: "extract-log-levels",
    path: "text",
    title: "Extract distinct log levels",
    area: "Pipelines",
    commands: ["cut", "sort", "|"],
    task: "Take the first field of each line in /root/lab/events.log. Save the unique values in alphabetical order to /root/lab/levels.txt.",
    hint: "Fields are separated by spaces. Use cut -d ' ' -f 1 followed by sort -u.",
    check: "printf 'ERROR\\nINFO\\nWARN\\n' | cmp -s - /root/lab/levels.txt",
  },
  { ...exercises[5], id: "archive-log", path: "automation", commands: ["tar", "cd"] },
  { ...exercises[6], id: "write-runnable-script", path: "automation", commands: ["sh", "printf", "chmod"] },
  {
    id: "script-with-arguments",
    path: "automation",
    title: "Read an argument in a script",
    area: "Shell arguments",
    commands: ["sh", "printf", "chmod", "$1"],
    task: "Create an executable /root/lab/greet.sh. Given a name as its first argument, print Hello, followed by a space, the name, and a newline. Quoted names with spaces must work.",
    hint: "Use a #!/bin/sh header and printf 'Hello, %s\\n' with \"$1\" as the value. Set execute permission with chmod.",
    check: "test -x /root/lab/greet.sh && /root/lab/greet.sh 'Sam Lee' | cmp -s - /root/lab/expected-greet && /root/lab/greet.sh Alex | cmp -s - /root/lab/expected-greet-alex",
  },
  { ...exercises[7], id: "record-kernel-release", path: "automation", commands: ["uname", ">"] },
  {
    id: "record-shell-identity",
    path: "automation",
    title: "Record your user ID",
    area: "System inspection",
    commands: ["id", ">"],
    task: "Save your numeric user ID and a newline to /root/lab/user-id.txt.",
    hint: "Try id -u. It prints a numeric ID without the username or group details.",
    check: "id -u | cmp -s - /root/lab/user-id.txt",
  },
];

export const setupCatalog = "printf 'Hello, Sam Lee\\n' > /root/lab/expected-greet; printf 'Hello, Alex\\n' > /root/lab/expected-greet-alex";
