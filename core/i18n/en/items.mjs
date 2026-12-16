// English item catalogue. Same shape and order as core/tr.mjs: item ids ("group-index"), reverse
// keys and scoring stay in core/tr.mjs and core/model.mjs and never depend on the language.
// tests/i18n.test.mjs checks that every list here has exactly the shape of its Turkish twin.
//
// Group 0 · IPIP 50-item Big-Five Factor Markers (Goldberg, 1992; ipip.ori.org), public domain.
// The text below is the original English wording, verbatim, in the published 1–50 order
// (item number = 5·j + t + 1 for row t, column j). The 20 Mini-IPIP items (Donnellan et al., 2006)
// are a subset of these, with the same wording. The Turkish version in core/tr.mjs is İkiva's own
// translation, not a validated adaptation; differences are listed in I18N.md and BILIM.md.
const rows = [
  // I · Extraversion: items 1, 6, 11, … 46
  "Am the life of the party.|Don't talk a lot.|Feel comfortable around people.|Keep in the background.|Start conversations.|Have little to say.|Talk to a lot of different people at parties.|Don't like to draw attention to myself.|Don't mind being the center of attention.|Am quiet around strangers.",
  // II · Agreeableness: items 2, 7, … 47
  "Feel little concern for others.|Am interested in people.|Insult people.|Sympathize with others' feelings.|Am not interested in other people's problems.|Have a soft heart.|Am not really interested in others.|Take time out for others.|Feel others' emotions.|Make people feel at ease.",
  // III · Conscientiousness: items 3, 8, … 48
  "Am always prepared.|Leave my belongings around.|Pay attention to details.|Make a mess of things.|Get chores done right away.|Often forget to put things back in their proper place.|Like order.|Shirk my duties.|Follow a schedule.|Am exacting in my work.",
  // IV · Emotional Stability (keyed as stability; neuroticism items reversed): items 4, 9, … 49
  "Get stressed out easily.|Am relaxed most of the time.|Worry about things.|Seldom feel blue.|Am easily disturbed.|Get upset easily.|Change my mood a lot.|Have frequent mood swings.|Get irritated easily.|Often feel blue.",
  // V · Intellect/Imagination: items 5, 10, … 50
  "Have a rich vocabulary.|Have difficulty understanding abstract ideas.|Have a vivid imagination.|Am not interested in abstract ideas.|Have excellent ideas.|Do not have a good imagination.|Am quick to understand things.|Use difficult words.|Spend time reflecting on things.|Am full of ideas.",
];
const big = Array.from(
  { length: 50 },
  (_, i) => rows[i % 5].split("|")[Math.floor(i / 5)],
);
export const traits = [
  "Extraversion",
  "Agreeableness",
  "Conscientiousness",
  "Emotional stability",
  "Intellect / imagination",
];
// Plain-language poles shown on the personality axes (İkiva's wording, not IPIP items).
export const endpoints = [
  [
    "Staying in the background in quieter settings",
    "Starting conversations and drawing attention in a crowd",
  ],
  [
    "Focusing less on other people's feelings",
    "Noticing how others feel and making time for them",
  ],
  [
    "Leaving plans open and putting things off",
    "Tracking details and finishing things on time",
  ],
  ["Feeling stress and mood shifts more often", "Staying calm under pressure"],
  [
    "Spending less time with abstract ideas",
    "Thinking about concepts and generating ideas",
  ],
];
// Group 1 · Values. Inspired by Schwartz's ten basic values; İkiva's own short wording, not PVQ items.
export const values = [
  "Self-direction · making my own decisions",
  "Stimulation · trying the unknown",
  "Hedonism · making room for enjoyable moments",
  "Achievement · reaching my goals",
  "Power · having influence over decisions",
  "Security · building a stable life",
  "Tradition · keeping alive what is passed down through generations",
  "Conformity · respecting shared rules",
  "Benevolence · supporting the people close to me",
  "Universalism · treating all people and nature fairly",
];
// Group 6 · Closeness tendencies. İkiva's own items reflecting attachment anxiety (0, 2, 4) and
// avoidance (1, 3, 5); not ECR items. Shown only to the person.
export const attachment = [
  "When a reply is slow to come, I think we're drifting apart.",
  "I avoid opening up to my partner about my feelings.",
  "I ask again and again to be sure I'm loved.",
  "I keep my troubles to myself instead of seeking support.",
  "I'm afraid an argument will turn into a breakup.",
  "When we grow closer, I want to put some distance between us.",
];
// Group 2 · Relationship goals: question|options, same option order as Turkish.
export const goals = [
  "Relationship goal|Long-term|Short-term|Getting to know someone|Friendship",
  "Marriage|I want it|I don't want it|Undecided",
  "Having children|I want to|I don't want to|Undecided",
  "Relationship structure|Monogamous|Consensual non-monogamy|Undecided",
  "Long distance|Open to it|Not open to it",
  "Where I'd like to live in the future|Big city|Small town|Countryside|Abroad",
];
// Group 3 · Mind and conversation (behaviour frequency, not ability).
export const ideas = [
  "Spending time on a hard question purely out of curiosity",
  "Thinking about abstract topics",
  "Learning new things",
  "Having deep conversations",
  "Listening to the other side when we disagree",
  "Changing my mind in light of new evidence",
  "Exploring new ideas together",
  "Joking around with wordplay",
];
// Group 4 · Relationship needs: what I give / what I expect.
export const needs = [
  "Sharing my feelings",
  "Giving the other person their own space",
  "Spending time together",
  "Texting during the day",
  "Showing physical affection",
  "Offering emotional support on a hard day",
  "Expressing love in words",
  "Talking problems through right away",
  "Respecting privacy even when I feel jealous",
  "Taking responsibility for shared chores",
  "Making romantic gestures",
  "Planning the future together",
];
// Group 5 · Lifestyle (a typical week).
export const life = [
  "Going to social events",
  "Spending time out of the house",
  "Staying up late",
  "Exercising",
  "Travelling",
  "Drinking alcohol",
  "Smoking",
  "Putting my career first",
  "Saving for the future",
  "Spending money on everyday pleasures",
  "Keeping the home tidy",
  "Spending time on screens",
  "Spending time alone",
];
// Groups 7–13: optional discovery modules. Items were written for İkiva in Turkish and translated
// here for meaning, not copied from published scales (BILIM.md "Keşif modülleri"). Experimental:
// no validity study in either language. [text, facet, reverse] — facet and reverse must match tr.mjs.
export const thinking = [
  ["I enjoy trying to solve a hard problem.", "nfc", 0],
  ["I avoid tasks that require a lot of thinking.", "nfc", 1],
  ["I'm not at ease until I understand how something works.", "nfc", 0],
  ["When I come across a new idea, I want to learn more.", "curious", 0],
  ["A question I can't answer pushes me to look into it.", "curious", 0],
  ["I rarely step outside the topics I already know.", "curious", 1],
  ["If I see strong evidence against my view, I change my mind.", "open", 0],
  ["I want to know the strongest argument against my own view.", "open", 0],
  [
    "Once I've made up my mind, I see no need to hear opposing views.",
    "open",
    1,
  ],
];
export const inner = [
  [
    "Even when I'm going through difficult feelings, I can keep doing what matters to me.",
    "flex",
    0,
  ],
  ["I get stuck on upsetting thoughts.", "flex", 1],
  [
    "I can take a step without waiting for an unpleasant feeling to pass.",
    "flex",
    0,
  ],
  [
    "I give up things I want to do so I don't have to feel something.",
    "flex",
    1,
  ],
  [
    "When things go badly, I try to look at them from a different angle.",
    "reframe",
    0,
  ],
  [
    "When I want to change how I feel, I change how I interpret the situation.",
    "reframe",
    0,
  ],
  ["I usually keep what I feel to myself.", "hold", 0],
  ["I try not to show my negative emotions.", "hold", 0],
];
export const basics = [
  ["I feel I truly choose the things I do.", "autonomy", 0],
  ["I feel I do most things because I have to.", "autonomy", 1],
  ["I feel capable in the things I take on.", "competence", 0],
  ["I often feel inadequate about my abilities.", "competence", 1],
  ["I feel connected to the people I care about.", "relatedness", 0],
  ["I feel lonely in my close relationships.", "relatedness", 1],
];
export const humor = [
  ["I laugh a lot at wordplay and clever jokes.", "wit", 0],
  ["Absurd, ridiculous situations crack me up.", "absurd", 0],
  ["I enjoy dark humour.", "dark", 0],
  ["I make teasing, sarcastic jokes.", "tease", 0],
  ["I try to make people laugh to ease the mood.", "warm", 0],
  ["Even when I'm down, I can see the funny side of things.", "cope", 0],
];
export const aims = [
  ["Growing as a person and learning new things", "intrinsic", 0],
  ["Building deep, lasting relationships", "intrinsic", 0],
  ["Contributing to my community", "intrinsic", 0],
  ["Staying healthy and fit", "intrinsic", 0],
  ["Being financially well off", "extrinsic", 0],
  ["Being recognised, having my name known", "extrinsic", 0],
  ["Taking care of my image and appearance", "extrinsic", 0],
  ["Creating my own business or work", "create", 0],
  ["Living a free and flexible life", "freedom", 0],
];
// Religion and politics left out on purpose (special-category data).
export const interests = [
  "Science",
  "Maths and logic",
  "Technology and software",
  "Philosophy",
  "Psychology and people",
  "History and culture",
  "Literature and writing",
  "Film and TV",
  "Music",
  "Art and design",
  "Economics and entrepreneurship",
  "Sports and movement",
  "Games",
  "Nature and the outdoors",
  "Food and cooking",
  "Travel and languages",
].map((x) => [x, "interest", 0]);
export const work = [
  ["I come up with new ideas and directions.", "ideas", 0],
  ["I turn ideas into a working product or business.", "build", 0],
  ["I set up the plan, the schedule and the structure.", "organize", 0],
  ["I talk to people, persuade them and make connections.", "outreach", 0],
  ["I look at the data, analyse it and test decisions.", "analyze", 0],
  ["I polish the details and raise the quality.", "polish", 0],
  ["I make a detailed plan before I start.", "plan", 0],
  ["I like to try things quickly and fix them later.", "speed", 0],
  ["I don't shy away from uncertain, risky work.", "risk", 0],
  ["I can set aside regular time for a project every week.", "time", 0],
  ["I'm ready for a project that will take more than a year.", "horizon", 0],
  ["I want feedback to be direct and plain.", "direct", 0],
];
export const modular = {
  7: thinking,
  8: inner,
  9: basics,
  10: humor,
  11: aims,
  12: interests,
  13: work,
};
export const roles = {
  ideas: "Ideas",
  build: "Execution",
  organize: "Organisation",
  outreach: "Outreach",
  analyze: "Analysis",
  polish: "Quality",
};
export const sections = [
  big,
  values,
  goals,
  ideas,
  needs,
  life,
  attachment,
  ...Object.values(modular).map((list) => list.map((x) => x[0])),
];
export const names = [
  "Personality",
  "Values",
  "Life goals",
  "Mind and conversation",
  "Relationship needs",
  "Lifestyle",
  "Closeness",
  "Thinking style",
  "Emotions and flexibility",
  "Basic needs",
  "Humour",
  "Life aspirations",
  "Interests",
  "Making things together",
];
// Group 0 intro follows the IPIP instructions ("Describe yourself as you generally are now…").
export const intros = [
  "Describe yourself as you generally are now, not as you wish to be in the future. How accurately does each statement describe you?",
  "Rate these guiding principles against one another. How important is each one to you?",
  "Choose your own answer and what you're looking for in the other person separately.",
  "How much room does this have in your everyday life? This isn't an intelligence test.",
  "What do you offer in a relationship, and what do you expect from the other person?",
  "Think of a typical week. How much room do these habits have?",
  "How well do these statements describe you in close relationships? Only you can see this section.",
  "Think about how you engage with ideas. This isn't an intelligence test, and there are no right answers.",
  "What do you usually do with difficult feelings? Only you can see this, and it doesn't affect matching.",
  "Think about the last few weeks. Only you can see this. It changes over time, so you can fill it in again.",
  "What makes you laugh, and how do you joke around?",
  "How important are these to you over the coming years?",
  "How interested are you in these areas?",
  "How do you work on a project? Think of making something with a friend or someone new.",
];
export const hints = [
  "How accurately does this describe you?",
  "How important is this in your life?",
  "What do you want, and what do you expect from the other person?",
  "How much room does this have in your everyday life?",
  "How much do you do this in a relationship, and how much do you expect it?",
  "How much room does this have in a typical week?",
  "How well does this describe you in close relationships? Only you will see it.",
  "How accurately does this describe you?",
  "How accurately does this describe you? Only you will see it.",
  "Think about the last few weeks. Only you will see it.",
  "How accurately does this describe you?",
  "How important is this to you?",
  "How interested are you in this?",
  "How accurately does this describe you on a project?",
];
// "agree" uses the original IPIP response anchors (1–5, same order as the Turkish scale).
export const answerScales = {
  agree: [
    "Very inaccurate",
    "Moderately inaccurate",
    "Neither accurate nor inaccurate",
    "Moderately accurate",
    "Very accurate",
  ],
  importance: [
    "Not important",
    "Slightly important",
    "Moderately important",
    "Important",
    "Very important",
  ],
  often: ["Not at all", "A little", "Somewhat", "A lot", "A great deal"],
  interest: ["Not at all", "A little", "Somewhat", "Interested", "A passion"],
};
// Short descriptions in our own words, based on Schwartz's definitions (same order as values).
export const valueInfo = [
  "Independent thought and action: choosing your own path, exploring, creating.",
  "Excitement, novelty and challenge: seeking variety in life.",
  "Pleasure and sensory gratification: making room to enjoy life.",
  "Personal success through showing competence in areas society values.",
  "Status, prestige and influence over people or resources.",
  "Safety, stability and order for yourself, your relationships and society.",
  "Respect for and commitment to the customs and ideas of your culture or faith.",
  "Holding back from actions that could upset others or break rules.",
  "Protecting and improving the wellbeing of the people you're in close contact with.",
  "Understanding, tolerance and protection for the welfare of all people and nature.",
];
export const priority = ["Unimportant", "Flexible", "Important", "Must-have"];
export const genders = ["Woman", "Man", "Non-binary", "Prefer not to say"];
