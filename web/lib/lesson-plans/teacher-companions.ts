import type { PublicLessonSampleData } from '@/components/landing/DailyRoutinesSample';

/** Public teaching companions. Filenames are an allowlist, never request paths. */
export type TeacherCompanion = {
  slug: string; title: string; description: string; task: string;
  previewImage?: string; previewAlt: string;
  wordFile: string; pdfFile: string; slidesFile: string;
  seoTitle: string; seoDescription: string;
  skillTarget: string; model: string; inClass: string; materialsLabel: string;
  practiceHref: string; practiceLabel: string; words: string; note: string;
  cefr?: 'A1' | 'A2'; extraFiles?: readonly string[];
  alignment?: { href: string; title: string };
  sample?: PublicLessonSampleData;
};

export const TEACHER_COMPANIONS: readonly TeacherCompanion[] = [
  {
    "slug": "school-things",
    "title": "School Things",
    "description": "Name familiar school objects, then practise asking for and lending them.",
    "task": "Classroom dialogue",
    "previewImage": "/resources/school-things-preview.png",
    "previewAlt": "School Things worksheet with eight object pictures and a word bank.",
    "wordFile": "WeKnow-English-School-Things-Companion.docx",
    "pdfFile": "WeKnow-English-School-Things-Printable.pdf",
    "slidesFile": "WeKnow-English-School-Things-Slides.pptx",
    "seoTitle": "School Things ESL Lesson for Kids: Classroom Objects",
    "seoDescription": "Teach eight classroom objects with an A1 picture lesson, a borrowing dialogue, editable PowerPoint slides, and a printable matching worksheet.",
    "skillTarget": "I can name classroom objects and ask to borrow one.",
    "model": "Can I borrow a ruler, please? Yes, here you are.",
    "inClass": "Show two classroom objects and model the exchange. In pairs, one learner borrows an object and the other lends it. Swap roles and use a new object.",
    "materialsLabel": "Eight picture cards, matching worksheet, dialogue and answer key",
    "practiceHref": "/teacher/activity-builder/library/3a587891-8631-462f-8c0e-0af04d3b9a14",
    "practiceLabel": "Preview the School Things picture activity",
    "words": "school bag, rubber, pencil, ruler, notebook, book, pencil case, pen",
    "note": "The printable dialogue is teacher-assessed. The online picture check practises object names; it does not assess the spoken dialogue.",
    "extraFiles": []
  },
  {
    "slug": "animals",
    "title": "Animals",
    "description": "Name eight animals and give clues for a partner to guess one.",
    "task": "Describe and guess",
    "previewImage": "/resources/animals-preview.png",
    "previewAlt": "Animals matching worksheet with eight animal pictures and a word bank.",
    "wordFile": "WeKnow-English-Animals-Companion.docx",
    "pdfFile": "WeKnow-English-Animals-Printable.pdf",
    "slidesFile": "WeKnow-English-Animals-Lesson.pptx",
    "seoTitle": "Animals ESL Lesson for Kids: Animal Vocabulary and Clues",
    "seoDescription": "Teach eight animal names with an A1 describe-and-guess lesson, editable PowerPoint slides, picture cards, and a printable matching worksheet.",
    "skillTarget": "I can name an animal and give clues about it.",
    "model": "It has a long neck. Is it a giraffe?",
    "inClass": "Model one easy clue. Give pairs thinking time, then have them pick an animal, say one or two clues, and guess. Swap roles.",
    "materialsLabel": "Eight picture cards, matching worksheet, guess-the-animal task and answer key",
    "practiceHref": "/teacher/activity-builder/library/c69c370e-7f8f-4270-a29b-febca6f19d01",
    "practiceLabel": "Preview the Animals picture activity",
    "words": "cat, dog, duck, hamster, snake, lizard, lion, giraffe",
    "note": "The printable description task is teacher-assessed. Start online with picture practice; pilot audio and some sentence-picture examples still need review.",
    "extraFiles": [],
    "alignment": {
      "href": "/resources#lesson-pack-a2-animals-and-subjects",
      "title": "Vocabulary lead-in to Animals Around the World — Lesson 1"
    }
  },
  {
    "slug": "daily-routines",
    "title": "Daily Routines",
    "description": "Use pictures to talk about what you do before school.",
    "task": "Sequence and talk",
    "previewImage": "/resources/daily-routines-preview.png",
    "previewAlt": "Daily Routines worksheet with four morning-action illustrations and a word bank.",
    "wordFile": "WeKnow-English-Daily-Routines-Companion.docx",
    "pdfFile": "WeKnow-English-Daily-Routines-Printable.pdf",
    "slidesFile": "WeKnow-English-Daily-Routines-Slides.pptx",
    "extraFiles": [
      "Morning-to-Night-Extension.docx",
      "Morning-to-Night-Extension.pdf"
    ],
    "seoTitle": "Daily Routines ESL Lesson Plan for Kids",
    "seoDescription": "Teach daily routines to A1 English learners with a free picture quiz and a listen-and-sequence activity, plus slides, a printable worksheet and speaking practice.",
    "skillTarget": "I can say what I do before school in order.",
    "model": "First, I wake up. Then, I eat breakfast. Finally, I go to school.",
    "inClass": "Show three morning-action pictures and invite learners to put them in order. Model the sentence starters. Partners ask what they do before school and answer with two or three steps.",
    "materialsLabel": "Four-picture worksheet, speaking frame, short teaching guide and answer key",
    "practiceHref": "#daily-routines-quiz",
    "practiceLabel": "Play the Daily Routines Picture Quiz",
    "words": "wake up, get dressed, brush my teeth, eat breakfast, go to school",
    "note": "The free picture quiz checks recognition. Use the partner task and exit check to hear learners say their own routine.",
    "alignment": {
      "href": "/resources#lesson-pack-a1-routines",
      "title": "Morning Routines and Daily Routines mini-series"
    }
  },
  {
    "slug": "fruit-and-vegetables",
    "title": "At the Market",
    "description": "Turn six familiar foods into a conversation. In this short A1 lesson, primary learners read a picture shopping list and ask for the items at a class stall. Start with apples, bananas, oranges, tomatoes, carrots, and potatoes. Model one exchange before partners take turns.",
    "task": "I can ask politely for fruit and vegetables.",
    "cefr": "A1",
    "previewImage": "/resources/classroom-checks/fruit-and-vegetables/apple.webp",
    "previewAlt": "At the Market lesson illustration",
    "wordFile": "WeKnow-English-At-the-Market-Companion.docx",
    "pdfFile": "WeKnow-English-At-the-Market-Printable.pdf",
    "slidesFile": "WeKnow-English-At-the-Market-Slides.pptx",
    "extraFiles": [
      "WeKnow-English-At-the-Market-Quick-Check.html",
      "Image-Credits.txt"
    ],
    "seoTitle": "Fruit and Vegetables ESL Lesson for Kids: At the Market",
    "seoDescription": "Teach A1 English learners to shop for fruit and vegetables. Try a picture check, then use the editable slides, stall cards, and shopping lists.",
    "skillTarget": "I can ask politely for fruit and vegetables.",
    "model": "Can I have two apples, please? Yes, here you are.",
    "inClass": "Give or show one learner a two-item shopping list. The shopper points to a picture and asks, “Can I have two apples, please?” The stallholder hands over the matching pictures and says, “Yes, here you are.” Switch roles and repeat with a new list.",
    "materialsLabel": "Editable student activity, printable practice and teacher guidance",
    "practiceHref": "#classroom-quick-check",
    "practiceLabel": "Play the At the Market Quick Check",
    "words": "apples, bananas, oranges, tomatoes, carrots, potatoes",
    "note": "Now choose an item and a number. Ask a partner: “Can I have …, please?” The stallholder says, “Yes, here you are.”",
    "alignment": {
      "href": "/resources#lesson-pack-a1-fruits-vegetables-and-clothes",
      "title": "Fruits and Vegetables — Lesson 2"
    },
    "sample": {
      "id": "classroom-quick-check",
      "title": "At the Market Quick Check",
      "intro": "Read the shopper’s request. Choose the matching pictures.",
      "takeaway": "Now choose an item and a number. Ask a partner: “Can I have …, please?” The stallholder says, “Yes, here you are.”",
      "completionTitle": "Quick check complete",
      "lessonLabel": "Get the At the Market teaching pack",
      "questions": [
        {
          "clue": "Read the shopper’s request. Choose the matching pictures.",
          "prompt": "Can I have two apples, please?",
          "options": [
            "one apple",
            "two apples",
            "two oranges"
          ],
          "optionImages": [
            [
              "/resources/classroom-checks/fruit-and-vegetables/apple.webp"
            ],
            [
              "/resources/classroom-checks/fruit-and-vegetables/apple.webp",
              "/resources/classroom-checks/fruit-and-vegetables/apple.webp"
            ],
            [
              "/resources/classroom-checks/fruit-and-vegetables/orange.webp",
              "/resources/classroom-checks/fruit-and-vegetables/orange.webp"
            ]
          ],
          "answer": "two apples",
          "retry": "Look for two. Which pictures show apples?",
          "feedback": "Yes, two apples. “Yes, here you are.”"
        },
        {
          "clue": "Read the shopper’s request. Choose the matching pictures.",
          "prompt": "Can I have three carrots, please?",
          "options": [
            "three potatoes",
            "two carrots",
            "three carrots"
          ],
          "optionImages": [
            [
              "/resources/classroom-checks/fruit-and-vegetables/potato.webp",
              "/resources/classroom-checks/fruit-and-vegetables/potato.webp",
              "/resources/classroom-checks/fruit-and-vegetables/potato.webp"
            ],
            [
              "/resources/classroom-checks/fruit-and-vegetables/carrot.webp",
              "/resources/classroom-checks/fruit-and-vegetables/carrot.webp"
            ],
            [
              "/resources/classroom-checks/fruit-and-vegetables/carrot.webp",
              "/resources/classroom-checks/fruit-and-vegetables/carrot.webp",
              "/resources/classroom-checks/fruit-and-vegetables/carrot.webp"
            ]
          ],
          "answer": "three carrots",
          "retry": "Count three carrots. Try again.",
          "feedback": "Yes, three carrots. “Yes, here you are.”"
        },
        {
          "clue": "Read the shopper’s request. Choose the matching pictures.",
          "prompt": "Can I have two tomatoes, please?",
          "options": [
            "two tomatoes",
            "three tomatoes",
            "two potatoes"
          ],
          "optionImages": [
            [
              "/resources/classroom-checks/fruit-and-vegetables/tomato.webp",
              "/resources/classroom-checks/fruit-and-vegetables/tomato.webp"
            ],
            [
              "/resources/classroom-checks/fruit-and-vegetables/tomato.webp",
              "/resources/classroom-checks/fruit-and-vegetables/tomato.webp",
              "/resources/classroom-checks/fruit-and-vegetables/tomato.webp"
            ],
            [
              "/resources/classroom-checks/fruit-and-vegetables/potato.webp",
              "/resources/classroom-checks/fruit-and-vegetables/potato.webp"
            ]
          ],
          "answer": "two tomatoes",
          "retry": "Look for tomatoes, then count two.",
          "feedback": "Yes, two tomatoes. “Yes, here you are.”"
        }
      ]
    }
  },
  {
    "slug": "clothes-for-the-weather",
    "title": "Clothes for the Weather",
    "description": "What would you wear on a cold day? Primary learners match familiar clothes to three kinds of weather, then make their choice in English. Use a jacket, gloves, a raincoat, rain boots, a shirt, and shorts.",
    "task": "I can choose clothes for the weather and explain my choice.",
    "cefr": "A1",
    "previewImage": "/resources/classroom-checks/clothes-for-the-weather/cold.webp",
    "previewAlt": "Clothes for the Weather lesson illustration",
    "wordFile": "WeKnow-English-Clothes-for-the-Weather-Student-Cards.docx",
    "pdfFile": "WeKnow-English-Clothes-for-the-Weather-Student-Cards.pdf",
    "slidesFile": "WeKnow-English-Clothes-for-the-Weather-Slides.pptx",
    "extraFiles": [
      "WeKnow-English-Clothes-for-the-Weather-Quick-Check.html",
      "WeKnow-English-Clothes-for-the-Weather-Teacher-Key.docx",
      "WeKnow-English-Clothes-for-the-Weather-Teacher-Key.pdf"
    ],
    "seoTitle": "Clothes and Weather ESL Lesson for Kids",
    "seoDescription": "Help A1 learners choose clothes for cold, rainy, or hot weather. Use a picture check, editable slides, and printable weather and clothing cards.",
    "skillTarget": "I can choose clothes for the weather and explain my choice.",
    "model": "It’s cold. I need a jacket.",
    "inClass": "Show the cold picture. Model “It’s cold. I need a jacket.” Give pairs a new weather picture. One child asks “What do you need?” and the other chooses a picture and answers. Swap roles. Accept other sensible answers.",
    "materialsLabel": "Editable student activity, printable practice and teacher guidance",
    "practiceHref": "#classroom-quick-check",
    "practiceLabel": "Play the Clothes for the Weather Quick Check",
    "words": "jacket, gloves, raincoat, rain boots, shirt, shorts",
    "note": "Tell a partner two sentences: “It’s _____. I need _____.” Choose any sensible clothes for that weather.",
    "alignment": {
      "href": "/resources#lesson-pack-a1-fruits-vegetables-and-clothes",
      "title": "Clothes — Lesson 2"
    },
    "sample": {
      "id": "classroom-quick-check",
      "title": "Clothes for the Weather Quick Check",
      "intro": "Read the weather. Pick one thing to wear.",
      "takeaway": "Tell a partner two sentences: “It’s _____. I need _____.” Choose any sensible clothes for that weather.",
      "completionTitle": "Quick check complete",
      "lessonLabel": "Get the Clothes for the Weather teaching pack",
      "questions": [
        {
          "image": "/resources/classroom-checks/clothes-for-the-weather/cold.webp",
          "clue": "Cold weather",
          "prompt": "It’s cold. What will help you stay warm?",
          "options": [
            "shorts",
            "a jacket",
            "a shirt"
          ],
          "optionImages": [
            [
              "/resources/classroom-checks/clothes-for-the-weather/shorts.webp"
            ],
            [
              "/resources/classroom-checks/clothes-for-the-weather/jacket.webp"
            ],
            [
              "/resources/classroom-checks/clothes-for-the-weather/shirt.webp"
            ]
          ],
          "answer": "a jacket",
          "retry": "Which of these is warm enough over a shirt?",
          "feedback": "A jacket is a good choice. “I need a jacket.”"
        },
        {
          "image": "/resources/classroom-checks/clothes-for-the-weather/rainy.webp",
          "clue": "Rainy weather",
          "prompt": "It’s rainy. What will help you stay dry?",
          "options": [
            "gloves",
            "a raincoat",
            "a shirt"
          ],
          "optionImages": [
            [
              "/resources/classroom-checks/clothes-for-the-weather/gloves.webp"
            ],
            [
              "/resources/classroom-checks/clothes-for-the-weather/rain_coat.webp"
            ],
            [
              "/resources/classroom-checks/clothes-for-the-weather/shirt.webp"
            ]
          ],
          "answer": "a raincoat",
          "retry": "Look for a coat made for the rain.",
          "feedback": "A raincoat is a good choice. “I need a raincoat.”"
        },
        {
          "image": "/resources/classroom-checks/clothes-for-the-weather/hot.webp",
          "clue": "Hot weather",
          "prompt": "It’s hot. What will help you stay cool?",
          "options": [
            "shorts",
            "rain boots",
            "gloves"
          ],
          "optionImages": [
            [
              "/resources/classroom-checks/clothes-for-the-weather/shorts.webp"
            ],
            [
              "/resources/classroom-checks/clothes-for-the-weather/rain_boots.webp"
            ],
            [
              "/resources/classroom-checks/clothes-for-the-weather/gloves.webp"
            ]
          ],
          "answer": "shorts",
          "retry": "Which of these will feel cooler in hot weather?",
          "feedback": "Shorts are a good choice. “I need shorts.”"
        }
      ]
    }
  },
  {
    "slug": "around-town",
    "title": "Around Town",
    "description": "This A1 map lesson gives primary learners a reason to ask where a place is. Find the library, park, school, cafe, supermarket, and hospital, then practice “next to” and “across from” with one clear street.",
    "task": "I can say where a place is on a simple map.",
    "cefr": "A1",
    "previewImage": "/resources/classroom-checks/around-town/town.svg",
    "previewAlt": "Around Town lesson illustration",
    "wordFile": "WeKnow-English-Around-Town-Companion.docx",
    "pdfFile": "WeKnow-English-Around-Town-Printable.pdf",
    "slidesFile": "WeKnow-English-Around-Town-Slides.pptx",
    "extraFiles": [
      "WeKnow-English-Around-Town-Quick-Check.html"
    ],
    "seoTitle": "Around Town ESL Lesson for Kids: Places and a Map",
    "seoDescription": "Teach A1 learners to ask where places are and answer with next to or across from. Includes an interactive map check, slides, and a printable town map.",
    "skillTarget": "I can say where a place is on a simple map.",
    "model": "Where’s the library? It’s next to the park.",
    "inClass": "Find the library and ask “Where’s the library?” Model “It’s next to the park.” Then trace across Main Street and model “It’s across from the cafe.” Partners choose a new place and take turns asking and answering. This lesson does not require students to give turn-by-turn directions.",
    "materialsLabel": "Editable student activity, printable practice and teacher guidance",
    "practiceHref": "#classroom-quick-check",
    "practiceLabel": "Play the Around Town Quick Check",
    "words": "library, park, school, cafe, supermarket, hospital; next to, across from",
    "note": "Point to a new place on the map. Ask your partner, “Where’s the _____?” Answer with “next to” or “across from.”",
    "alignment": {
      "href": "/resources#lesson-pack-a1-pets-and-around-town",
      "title": "Around Town — Lesson 1"
    },
    "sample": {
      "id": "classroom-quick-check",
      "title": "Around Town Quick Check",
      "intro": "Read the map. Choose the place that completes the answer.",
      "takeaway": "Point to a new place on the map. Ask your partner, “Where’s the _____?” Answer with “next to” or “across from.”",
      "completionTitle": "Quick check complete",
      "lessonLabel": "Get the Around Town teaching pack",
      "questions": [
        {
          "image": "/resources/classroom-checks/around-town/town.svg",
          "clue": "Town map. Top row, left to right: library, park, school. Bottom row across Main Street, left to right: cafe, supermarket, hospital.",
          "prompt": "Where’s the library? It’s next to the …",
          "options": [
            "school",
            "park",
            "cafe"
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "park",
          "retry": "Next to means beside it on the same side of Main Street.",
          "feedback": "Yes. It’s next to the park."
        },
        {
          "image": "/resources/classroom-checks/around-town/town.svg",
          "clue": "Town map. Top row, left to right: library, park, school. Bottom row across Main Street, left to right: cafe, supermarket, hospital.",
          "prompt": "Where’s the school? It’s across from the …",
          "options": [
            "supermarket",
            "hospital",
            "library"
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "hospital",
          "retry": "Look right across Main Street from the school, in the same column.",
          "feedback": "Yes. It’s across from the hospital."
        },
        {
          "image": "/resources/classroom-checks/around-town/town.svg",
          "clue": "Town map. Top row, left to right: library, park, school. Bottom row across Main Street, left to right: cafe, supermarket, hospital.",
          "prompt": "Where’s the supermarket? It’s across from the …",
          "options": [
            "park",
            "cafe",
            "school"
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "park",
          "retry": "Trace straight across Main Street from the supermarket.",
          "feedback": "Yes. It’s across from the park."
        }
      ]
    }
  },
  {
    "slug": "hobbies",
    "title": "Hobbies",
    "description": "Give learners a real reason to ask “Do you like drawing?” In this A1 lesson, children name six hobbies and use yes-or-no answers in a short partner survey: singing, dancing, listening to music, reading comics, drawing, and riding a bike.",
    "task": "I can ask a classmate about hobbies and record their answers.",
    "cefr": "A1",
    "previewImage": "/resources/classroom-checks/hobbies/riding-a-bike.webp",
    "previewAlt": "Hobbies lesson illustration",
    "wordFile": "WeKnow-English-Hobbies-Companion.docx",
    "pdfFile": "WeKnow-English-Hobbies-Printable.pdf",
    "slidesFile": "WeKnow-English-Hobbies-Slides.pptx",
    "extraFiles": [
      "WeKnow-English-Hobbies-Quick-Check.html"
    ],
    "seoTitle": "Hobbies ESL Lesson for Kids: Ask and Answer",
    "seoDescription": "Teach A1 hobbies vocabulary with illustrated slides, a partner survey, a picture quick check, and a printable activity sheet.",
    "skillTarget": "I can ask a classmate about hobbies and record their answers.",
    "model": "Do you like drawing? Yes, I do. No, I don’t.",
    "inClass": "Show one picture and model “Do you like drawing?” Ask a partner to answer “Yes, I do” or “No, I don’t.” Give pairs three pictures to ask about and record their answers with a tick in the yes or no column. Model one round, then switch roles.",
    "materialsLabel": "Editable student activity, printable practice and teacher guidance",
    "practiceHref": "#classroom-quick-check",
    "practiceLabel": "Play the Hobbies Quick Check",
    "words": "singing, dancing, listening to music, reading comics, drawing, riding a bike",
    "note": "Ask a partner about a hobby: “Do you like …?” Listen for “Yes, I do.” or “No, I don’t.”",
    "alignment": {
      "href": "/resources#lesson-pack-a2-holiday-and-free-time",
      "title": "Lead-in to Free Time — Lesson 1"
    },
    "sample": {
      "id": "classroom-quick-check",
      "title": "Hobbies Quick Check",
      "intro": "Match hobbies to pictures and practise asking or answering.",
      "takeaway": "Ask a partner about a hobby: “Do you like …?” Listen for “Yes, I do.” or “No, I don’t.”",
      "completionTitle": "Quick check complete",
      "lessonLabel": "Get the Hobbies teaching pack",
      "questions": [
        {
          "clue": "Match hobbies to pictures and practise asking or answering.",
          "prompt": "Do you like drawing? Choose the picture.",
          "options": [
            "dancing",
            "drawing",
            "singing"
          ],
          "optionImages": [
            [
              "/resources/classroom-checks/hobbies/dancing.webp"
            ],
            [
              "/resources/classroom-checks/hobbies/drawing.webp"
            ],
            [
              "/resources/classroom-checks/hobbies/singing.webp"
            ]
          ],
          "answer": "drawing",
          "retry": "Look for someone making a picture.",
          "feedback": "That’s drawing. Ask: “Do you like drawing?”"
        },
        {
          "clue": "Match hobbies to pictures and practise asking or answering.",
          "prompt": "Do you like reading comics? Your card says YES. What can you say?",
          "options": [
            "No, I don’t.",
            "Yes, I do.",
            "Do you like reading comics?"
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "Yes, I do.",
          "retry": "Your card says yes. Choose a yes answer.",
          "feedback": "Yes, I do. Now try answering with a NO card."
        },
        {
          "image": "/resources/classroom-checks/hobbies/riding-a-bike.webp",
          "clue": "A child riding a bicycle",
          "prompt": "Look at the picture. Which question matches?",
          "options": [
            "Do you like listening to music?",
            "Do you like riding a bike?",
            "Do you like singing?"
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "Do you like riding a bike?",
          "retry": "What hobby can you see in the picture?",
          "feedback": "Do you like riding a bike? Try asking a partner."
        }
      ]
    }
  },
  {
    "slug": "school-subjects",
    "title": "School Subjects",
    "description": "Why is science your favourite subject? Give upper-primary learners language to answer the question. Use six familiar subjects: science, maths, geography, history, music, and computing. Match each subject to one activity, then practise giving a reason.",
    "task": "I can name a school subject and give a reason for my choice.",
    "cefr": "A2",
    "previewImage": "/resources/classroom-checks/school-subjects/science.webp",
    "previewAlt": "School Subjects lesson illustration",
    "wordFile": "WeKnow-English-School-Subjects-Student-Activity.docx",
    "pdfFile": "WeKnow-English-School-Subjects-Student-Activity.pdf",
    "slidesFile": "WeKnow-English-School-Subjects-Slides.pptx",
    "extraFiles": [
      "WeKnow-English-School-Subjects-Quick-Check.html",
      "WeKnow-English-School-Subjects-Teacher-Key.docx",
      "WeKnow-English-School-Subjects-Teacher-Key.pdf"
    ],
    "seoTitle": "School Subjects ESL Lesson for Kids: Give a Reason",
    "seoDescription": "Teach A2 pupils to name six school subjects and explain their favourite with because. Includes slides, printable practice, and a quick check.",
    "skillTarget": "I can name a school subject and give a reason for my choice.",
    "model": "My favourite subject is science because we do experiments.",
    "inClass": "Put two subject names on the board. Model “My favourite subject is science because we do experiments.” Ask pairs to choose any subject and give their own reason. Give learners who need support an activity phrase and the starter “I like ___ because ___.”",
    "materialsLabel": "Editable student activity, printable practice and teacher guidance",
    "practiceHref": "#classroom-quick-check",
    "practiceLabel": "Play the School Subjects Quick Check",
    "words": "science, maths, geography, history, music, computing; because",
    "note": "Tell a partner your favourite subject. Give one reason after “because.” Your answer does not have to match anyone else’s.",
    "alignment": {
      "href": "/resources#lesson-pack-a2-animals-and-subjects",
      "title": "My Most Interesting Subject — Lesson 1"
    },
    "sample": {
      "id": "classroom-quick-check",
      "title": "School Subjects Quick Check",
      "intro": "Read each clue and match the subject to a reason.",
      "takeaway": "Tell a partner your favourite subject. Give one reason after “because.” Your answer does not have to match anyone else’s.",
      "completionTitle": "Quick check complete",
      "lessonLabel": "Get the School Subjects teaching pack",
      "questions": [
        {
          "clue": "Read each clue and match the subject to a reason.",
          "prompt": "We write code. Which subject matches this clue?",
          "options": [
            "music",
            "computing",
            "history"
          ],
          "optionImages": [
            [
              "/resources/classroom-checks/school-subjects/music.webp"
            ],
            [
              "/resources/classroom-checks/school-subjects/computing.webp"
            ],
            [
              "/resources/classroom-checks/school-subjects/history.webp"
            ]
          ],
          "answer": "computing",
          "retry": "Which subject is about using computers and writing code?",
          "feedback": "Computing. We write code in computing."
        },
        {
          "image": "/resources/classroom-checks/school-subjects/science.webp",
          "clue": "A science experiment symbol",
          "prompt": "Complete the model: “I like science because …”",
          "options": [
            "we play instruments.",
            "we learn about the past.",
            "we do experiments."
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "we do experiments.",
          "retry": "Think of the science clue from the lesson.",
          "feedback": "I like science because we do experiments."
        },
        {
          "clue": "Read each clue and match the subject to a reason.",
          "prompt": "In geography, we use maps. Which answer tells you why the student likes it?",
          "options": [
            "I like geography because we use maps.",
            "I like geography.",
            "What’s your favourite subject?"
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "I like geography because we use maps.",
          "retry": "Look for an answer that gives a reason after “because.”",
          "feedback": "“Because we use maps” tells you why."
        }
      ]
    }
  },
  {
    "slug": "plan-a-day-out",
    "title": "Plan a Day Out",
    "description": "Give pairs a short timetable and two priorities. They choose where to go and when, using “Let’s go to … at …,” “That works,” and “How about …?” The schedule is fictional: no real routes, addresses, or prices are needed.",
    "task": "I can read a timetable and agree on two places to visit.",
    "cefr": "A2",
    "previewAlt": "Plan a Day Out lesson illustration",
    "wordFile": "WeKnow-English-Plan-a-Day-Out-Companion.docx",
    "pdfFile": "WeKnow-English-Plan-a-Day-Out-Printable.pdf",
    "slidesFile": "WeKnow-English-Plan-a-Day-Out-Slides.pptx",
    "extraFiles": [
      "WeKnow-English-Plan-a-Day-Out-Quick-Check.html"
    ],
    "seoTitle": "Plan a Day Out ESL Lesson for Kids: Times and Suggestions",
    "seoDescription": "Teach A2 learners to read a simple timetable, make suggestions, and agree on a two-stop day out. Includes slides and printables.",
    "skillTarget": "I can read a timetable and agree on two places to visit.",
    "model": "Let’s go to the museum at noon. How about 2 p.m.?",
    "inClass": "Put two places and their available start times on the board. Say, “Let’s go to the museum at noon.” Ask a partner to check the schedule and respond. If a suggestion does not work, ask “How about 2 p.m.?” Pairs agree on two places in order and tell the class their plan.",
    "materialsLabel": "Editable student activity, printable practice and teacher guidance",
    "practiceHref": "#classroom-quick-check",
    "practiceLabel": "Play the Plan a Day Out Quick Check",
    "words": "Let’s go to…, at…, That works, How about…?",
    "note": "Pick two different stops and two different times. Suggest your first stop using “Let’s go to … at …,” then listen to your partner’s idea.",
    "alignment": {
      "href": "/resources#lesson-pack-a2-holiday-and-free-time",
      "title": "Lead-in to Holiday Planning — Lesson 2"
    },
    "sample": {
      "id": "classroom-quick-check",
      "title": "Plan a Day Out Quick Check",
      "intro": "Read the start times. Choose a plan that works.",
      "takeaway": "Pick two different stops and two different times. Suggest your first stop using “Let’s go to … at …,” then listen to your partner’s idea.",
      "completionTitle": "Quick check complete",
      "lessonLabel": "Get the Plan a Day Out teaching pack",
      "questions": [
        {
          "clue": "Read the start times. Choose a plan that works.",
          "prompt": "When can you visit the market?",
          "options": [
            "At noon",
            "At 10 a.m.",
            "At 2 p.m."
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "At 10 a.m.",
          "retry": "Find the market row. Which time says Yes?",
          "feedback": "At 10 a.m. That is the available start time for the market.",
          "schedule": {
            "times": [
              "10 a.m.",
              "Noon",
              "2 p.m."
            ],
            "rows": [
              [
                "Park",
                true,
                true,
                true
              ],
              [
                "Market",
                true,
                false,
                false
              ],
              [
                "Museum",
                false,
                true,
                true
              ],
              [
                "Beach swim",
                false,
                false,
                true
              ]
            ]
          }
        },
        {
          "clue": "Read the start times. Choose a plan that works.",
          "prompt": "The museum is closed at 10 a.m. What is the earliest start time that works?",
          "options": [
            "2 p.m.",
            "10 a.m.",
            "Noon"
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "Noon",
          "retry": "Look at the museum row. Choose the first time that says Yes.",
          "feedback": "Noon. The museum can also start at 2 p.m., but that is later.",
          "schedule": {
            "times": [
              "10 a.m.",
              "Noon",
              "2 p.m."
            ],
            "rows": [
              [
                "Park",
                true,
                true,
                true
              ],
              [
                "Market",
                true,
                false,
                false
              ],
              [
                "Museum",
                false,
                true,
                true
              ],
              [
                "Beach swim",
                false,
                false,
                true
              ]
            ]
          }
        },
        {
          "clue": "Read the start times. Choose a plan that works.",
          "prompt": "One partner wants the museum. One wants the beach swim. Which plan works for both?",
          "options": [
            "Museum at noon, then beach swim at 2 p.m.",
            "Beach swim at noon, then museum at 2 p.m.",
            "Museum at noon, then park at 2 p.m."
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "Museum at noon, then beach swim at 2 p.m.",
          "retry": "Your two stops must be the museum and the beach swim. Check the time for each.",
          "feedback": "That works: museum at noon, then beach swim at 2 p.m.",
          "schedule": {
            "times": [
              "10 a.m.",
              "Noon",
              "2 p.m."
            ],
            "rows": [
              [
                "Park",
                true,
                true,
                true
              ],
              [
                "Market",
                true,
                false,
                false
              ],
              [
                "Museum",
                false,
                true,
                true
              ],
              [
                "Beach swim",
                false,
                false,
                true
              ]
            ]
          }
        }
      ]
    }
  },
  {
    "slug": "caring-for-a-pet",
    "title": "Caring for a Pet",
    "description": "Meet Pip, a pretend dog. Read three picture clues, ask “What does it need?” and use “It needs…” to make a one-day plan with a partner. This pack is English practice, not advice on caring for a real animal.",
    "task": "I can use picture clues to describe what a pretend pet needs.",
    "cefr": "A1",
    "previewImage": "/resources/classroom-checks/caring-for-a-pet/water.svg",
    "previewAlt": "Caring for a Pet lesson illustration",
    "wordFile": "WeKnow-English-Caring-for-a-Pet-Student-Sheet.docx",
    "pdfFile": "WeKnow-English-Caring-for-a-Pet-Printable.pdf",
    "slidesFile": "WeKnow-English-Caring-for-a-Pet-Slides.pptx",
    "extraFiles": [
      "WeKnow-English-Caring-for-a-Pet-Quick-Check.html",
      "WeKnow-English-Caring-for-a-Pet-Teacher-Notes.docx",
      "WeKnow-English-Caring-for-a-Pet-Teacher-Notes.pdf"
    ],
    "seoTitle": "Pets ESL Lesson: Caring for a Pet (A1)",
    "seoDescription": "Teach “What does it need?” with an editable slide deck, illustrated speaking cards and a quick check about a pretend dog.",
    "skillTarget": "I can use picture clues to describe what a pretend pet needs.",
    "model": "What does it need? It needs water.",
    "inClass": "Show the water bowl. One student asks, “What does it need?” The other answers, “It needs water.” Swap roles and try the resting-place card.",
    "materialsLabel": "Editable student activity, printable practice and teacher guidance",
    "practiceHref": "#classroom-quick-check",
    "practiceLabel": "Play the Caring for a Pet Quick Check",
    "words": "water, food, a resting place; What does it need? It needs…",
    "note": "Pick one card and ask a partner, “What does it need?” Answer, “It needs …”",
    "alignment": {
      "href": "/resources#lesson-pack-a1-pets-and-around-town",
      "title": "Pets — Lesson 2"
    },
    "sample": {
      "id": "classroom-quick-check",
      "title": "Caring for a Pet Quick Check",
      "intro": "Look at each picture. Say what Pip the pretend dog needs.",
      "takeaway": "Pick one card and ask a partner, “What does it need?” Answer, “It needs …”",
      "completionTitle": "Quick check complete",
      "lessonLabel": "Get the Caring for a Pet teaching pack",
      "questions": [
        {
          "image": "/resources/classroom-checks/caring-for-a-pet/water.svg",
          "clue": "A water bowl with a drop of water.",
          "prompt": "What does it need?",
          "options": [
            "It needs food.",
            "It needs water.",
            "It needs a place to rest."
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "It needs water.",
          "retry": "Look for the water bowl. Try again.",
          "feedback": "Yes. It needs water."
        },
        {
          "image": "/resources/classroom-checks/caring-for-a-pet/rest.svg",
          "clue": "A soft dog bed for Pip to lie down.",
          "prompt": "What does it need?",
          "options": [
            "It needs a place to rest.",
            "It needs water.",
            "It needs food."
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "It needs a place to rest.",
          "retry": "Look at the soft place for Pip to lie down.",
          "feedback": "Yes. It needs a place to rest."
        },
        {
          "image": "/resources/classroom-checks/caring-for-a-pet/food.svg",
          "clue": "A bowl of dog food.",
          "prompt": "What does it need?",
          "options": [
            "It needs water.",
            "It needs a place to rest.",
            "It needs food."
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "It needs food.",
          "retry": "Look at what’s in the bowl.",
          "feedback": "Yes. It needs food."
        }
      ]
    }
  },
  {
    "slug": "where-does-my-stuff-come-from",
    "title": "Where Does My Stuff Come From?",
    "description": "Open a notebook. What is the page made of? Learners trace one possible route from wood fibres to paper, then try explaining how cotton thread becomes cloth. The emphasis is on explaining a familiar object's journey, not memorizing a factory process.",
    "task": "I can explain a familiar object’s material and where it can come from.",
    "cefr": "A2",
    "previewImage": "/resources/classroom-checks/where-does-my-stuff-come-from/notebook.svg",
    "previewAlt": "Where Does My Stuff Come From? lesson illustration",
    "wordFile": "WeKnow-English-Where-Does-My-Stuff-Come-From-Student-Activity.docx",
    "pdfFile": "WeKnow-English-Where-Does-My-Stuff-Come-From-Student-Activity.pdf",
    "slidesFile": "WeKnow-English-Where-Does-My-Stuff-Come-From-Slides.pptx",
    "extraFiles": [
      "WeKnow-English-Where-Does-My-Stuff-Come-From-Quick-Check.html",
      "WeKnow-English-Where-Does-My-Stuff-Come-From-Teacher-Key.docx",
      "WeKnow-English-Where-Does-My-Stuff-Come-From-Teacher-Key.pdf"
    ],
    "seoTitle": "Materials ESL Lesson: Made Of and Made From (A2)",
    "seoDescription": "Trace a notebook from wood fibres to paper with editable slides, a sequencing activity and an offline quick check.",
    "skillTarget": "I can explain a familiar object’s material and where it can come from.",
    "model": "A notebook page is made of paper. Paper can be made from wood.",
    "inClass": "Say “A notebook page is made of paper. Paper can be made from wood.” Ask a partner which sentence tells us about the page and which tells us where the material can come from.",
    "materialsLabel": "Editable student activity, printable practice and teacher guidance",
    "practiceHref": "#classroom-quick-check",
    "practiceLabel": "Play the Where Does My Stuff Come From? Quick Check",
    "words": "wood, wood fibres, paper, cotton thread, cotton cloth; made of, made from",
    "note": "Pick another classroom object. Tell a partner what it is made of and where that material can come from.",
    "alignment": {
      "href": "/resources#lesson-pack-a2-stuff-and-past",
      "title": "Materials All Around Us and From Source to Shop"
    },
    "sample": {
      "id": "classroom-quick-check",
      "title": "Where Does My Stuff Come From? Quick Check",
      "intro": "Follow a familiar object from its raw materials to the finished product.",
      "takeaway": "Pick another classroom object. Tell a partner what it is made of and where that material can come from.",
      "completionTitle": "Quick check complete",
      "lessonLabel": "Get the Where Does My Stuff Come From? teaching pack",
      "questions": [
        {
          "image": "/resources/classroom-checks/where-does-my-stuff-come-from/notebook.svg",
          "clue": "A spiral notebook.",
          "prompt": "What is a notebook page made of?",
          "options": [
            "Wood bark",
            "Paper",
            "Cotton cloth"
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "Paper",
          "retry": "Think about the page you can touch and write on.",
          "feedback": "Yes. A notebook page is made of paper."
        },
        {
          "image": "/resources/classroom-checks/where-does-my-stuff-come-from/chain.svg",
          "clue": "A log, a missing step, and sheets of paper.",
          "prompt": "Which step fits between wood and paper?",
          "options": [
            "Cut the finished pages.",
            "Put the finished notebook in a bag.",
            "Use wood fibres."
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "Use wood fibres.",
          "retry": "Choose the step before paper and pages exist.",
          "feedback": "Yes. Paper can be made from wood fibres."
        },
        {
          "clue": "Follow a familiar object from its raw materials to the finished product.",
          "prompt": "What can cotton thread become before it becomes a cotton T-shirt?",
          "options": [
            "Cotton cloth",
            "A notebook page",
            "Wood fibres"
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "Cotton cloth",
          "retry": "Think about what the thread is used to make.",
          "feedback": "Yes. Cotton thread can be used to make cotton cloth."
        }
      ]
    }
  },
  {
    "slug": "what-was-the-past-like",
    "title": "What Was the Past Like?",
    "description": "Compare an illustrated oil lamp with an electric lamp. Learners count objects and describe visible details before explaining one thing each picture suggests. The drawings are classroom examples, not historical sources.",
    "task": "I can describe an illustrated object and make a careful inference.",
    "cefr": "A2",
    "previewImage": "/resources/classroom-checks/what-was-the-past-like/lamp.png",
    "previewAlt": "What Was the Past Like? lesson illustration",
    "wordFile": "WeKnow-English-What-Was-the-Past-Like-Companion.docx",
    "pdfFile": "WeKnow-English-What-Was-the-Past-Like-Printable.pdf",
    "slidesFile": "WeKnow-English-What-Was-the-Past-Like-Slides.pptx",
    "extraFiles": [
      "WeKnow-English-What-Was-the-Past-Like-Quick-Check.html",
      "WeKnow-English-What-Was-the-Past-Like-Teacher-Guide.docx",
      "WeKnow-English-What-Was-the-Past-Like-Teacher-Guide.pdf"
    ],
    "seoTitle": "Then and Now ESL Lesson: What Was the Past Like? (A2)",
    "seoDescription": "Compare objects, practise “there was” and “there were,” and write a mini museum caption with an editable A2 classroom pack.",
    "skillTarget": "I can describe an illustrated object and make a careful inference.",
    "model": "There was one oil lamp. There were two paper letters.",
    "inClass": "Show two paper letters. Ask students to complete “There ___ two paper letters.” Then ask what the letters suggest someone could do, without making a claim about what everyone did.",
    "materialsLabel": "Editable student activity, printable practice and teacher guidance",
    "practiceHref": "#classroom-quick-check",
    "practiceLabel": "Play the What Was the Past Like? Quick Check",
    "words": "oil lamp, electric lamp, paper letters; there was, there were, suggests",
    "note": "Pick one classroom picture. Say what you can see first. Then start a careful guess with “This object suggests …”",
    "alignment": {
      "href": "/resources#lesson-pack-a2-stuff-and-past",
      "title": "Read the Clues and Then and Now"
    },
    "sample": {
      "id": "classroom-quick-check",
      "title": "What Was the Past Like? Quick Check",
      "intro": "Look closely. Describe what you can see, then make a careful guess. These are illustrated examples, not historical sources.",
      "takeaway": "Pick one classroom picture. Say what you can see first. Then start a careful guess with “This object suggests …”",
      "completionTitle": "Quick check complete",
      "lessonLabel": "Get the What Was the Past Like? teaching pack",
      "questions": [
        {
          "image": "/resources/classroom-checks/what-was-the-past-like/lamp.png",
          "clue": "Classroom illustration of one oil lamp with a wick and flame.",
          "prompt": "Which caption fits the scene?",
          "options": [
            "There were two oil lamps.",
            "There was one oil lamp.",
            "There was one smartphone."
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "There was one oil lamp.",
          "retry": "Count the object and check its name.",
          "feedback": "Yes. There was one oil lamp."
        },
        {
          "image": "/resources/classroom-checks/what-was-the-past-like/letters.png",
          "clue": "Classroom illustration of two envelopes holding paper letters.",
          "prompt": "Choose the past-tense word that fits: “There ___ two paper letters.”",
          "options": [
            "are",
            "was",
            "were"
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "were",
          "retry": "Use the past form for two objects.",
          "feedback": "Yes. There were two paper letters."
        },
        {
          "image": "/resources/classroom-checks/what-was-the-past-like/letters.png",
          "clue": "Classroom illustration of two envelopes holding paper letters.",
          "prompt": "Which idea do the letters suggest?",
          "options": [
            "Someone could send a message on paper.",
            "Everyone wrote letters.",
            "No one had a phone."
          ],
          "optionImages": [
            [],
            [],
            []
          ],
          "answer": "Someone could send a message on paper.",
          "retry": "Use the object as a clue. It cannot tell us what everyone did.",
          "feedback": "Yes. They suggest someone could send a message on paper."
        }
      ]
    }
  }
];

export type CompanionFormat = "word" | "pdf" | "slides" | "zip";

export function findTeacherCompanion(slug: string) {
  return TEACHER_COMPANIONS.find((pack) => pack.slug === slug);
}

export function parseCompanionResourceId(resourceId: string): { pack: TeacherCompanion; format: CompanionFormat } | null {
  const match = /^companion:([a-z-]+):(word|pdf|slides|zip)$/.exec(resourceId);
  if (!match) return null;
  const pack = findTeacherCompanion(match[1]);
  return pack ? { pack, format: match[2] as CompanionFormat } : null;
}
