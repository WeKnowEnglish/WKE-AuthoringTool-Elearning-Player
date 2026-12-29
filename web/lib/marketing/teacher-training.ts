/** Public course catalog. Module 1 is public; the remaining routes require teacher authentication and provisioned content. */
export type TeacherTrainingModule = {
  number: number;
  stage: number;
  title: string;
  minutes: number;
  summary: string;
  href?: string;
};
export const TEACHER_TRAINING_PATH = "/teacher-training";
export const MODULE_ONE_PATH = TEACHER_TRAINING_PATH + "/what-is-esl-teaching";
export const TEACHER_TRAINING_STAGES = [
  {
    "number": 1,
    "title": "Understand the learner and the learning"
  },
  {
    "number": 2,
    "title": "Design resources and lessons"
  },
  {
    "number": 3,
    "title": "Run, assess and develop a course"
  }
] as const;
export const TEACHER_TRAINING_MODULES: readonly TeacherTrainingModule[] = [
  {
    "number": 1,
    "stage": 1,
    "title": "What is ESL teaching?",
    "minutes": 70,
    "summary": "Move from explaining English to helping learners use it. Plan a 10-minute activity with an observable outcome.",
    "href": MODULE_ONE_PATH
  },
  {
    "number": 2,
    "stage": 1,
    "title": "Know your learners and find their starting point",
    "minutes": 75,
    "summary": "Build a learner profile and a low-stress diagnostic.",
    "href": "/teacher/training/2"
  },
  {
    "number": 3,
    "stage": 1,
    "title": "Objectives: teach for what students can do",
    "minutes": 75,
    "summary": "Write can-do outcomes and align practice with evidence.",
    "href": "/teacher/training/3"
  },
  {
    "number": 4,
    "stage": 2,
    "title": "How to teach vocabulary, grammar and the four skills",
    "minutes": 80,
    "summary": "Connect language input, practice, speaking and writing.",
    "href": "/teacher/training/4"
  },
  {
    "number": 5,
    "stage": 2,
    "title": "Plan a lesson that flows",
    "minutes": 80,
    "summary": "Sequence a realistic lesson with clear instructions and transitions.",
    "href": "/teacher/training/5"
  },
  {
    "number": 6,
    "stage": 2,
    "title": "Create useful print and digital learning resources",
    "minutes": 85,
    "summary": "Make a reusable, accessible resource kit with differentiated support.",
    "href": "/teacher/training/6"
  },
  {
    "number": 7,
    "stage": 3,
    "title": "Teach online: classroom routines and meaningful interaction",
    "minutes": 80,
    "summary": "Give learners purposeful turns and plan for technical interruptions.",
    "href": "/teacher/training/7"
  },
  {
    "number": 8,
    "stage": 3,
    "title": "Differentiate, assess and respond",
    "minutes": 80,
    "summary": "Use learner evidence to choose support, feedback and next steps.",
    "href": "/teacher/training/8"
  },
  {
    "number": 9,
    "stage": 3,
    "title": "Build a course, not a collection of activities",
    "minutes": 85,
    "summary": "Connect four lessons around an attainable learning goal.",
    "href": "/teacher/training/9"
  },
  {
    "number": 10,
    "stage": 3,
    "title": "Teach your first lesson: microteaching and reflection",
    "minutes": 85,
    "summary": "Rehearse a short lesson, reflect on evidence and revise your plan.",
    "href": "/teacher/training/10"
  }
];
export const TEACHER_TRAINING_PLANNED_MINUTES = TEACHER_TRAINING_MODULES.reduce((total, module) => total + module.minutes, 0);
