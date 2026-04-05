#!/usr/bin/env bun
/**
 * Unified agent runner for Qual.
 *
 * Dispatches to the appropriate agent based on the --type flag.
 * Reads input JSON from stdin and forwards it to the selected agent.
 *
 * Usage:
 *   echo '{"company_name":"Acme","website":"acme.com","city":"SF","state":"CA","country":"US"}' \
 *     | bun run agents/runner.ts --type research
 *
 *   echo '{"first_name":"Jane","last_name":"Doe","title":"CTO","company_name":"Acme","linkedin_url":""}' \
 *     | bun run agents/runner.ts --type person
 *
 *   echo '{"company_name":"Acme","company_profile":"...","scoring_criteria":"..."}' \
 *     | bun run agents/runner.ts --type scoring
 *
 *   echo '{"icp_description":"B2B SaaS 50-200 employees fintech"}' \
 *     | bun run agents/runner.ts --type lead-finder
 */

import { readStdinInput, emitInfo } from "./base.js";

type AgentType = "research" | "person" | "scoring" | "lead-finder";

const AGENT_MODULES: Record<AgentType, string> = {
  research: "./research.js",
  person: "./person.js",
  scoring: "./scoring.js",
  "lead-finder": "./lead-finder.js",
};

function parseArgs(): { type: AgentType } {
  const args = process.argv.slice(2);
  const typeIndex = args.indexOf("--type");
  if (typeIndex === -1 || !args[typeIndex + 1]) {
    console.error(
      "Usage: bun run agents/runner.ts --type <research|person|scoring|lead-finder>",
    );
    process.exit(1);
  }
  const type = args[typeIndex + 1] as AgentType;
  if (!AGENT_MODULES[type]) {
    console.error(
      `Unknown agent type: "${type}". Valid types: ${Object.keys(AGENT_MODULES).join(", ")}`,
    );
    process.exit(1);
  }
  return { type };
}

const { type } = parseArgs();

emitInfo(`Dispatching to agent: ${type}`);

// Read stdin before importing the module so the data is available
const input = await readStdinInput();

// Re-inject the input into stdin for the agent module to read.
// We do this by temporarily overriding process.stdin with a mock readable.
// The agent modules call readStdinInput() which reads from process.stdin.
const { Readable } = await import("stream");
const mockStdin = Readable.from([JSON.stringify(input)]);
Object.defineProperty(process, "stdin", { value: mockStdin, configurable: true });

// Dynamically import and run the selected agent module
await import(AGENT_MODULES[type]);
