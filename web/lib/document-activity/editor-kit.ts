import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';

/** Reusable writing schema. Transport adapters supply their own collaboration extension. */
export function documentWritingKit(native = false) {
  return [StarterKit.configure({
    undoRedo: false, codeBlock: false, code: false, blockquote: false, horizontalRule: false, strike: false,
    ...(native ? { link: false, underline: false, heading: { levels: [1,2,3] as (1|2|3)[] } } : {}),
  }), Underline];
}
