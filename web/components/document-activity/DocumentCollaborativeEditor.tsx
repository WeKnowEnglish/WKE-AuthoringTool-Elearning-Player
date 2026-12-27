"use client";

import { useLiveblocksExtension } from "@liveblocks/react-tiptap";
import { useStatus } from "@liveblocks/react";
import "@liveblocks/react-tiptap/styles.css";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { forwardRef, useEffect, useImperativeHandle } from "react";
import { DocumentEditorToolbar } from "./DocumentEditorToolbar";
import { documentWritingKit } from "@/lib/document-activity/editor-kit";
import { countWords } from "@/lib/document-activity/snapshot";

export type DocumentEditorHandle = {
  getPayload: () => { contentJson: unknown; plainText: string; wordCount: number };
  getEditor: () => Editor | null;
};

type Props = {
  field: string;
  editable: boolean;
  className?: string;
};

export const DocumentCollaborativeEditor = forwardRef<DocumentEditorHandle, Props>(
  function DocumentCollaborativeEditor({ field, editable, className }, ref) {
    const connected = useStatus() === "connected";
    const liveblocks = useLiveblocksExtension({
      field,
      offlineSupport_experimental: false,
    });

    const editor = useEditor({
      immediatelyRender: false,
      editable: editable && connected,
      extensions: [
        liveblocks,
        ...documentWritingKit(),
      ],
      editorProps: {
        attributes: {
          class:
            "prose prose-slate max-w-none min-h-[220px] px-3 py-2 focus:outline-none " +
            "[&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold " +
            "[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5",
        },
      },
    });

    useImperativeHandle(
      ref,
      () => ({
        getEditor: () => editor,
        getPayload: () => {
          if (!editor) return { contentJson: {}, plainText: "", wordCount: 0 };
          const plainText = editor.getText().trim();
          return {
            contentJson: editor.getJSON(),
            plainText,
            wordCount: countWords(plainText),
          };
        },
      }),
      [editor],
    );

    useEffect(() => {
      if (!editor) return;
      editor.setEditable(editable && connected);
    }, [connected, editable, editor]);

    if (!editor) {
      return (
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-slate-200 bg-white text-sm text-slate-500">
          Loading editor…
        </div>
      );
    }

    return (
      <div className={`overflow-hidden rounded-lg border border-slate-200 bg-white ${className ?? ""}`}>
        {editable && <DocumentEditorToolbar editor={editor} />}
        <EditorContent editor={editor} />
      </div>
    );
  },
);
