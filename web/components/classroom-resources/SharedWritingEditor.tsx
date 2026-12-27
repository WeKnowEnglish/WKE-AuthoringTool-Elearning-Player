'use client';
import { useEffect, useMemo } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import type * as Y from 'yjs';
import { DocumentEditorToolbar } from '@/components/document-activity/DocumentEditorToolbar';
import { nativeWritingExtensions } from '@/lib/classroom-resources/editor';

export function SharedWritingEditor({ doc, editable }: { doc: Y.Doc; editable: boolean }) {
  const extensions = useMemo(() => nativeWritingExtensions(doc), [doc]);
  const editor = useEditor({ immediatelyRender: false, editable,
    extensions,
    editorProps: { attributes: { role: 'textbox', 'aria-label': 'Shared class document', 'aria-multiline': 'true',
      class: 'min-h-64 px-4 py-3 text-slate-900 focus:outline-none [&_h1]:text-2xl [&_h2]:text-xl [&_h3]:text-lg [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6' } },
  }, [doc]);
  useEffect(() => { editor?.setEditable(editable); }, [editor, editable]);
  return editor ? <div className="min-w-0 rounded-lg border border-slate-200 bg-white">{editable ? <DocumentEditorToolbar editor={editor} onUndo={() => { editor.commands.undo(); }} onRedo={() => { editor.commands.redo(); }} /> : null}<EditorContent editor={editor} /></div> : <p role="status">Opening document…</p>;
}
