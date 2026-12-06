# Teacher homepage and no-prep guide preview

Preview-only editorial release. Production promotion requires a separate decision.
The brand spelling in the new copy and shared public identity is **WeKnow English**.

## Review

- Homepage: `/?view=homepage` (also works while signed in; normal `/` account routing is retained).
- Article: `/resources/no-prep-english-games`.
- Article source: `content/teacher-guides/no-prep-english-games.md`.
- Homepage copy and examples: `components/landing/TeacherHomepage.tsx`.

The homepage focuses on choosing a library starter, inviting a class, assigning
practice and reviewing responses. Topic cards are labelled examples, not live
student results or public interactive previews. No assignment-speed promise or
learning-gain claim is made.

## Add the original games

Edit the Markdown file. Replace each bracketed activity heading and its quoted
editorial prompt with the actual activity. There are five slots: vocabulary,
listening/action, questions/answers, pictures/descriptions and retrieval review.
Keep level, objective, materials, timing, rules, exact teacher prompts, student
examples, online/offline adaptations and a check for understanding. Add classroom
observations only after the activity has been tried.

Before a later public release, remove the article's editorial notice and slot
instructions, review the headline and claims, update the homepage/footer draft
labels, and then explicitly change its noindex metadata and register it in the
existing sitemap. It is intentionally absent from the sitemap in this preview.
The article uses a separate static draft route so it can be reviewed before
entering the existing published resource-article collection.

No account policies, database tables, content assignments or email flows change.
