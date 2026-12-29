/** Module 01 content, adapted from the reviewed beginner teacher guide and A01 assignment audit. */
export const MODULE_ONE_OUTCOMES = [
  "Explain ESL and EFL contexts and identify three specific learner needs.",
  "Distinguish explanation, supported practice and purposeful communication.",
  "Design a short communication activity with an observable goal, support, and a fresh check."
] as const;
export const MODULE_ONE_SECTIONS = [
  {
    id: "start",
    number: 1,
    title: "Start here: from knowing to using English",
    minutes: 5,
    markdown: `Think about a language you have tried to learn. Perhaps you could recognize a word or remember a grammar rule, but when someone asked a question, it was difficult to respond.

**Reflect:** What helped you move from recognizing language to actually using it? Write one or two sentences in your own notebook. Revisit them at the end of the module.`,
  },
  {
    id: "read",
    number: 2,
    title: "Read and notice: what effective ESL teaching looks like",
    minutes: 10,
    markdown: `**ESL and EFL.** English as a second or additional language (ESL) often describes people learning English alongside another language, sometimes in an English-speaking environment. English as a foreign language (EFL) often describes learning in a community where another language predominates. Online tutors may teach learners in either context.

These labels do not determine a person's abilities. A learner may speak confidently but find reading difficult; another may understand a great deal before speaking comfortably. Ask about strengths, learning goals and access needs. Existing languages and experiences are resources, not deficits.

Teaching English is more than presenting an explanation. It means helping someone understand, practise and use language for a purpose. Knowing the word *water* is useful; being able to say “I'd like some water, please” and understand a response is a meaningful language outcome.

| Activity | What the learner does | Why it matters |
|---|---|---|
| Explanation and modeling | Sees or hears a teacher model a phrase in context. | Gives meaning and an accessible entry point. |
| Supported practice | Matches phrases to pictures, retrieves words, or rehearses with a sentence frame. | Builds accuracy and confidence. |
| Purposeful communication | Asks and answers in order to exchange information or achieve something. | Uses English to accomplish a goal. |

Choose the support that fits your learners. No single activity type is best for every situation. A beginner might need pictures or a phrase bank; an experienced learner might be ready to make a more demanding response.

**Check your understanding:** If learners can repeat a phrase, what extra evidence would tell you that they can actually use it?`,
  },
  {
    id: "see",
    number: 3,
    title: "See it in action: two teaching approaches",
    minutes: 10,
    markdown: `**Fictional context:** a 10-year-old beginner (A1) interested in school and daily activities. Target phrases: wake up, eat breakfast, go to school; times such as at seven and at eight.

### Example A — Explanation only

The teacher reads definitions from a slide. The learner repeats the words. The teacher asks, “Do you understand?” The learner nods.

### Example B — Supported communication

The teacher shows three routine pictures, models “I wake up at seven” and asks the learner to match each phrase to a picture. The learner chooses times for their own fictional morning routine without showing them to the teacher. The teacher asks, “What time do you wake up?” The learner answers. The learner then chooses a routine to ask about, and the teacher answers from a separate set of times. The teacher gives specific feedback and models a correction only if needed.

**What changed?** Both examples present vocabulary. Example B adds a genuine reason to exchange information, a learner choice and evidence of what the learner can do. A nod is not the same as an independent question and answer.

### Worked example: My morning (10 minutes)

**Can-do goal:** With a picture or phrase bank, the learner can independently ask one question and answer one question about familiar morning activities and times.

| Minute | Teacher and learner actions |
|---|---|
| 0–2 | Show three picture cards; model each phrase. Learner points to the correct image. |
| 2–4 | Model “I wake up at seven.” Learner matches routines to times and rehearses with a sentence frame. |
| 4–8 | Teacher and learner each choose hidden routine times; alternate asking and answering to discover the other person's times. |
| 8–10 | Use fresh routine/time combinations. Without a teacher language prompt, learner asks one question, then answers one. Give one specific next step. |

**Language:** “What time do you ___?” / “I ___ at ___.”

**Support:** A visible picture or phrase bank is allowed in the final check. A teacher-supplied answer counts as additional support, not independent evidence.

**Feedback:** “You used the routine and time clearly. Let's try ‘I go to school at eight.’ Now ask me one question.”

For older beginners, use an age-appropriate timetable or schedule; do not assume younger-looking material is more accessible.

**Adapt to access needs:** If audio is weak, use typed questions, pictures or a low-bandwidth worksheet, and revisit spoken practice when audio works. If a learner hesitates, allow thinking time and offer an example or choice. If the learner already knows the words, ask a follow-up question. For children, use approved communication channels and materials; do not share identifiable learner work or record without appropriate permission.`,
  },
  {
    id: "try",
    number: 4,
    title: "Try it: design your first 10-minute activity",
    minutes: 20,
    markdown: `**Portfolio assignment A01.** Choose a fictional learner or group. Pick daily routines, at the market, school objects or a theme appropriate for the learner. List three specific learning needs (for example a familiar phrase model, clear audio/visual access and thinking time). Describe evidence you would look for rather than assuming needs from age or nationality.

Write a plan using the template below. Aim for one-question/one-answer communication. The finished activity should take 10 minutes; allow 20 minutes to plan it.

| Planning step | Your response |
|---|---|
| Learner context and three needs | Age range, current English ability, strengths and needs (fictional). |
| Can-do outcome | Learner can independently ask one question and answer one question about ___. State allowed support. |
| Model | Teacher shows or says ___ in context. |
| Supported practice | Learner tries the language with a picture, example, gesture or phrase bank. |
| Real use | Learner asks and answers to exchange information not already known. |
| Timing | Show the stages; they should total 10 minutes. |
| Fresh check | Describe new prompts that elicit one question and one answer without teacher language prompting. |
| Response | What feedback or next step will you offer if the learner needs help? |
| Rationale | In one sentence, explain why explaining English is different from using it. |

Use the worked example above as a model, not a script you must copy. You can make the plan in your notebook, a document or any free tool.

**Optional practical resource:** [Daily Routines pictures and activities](/resources/daily-routines) or [free Morning Routines digital practice](/resources/daily-routines/morning-routines). A completed digital activity alone is not proof of independent speaking; keep the separate exchange/check.`,
  },
  {
    id: "check",
    number: 5,
    title: "Practice check",
    minutes: 10,
    markdown: `Answer these independently. When you are ready, open the answer guide below.

1. A learner can read an English sentence but has difficulty using it in conversation. What should a teacher conclude?
   - A. The learner cannot speak any English.
   - B. Reading and speaking may develop differently; collect more examples and plan supported speaking practice.
   - C. Repeating the reading task will automatically improve speaking.
2. Which objective is more observable?
   - A. Learner understands breakfast words.
   - B. Learner can ask and answer a question about breakfast choices using a picture bank.
3. A teacher rehearses a phrase, then asks students to compare their actual breakfast choices. Which part involves purposeful communication, and why?
4. For a 13-year-old beginner, which material is preferable: a suitable timetable with simple prompts or a preschool worksheet with identical language? Explain why.
5. Rewrite this task: “Teacher explains five classroom objects and asks, ‘Do you understand?’” Give a can-do goal, a supported practice step, one genuine use task and a fresh check.`,
  },
  {
    id: "reflect",
    number: 6,
    title: "Reflect and finish your portfolio",
    minutes: 15,
    markdown: `Keep your A01 plan and the rationale you wrote. Check your work against these indicators before moving on:

- The plan explains the fictional learner's likely goal and names three specific learning needs.
- The goal is observable and states allowed support.
- The model and practice steps prepare a learner for independent use.
- The learner has a meaningful choice or reason to exchange information.
- The final check matches the exact goal; the teacher has a clear next-step response.

Use three descriptive levels for each outcome, not a percentage: **Not yet** means key evidence is absent or misaligned; **Developing** means some evidence is present but needs a meaningful correction; **Ready to try** means aligned, usable evidence is present.

| Outcome | Ready-to-try evidence |
|---|---|
| 01.1 Recognize contexts | Explains ESL/EFL contexts, names three specific fictional learner needs and avoids assumptions. |
| 01.2 Recognize effective learning | Distinguishes explanation, supported practice and purposeful communication; the rationale shows why the exchange matters. |
| 01.3 Design a first activity | A ten-minute plan has a genuine information gap, accessible support and an independent check matching the one-question/one-answer goal. |

Review your plan privately, or share it with a consenting adult peer. Ask for one strength and one concrete next step, revise one part and mark your second version “A01 v2”. Do not include real learner names, identifiable work or recordings. No submission is required to use this guide. An online rehearsal may be simulated with an adult, not a child.

**Optional reading and viewing:** [British Council TeachingEnglish: Teaching speaking – fluency](https://www.teachingenglish.org.uk/professional-development/teachers/managing-lesson/teaching-speaking-unit-9-fluency). Notice an example of a learner making a meaningful choice rather than repeating a teacher. Apply one observation to your plan.

Further reading: [Council of Europe CEFR overview](https://www.coe.int/en/web/portfolio/the-common-european-framework-of-reference-for-languages-learning-teaching-assessment-cefr-), [Cambridge English Teaching Framework: Learning and the Learner](https://www.cambridgeenglish.org/educators-organisations/professional-development/teaching-framework/learning/), and [British Council lesson planning resources](https://www.teachingenglish.org.uk/professional-development/teachers/planning-lessons-and-courses).

The examples are original and fictional. This is practical professional development, not an accredited qualification or a teaching license.`,
  },
] as const;

export const MODULE_ONE_ANSWER_GUIDE = `1. **B.** Skill in reading does not determine skill in speaking. Gather evidence and plan supported communication.
2. **B.** It states a visible learner action and the allowed support.
3. Comparing actual breakfast choices exchanges information. Rehearsal helps prepare learners but is not itself proof of purposeful use.
4. The age-appropriate timetable preserves the learner's maturity while keeping English accessible.
5. One suitable example: the learner can independently ask which classroom object a partner chose and answer one question about their own hidden object using a picture bank. Model “What do you have?” / “I have a pencil.” Match pictures to words, rehearse with the frame, then exchange hidden object choices with a partner. Check with two fresh object choices: learner asks one question and answers one without a teacher language prompt. Other coherent sequences are acceptable if the goal, support, use and check align.`;
