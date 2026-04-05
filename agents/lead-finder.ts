#!/usr/bin/env bun
/**
 * Lead finder agent for Qual.
 *
 * Usage:
 *   echo '{"icp_description":"B2B SaaS companies with 50-200 employees in fintech, Series A-B, US-based"}' \
 *     | bun run agents/lead-finder.ts
 *
 * The agent finds companies and contacts matching the ICP description and outputs
 * a JSON result line: {"type":"result","content":"<markdown list of leads>"}
 *
 * Optional: pass a custom "prompt" key in stdin JSON to override the default template.
 */

import { query } from "@anthropic-ai/claude-agent-sdk";
import { readStdinInput, interpolateTemplate, emitResult, emitInfo } from "./base.js";

const PROMPT_TEMPLATE = `Find B2B leads matching the following Ideal Customer Profile (ICP).

## ICP Description
{{icp_description}}

## Instructions

Use the company-finder agent to identify matching companies, then use the people-finder agent to find relevant contacts at each company.

For each lead, provide:
- **Company Name** and website
- **Why they match** the ICP (specific evidence)
- **Key contacts** (name, title, LinkedIn if available)
- **Suggested outreach angle** based on their profile

Aim to find 5-10 high-quality leads. Prioritize quality over quantity — each lead should clearly match the ICP.

Format results as structured markdown.`;

const input = await readStdinInput();
const prompt = input.prompt ?? interpolateTemplate(PROMPT_TEMPLATE, input);

emitInfo("Starting lead discovery...");

for await (const message of query({
  prompt,
  options: {
    allowedTools: ["WebSearch", "WebFetch", "Agent"],
    agents: {
      "company-finder": {
        description:
          "Finds companies that match a given Ideal Customer Profile by searching the web, LinkedIn, Crunchbase, and industry databases.",
        prompt:
          "You are an expert at finding B2B companies that match specific ideal customer profiles. Search for companies matching the given criteria using web search, LinkedIn, Crunchbase, G2, and similar sources. For each company, verify they match the criteria before including them. Return company name, website, employee count, funding stage, and why they match.",
        tools: ["WebSearch", "WebFetch"],
      },
      "people-finder": {
        description:
          "Finds key decision-maker contacts (buyers, influencers) at a given company using LinkedIn and public web sources.",
        prompt:
          "You are an expert at finding relevant business contacts at companies. Given a company name and context, find decision-makers relevant to B2B sales — typically VP/Director/C-level in Sales, Marketing, Engineering, or Operations depending on context. Use LinkedIn search and company websites. Return name, title, and LinkedIn URL where available.",
        tools: ["WebSearch", "WebFetch"],
      },
    },
  },
})) {
  if ("result" in message) {
    emitResult(message.result ?? "");
  }
}
