export interface LlmsLink {
  title: string;
  url: string;
  description: string;
}

export interface LlmsInput {
  siteName: string;
  /** One-sentence summary (the Home's SEO description). */
  summary: string;
  /** Short factual paragraphs, already in their final wording (from the content layer). */
  facts: readonly string[];
  sections: readonly { heading: string; links: readonly LlmsLink[] }[];
}

function oneLine(text: string): string {
  return text.replace(/\s*\n\s*/g, ' ').trim();
}

/** `/llms.txt` in the llmstxt.org format: H1, blockquote summary, paragraphs, link lists. */
export function buildLlmsTxt({ siteName, summary, facts, sections }: LlmsInput): string {
  const parts = [`# ${siteName}`, `> ${oneLine(summary)}`, ...facts.map(oneLine)];
  for (const section of sections) {
    if (section.links.length === 0) continue;
    const links = section.links.map(
      (link) => `- [${oneLine(link.title)}](${link.url}): ${oneLine(link.description)}`,
    );
    parts.push(`## ${section.heading}\n\n${links.join('\n')}`);
  }
  return `${parts.join('\n\n')}\n`;
}
