export const exercises = [
  {
    title: "Create a project tree",
    area: "Filesystem",
    task: "Create /root/lab/reports/daily and an empty regular file named ready inside it.",
    hint: "Use mkdir -p and touch. An absolute path works from any directory.",
    check:
      "test -d /root/lab/reports/daily && test -f /root/lab/reports/daily/ready && test ! -s /root/lab/reports/daily/ready",
  },
  {
    title: "Restrict a configuration file",
    area: "Permissions",
    task: "Create /root/lab/private.conf. Give its owner read and write access, and give everyone else no access.",
    hint: "Inspect the result with ls -l. The numeric mode for owner read/write is 600.",
    check:
      'test -f /root/lab/private.conf && ls -ld /root/lab/private.conf | grep -q "^.rw------- "',
  },
  {
    title: "Extract service failures",
    area: "Text processing",
    task: "Read /root/lab/events.log. Write just the complete ERROR lines, in their original order, to /root/lab/errors.txt.",
    hint: "Use grep with the ERROR pattern. Redirect standard output into the requested file.",
    check: "grep '^ERROR' /root/lab/events.log | cmp -s - /root/lab/errors.txt",
  },
  {
    title: "Build a unique host list",
    area: "Pipelines",
    task: "Write the unique host names from /root/lab/hosts.txt to /root/lab/unique.txt in ascending order, one name per line.",
    hint: "sort -u can order text and eliminate duplicate lines in one pass.",
    check: "printf 'api-1\\ndb-1\\nweb-2\\n' | cmp -s - /root/lab/unique.txt",
  },
  {
    title: "Publish a symbolic link",
    area: "File identity",
    task: "Make /root/lab/current.log a symbolic link that resolves to /root/lab/events.log.",
    hint: "With ln -s, write the target first and the new link name second. Inspect the link with readlink.",
    check:
      'test -L /root/lab/current.log && test "$(readlink -f /root/lab/current.log)" = /root/lab/events.log',
  },
  {
    title: "Archive the log",
    area: "Archives",
    task: "Create /root/lab/events.tar containing the file events.log under that exact relative name. The archived contents must match the original.",
    hint: "Change to /root/lab first. Use tar -cf to create the archive and tar -tf to list its members.",
    check:
      "tar -tf /root/lab/events.tar | grep -qx events.log && tar -xOf /root/lab/events.tar events.log | cmp -s - /root/lab/events.log",
  },
  {
    title: "Write a runnable script",
    area: "Shell scripting",
    task: "Create an executable /root/lab/status.sh that prints exactly ready followed by a newline when run.",
    hint: "Begin with #!/bin/sh. Write the output with printf or echo and add execute permission with chmod.",
    check:
      "test -x /root/lab/status.sh && /root/lab/status.sh | cmp -s - /root/lab/expected-status",
  },
  {
    title: "Record the kernel release",
    area: "System inspection",
    task: "Write this guest's kernel release and a newline to /root/lab/kernel.txt.",
    hint: "uname -r prints the kernel release of the running guest.",
    check: "uname -r | cmp -s - /root/lab/kernel.txt",
  },
] as const;
export const setupLab =
  "mkdir -p /root/lab; cd /root/lab; printf 'INFO start\\nERROR disk\\nWARN queue\\nERROR timeout\\n' > events.log; printf 'web-2\\napi-1\\nweb-2\\ndb-1\\n' > hosts.txt; printf 'ready\\n' > expected-status; export TERM=xterm; clear; pwd";
