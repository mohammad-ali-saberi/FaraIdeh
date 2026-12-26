import ReactMarkdown, { type Options } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import styles from './showcase.module.css';

type MarkdownNode = {
  type: string;
  value?: string;
  children?: MarkdownNode[];
};

// Abbreviate the parsed tree rather than slicing Markdown syntax in the middle
// of bold text, a link or a list. The full text remains in the project details.
function remarkExcerpt() {
  return (tree: MarkdownNode) => {
    let remaining = 320;
    let truncated = false;
    let lastText: MarkdownNode | undefined;

    function prune(node: MarkdownNode): boolean {
      if (node.type === 'definition') return true;
      if (remaining <= 0) {
        truncated = true;
        return false;
      }
      if (typeof node.value === 'string' && node.type !== 'html') {
        if (node.value.length > remaining) {
          const clipped = node.value.slice(0, remaining);
          const boundary = clipped.lastIndexOf(' ');
          node.value = (
            boundary > remaining * 0.75 ? clipped.slice(0, boundary) : clipped
          ).trimEnd();
          remaining = 0;
          truncated = true;
        } else {
          remaining -= node.value.length;
        }
        lastText = node;
      }
      if (node.children) node.children = node.children.filter(prune);
      return true;
    }

    prune(tree);
    if (truncated && lastText) lastText.value = `${lastText.value ?? ''}…`;
  };
}

const components: Options['components'] = {
  // The Showcase owns its single H1 and section headings.
  h1: ({ children }) => <h4>{children}</h4>,
  h2: ({ children }) => <h4>{children}</h4>,
  h3: ({ children }) => <h4>{children}</h4>,
  table: ({ children }) => (
    <div className={styles.markdownTable}>
      <table>{children}</table>
    </div>
  ),
  // Project photos belong in the existing approved gallery, not remote Markdown embeds.
  img: ({ alt }) => <span>{alt}</span>,
};

export default function ShowcaseMarkdown({
  source,
  className,
  excerpt = false,
}: {
  source: string;
  className?: string;
  excerpt?: boolean;
}) {
  const remarkPlugins: NonNullable<Options['remarkPlugins']> = [remarkGfm, remarkBreaks];
  if (excerpt) remarkPlugins.push(remarkExcerpt);

  return (
    <div className={`${styles.markdown} ${className ?? ''}`}>
      <ReactMarkdown remarkPlugins={remarkPlugins} components={components} skipHtml>
        {source}
      </ReactMarkdown>
    </div>
  );
}
