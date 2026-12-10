export type Chunk = { section: string; content: string };

export function chunkMarkdown(text: string, maxChars = 400): Chunk[] {
  const chunks: Chunk[] = [];
  const sections = text.split(/^## /m).slice(1);

  for (const section of sections) {
    const [titleLine, ...lines] = section.split('\n');
    const title = titleLine.trim();
    const paragraphs = lines.map((line) => line.trim()).filter(Boolean);

    let current = '';
    for (const paragraph of paragraphs) {
      if (current && current.length + paragraph.length + 1 > maxChars) {
        chunks.push({ section: title, content: current });
        current = '';
      }
      current = current ? `${current}\n${paragraph}` : paragraph;
    }
    if (current) chunks.push({ section: title, content: current });
  }

  return chunks;
}
