/**
 * Shared utilities for Qual agent scripts.
 */

export interface AgentInput {
  prompt?: string;
  [key: string]: string | undefined;
}

/**
 * Reads and parses JSON from stdin. If stdin is a TTY (no piped input),
 * returns an empty object so scripts can be run directly with a prompt argument.
 */
export async function readStdinInput(): Promise<AgentInput> {
  if (process.stdin.isTTY) {
    return {};
  }
  return new Promise((resolve, reject) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => (data += chunk));
    process.stdin.on("end", () => {
      try {
        resolve(data.trim() ? JSON.parse(data) : {});
      } catch {
        reject(new Error(`Invalid JSON from stdin: ${data}`));
      }
    });
    process.stdin.on("error", reject);
  });
}

/**
 * Replaces {{variable}} placeholders in a template string with values
 * from the provided context object.
 */
export function interpolateTemplate(
  template: string,
  vars: Record<string, string | undefined>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? "");
}

/**
 * Prints a JSON result line to stdout in a format compatible with the
 * Qual stream processor.
 */
export function emitResult(content: string): void {
  console.log(JSON.stringify({ type: "result", content }));
}

/**
 * Prints a JSON info line for streaming progress updates.
 */
export function emitInfo(content: string): void {
  console.log(JSON.stringify({ type: "info", content }));
}
