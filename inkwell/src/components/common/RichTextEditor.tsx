"use client";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Toggle } from "@/components/ui/toggle";
import { HIGHLIGHTS, textLength } from "@/server/reviews/review-text.rules";
import type { Draft, HighlightColor, ReviewText } from "@/types/reviews.type";
import { Toolbar } from "@base-ui/react/toolbar";
import { Highlight } from "@tiptap/extension-highlight";
import { type Editor, EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { Ban, Bold, Check, Heading, Highlighter, Italic, List, ListOrdered, type LucideIcon, Redo2, Strikethrough, Underline, Undo2 } from "lucide-react";
import { type MouseEvent, useRef, useState } from "react";

// Only what review-text.schema.ts accepts. Anything else pasted comes in as plain text.
const EXTENSIONS = [
  StarterKit.configure({ heading: { levels: [3] }, blockquote: false, code: false, codeBlock: false, horizontalRule: false, link: false, trailingNode: false }),
  // Its color by name, so the paper's own colors are used and nothing else gets in.
  Highlight.extend({
    addAttributes: () => ({
      color: {
        default: "yellow",
        parseHTML: (element: HTMLElement) => HIGHLIGHTS.find((color) => color === element.dataset.color) ?? "yellow",
        renderHTML: ({ color }: { color?: string }) => ({ "data-color": color }),
      },
    }),
  }),
];

const FORMATS: readonly { name: string; type: string; Icon: LucideIcon; toggle: (editor: Editor) => void }[] = [
  { name: "Bold", type: "bold", Icon: Bold, toggle: (editor) => editor.chain().focus().toggleBold().run() },
  { name: "Italic", type: "italic", Icon: Italic, toggle: (editor) => editor.chain().focus().toggleItalic().run() },
  { name: "Underline", type: "underline", Icon: Underline, toggle: (editor) => editor.chain().focus().toggleUnderline().run() },
  { name: "Strikethrough", type: "strike", Icon: Strikethrough, toggle: (editor) => editor.chain().focus().toggleStrike().run() },
  { name: "Heading", type: "heading", Icon: Heading, toggle: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run() },
  { name: "Bulleted list", type: "bulletList", Icon: List, toggle: (editor) => editor.chain().focus().toggleBulletList().run() },
  { name: "Numbered list", type: "orderedList", Icon: ListOrdered, toggle: (editor) => editor.chain().focus().toggleOrderedList().run() },
];

// Pressing a button leaves the focus in the text, so a phone's keyboard stays open.
const keepFocus = (event: MouseEvent) => event.preventDefault();

// Opens the highlighter's colors, for the text selected or what's typed next.
const HighlightButton = ({ editor }: Readonly<{ editor: Editor }>) => {
  const [isOpen, setIsOpen] = useState(false);
  const current = useEditorState({
    editor,
    selector: ({ editor: now }) => HIGHLIGHTS.find((color) => now.isActive("highlight", { color })),
  });
  const choose = (color?: HighlightColor) => {
    const change = editor.chain();
    if (color) change.setMark("highlight", { color }).run();
    else change.unsetHighlight().run();
    setIsOpen(false);
  };
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        aria-label={current ? `Highlight, ${current}` : "Highlight"}
        title='Highlight'
        onMouseDown={keepFocus}
        render={<Toolbar.Button render={<Button variant='ghost' size='icon-sm' />} />}
        style={current && { background: `var(--highlight-${current})` }}
      >
        <Highlighter aria-hidden />
      </PopoverTrigger>
      {/* Back to the text, where writing goes on, and not to the button. */}
      <PopoverContent aria-label='Highlighter color' finalFocus={() => editor.view.dom} className='notebook w-auto flex-row gap-1.5 bg-background p-2 text-foreground'>
        {HIGHLIGHTS.map((color) => (
          <button
            key={color}
            type='button'
            aria-label={color}
            title={color}
            aria-pressed={color === current}
            onClick={() => choose(color)}
            style={{ background: `var(--highlight-${color})` }}
            className='flex size-8 cursor-pointer items-center justify-center rounded-full border border-foreground/50 focus-ring'
          >
            {color === current && <Check aria-hidden className='size-4' />}
          </button>
        ))}
        <Button variant='ghost' size='icon-sm' aria-label='No highlight' title='No highlight' onClick={() => choose()}>
          <Ban aria-hidden />
        </Button>
      </PopoverContent>
    </Popover>
  );
};

const Tools = ({ editor }: Readonly<{ editor: Editor }>) => {
  const { active, canUndo, canRedo } = useEditorState({
    editor,
    selector: ({ editor: now }) => ({
      active: FORMATS.filter(({ type }) => now.isActive(type)).map(({ type }) => type),
      canUndo: now.can().undo(),
      canRedo: now.can().redo(),
    }),
  });
  return (
    <Toolbar.Root aria-label='Formatting' className='flex shrink-0 flex-wrap items-center gap-0.5 border-b border-foreground/50 px-3 py-1 sm:px-7'>
      {FORMATS.map(({ name, type, Icon, toggle }) => (
        <Toolbar.Button
          key={type}
          aria-label={name}
          title={name}
          onMouseDown={keepFocus}
          render={
            <Toggle
              pressed={active.includes(type)}
              onPressedChange={() => toggle(editor)}
              className='px-2 aria-pressed:bg-foreground aria-pressed:text-background'
            />
          }
        >
          <Icon aria-hidden />
        </Toolbar.Button>
      ))}
      <HighlightButton editor={editor} />
      <Toolbar.Button aria-label='Undo' title='Undo' disabled={!canUndo} onMouseDown={keepFocus} onClick={() => editor.chain().focus().undo().run()} render={<Button variant='ghost' size='icon-sm' />}>
        <Undo2 aria-hidden />
      </Toolbar.Button>
      <Toolbar.Button aria-label='Redo' title='Redo' disabled={!canRedo} onMouseDown={keepFocus} onClick={() => editor.chain().focus().redo().run()} render={<Button variant='ghost' size='icon-sm' />}>
        <Redo2 aria-hidden />
      </Toolbar.Button>
    </Toolbar.Root>
  );
};

// A box for text with formatting (11.2c), on Tiptap with shadcn's buttons. Load it with
// next/dynamic: it's big. `className` is the part that's written on, which scrolls.
export const RichTextEditor = ({
  initial,
  label,
  className,
  onChange,
}: Readonly<{ initial: ReviewText | null; label: string; className?: string; onChange: (draft: Draft) => void }>) => {
  const start = useRef<Editor["state"]["doc"]>(null);
  const editor = useEditor({
    extensions: EXTENSIONS,
    content: initial,
    autofocus: "end",
    immediatelyRender: true,
    editorProps: { attributes: { role: "textbox", "aria-multiline": "true", "aria-label": label, class: "written min-h-full outline-none" } },
    onCreate: ({ editor: made }) => {
      start.current = made.state.doc;
    },
    onUpdate: ({ editor: now }) => {
      // Through JSON, as the editor's attributes aren't plain objects, which a server
      // action can't be sent.
      const text: ReviewText = JSON.parse(JSON.stringify(now.getJSON()));
      onChange({ text, length: textLength(text), isChanged: start.current?.eq(now.state.doc) === false });
    },
  });
  return (
    <>
      <Tools editor={editor} />
      <EditorContent editor={editor} className={className} />
    </>
  );
};
