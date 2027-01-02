import type { ReviewText, TextBlock, TextInline } from "@/types/reviews.type";
import type { ReactNode } from "react";

const MARKS = { bold: "strong", italic: "em", underline: "u", strike: "s" } as const;

// Nodes have nothing of their own to be known by, and never move.
const keyed = <Node,>(nodes: readonly Node[] = [], show: (node: Node) => ReactNode) =>
  nodes.map((node, place) => ({ key: `${place}`, shown: show(node) }));

const Inline = ({ node }: Readonly<{ node: TextInline }>) => {
  if (node.type === "hardBreak") return <br />;
  return (node.marks ?? []).reduce<ReactNode>((text, mark) => {
    if (mark.type === "highlight") return <mark key={mark.type} data-color={mark.attrs.color}>{text}</mark>;
    const Mark = MARKS[mark.type];
    return <Mark key={mark.type}>{text}</Mark>;
  }, node.text);
};

const Words = ({ content }: Readonly<{ content?: TextInline[] }>) => {
  // An empty line keeps its height.
  if (!content?.length) return <br />;
  return keyed(content, (node) => <Inline node={node} />).map(({ key, shown }) => <span key={key}>{shown}</span>);
};

const Block = ({ node }: Readonly<{ node: TextBlock }>) => {
  if (node.type === "paragraph") return <p><Words content={node.content} /></p>;
  if (node.type === "heading") return <h3><Words content={node.content} /></h3>;
  const items = keyed(node.content, ({ content }) => <Blocks blocks={content} />).map(({ key, shown }) => <li key={key}>{shown}</li>);
  return node.type === "bulletList" ? <ul>{items}</ul> : <ol start={node.attrs?.start}>{items}</ol>;
};

const Blocks = ({ blocks }: Readonly<{ blocks: TextBlock[] }>) =>
  keyed(blocks, (node) => <Block node={node} />).map(({ key, shown }) => <div key={key}>{shown}</div>);

// What the reader wrote, drawn from the editor's nodes: nothing in it is run as HTML.
export const WrittenText = ({ text }: Readonly<{ text: ReviewText }>) => (
  <div className='written whitespace-pre-wrap wrap-anywhere'>
    <Blocks blocks={text.content} />
  </div>
);
