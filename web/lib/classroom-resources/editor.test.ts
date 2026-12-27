// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import * as Y from 'yjs';
import { nativeWritingExtensions } from './editor';
import { createResourceDocument, fromBase64, mergeResource, toBase64, validateResource } from './crdt';

describe('reused writing editor with first-party collaboration', () => {
  it('round-trips the actual formatting commands through the server validator', () => {
    const doc = createResourceDocument('document');
    const editor = new Editor({ element: document.createElement('div'), extensions: nativeWritingExtensions(doc) });
    try {
      editor.commands.insertContent('Class writing');
      for (const command of [() => editor.commands.toggleHeading({ level: 2 }), () => editor.commands.setParagraph(), () => editor.commands.toggleBulletList(), () => editor.commands.toggleBulletList(), () => editor.commands.toggleOrderedList()]) {
        command(); expect(() => validateResource(doc, 'document')).not.toThrow();
      }
      editor.commands.selectAll(); editor.commands.toggleBold(); editor.commands.toggleUnderline();
      expect(() => validateResource(doc, 'document')).not.toThrow();
      const state = toBase64(Y.encodeStateAsUpdate(doc));
      expect(() => mergeResource(state, state, 'document')).not.toThrow();
      expect(editor.getText().trim()).toBe('Class writing');
    } finally { editor.destroy(); doc.destroy(); }
  });
  it.each([[1,2], [2,1]])('keeps student text when the teacher undoes simultaneous first writing (%i/%i)', (teacherId, learnerId) => {
    const base = createResourceDocument('document');
    const a = new Y.Doc(), b = new Y.Doc();
    a.clientID = teacherId; b.clientID = learnerId;
    Y.applyUpdate(a,Y.encodeStateAsUpdate(base)); Y.applyUpdate(b,Y.encodeStateAsUpdate(base));
    const teacher = new Editor({ element: document.createElement('div'), extensions: nativeWritingExtensions(a) });
    const learner = new Editor({ element: document.createElement('div'), extensions: nativeWritingExtensions(b) });
    try {
      teacher.commands.insertContent('Teacher '); learner.commands.insertContent('Student ');
      const merged = mergeResource(toBase64(Y.encodeStateAsUpdate(a)), toBase64(Y.encodeStateAsUpdate(b)), 'document');
      Y.applyUpdate(a,fromBase64(merged),'server'); Y.applyUpdate(b,fromBase64(merged),'server');
      expect(teacher.getText()).toContain('Teacher'); expect(teacher.getText()).toContain('Student');
      expect(learner.getText()).toBe(teacher.getText());
      expect(teacher.can().undo()).toBe(true);
      expect(teacher.commands.undo()).toBe(true);
      expect(teacher.getText()).toContain('Student');
      expect(teacher.getText()).not.toContain('Teacher');
      expect(teacher.commands.redo()).toBe(true);
      expect(teacher.getText()).toContain('Teacher');
      teacher.view.dom.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
      expect(teacher.getText()).not.toContain('Teacher');
      expect(teacher.getText()).toContain('Student');
    } finally { teacher.destroy(); learner.destroy(); [base,a,b].forEach(doc => doc.destroy()); }
  });
});
