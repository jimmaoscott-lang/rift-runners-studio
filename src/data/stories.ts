// S-522 (Claude, Dec 29): story cards, from World 8 Level 5 (docs/W8-L5-ORDERS.md in the director's repo). A story is told in parts that
// come in order. A part is read once and then has one question about what it means. word: the word of the level that names the part's Rift
// Lock. question: "..." is where the answer goes; the answer is not in the part. clue: the sentence that gives the best clue, from 1.
// Each part has one recorded clip in the ui pack: story.<id>.v1. Do not add, drop or change a line without Claude.

export interface StoryPart {
  id: string;
  title: string;
  word: string;
  sentences: string[];
  question: string;
  answer: string;
  others: [string, string];
  clue: number;
}

export interface Story {
  id: string;
  title: string;
  parts: StoryPart[];
}

export interface StoryLine {
  id: string;
  title: string;
  line: string;
  es: string;
}

/** The rule card under each part. Never a lock. */
export const STORY_SO_FAR: StoryLine = {
  id: 'rule.road_so_far.v1',
  title: 'The road so far',
  line: 'A story has parts. Think back to the last part before you begin the next one.',
  es: 'Una historia tiene partes. Recuerda la parte anterior antes de empezar la siguiente.',
};

/** The line under a question. */
export const LOOK_BACK: StoryLine = {
  id: 'rule.look_back.v1',
  title: 'Look back',
  line: 'You can look back at the story to find the answer.',
  es: 'Puedes volver a la historia para buscar la respuesta.',
};

// S-523 (Claude, Dec 29): Heart of the Rift. One part for each world of the game, two parts for each lock. Part 8 stops at the pit, and the
// Rift Seal tells the end.
export const THE_ROAD_SO_FAR: Story = {
  id: 'road-so-far',
  title: 'The Road So Far',
  parts: [
    {
      id: 'w8r01',
      title: "The first rift",
      word: 'battle',
      sentences: [
        "Do you remember the first rift?",
        "It opened in the thorn woods on a quiet night, and a monster with a crown of thorns came out.",
        "We had a map, a lamp and four towers.",
        "It was the first battle for each one of us.",
      ],
      question: "What can you tell about the runners? They were ...",
      answer: 'new',
      others: ['famous', 'late'],
      clue: 4,
    },
    {
      id: 'w8r02',
      title: "Under the ground",
      word: 'suddenly',
      sentences: [
        "The next rift took us down to a dark foundry under the ground.",
        "A beast with a thick coat of metal stopped each shot we tried.",
        "Suddenly the captain held up a hand.",
        "\"Look first,\" the captain said. \"Then pick a tower.\"",
      ],
      question: "Why did the captain stop the crew? The first towers did not ...",
      answer: 'work',
      others: ['land', 'glow'],
      clue: 2,
    },
    {
      id: 'w8r03',
      title: "The high pass",
      word: 'impossible',
      sentences: [
        "Then we went up into the ice.",
        "It was impossible to see past the end of my hand.",
        "A dragon landed on the road, and we had to interrupt it before its breath could freeze the camp.",
        "\"Keep the lamp lit,\" the captain said, and we did.",
      ],
      question: "Why was it hard to see in the high pass? There was too much ...",
      answer: 'snow',
      others: ['smoke', 'sand'],
      clue: 1,
    },
    {
      id: 'w8r04',
      title: "The drowned coast",
      word: 'biologist',
      sentences: [
        "At the coast, whole towns had sunk under the sea.",
        "The biologist watched the waves with a telescope each morning.",
        "One day a wave came up and did not go back down.",
        "Then it blinked.",
      ],
      question: "What did the biologist see? It was not a wave. It was a ...",
      answer: 'beast',
      others: ['boat', 'storm'],
      clue: 4,
    },
    {
      id: 'w8r05',
      title: "The hot road",
      word: 'volcano',
      sentences: [
        "The road to the volcano was so hot that it melted my boots.",
        "A giant stood up from the forge, and ash came down like rain.",
        "\"At least it is not cold,\" the cook said.",
        "The whole crew groaned, and then we got back to work.",
      ],
      question: "Why did the cook joke? To give the crew some ...",
      answer: 'hope',
      others: ['food', 'rest'],
      clue: 4,
    },
    {
      id: 'w8r06',
      title: "The sky fortress",
      word: 'invisible',
      sentences: [
        "Next we went up past the clouds.",
        "The sky fortress had powerful jets at each gate, and invisible beasts hid in the mist.",
        "The strongest tower we had could not hit one of them.",
        "Then a scout switched on the radar.",
      ],
      question: "What did the runners learn? Even a strong tower must be able to ...",
      answer: 'see',
      others: ['fly', 'hide'],
      clue: 4,
    },
    {
      id: 'w8r07',
      title: "The quiet vault",
      word: 'explore',
      sentences: [
        "The vault was the quiet part of the trip.",
        "We had time to explore each room and inspect each old stone.",
        "Then the keeper stood up from its throne and turned to sand.",
        "How do you fight sand? With light.",
      ],
      question: "The crew had time to inspect each stone. So they ... at each one.",
      answer: 'looked',
      others: ['laughed', 'aimed'],
      clue: 2,
    },
    {
      id: 'w8r08',
      title: "The pit",
      word: 'microphone',
      sentences: [
        "Now we are at the core, where each rift began.",
        "The biologist let a microphone down into the pit on a long rope.",
        "It did not pick up wind, and it did not pick up a drum.",
        "It picked up a beat, and the beat is getting faster.",
      ],
      question: "What can you tell about the thing in the pit? It is ...",
      answer: 'alive',
      others: ['empty', 'frozen'],
      clue: 4,
    },
  ],
};

/** The story of each level that has one. */
export const STORIES: Record<string, Story> = {
  'w8-l5': THE_ROAD_SO_FAR,
};
