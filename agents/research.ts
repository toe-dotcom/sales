#!/usr/bin/env bun
/**
 * Company research agent for Qual.
 *
 * Usage:
 *   echo '{"company_name":"Acme","website":"acme.com","city":"SF","state":"CA","country":"US"}' \
 *     | bun run agents/research.ts
 *
 * The agent researches a B2B company and outputs a structured markdown profile
 * as a JSON result line: {"type":"result","content":"<markdown>"}
 *
 * Optional: pass a custom "prompt" key in stdin JSON to override the default template.
 */

import { query } from "@anthropic-ai/claude-agent-sdk";
import { readStdinInput, interpolateTemplate, emitResult, emitInfo } from "./base.js";

const PROMPT_TEMPLATE = `Research the following company and provide a comprehensive profile.

## Company Information
- Company Name: {{company_name}}
- Website: {{website}}
- Location: {{city}}, {{state}}, {{country}}

## Research Instructions

Gather and analyze information about this company including:

1. **Business Overview**: What does the company do? What products or services do they offer?

2. **Market Position**: Who are their main competitors? What is their market share or position?

3. **Recent News**: Any recent announcements, funding rounds, partnerships, or significant events?

4. **Technology Stack**: What technologies do they use? Any public information about their tech infrastructure?

5. **Company Culture**: What is their company culture like? Any notable values or initiatives?

6. **Growth Indicators**: Signs of growth or expansion (hiring, new offices, product launches)?

7. **Potential Pain Points**: Based on their industry and size, what challenges might they face?

Provide a structured summary that would help a sales professional understand this company and identify potential opportunities.`;

const input = await readStdinInput();
const prompt = input.prompt ?? interpolateTemplate(PROMPT_TEMPLATE, input);

emitInfo(`Starting company research for: ${input.company_name ?? "unknown"}`);

for await (const message of query({
  prompt,
  options: {
    allowedTools: ["WebSearch", "WebFetch"],
    agents: {
      "web-researcher": {
        description:
          "Specialized web researcher that finds and extracts detailed company information from websites, news, LinkedIn, and industry sources.",
        prompt:
          "You are an expert B2B company researcher. Your job is to find accurate, up-to-date information about companies from public web sources. Focus on business model, market position, recent news, technology stack, growth signals, and potential pain points. Always cite your sources.",
        tools: ["WebSearch", "WebFetch"],
      },
    },
  },
})) {
  if ("result" in message) {
    emitResult(message.result ?? "");
  }
}
