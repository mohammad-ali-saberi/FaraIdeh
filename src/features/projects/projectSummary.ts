import 'server-only';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

const markdown = unified().use(remarkParse).use(remarkGfm);
type MarkdownNode = {
  type: string;
  value?: string;
  alt?: string | null;
  children?: MarkdownNode[];
};

// Only block containers need extra spaces between their children.
const blocks = new Set(['root', 'blockquote', 'list', 'listItem', 'table', 'tableRow']);

function plainText(node: MarkdownNode): string {
  if (node.type === 'html' || node.type === 'footnoteDefinition') return '';
  if (node.type === 'break') return ' ';
  if (node.children) {
    return node.children.map(plainText).join(blocks.has(node.type) ? ' ' : '');
  }
  return node.value ?? node.alt ?? '';
}

export function projectSummary(source: string): string {
  const text = plainText(markdown.parse(source)).replace(/\s+/g, ' ').trim();
  if (text.length <= 320) return text;
  const excerpt = text.slice(0, 320);
  const boundary = excerpt.lastIndexOf(' ');
  return `${boundary > 240 ? excerpt.slice(0, boundary) : excerpt}…`;
}
