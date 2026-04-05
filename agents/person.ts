#!/usr/bin/env bun
/**
 * Person research agent for Qual.
 *
 * Usage:
 *   echo '{"first_name":"Jane","last_name":"Doe","title":"CTO","company_name":"Acme","linkedin_url":"https://linkedin.com/in/janedoe"}' \
 *     | bun run agents/person.ts
 *
 * The agent researches a professional and outputs a structured markdown profile
 * as a JSON result line: {"type":"result","content":"<markdown>"}
 *
 * Optional: pass a custom "prompt" key in stdin JSON to override the default template.
 */

import { query } from "@anthropic-ai/claude-agent-sdk";
import { readStdinInput, interpolateTemplate, emitResult, emitInfo } from "./base.js";

const PROMPT_TEMPLATE = `Research the following person and provide a detailed professional profile.

## Person Information
- Name: {{first_name}} {{last_name}}
- Title: {{title}}
- Company: {{company_name}}
- LinkedIn: {{linkedin_url}}

## Research Instructions

Gather and analyze information about this person including:

1. **Professional Background**: Career history, previous roles, and companies they've worked at.

2. **Current Role**: What are their responsibilities? How long have they been in this position?

3. **Expertise & Skills**: What are they known for? Any areas of specialization?

4. **Education**: Educational background, certifications, or notable achievements.

5. **Public Presence**: Any articles, podcasts, conference talks, or publications?

6. **Professional Interests**: Topics they engage with on LinkedIn or other platforms.

7. **Decision-Making Role**: Based on their title and company, what purchasing decisions might they influence?

8. **Communication Style**: Any insights into how they prefer to communicate based on their public presence?

Provide a structured profile that would help a sales professional understand this person and tailor their outreach effectively.`;

const input = await readStdinInput();
const name = [input.first_name, input.last_name].filter(Boolean).join(" ") || "unknown";
const prompt = input.prompt ?? interpolateTemplate(PROMPT_TEMPLATE, input);

emitInfo(`Starting person research for: ${name}`);

for await (const message of query({
  prompt,
  options: {
    allowedTools: ["WebSearch", "WebFetch"],
    agents: {
      "profile-researcher": {
        description:
          "Specialized researcher for building detailed professional profiles from LinkedIn, company pages, news articles, and public social media.",
        prompt:
          "You are an expert professional profile researcher. Your job is to find accurate, public information about business professionals. Focus on career history, current responsibilities, areas of expertise, public writing or speaking, and professional interests. Be factual and only use publicly available information.",
        tools: ["WebSearch", "WebFetch"],
      },
    },
  },
})) {
  if ("result" in message) {
    emitResult(message.result ?? "");
  }
}
