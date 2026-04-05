#!/usr/bin/env bun
/**
 * Lead scoring agent for Qual.
 *
 * Usage:
 *   echo '{
 *     "company_name": "Acme",
 *     "company_profile": "## Business Overview\nAcme builds...",
 *     "scoring_criteria": "Looking for SaaS companies with 50-500 employees in fintech"
 *   }' | bun run agents/scoring.ts
 *
 * The agent scores a lead against the provided criteria and outputs a JSON result
 * line: {"type":"result","content":"<markdown with tier and rationale>"}
 *
 * Optional: pass a custom "prompt" key in stdin JSON to override the default template.
 */

import { query } from "@anthropic-ai/claude-agent-sdk";
import { readStdinInput, interpolateTemplate, emitResult, emitInfo } from "./base.js";

const PROMPT_TEMPLATE = `Score the following lead against the provided criteria.

## Company: {{company_name}}

## Company Profile
{{company_profile}}

## Scoring Criteria
{{scoring_criteria}}

## Scoring Instructions

Analyze the company profile against the scoring criteria and provide:

1. **Tier Assignment**: Assign one of:
   - **Hot** – Strong fit across most criteria, high purchase intent signals
   - **Warm** – Good fit on key criteria, some gaps or uncertainty
   - **Nurture** – Weak fit or insufficient information

2. **Score Rationale**: Explain why the company received this tier, referencing specific evidence from the profile.

3. **Key Strengths**: What makes this lead promising (or not)?

4. **Key Gaps**: What criteria are not met or unclear?

5. **Recommended Next Step**: What action should the sales team take?

Format your response as structured markdown.`;

const input = await readStdinInput();
const prompt = input.prompt ?? interpolateTemplate(PROMPT_TEMPLATE, input);

emitInfo(`Scoring lead: ${input.company_name ?? "unknown"}`);

for await (const message of query({
  prompt,
  options: {
    // Scoring only needs to read the profile — no web access required
    allowedTools: ["Read"],
  },
})) {
  if ("result" in message) {
    emitResult(message.result ?? "");
  }
}
