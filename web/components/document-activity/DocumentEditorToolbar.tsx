'use client';
import { useEditorState, type Editor } from '@tiptap/react';
import { Bold, Underline, Heading2, List, ListOrdered, Pilcrow, Undo2, Redo2 } from 'lucide-react';

/** Same writing controls for the legacy adapter and the first-party classroom adapter. */
export function DocumentEditorToolbar({ editor, onUndo, onRedo }: { editor: Editor; onUndo?: () => void; onRedo?: () => void }) {
  useEditorState({ editor, selector: ({ editor: current }) => current.state });
  const tools = [
    { label: 'Heading', Icon: Heading2, active: editor.isActive('heading', { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: 'Paragraph', Icon: Pilcrow, active: editor.isActive('paragraph'), run: () => editor.chain().focus().setParagraph().run() },
    { label: 'Bold', Icon: Bold, active: editor.isActive('bold'), run: () => editor.chain().focus().toggleBold().run() },
    { label: 'Underline', Icon: Underline, active: editor.isActive('underline'), run: () => editor.chain().focus().toggleUnderline().run() },
    { label: 'Bullet list', Icon: List, active: editor.isActive('bulletList'), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: 'Numbered list', Icon: ListOrdered, active: editor.isActive('orderedList'), run: () => editor.chain().focus().toggleOrderedList().run() },
  ];
  return <div role="toolbar" aria-label="Document formatting" className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50 p-1.5">
    {onUndo ? <button type="button" aria-label="Undo your edit" title="Undo your edit" onClick={onUndo} className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-slate-700 hover:bg-teal-50"><Undo2 size={17} /></button> : null}
    {onRedo ? <button type="button" aria-label="Redo your edit" title="Redo your edit" onClick={onRedo} className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-slate-700 hover:bg-teal-50"><Redo2 size={17} /></button> : null}
    {tools.map(({ label, Icon, active, run }) => <button key={label} type="button" aria-label={label} title={label} aria-pressed={active} onClick={run}
      className={`flex h-10 w-10 items-center justify-center rounded-lg ${active ? 'bg-teal-800 text-white' : 'bg-white text-slate-700 hover:bg-teal-50'}`}><Icon size={17} aria-hidden /></button>)}
  </div>;
}
