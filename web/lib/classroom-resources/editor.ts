import Collaboration from '@tiptap/extension-collaboration';
import type * as Y from 'yjs';
import { documentWritingKit } from '@/lib/document-activity/editor-kit';

export function nativeWritingExtensions(doc: Y.Doc) {
  return [...documentWritingKit(true), Collaboration.configure({ document: doc, field: 'document' })];
}
