const cdn = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

const workerCode = String.raw`
let python;
self.onmessage = async ({ data }) => {
  const { id, code, stdin, pythonPackage } = data;
  let globals;
  let stdout = "";
  let stderr = "";
  let truncated = false;
  function append(text, line) {
    const spare = 24000 - stdout.length - stderr.length;
    if (spare <= 0 || line.length + 1 > spare) truncated = true;
    return spare > 0 ? text + (line + "\n").slice(0, spare) : text;
  }
  try {
    if (typeof self.loadPyodide !== "function") importScripts("${cdn}pyodide.js");
    python ??= self.loadPyodide({ indexURL: "${cdn}" }).catch((error) => {
      python = undefined;
      throw error;
    });
    const runtime = await python;
    if (pythonPackage === "pandas") await runtime.loadPackage("pandas");
    const input = stdin ? stdin.split(/\r?\n/) : [];
    runtime.setStdin({ stdin: () => input.shift() ?? null });
    runtime.setStdout({ batched: (text) => { stdout = append(stdout, text); } });
    runtime.setStderr({ batched: (text) => { stderr = append(stderr, text); } });
    globals = runtime.toPy({ __name__: "__main__" });
    self.postMessage({ id, type: "running" });
    const result = await runtime.runPythonAsync(code, { globals, filename: "main.py" });
    if (result && typeof result.destroy === "function") result.destroy();
    self.postMessage({ id, type: "result", stdout, stderr, truncated, ok: true });
  } catch (error) {
    const detail = String(error).slice(0, 5000);
    self.postMessage({ id, type: "result", stdout, stderr: stderr + detail, truncated, ok: false });
  } finally {
    globals?.destroy();
  }
};
`;

export const runnerFrame = `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' ${cdn}; connect-src ${cdn}; worker-src blob:; base-uri 'none'; form-action 'none'">
<script>
  let worker;
  let ticket;
  let workerUrl;
  let target;
  function stop() {
    worker?.terminate();
    worker = undefined;
    if (workerUrl) URL.revokeObjectURL(workerUrl);
    workerUrl = undefined;
    ticket = undefined;
  }

  function respond(message) { parent.postMessage(message, target); }

  window.addEventListener("message", ({ source, data, origin }) => {
    if (source !== parent || !data || typeof data !== "object") return;
    if (data.type === "hello") { parent.postMessage({ type: "python-ready" }, origin); return; }
    if (data.type === "stop") { stop(); return; }
    if (data.type !== "run" || ticket !== undefined || !Number.isSafeInteger(data.id) ||
      typeof data.code !== "string" || data.code.length > 20000 ||
      typeof data.stdin !== "string" || data.stdin.length > 2000) return;
    target = origin;
    ticket = data.id;
    try {
      if (!worker) {
        workerUrl = URL.createObjectURL(new Blob([${JSON.stringify(workerCode).replace(/</g, "\\u003c")}], { type: "text/javascript" }));
        worker = new Worker(workerUrl);
        worker.onmessage = ({ data: message }) => {
          if (ticket === undefined || message?.id !== ticket) return;
          respond(message);
          if (message.type === "result") ticket = undefined;
        };
        worker.onerror = (error) => {
          if (ticket !== undefined) respond({ type: "result", id: ticket, ok: false,
            stdout: "", stderr: (error.message || "Python could not start. Try running again.").slice(0, 5000), truncated: false });
          stop();
        };
      }
      worker.postMessage(data);
    } catch {
      respond({ type: "result", id: ticket, ok: false, stdout: "",
        stderr: "This browser could not start the Python worker.", truncated: false });
      stop();
    }
  });
  parent.postMessage({ type: "python-ready" }, "*");
</script>`;
