export interface WritingPrompt {
  id: number;
  category: 'Observation' | 'Memory' | 'Reflection' | 'Craft' | 'Evening';
  text: string;
}

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 1,
    category: 'Observation',
    text: 'Describe the quietest room you were in this week without naming the building.',
  },
  {
    id: 2,
    category: 'Memory',
    text: 'Write about a sound from childhood that still makes you turn your head.',
  },
  {
    id: 3,
    category: 'Reflection',
    text: 'What is one problem you stopped trying to solve, and how does it feel now?',
  },
  {
    id: 4,
    category: 'Craft',
    text: 'Start a letter you never plan to send. Say the honest part in the second paragraph.',
  },
  {
    id: 5,
    category: 'Evening',
    text: 'What felt heavier at 9 a.m. than it does right now?',
  },
  {
    id: 6,
    category: 'Observation',
    text: 'List five ordinary objects within arm’s reach and the last time each one moved.',
  },
  {
    id: 7,
    category: 'Memory',
    text: 'Recall a meal you ate while standing up. Who was with you, and what were you rushing toward?',
  },
  {
    id: 8,
    category: 'Reflection',
    text: 'If this single 3,000-character sheet was the only note you kept from today, what needs to fit?',
  },
  {
    id: 9,
    category: 'Craft',
    text: 'Write a scene using only concrete nouns and physical verbs — no adjectives for emotion.',
  },
  {
    id: 10,
    category: 'Evening',
    text: 'What conversation from today are you still replaying, and what did you wish you asked?',
  },
  {
    id: 11,
    category: 'Observation',
    text: 'Notice how light enters the space you are sitting in right now. Track it from window to floor.',
  },
  {
    id: 12,
    category: 'Memory',
    text: 'Write about an object someone lent you that never made its way back.',
  },
  {
    id: 13,
    category: 'Reflection',
    text: 'What habit are you quietly outgrowing without announcing it to anyone?',
  },
  {
    id: 14,
    category: 'Craft',
    text: 'Open with a weather detail that quietly predicts how the narrator feels.',
  },
  {
    id: 15,
    category: 'Evening',
    text: 'Write three honest sentences about something you finished today, even if it was small.',
  },
  {
    id: 16,
    category: 'Observation',
    text: 'Describe a stranger’s posture at a café, bus stop, or library as if sketching in ink.',
  },
  {
    id: 17,
    category: 'Memory',
    text: 'Remember a walk you took in the wrong shoes or the wrong coat.',
  },
  {
    id: 18,
    category: 'Reflection',
    text: 'Where are you spending attention out of obligation instead of curiosity?',
  },
  {
    id: 19,
    category: 'Craft',
    text: 'Explain something complicated you love in plain language a ten-year-old would respect.',
  },
  {
    id: 20,
    category: 'Evening',
    text: 'Leave one worry on this sheet before you close the laptop or put the phone down.',
  },
  {
    id: 21,
    category: 'Observation',
    text: 'What small sign in your city or neighborhood tells you the season is actually changing?',
  },
  {
    id: 22,
    category: 'Memory',
    text: 'Write about the first desk, kitchen table, or corner that felt entirely yours.',
  },
  {
    id: 23,
    category: 'Reflection',
    text: 'What advice have you given a friend recently that you secretly needed to hear?',
  },
  {
    id: 24,
    category: 'Craft',
    text: 'Draft a postcard from a place you visited years ago as if you arrived this morning.',
  },
  {
    id: 25,
    category: 'Evening',
    text: 'Name one person who made today slightly easier without realizing it.',
  },
  {
    id: 26,
    category: 'Observation',
    text: 'Follow a single shadow across your wall or table for two minutes and write what you notice.',
  },
  {
    id: 27,
    category: 'Memory',
    text: 'Think of a handwritten note you kept. What made the ink worth saving?',
  },
  {
    id: 28,
    category: 'Reflection',
    text: 'What would next week look like if you protected one uninterrupted hour every morning?',
  },
  {
    id: 29,
    category: 'Craft',
    text: 'Describe an apology without using the words sorry, forgive, or mistake.',
  },
  {
    id: 30,
    category: 'Evening',
    text: 'What question do you want to wake up curious about tomorrow?',
  },
  {
    id: 31,
    category: 'Observation',
    text: 'Write down the background hum around you right now — traffic, fan, rain, voices — from nearest to farthest.',
  },
  {
    id: 32,
    category: 'Memory',
    text: 'Recall a train, bus, or car ride where nobody spoke for twenty minutes.',
  },
  {
    id: 33,
    category: 'Reflection',
    text: 'What skill are you willing to be clumsy at this month?',
  },
  {
    id: 34,
    category: 'Craft',
    text: 'Write a short portrait of someone strictly through the contents of their coat pockets or bag.',
  },
  {
    id: 35,
    category: 'Evening',
    text: 'Capture the last fifteen minutes before you finally stopped working today.',
  },
  {
    id: 36,
    category: 'Reflection',
    text: 'If you had to summarize this month in one quiet page, where would you begin?',
  },
];

export function pickRandomPromptIndex(excludeIndex?: number): number {
  if (WRITING_PROMPTS.length <= 1) return 0;
  let next = Math.floor(Math.random() * WRITING_PROMPTS.length);
  if (next === excludeIndex) {
    next = (next + 1) % WRITING_PROMPTS.length;
  }
  return next;
}
