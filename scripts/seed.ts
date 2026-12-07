import 'dotenv/config';
import { getDb } from '@/lib/db/mongodb';
import { COLLECTIONS } from '@/lib/db/collections';
import { toSlug } from '@/lib/utilities/slug';
import { calculateReadingTime } from '@/lib/utilities/reading-time';
import { contentBlocksSchema, type ContentBlock } from '@/models/content-block.model';
import type { SeriesDocument } from '@/models/series.model';
import type { ModuleDocument } from '@/models/module.model';
import { episodeAudioSchema, type EpisodeDocument } from '@/models/episode.model';
import { ensureAllIndexes } from './ensure-indexes';

const SEED_ACTOR = 'seed-script';

/**
 * Episode 1 — "Machine Learning Mein Data Ki Aukaat". This is the show's
 * actual first scene (Sunday subah, Salim ke dining table par), covering
 * GIGO, data objects, and attributes before teasing the next Sunday's
 * nominal/ordinal/interval/ratio episode.
 *
 * Safe to re-run: upserts series/module/episode by slug rather than
 * inserting duplicates.
 */
const contentBlocks: ContentBlock[] = [
  {
    id: 'scene-dining-table',
    type: 'scene',
    order: 0,
    sceneTitle: 'Salim Ke Ghar Ka Dining Table',
    location: "Salim's dining table",
    time: 'Sunday, 11:00 AM',
    sessionLabel: 'Module 2 · Episode 1',
    backgroundTheme: 'neutral',
    ambientDescription:
      'Dining table par laptop khula hai, saamne ek notebook, do pens aur chai ka ek cup — jo padhai shuru hone se pehle hi thanda ho chuka hai.',
    transitionStyle: 'fade',
  },
  {
    id: 'narration-entry',
    type: 'narration',
    order: 1,
    tone: 'scene-setting',
    bodyMarkdown:
      'Tabhi Shyam bina bell bajaye darwaza kholkar andar aa gaya. "Ammi! Salim ghar par hai kya?" Andar se awaaz aayi — Salim ki Ammi: "Dining table par baitha hai. Pata nahi Sunday ke din kaunsi duniya bacha raha hai."',
  },
  {
    id: 'dialogue-washing-machine',
    type: 'dialogue',
    order: 2,
    lines: [
      { id: 'd1', speaker: 'shyam', text: 'Ye kya kar raha hai bhai?', emphasis: 'none', displayOrder: 0 },
      { id: 'd2', speaker: 'salim', text: 'Machine Learning padh raha hoon.', emphasis: 'none', displayOrder: 1 },
      { id: 'd3', speaker: 'shyam', text: 'Tu?', emphasis: 'none', displayOrder: 2 },
      { id: 'd4', speaker: 'salim', text: 'Haan, main.', emphasis: 'none', displayOrder: 3 },
      { id: 'd5', speaker: 'shyam', text: 'Machine Learning?', emphasis: 'none', displayOrder: 4 },
      { id: 'd6', speaker: 'salim', text: 'Haan bhai!', emphasis: 'none', displayOrder: 5 },
      {
        id: 'd7',
        speaker: 'shyam',
        text: 'Pehle washing machine chalana seekh le. Pichhli baar white shirt ke saath red towel daal diya tha.',
        reaction: 'smirk',
        emphasis: 'none',
        displayOrder: 6,
      },
      { id: 'd8', speaker: 'salim', text: 'Ek baar galti hui thi!', emphasis: 'none', displayOrder: 7 },
      {
        id: 'd9',
        speaker: 'shyam',
        text: 'Galti nahi thi. Feature engineering thi. White shirt se pink shirt create kar di tune.',
        emphasis: 'bold',
        displayOrder: 8,
      },
      {
        id: 'd10',
        speaker: 'salim',
        text: 'Tu padhane aaya hai ya meri beizzati karne?',
        emphasis: 'none',
        displayOrder: 9,
      },
      {
        id: 'd11',
        speaker: 'shyam',
        text: 'Purana dost ka farz hai dono karna.',
        emphasis: 'none',
        displayOrder: 10,
      },
    ],
  },
  {
    id: 'narration-chai-pakode',
    type: 'narration',
    order: 3,
    tone: 'ambient',
    bodyMarkdown: 'Itne mein Salim ki Ammi chai aur pakode rakh gayin.',
  },
  {
    id: 'dialogue-pakoda-analogy',
    type: 'dialogue',
    order: 4,
    lines: [
      {
        id: 'd12',
        speaker: 'salim',
        text: 'Chal, mazaak chhod. Ye bata Machine Learning mein sab log bolte kyun hain ki data bahut important hai? Algorithm intelligent hai na? Khud samajh lega.',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'd13',
        speaker: 'shyam',
        text: 'Achha, maan le Aunty pakode banate waqt fresh aloo ki jagah sade hue aloo use kar leti hain.',
        stageDirection: 'ek pakoda uthaate hue',
        emphasis: 'none',
        displayOrder: 1,
      },
      { id: 'd14', speaker: 'salim', text: 'Ammi kabhi aisa nahi karengi.', emphasis: 'none', displayOrder: 2 },
      {
        id: 'd15',
        speaker: 'shyam',
        text: 'Example hai bhai. Har baat par family ki izzat bachane mat lag ja.',
        emphasis: 'none',
        displayOrder: 3,
      },
      { id: 'd16', speaker: 'salim', text: 'Achha, bol.', emphasis: 'none', displayOrder: 4 },
      {
        id: 'd17',
        speaker: 'shyam',
        text: 'Agar ingredient kharab hai, to recipe kitni bhi achhi ho, pakoda kaisa banega?',
        emphasis: 'none',
        displayOrder: 5,
      },
      { id: 'd18', speaker: 'salim', text: 'Kharab.', emphasis: 'none', displayOrder: 6 },
      {
        id: 'd19',
        speaker: 'shyam',
        text: 'Bas. Machine Learning mein bhi same scene hai. Data ingredient hai aur ML algorithm recipe hai. Agar data galat hai, incomplete hai ya inconsistent hai, to duniya ka best algorithm bhi reliable prediction nahi de sakta. Isko bolte hain: Garbage In, Garbage Out.',
        emphasis: 'bold',
        conceptRef: 'garbage-in-garbage-out',
        displayOrder: 7,
      },
    ],
  },
  {
    id: 'concept-gigo',
    type: 'concept',
    order: 5,
    conceptName: 'Garbage In, Garbage Out (GIGO)',
    anchorId: 'garbage-in-garbage-out',
    simpleDefinition:
      'Agar model ko galat ya ganda data doge, toh model bhi galat predictions hi dega — chahe algorithm kitna bhi achha ho.',
    technicalDefinition:
      'A principle stating that the quality of a model’s output is fundamentally bounded by the quality of its input data; no algorithm can compensate for systematically flawed, incomplete, or mislabeled training data.',
    realWorldExample:
      'Pakode ka ingredient (aloo) kharab ho to recipe kitni bhi achhi ho, pakoda kharab hi banega — data bhi ML ka "ingredient" hai, algorithm uski "recipe".',
    relatedTerms: ['data quality', 'data cleaning', 'bias'],
    bookmarkable: true,
  },
  {
    id: 'banter-model-dost-nahi',
    type: 'banter',
    order: 6,
    speaker: 'shyam',
    text: 'Bas model tera dost nahi hai, jo bolega, "Bhai, tera data suspicious lag raha hai."',
    reactionEmoji: '🤷',
  },
  {
    id: 'dialogue-placement-setup',
    type: 'dialogue',
    order: 7,
    lines: [
      {
        id: 'd20',
        speaker: 'salim',
        text: 'Matlab model ko kachra denge, to model bhi kachra hi lautayega?',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'd21', speaker: 'salim', text: 'Model blindly maan lega?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'd22',
        speaker: 'shyam',
        text: 'Mostly haan. Maan le hum ek model bana rahe hain jo students ka placement predict karega. Data kuch aisa hai:',
        emphasis: 'none',
        displayOrder: 2,
      },
    ],
  },
  {
    id: 'table-placement-dataset',
    type: 'table',
    order: 8,
    caption: 'Placement prediction ke liye raw dataset',
    columns: ['Name', 'CGPA', 'Coding Score', 'Placed'],
    rows: [
      ['Aman', '8.5', '85', 'Yes'],
      ['Neha', '9.0', '92', 'Yes'],
      ['Rohit', '-20', '5000', 'No'],
      ['Sara', '7.8', 'Missing', 'Yes'],
    ],
    note: 'Ab bata, problem kya hai?',
  },
  {
    id: 'dialogue-spot-the-garbage',
    type: 'dialogue',
    order: 9,
    lines: [
      {
        id: 'd23',
        speaker: 'salim',
        text: 'Rohit ki CGPA -20 kaise ho sakti hai?',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'd24', speaker: 'shyam', text: 'Sahi.', emphasis: 'none', displayOrder: 1 },
      {
        id: 'd25',
        speaker: 'salim',
        text: 'Aur coding score 5000 bhi ajeeb hai. Ye coding test de raha tha ya IPL mein batting kar raha tha?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'd26',
        speaker: 'shyam',
        text: 'Exactly. Aur Sara ka coding score missing hai.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'd27',
        speaker: 'salim',
        text: 'To training se pehle ye sab clean karna padega?',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'd28',
        speaker: 'shyam',
        text: 'Haan. Machine Learning ka glamorous part model banana hai, lekin real life mein kaafi time data samajhne aur clean karne mein nikalta hai.',
        emphasis: 'none',
        displayOrder: 5,
      },
    ],
  },
  {
    id: 'dialogue-ethics-joke',
    type: 'dialogue',
    order: 10,
    lines: [
      {
        id: 'd29',
        speaker: 'salim',
        text: 'Ye to wahi baat ho gayi jab school mein tu attendance register mein mera naam present kar deta tha.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'd30', speaker: 'shyam', text: 'Woh data cleaning nahi thi.', emphasis: 'none', displayOrder: 1 },
      { id: 'd31', speaker: 'salim', text: 'Phir?', emphasis: 'none', displayOrder: 2 },
      { id: 'd32', speaker: 'shyam', text: 'Data manipulation thi.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'd33',
        speaker: 'salim',
        text: 'Aur tu aaj mujhe ethics sikha raha hai!',
        emphasis: 'none',
        displayOrder: 4,
      },
    ],
  },
  {
    id: 'divider-thodi-der-baad',
    type: 'divider',
    order: 11,
    style: 'chai-cup',
    label: 'Thodi der baad',
  },
  {
    id: 'dialogue-attendance-register',
    type: 'dialogue',
    order: 12,
    lines: [
      {
        id: 'd34',
        speaker: 'salim',
        text: 'Achha, data important samajh aa gaya. Ab ye "data object" aur "attribute" kya hote hain?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'd35',
        speaker: 'shyam',
        text: 'School ka attendance register yaad hai?',
        conceptRef: 'data-object',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'd36',
        speaker: 'salim',
        text: 'Haan. Jisme mera naam aksar absent likha hota tha.',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'd37', speaker: 'shyam', text: 'Kyunki tu aksar absent hota tha.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'd38',
        speaker: 'salim',
        text: 'Main physically absent hota tha. Spiritually class mein hi hota tha.',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'd39',
        speaker: 'shyam',
        text: 'Teri spirit bhi lunch break ke baad aati thi.',
        emphasis: 'none',
        displayOrder: 5,
      },
    ],
  },
  {
    id: 'table-student-dataset',
    type: 'table',
    order: 13,
    caption: 'Ek chhota sa student dataset',
    columns: ['Name', 'Age', 'City', 'CGPA'],
    rows: [
      ['Salim', '27', 'Bengaluru', '8.2'],
      ['Shyam', '27', 'Lucknow', '8.5'],
      ['Aman', '26', 'Delhi', '7.9'],
    ],
  },
  {
    id: 'dialogue-row-column',
    type: 'dialogue',
    order: 14,
    lines: [
      {
        id: 'd40',
        speaker: 'shyam',
        text: 'Is table mein Salim wali poori row kya represent kar rahi hai?',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'd41', speaker: 'salim', text: 'Ek person ko.', emphasis: 'none', displayOrder: 1 },
      {
        id: 'd42',
        speaker: 'shyam',
        text: 'Correct. Dataset mein ek single person, item ya event ko hum data object bolte hain.',
        conceptRef: 'data-object',
        emphasis: 'bold',
        displayOrder: 2,
      },
      { id: 'd43', speaker: 'salim', text: 'Matlab meri poori row ek data object hai?', emphasis: 'none', displayOrder: 3 },
      { id: 'd44', speaker: 'shyam', text: 'Haan.', emphasis: 'none', displayOrder: 4 },
      { id: 'd45', speaker: 'salim', text: 'Aur column?', emphasis: 'none', displayOrder: 5 },
      {
        id: 'd46',
        speaker: 'shyam',
        text: 'Column ko attribute ya feature bolte hain.',
        conceptRef: 'attribute',
        emphasis: 'bold',
        displayOrder: 6,
      },
      {
        id: 'd47',
        speaker: 'salim',
        text: 'To simple language mein: Row batati hai kiske baare mein data hai, aur column batata hai uske baare mein kya information hai.',
        emphasis: 'none',
        displayOrder: 7,
      },
      {
        id: 'd48',
        speaker: 'shyam',
        text: 'Wah! Kabhi-kabhi tu intelligent baat bhi kar leta hai.',
        emphasis: 'none',
        displayOrder: 8,
      },
      { id: 'd49', speaker: 'salim', text: 'Machine Learning ka effect hai.', emphasis: 'none', displayOrder: 9 },
      {
        id: 'd50',
        speaker: 'shyam',
        text: 'Abhi model train bhi nahi hua aur overconfidence aa gaya.',
        emphasis: 'none',
        displayOrder: 10,
      },
    ],
  },
  {
    id: 'concept-data-object',
    type: 'concept',
    order: 15,
    conceptName: 'Data Object',
    anchorId: 'data-object',
    simpleDefinition: 'Dataset ki ek single row — ek person, item ya event jiske baare mein data collect kiya gaya hai.',
    technicalDefinition:
      'A single entity or record in a dataset, described by a set of attributes. Also called an object, instance, sample, record, or observation. In a tabular dataset, one data object typically corresponds to one row.',
    realWorldExample:
      'Attendance register mein, har student ek "data object" hai — uska naam, age, city aur CGPA uski properties hain.',
    relatedTerms: ['object', 'instance', 'sample', 'record', 'observation'],
    bookmarkable: true,
  },
  {
    id: 'concept-attribute',
    type: 'concept',
    order: 16,
    conceptName: 'Attribute',
    anchorId: 'attribute',
    simpleDefinition: 'Ek data object ki koi bhi measurable property — jaise uska naam, uski age, ya uska status.',
    technicalDefinition:
      'A measurable property or characteristic of a data object, typically represented as a column in a tabular dataset. Also called a feature or variable.',
    realWorldExample: 'Student dataset mein "Name", "Age", "City" aur "CGPA" — har column ek attribute hai.',
    relatedTerms: ['feature', 'column', 'variable'],
    bookmarkable: true,
  },
  {
    id: 'dialogue-netflix-intro',
    type: 'dialogue',
    order: 17,
    lines: [
      {
        id: 'd51',
        speaker: 'shyam',
        text: 'Maan le Netflix ka viewing dataset hai. Har baar jab koi user movie dekhta hai, ek viewing session record hota hai. Ek row kuch aisi ho sakti hai:',
        emphasis: 'none',
        displayOrder: 0,
      },
    ],
  },
  {
    id: 'table-netflix-session',
    type: 'table',
    order: 18,
    caption: 'Netflix viewing session dataset',
    columns: ['User ID', 'Movie ID', 'Start Time', 'Duration Watched'],
    rows: [['U101', 'M505', '08:30 PM', '42 minutes']],
    note: 'Data object: ek individual viewing session. Attributes: User ID, Movie ID, Start time, Duration watched.',
  },
  {
    id: 'dialogue-object-can-be-anything',
    type: 'dialogue',
    order: 19,
    lines: [
      { id: 'd52', speaker: 'salim', text: 'Matlab object hamesha person nahi hota?', emphasis: 'none', displayOrder: 0 },
      {
        id: 'd53',
        speaker: 'shyam',
        text: 'Bilkul nahi. Object kuch bhi ho sakta hai: ek customer, ek transaction, ek email, ek medical report, ek movie-viewing session, ek product, ek website visit. Ye depend karta hai ki dataset kis problem ke liye banaya gaya hai.',
        emphasis: 'none',
        displayOrder: 1,
      },
    ],
  },
  {
    id: 'summary-recap',
    type: 'summary',
    order: 20,
    title: 'Aaj Shyam ne Salim ko kya sikhaya?',
    points: [
      'Data ML ki foundation hai — model wahi seekhega jo data mein available hai.',
      'Garbage In, Garbage Out: galat ya low-quality data ka result unreliable prediction ho sakta hai.',
      'Data Object: dataset ki ek individual row ya observation ko data object kehte hain.',
      'Attribute: kisi object ki measurable property ya column ko attribute kehte hain.',
    ],
  },
  {
    id: 'table-quick-reference',
    type: 'table',
    order: 21,
    caption: 'Quick reference',
    columns: ['Dataset term', 'Bhi jaana jaata hai'],
    rows: [
      ['Row', 'Object / Instance / Record / Sample'],
      ['Column', 'Attribute / Feature'],
    ],
  },
  {
    id: 'quiz-episode-1',
    type: 'quiz',
    order: 22,
    title: 'Pop quiz — pakoda break se pehle',
    questions: [
      {
        id: 'q1',
        questionType: 'multiple-choice',
        prompt: 'Garbage In, Garbage Out ka matlab kya hai?',
        options: [
          { id: 'a', text: 'Zyada data hamesha behtar hota hai' },
          { id: 'b', text: 'Ganda input data, ganda model output deta hai' },
          { id: 'c', text: 'Models kabhi galat nahi hote' },
        ],
        correctOptionId: 'b',
        explanation: 'GIGO ka core idea yeh hai ki model sirf utna hi achha ho sakta hai jitna uska input data.',
      },
      {
        id: 'q2',
        questionType: 'true-false',
        prompt: 'Student dataset mein har student ek "attribute" hai.',
        correctAnswer: false,
        explanation: 'Galat — har student ek "data object" hai. "CGPA" jaisi properties attributes hain.',
      },
      {
        id: 'q3',
        questionType: 'short-answer',
        prompt: 'Ek data object ki property ko kya kehte hain?',
        acceptableAnswers: ['attribute', 'feature', 'attributes', 'features'],
        explanation: 'Isey attribute (ya feature) kehte hain.',
      },
    ],
  },
  {
    id: 'homework-episode-1',
    type: 'homework',
    order: 23,
    dueLabel: 'Agle Sunday tak',
    difficulty: 'easy',
    tasks: [
      'Apne ghar ke kisi bhi "register" (ration card, school diary, etc.) mein 3 data objects aur unke attributes identify karo.',
      'Socho: us data mein koi "garbage" (galat/missing entry) ho sakta hai kya?',
    ],
  },
  {
    id: 'teaser-next-episode',
    type: 'teaser',
    order: 24,
    nextEpisodeTitle: 'Attributes Ki Kisam — Nominal, Ordinal, Interval Aur Ratio',
    teaserText:
      'Agle Sunday: har attribute same type ka nahi hota. Shyam, Salim ko Nominal, Ordinal, Interval aur Ratio attributes samjhayega.',
  },
];

/**
 * Episode 2 — "Bengaluru + Lucknow = ? | Data Ke Types Ki Kahani". Roles
 * flip this week: Salim teaches, Shyam is the student, on Shyam's rooftop.
 * Covers the four attribute types (nominal/ordinal/interval/ratio) and the
 * discrete vs continuous distinction.
 */
const episode2ContentBlocks: ContentBlock[] = [
  {
    id: 's2-scene-rooftop',
    type: 'scene',
    order: 0,
    sceneTitle: "Shyam Ke Ghar Ki Chhat",
    location: "Shyam's rooftop",
    time: 'Sunday, 10:45 AM',
    sessionLabel: 'Module 2 · Episode 2',
    backgroundTheme: 'rooftop-evening',
    ambientDescription:
      'Dhoop thodi tez hai. Plastic ki do kursiyan hain aur beech mein ek stool par Shyam ki Maa ke banaye aloo ke parathe rakhe hain. Is baar padhane ki baari Salim ki hai, aur wo ye baat kisi ko bhoolne nahi dega.',
    transitionStyle: 'fade',
  },
  {
    id: 's2-dialogue-whiteboard',
    type: 'dialogue',
    order: 1,
    lines: [
      {
        id: 'e2d1',
        speaker: 'salim',
        text: 'Chal beta, baith ja. Aaj class main lunga.',
        stageDirection: 'chhat ki purani deewar par lagi whiteboard sheet ko thapthapate hue',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e2d2', speaker: 'shyam', text: 'Ye whiteboard kahan se laya?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e2d3',
        speaker: 'salim',
        text: 'Tere hi store room se mila. Pehli class mein jo tune "Shyam Coaching Centre" khola tha, ye usi ka board hai.',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e2d4', speaker: 'shyam', text: 'Us coaching mein do students the.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e2d5',
        speaker: 'salim',
        text: 'Ek main tha aur doosri teri chhoti behen, jo fees mein Parle-G deti thi.',
        emphasis: 'none',
        displayOrder: 4,
      },
      { id: 'e2d6', speaker: 'shyam', text: 'Business model solid tha. Ab topic pe aa.', emphasis: 'none', displayOrder: 5 },
    ],
  },
  {
    id: 's2-dialogue-recap',
    type: 'dialogue',
    order: 2,
    lines: [
      {
        id: 'e2d7',
        speaker: 'salim',
        text: 'Pichhle Sunday tune ek sawaal chhoda tha. City, shirt size, temperature aur salary, ye chaaron attributes hain. Sahi?',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e2d8', speaker: 'shyam', text: 'Haan.', emphasis: 'none', displayOrder: 1 },
      { id: 'e2d9', speaker: 'salim', text: 'To ek kaam kar. Salary add kar.', emphasis: 'none', displayOrder: 2 },
      { id: 'e2d10', speaker: 'shyam', text: '₹50,000 + ₹30,000 = ₹80,000.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e2d11',
        speaker: 'salim',
        text: 'Ab city add kar. Bengaluru + Lucknow?',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e2d12',
        speaker: 'shyam',
        text: '...Traffic?',
        stageDirection: '5 second ruk ke',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e2d13',
        speaker: 'salim',
        text: 'Bas yahi samajhna hai aaj. Har attribute pe har mathematical operation meaningful nahi hota. Isliye attributes ko categories mein baanta jaata hai.',
        emphasis: 'bold',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's2-table-four-types',
    type: 'table',
    order: 3,
    caption: 'Attributes ke 4 types',
    columns: ['Type', 'Simple meaning', 'Example'],
    rows: [
      ['Nominal', 'Sirf naam ya label, koi order nahi', 'City, Colour, Blood group'],
      ['Ordinal', 'Category hai aur order bhi hai', 'Grade (A, B, C), Shirt size (S, M, L), Rating'],
      ['Interval', 'Number hai, difference meaningful hai, lekin true zero nahi', 'Temperature in °C, Time of day, IQ score'],
      ['Ratio', 'Number hai aur true zero bhi hai', 'Salary, Age, Height, Weight'],
    ],
    note: 'Ek line mein: har agla type pichhle wale se thoda zyada "mathematical" hai.',
  },
  {
    id: 's2-divider-nominal',
    type: 'divider',
    order: 4,
    style: 'scene-break',
    label: 'Nominal: Bas naam hai, aukaat mat pooch',
  },
  {
    id: 's2-dialogue-nominal',
    type: 'dialogue',
    order: 5,
    lines: [
      {
        id: 'e2d14',
        speaker: 'salim',
        text: 'Nominal ka matlab hai sirf naam. Categories alag hain, lekin unme koi order nahi.',
        conceptRef: 'nominal-attribute',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e2d15', speaker: 'shyam', text: 'Jaise?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e2d16',
        speaker: 'salim',
        text: 'Blood group. A+, B+, O+. Bata, kaun bada hai?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e2d17',
        speaker: 'shyam',
        text: 'O+ universal donor hai, to wo bada.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e2d18',
        speaker: 'salim',
        text: 'Medical importance alag cheez hai. Value mein koi order nahi hai. "O+ is greater than A+" bolne ka koi matlab nahi banta.',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e2d19',
        speaker: 'shyam',
        text: 'Achha, to nominal ke saath kya kar sakte hain?',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e2d20',
        speaker: 'salim',
        text: 'Bas do cheezein: same hai ya alag hai (= / ≠), aur kaunsi category sabse zyada aayi, yaani mode.',
        emphasis: 'none',
        displayOrder: 6,
      },
      {
        id: 'e2d21',
        speaker: 'shyam',
        text: 'Average blood group nikal sakte hain?',
        emphasis: 'none',
        displayOrder: 7,
      },
      {
        id: 'e2d22',
        speaker: 'salim',
        text: 'Nikal le. Answer aayega "AB-ish". Doctor ko dikha dena.',
        emphasis: 'none',
        displayOrder: 8,
      },
    ],
  },
  {
    id: 's2-concept-nominal',
    type: 'concept',
    order: 6,
    conceptName: 'Nominal Attribute',
    anchorId: 'nominal-attribute',
    simpleDefinition: 'Sirf naam ya label hai — categories alag hain, lekin unme koi order nahi.',
    technicalDefinition:
      'A categorical attribute whose values are distinct labels with no inherent order. Only equality/inequality (=, ≠) and mode are meaningful; arithmetic and ordering are not.',
    realWorldExample: 'Blood group (A+, B+, O+), city, colour — koi bhi value doosri se "bada" nahi hai.',
    relatedTerms: ['categorical', 'label', 'mode'],
    bookmarkable: true,
  },
  {
    id: 's2-divider-ordinal',
    type: 'divider',
    order: 7,
    style: 'scene-break',
    label: 'Ordinal: Order hai, lekin gap ka bharosa nahi',
  },
  {
    id: 's2-flashback-report-card',
    type: 'flashback',
    order: 8,
    title: 'Class 9 Report Card Day',
    dateBadge: 'Class 9',
    bodyMarkdown:
      'Shyam ki Maa (neeche se awaaz): "Shyam, Salim ko bata diya Class 9 mein tera Maths mein kya grade aaya tha?" Salim: "Aunty, mujhe yaad hai. Iska C tha aur mera B." Shyam: "Aur uske baad tu poore mohalle mein bolta phir raha tha ki \'main Shyam se ek grade upar hoon\'." Salim: "Aur wo sach tha!" Shyam: "Lekin kitna upar? Tera 61 tha aur mera 59."',
    entryAnimation: 'page-turn',
  },
  {
    id: 's2-dialogue-ordinal',
    type: 'dialogue',
    order: 9,
    lines: [
      {
        id: 'e2d23',
        speaker: 'salim',
        text: 'Ye flashback hi ordinal ka perfect example hai.',
        conceptRef: 'ordinal-attribute',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e2d24', speaker: 'shyam', text: 'Kaise?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e2d25',
        speaker: 'salim',
        text: 'Grades mein order hai, A > B > C. Lekin A aur B ke beech ka gap B aur C ke gap ke barabar hai, ye guarantee nahi.',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e2d26',
        speaker: 'shyam',
        text: 'Matlab mere C aur tere B mein 2 marks ka fark tha, lekin kisi aur ke B aur A mein 15 marks ka fark ho sakta hai.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e2d27',
        speaker: 'salim',
        text: 'Exactly. Shirt size bhi aisa hi hai. S < M < L, lekin "M minus S" kitna hai, ye bolna meaningless hai.',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e2d28',
        speaker: 'shyam',
        text: 'To ordinal ke saath kya kar sakte hain?',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e2d29',
        speaker: 'salim',
        text: 'Compare kar sakte hain (<, >), aur median nikal sakte hain. Lekin add ya subtract karke koi matlab nahi niklega.',
        emphasis: 'none',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's2-concept-ordinal',
    type: 'concept',
    order: 10,
    conceptName: 'Ordinal Attribute',
    anchorId: 'ordinal-attribute',
    simpleDefinition: 'Label hai aur order bhi — lekin do values ke beech ka gap barabar hone ki guarantee nahi.',
    technicalDefinition:
      'A categorical attribute whose values have a meaningful order, but the difference between consecutive values is not necessarily consistent. Comparison (<, >) and median are meaningful; arithmetic is not.',
    realWorldExample: 'Grades (A, B, C), shirt size (S, M, L), star ratings — order hai, lekin gap fixed nahi.',
    relatedTerms: ['order', 'rank', 'median'],
    bookmarkable: true,
  },
  {
    id: 's2-divider-interval',
    type: 'divider',
    order: 11,
    style: 'scene-break',
    label: 'Interval: Difference samajh aata hai, zero dhokha hai',
  },
  {
    id: 's2-dialogue-interval',
    type: 'dialogue',
    order: 12,
    lines: [
      {
        id: 'e2d30',
        speaker: 'salim',
        text: 'Ab tricky wala. Aaj Bengaluru mein temperature kitna hai?',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e2d31', speaker: 'shyam', text: '28°C hoga.', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e2d32',
        speaker: 'salim',
        text: 'Aur Lucknow mein winter mein 14°C. To Bengaluru double garam hai na?',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e2d33', speaker: 'shyam', text: 'Haan, 28 to 14 ka double hai.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e2d34',
        speaker: 'salim',
        text: 'Galat, Shyam babu.',
        reaction: 'smirk',
        emphasis: 'none',
        displayOrder: 4,
      },
      { id: 'e2d35', speaker: 'shyam', text: 'Kyun?', emphasis: 'none', displayOrder: 5 },
      {
        id: 'e2d36',
        speaker: 'salim',
        text: 'Kyunki 0°C ka matlab "temperature hi nahi hai" nahi hota. 0°C sirf paani ke jamne ka point hai. Zero bas scale ka ek point hai, wahan quantity khatam nahi hoti.',
        conceptRef: 'interval-attribute',
        emphasis: 'bold',
        displayOrder: 6,
      },
      {
        id: 'e2d37',
        speaker: 'shyam',
        text: 'To 28°C aur 14°C mein kya bol sakte hain?',
        emphasis: 'none',
        displayOrder: 7,
      },
      {
        id: 'e2d38',
        speaker: 'salim',
        text: 'Ye bol sakte hain ki dono mein 14 degree ka difference hai. Ye meaningful hai. Lekin "double garam" bolna meaningful nahi hai.',
        emphasis: 'none',
        displayOrder: 8,
      },
    ],
  },
  {
    id: 's2-table-interval-rules',
    type: 'table',
    order: 13,
    caption: "Salim's Blackboard: Interval attributes",
    columns: ['Rule', 'Example'],
    rows: [
      ['Difference meaningful hai', '30°C − 20°C = 10°C ka fark'],
      ['Ratio meaningful nahi hai', '30°C, 15°C ka "double" nahi hai'],
    ],
    note: 'Kyun? Kyunki koi TRUE ZERO nahi hai. Rule: add aur subtract allowed hai, multiply aur divide ka matlab nahi banta.',
  },
  {
    id: 's2-concept-interval',
    type: 'concept',
    order: 14,
    conceptName: 'Interval Attribute',
    anchorId: 'interval-attribute',
    simpleDefinition: 'Number hai, difference meaningful hai, lekin zero ka matlab "kuch nahi" nahi hota.',
    technicalDefinition:
      'A numeric attribute where differences between values are meaningful, but there is no true zero point, so ratios are not meaningful. Addition and subtraction are valid; multiplication and division are not.',
    realWorldExample:
      'Temperature in °C, time of day, IQ score — 120 aur 100 mein 20 points ka fark hai, lekin IQ 0 ka matlab "zero intelligence" nahi hota.',
    relatedTerms: ['true zero', 'scale', 'difference'],
    bookmarkable: true,
  },
  {
    id: 's2-banter-iq-joke',
    type: 'banter',
    order: 15,
    speaker: 'shyam',
    text: 'IQ 0 ka matlab zero intelligence nahi hota? Thank God. Mujhe laga tera score ab tak isi wajah se kisi ko nahi dikhaya gaya.',
    reactionEmoji: '😏',
  },
  {
    id: 's2-divider-ratio',
    type: 'divider',
    order: 16,
    style: 'scene-break',
    label: 'Ratio: Asli zero, poori izzat',
  },
  {
    id: 's2-dialogue-ratio',
    type: 'dialogue',
    order: 17,
    lines: [
      {
        id: 'e2d39',
        speaker: 'salim',
        text: 'Ab ratio. Yahan true zero hota hai, yaani zero ka matlab sach mein "kuch nahi".',
        conceptRef: 'ratio-attribute',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e2d40', speaker: 'shyam', text: 'Jaise?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e2d41',
        speaker: 'salim',
        text: 'Salary. ₹0 salary matlab koi income nahi. Aur ₹1,00,000 sach mein ₹50,000 ka double hai.',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e2d42',
        speaker: 'shyam',
        text: 'Height bhi? 180 cm, 90 cm ka double hota hai?',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e2d43',
        speaker: 'salim',
        text: 'Bilkul. Age, weight, height, exam marks, sab ratio hain. Inpe add, subtract, multiply, divide, sab meaningful hai.',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e2d44',
        speaker: 'shyam',
        text: 'Achha, ek doubt. Temperature hamesha interval hi hota hai?',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e2d45',
        speaker: 'salim',
        text: 'Nahi. Kelvin scale mein 0 K ka matlab hai thermal energy hi nahi hai. Wahan true zero hai, isliye Kelvin temperature ratio hai.',
        emphasis: 'none',
        displayOrder: 6,
      },
      {
        id: 'e2d46',
        speaker: 'shyam',
        text: 'Matlab type quantity se nahi, measuring scale se decide hota hai.',
        emphasis: 'bold',
        displayOrder: 7,
      },
      {
        id: 'e2d47',
        speaker: 'salim',
        text: 'Oye! Aaj tu bhi smart ho gaya.',
        emphasis: 'none',
        displayOrder: 8,
      },
      {
        id: 'e2d48',
        speaker: 'shyam',
        text: 'Kya karein, teacher hi itna average hai ki student ko mehnat karni padti hai.',
        emphasis: 'none',
        displayOrder: 9,
      },
    ],
  },
  {
    id: 's2-concept-ratio',
    type: 'concept',
    order: 18,
    conceptName: 'Ratio Attribute',
    anchorId: 'ratio-attribute',
    simpleDefinition: 'Number hai aur true zero bhi — zero ka matlab sach mein "kuch nahi" hota.',
    technicalDefinition:
      'A numeric attribute with a true, meaningful zero point, making all arithmetic operations — including ratios — meaningful. The attribute type depends on the measuring scale, not just the quantity (e.g. Celsius is interval, Kelvin is ratio).',
    realWorldExample: 'Salary, age, height, weight, Kelvin temperature — ₹1,00,000 sach mein ₹50,000 ka double hai.',
    relatedTerms: ['true zero', 'ratio scale', 'arithmetic'],
    bookmarkable: true,
  },
  {
    id: 's2-table-operations-matrix',
    type: 'table',
    order: 19,
    caption: 'Kaunsa operation kahan allowed hai?',
    columns: ['Operation', 'Nominal', 'Ordinal', 'Interval', 'Ratio'],
    rows: [
      ['Same / different (=, ≠)', '✅', '✅', '✅', '✅'],
      ['Order (<, >)', '❌', '✅', '✅', '✅'],
      ['Difference (+, −)', '❌', '❌', '✅', '✅'],
      ['Ratio (×, ÷)', '❌', '❌', '❌', '✅'],
      ['Typical summary', 'Mode', 'Median', 'Mean', 'Mean'],
    ],
  },
  {
    id: 's2-examtip-noir',
    type: 'examTip',
    order: 20,
    tip: 'Yaad rakhne ki trick: N-O-I-R — Nominal → Ordinal → Interval → Ratio. Har level pe ek naya power unlock hota hai.',
    importance: 'high',
  },
  {
    id: 's2-confusion-pincode',
    type: 'confusion',
    order: 21,
    misconception: 'PIN code number jaisa dikhta hai (560001), to wo ratio attribute hoga.',
    clarification:
      'Ye exam ka sabse common trap hai. 560001 + 226001 karke koi naya area nahi milta — kyunki PIN code number jaisa dikhta hai, lekin actually label hai, isliye wo nominal hai. Mobile number aur roll number bhi aise hi hain. Number dikhna ≠ numerical attribute hona — check karo ki us number pe maths karne se koi matlab nikalta hai ya nahi.',
    relatedConceptRef: 'nominal-attribute',
  },
  {
    id: 's2-divider-ml-relevance',
    type: 'divider',
    order: 22,
    style: 'scene-break',
    label: 'ML Mein Ye Kyun Matter Karta Hai?',
  },
  {
    id: 's2-dialogue-ml-relevance',
    type: 'dialogue',
    order: 23,
    lines: [
      {
        id: 'e2d49',
        speaker: 'shyam',
        text: 'Theek hai, samajh gaya. Lekin ML mein iska kya kaam?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e2d50',
        speaker: 'salim',
        text: 'Bahut bada kaam. Maan le tune cities ko aise likha: Delhi = 1, Mumbai = 2, Bengaluru = 3.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e2d51',
        speaker: 'shyam',
        text: 'Model ko number chahiye, to sahi hai na?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e2d52',
        speaker: 'salim',
        text: 'Model sochega Bengaluru > Mumbai > Delhi. Ya phir Delhi + Mumbai = Bengaluru.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e2d53',
        speaker: 'shyam',
        text: 'Ye to Bengaluru wale bhi nahi maanenge.',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e2d54',
        speaker: 'salim',
        text: 'Isliye nominal data ko usually one-hot encoding se represent karte hain, jahan har city ka alag column hota hai. Ordinal data mein order matter karta hai, to wahan S = 1, M = 2, L = 3 jaisi ordinal encoding chal sakti hai.',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e2d55',
        speaker: 'shyam',
        text: 'Matlab attribute ka type galat samjha, to model galat pattern seekhega.',
        emphasis: 'none',
        displayOrder: 6,
      },
      {
        id: 'e2d56',
        speaker: 'salim',
        text: 'Pichhle hafte tune hi bola tha. Garbage in...',
        emphasis: 'none',
        displayOrder: 7,
      },
      {
        id: 'e2d57',
        speaker: 'shyam',
        text: '...garbage out. Haan haan, apni hi line mujhe mat suna.',
        emphasis: 'none',
        displayOrder: 8,
      },
    ],
  },
  {
    id: 's2-divider-discrete-continuous',
    type: 'divider',
    order: 24,
    style: 'scene-break',
    label: ' Bonus: Discrete vs Continuous',
  },
  {
    id: 's2-dialogue-discrete-continuous',
    type: 'dialogue',
    order: 25,
    lines: [
      {
        id: 'e2d58',
        speaker: 'salim',
        text: 'Last cheez. Ek aur tareeke se bhi attributes baante jaate hain.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e2d59', speaker: 'shyam', text: 'Kaise?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e2d60',
        speaker: 'salim',
        text: 'Tere chacha ke kitne bachche hain?',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e2d61', speaker: 'shyam', text: 'Teen.', emphasis: 'none', displayOrder: 3 },
      { id: 'e2d62', speaker: 'salim', text: '2.7 ho sakte hain?', emphasis: 'none', displayOrder: 4 },
      { id: 'e2d63', speaker: 'shyam', text: 'Chacha se mat poochna.', emphasis: 'none', displayOrder: 5 },
      {
        id: 'e2d64',
        speaker: 'salim',
        text: 'Ye discrete attribute hai, jo countable values leta hai. Ab tera weight bata.',
        emphasis: 'none',
        displayOrder: 6,
      },
      { id: 'e2d65', speaker: 'shyam', text: '72 kg.', emphasis: 'none', displayOrder: 7 },
      {
        id: 'e2d66',
        speaker: 'salim',
        text: 'Exactly 72? Ya 72.4? Ya 72.43?',
        emphasis: 'none',
        displayOrder: 8,
      },
      {
        id: 'e2d67',
        speaker: 'shyam',
        text: 'Paratha ke baad 73 maan le.',
        emphasis: 'none',
        displayOrder: 9,
      },
      {
        id: 'e2d68',
        speaker: 'salim',
        text: 'Weight, height, time, ye continuous hain. Theoretically do values ke beech infinite values ho sakti hain.',
        emphasis: 'none',
        displayOrder: 10,
      },
    ],
  },
  {
    id: 's2-table-discrete-continuous',
    type: 'table',
    order: 26,
    caption: 'Discrete vs Continuous',
    columns: ['Discrete', 'Continuous'],
    rows: [
      ['Countable values', 'Kisi range mein koi bhi value'],
      ['Number of children, number of cars, PIN code', 'Height, weight, age, time'],
      ['Usually integers', 'Decimal values possible'],
    ],
    note:
      'Interesting case: exam marks agar sirf integers mein store hote hain (70, 71, 72), to discrete hain. Agar 70.5, 80.25 jaise store hote hain, to continuous treat ho sakte hain.',
  },
  {
    id: 's2-example-credit-card',
    type: 'example',
    order: 27,
    title: 'Case Study: Bank Ka Titanium Credit Card Campaign',
    scenario:
      'Bank customers ko segment karke premium card offer karna chahta hai. Har attribute ko uske type ke hisaab se identify karna hai.',
    walkthroughMarkdown:
      'Age aur Income ratio hain kyunki inka true zero hai aur double/half meaningful hai. Card type (Silver, Gold, Titanium) aur Loyalty score ordinal hain — order hai, lekin gap fixed nahi. City nominal hai — sirf label. Credit score (300–900) ko commonly interval treat karte hain — differences compare kar sakte hain, lekin 0 score ka koi real meaning nahi hai.',
    outcome:
      'Attribute ka type sahi pehchanna hi decide karta hai ki use model mein kaise encode aur process kiya jaaye.',
  },
  {
    id: 's2-table-credit-card-attributes',
    type: 'table',
    order: 28,
    caption: 'Attribute breakdown',
    columns: ['Attribute', 'Type', 'Reason'],
    rows: [
      ['Age', 'Ratio, continuous', '0 ka meaning hai, double/half meaningful'],
      ['Income', 'Ratio', '₹0 = koi income nahi'],
      ['Card type (Silver, Gold, Titanium)', 'Ordinal', 'Order hai, gap fixed nahi'],
      ['Loyalty score (1–10)', 'Ordinal', 'Ranking hai, gap equal hone ki guarantee nahi'],
      ['City', 'Nominal', 'Sirf label'],
      ['Credit score (300–900)', 'Interval (commonly treated)', 'Differences compare kar sakte hain, lekin 0 score ka koi meaning nahi'],
    ],
  },
  {
    id: 's2-summary-recap',
    type: 'summary',
    order: 29,
    title: 'Aaj Salim Ne Shyam Ko Kya Sikhaya?',
    points: [
      'Nominal: sirf label. Blood group, city, colour.',
      'Ordinal: label + order. Grades, shirt size, ratings.',
      'Interval: numbers + meaningful difference, lekin true zero nahi. °C, time of day, IQ.',
      'Ratio: numbers + true zero. Salary, height, age, weight, Kelvin.',
      'Discrete: countable values. Continuous: range mein koi bhi value.',
      'Number jaisa dikhne wala har attribute numeric nahi hota — PIN code nominal hai.',
      'Attribute ka type decide karta hai ki use model mein kaise encode aur process karna hai.',
    ],
  },
  {
    id: 's2-quiz-episode-2',
    type: 'quiz',
    order: 30,
    title: 'Chai Break Quiz ☕',
    questions: [
      {
        id: 'e2q1',
        questionType: 'multiple-choice',
        prompt: 'Restaurant ki star rating (1 se 5 stars) kis type ka attribute hai?',
        options: [
          { id: 'a', text: 'Nominal' },
          { id: 'b', text: 'Ordinal' },
          { id: 'c', text: 'Ratio' },
          { id: 'd', text: 'Interval' },
        ],
        correctOptionId: 'b',
        explanation:
          'Ordinal. Order hai, lekin 4 aur 5 star ka gap 1 aur 2 star ke gap jaisa hone ki guarantee nahi.',
      },
      {
        id: 'e2q2',
        questionType: 'true-false',
        prompt: '"Aaj 20°C hai, kal 40°C tha, to kal double garmi thi." Ye statement sahi hai?',
        correctAnswer: false,
        explanation: 'Nahi. Celsius interval scale hai. Koi true zero nahi hai, isliye ratio meaningful nahi.',
      },
      {
        id: 'e2q3',
        questionType: 'short-answer',
        prompt: 'Aadhaar number kaunsa attribute type hai?',
        acceptableAnswers: ['nominal'],
        explanation: 'Nominal. Ye identifier hai. Do Aadhaar numbers add karne ka koi matlab nahi.',
      },
      {
        id: 'e2q4',
        questionType: 'short-answer',
        prompt: 'Number of website visits per day: discrete ya continuous?',
        acceptableAnswers: ['discrete'],
        explanation: 'Discrete. 3.6 visits nahi ho sakti.',
      },
    ],
  },
  {
    id: 's2-homework-episode-2',
    type: 'homework',
    order: 31,
    dueLabel: 'Next Sunday tak — comments mein likho',
    difficulty: 'medium',
    tasks: [
      'Apne Swiggy/Zomato order history socho aur ye attributes classify karo: restaurant name, order amount, delivery rating (1–5), order time, number of items, delivery distance.',
    ],
  },
  {
    id: 's2-dialogue-teaser-banter',
    type: 'dialogue',
    order: 32,
    lines: [
      { id: 'e2d69', speaker: 'shyam', text: 'Agli baar class meri.', emphasis: 'none', displayOrder: 0 },
      { id: 'e2d70', speaker: 'salim', text: 'Kya padhayega?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e2d71',
        speaker: 'shyam',
        text: 'Tera Class 9 ka Maths marks wala data dekha maine. Kahin 59 likha, kahin "fifty-nine", aur ek jagah blank tha.',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e2d72', speaker: 'salim', text: 'To?', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e2d73',
        speaker: 'shyam',
        text: 'To agle Sunday Data Quality Issues padhenge: missing values, duplicates, noise, inconsistent data aur outliers.',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e2d74',
        speaker: 'salim',
        text: 'Matlab mere marks ka postmortem?',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e2d75',
        speaker: 'shyam',
        text: 'Postmortem nahi. Data cleaning.',
        reaction: 'smug',
        emphasis: 'none',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's2-teaser-next-episode',
    type: 'teaser',
    order: 33,
    nextEpisodeTitle: 'Data Mein Kachra Kahan Se Aata Hai?',
    teaserText:
      'Agle Sunday: Shyam, Salim ke Class 9 marks ka "postmortem" karte hue missing values, duplicates, noise, inconsistent data aur outliers samjhayega.',
  },
];

/**
 * Episode 3 — "Data Mein Kachra Kahan Se Aata Hai?". Shyam teaches again,
 * using a mohalla cricket club's old score register to walk Salim through
 * the five common data-quality issues. This episode also ships a full
 * multi-voice audio-drama script (see `episode3Audio` below) alongside the
 * text reader.
 */
const episode3ContentBlocks: ContentBlock[] = [
  {
    id: 's3-scene-drawing-room',
    type: 'scene',
    order: 0,
    sceneTitle: "Salim Ka Drawing Room",
    location: "Salim's drawing room",
    time: 'Sunday, 5:30 PM',
    sessionLabel: 'Module 2 · Episode 3',
    backgroundTheme: 'neutral',
    ambientDescription:
      'Baahar halki baarish ho rahi hai. Salim ki Ammi ne chai ke saath samose bheje hain. Shyam ke haath mein ek purana register hai — mohalla cricket club ka score register, jo usne Salim ki almari se nikala hai.',
    transitionStyle: 'fade',
  },
  {
    id: 's3-dialogue-register-discovery',
    type: 'dialogue',
    order: 1,
    lines: [
      { id: 'e3d1', speaker: 'salim', text: 'Ye register kahan se mila tujhe?', emphasis: 'none', displayOrder: 0 },
      {
        id: 'e3d2',
        speaker: 'shyam',
        text: 'Teri almari mein. Teri purani diary ke neeche.',
        emphasis: 'none',
        displayOrder: 1,
      },
      { id: 'e3d3', speaker: 'salim', text: 'Tune meri diary padhi?', emphasis: 'none', displayOrder: 2 },
      {
        id: 'e3d4',
        speaker: 'shyam',
        text: 'Nahi. Bas pehla page dekha. "Meri zindagi ka maqsad: Sachin banna." Bas wahi.',
        emphasis: 'none',
        displayOrder: 3,
      },
      { id: 'e3d5', speaker: 'salim', text: 'Wo Class 6 mein likha tha!', emphasis: 'none', displayOrder: 4 },
      {
        id: 'e3d6',
        speaker: 'shyam',
        text: 'Aur ye register bata raha hai tu Class 6 mein bhi Sachin nahi tha. Chal, aaj ka data yahi hai.',
        emphasis: 'bold',
        displayOrder: 5,
      },
    ],
  },
  {
    id: 's3-dialogue-intro',
    type: 'dialogue',
    order: 2,
    lines: [
      {
        id: 'e3d7',
        speaker: 'shyam',
        text: 'Pichhle hafte tune mujhe attribute types padhaye. Aaj main poochta hoon: data ho, type bhi pata ho, phir bhi model galat seekh sakta hai?',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e3d8', speaker: 'salim', text: 'Haan, agar data hi kharab ho.', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e3d9',
        speaker: 'shyam',
        text: 'Bas. Aaj usi kachre ki baat karenge. Data quality issues. Paanch tarah ka kachra hota hai.',
        emphasis: 'bold',
        displayOrder: 2,
      },
    ],
  },
  {
    id: 's3-table-five-issues',
    type: 'table',
    order: 3,
    caption: 'Data quality ke 5 common issues',
    columns: ['Issue', 'Simple meaning', 'Example'],
    rows: [
      ['Missing values', 'Value hi nahi hai', 'Blank cell, age "?"'],
      ['Duplicate data', 'Same record baar-baar', 'Same customer 3 baar'],
      ['Inconsistent data', 'Same cheez alag-alag tarah likhi', 'y, Yes, YES, yes'],
      ['Noise', 'Galat ya impossible value', 'Age = -100, Age = "ABC"'],
      ['Outliers', 'Baaki se bahut alag value', 'Product prices ₹500 ke aas-paas, ek ₹10,00,000'],
    ],
  },
  {
    id: 's3-divider-missing',
    type: 'divider',
    order: 4,
    style: 'scene-break',
    label: '1️⃣ Missing Values: Khaali Dabba',
  },
  {
    id: 's3-dialogue-missing-register',
    type: 'dialogue',
    order: 5,
    lines: [
      {
        id: 'e3d10',
        speaker: 'shyam',
        text: '2011 ka final match. Teri batting ke aage kya likha hai?',
        stageDirection: 'register kholte hue',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e3d11',
        speaker: 'salim',
        text: '...Kuch nahi. Khaali hai.',
        stageDirection: 'jhuk ke dekhta hai',
        emphasis: 'none',
        displayOrder: 1,
      },
      { id: 'e3d12', speaker: 'shyam', text: 'Kyun?', emphasis: 'none', displayOrder: 2 },
      { id: 'e3d13', speaker: 'salim', text: 'Shayad scorer bhool gaya.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e3d14',
        speaker: 'shyam',
        text: 'Ya shayad tu zero pe out hua aur tune khud page se mita diya.',
        emphasis: 'none',
        displayOrder: 4,
      },
      { id: 'e3d15', speaker: 'salim', text: 'Ye allegation hai!', emphasis: 'none', displayOrder: 5 },
      {
        id: 'e3d16',
        speaker: 'shyam',
        text: 'Ye missing value hai. Aur dekh, data missing kyun hota hai, ye samajhna zaroori hai.',
        conceptRef: 'missing-values',
        emphasis: 'none',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's3-concept-missing-values',
    type: 'concept',
    order: 6,
    conceptName: 'Missing Values',
    anchorId: 'missing-values',
    simpleDefinition: 'Dataset mein kisi attribute ki value hi absent hai — blank cell ya "?" jaisa.',
    technicalDefinition:
      'An attribute value that was not recorded for a given data object. Why a value is missing (not known, withheld, lost in entry, or a technical failure) determines how it should be handled.',
    realWorldExample:
      'Log jaante hi nahi (blood group), log batana nahi chahte (salary, age, weight), manual entry ki galti (form field skip), ya technical issue (web form submit hote waqt data lost ho gaya).',
    relatedTerms: ['missing data', 'blank', 'null'],
    bookmarkable: true,
  },
  {
    id: 's3-divider-duplicate',
    type: 'divider',
    order: 7,
    style: 'scene-break',
    label: '2️⃣ Duplicate Data: Ek Hi Banda, Teen Entries',
  },
  {
    id: 's3-dialogue-duplicate',
    type: 'dialogue',
    order: 8,
    lines: [
      {
        id: 'e3d17',
        speaker: 'shyam',
        text: 'Ab ye dekh. Season ke players ki list.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e3d18', speaker: 'salim', text: 'Salim Khan, Salim K., S. Khan... Teen Salim?', emphasis: 'none', displayOrder: 1 },
      { id: 'e3d19', speaker: 'shyam', text: 'Teeno tu hi hai.', emphasis: 'none', displayOrder: 2 },
      { id: 'e3d20', speaker: 'salim', text: 'To?', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e3d21',
        speaker: 'shyam',
        text: 'To club ke records ke hisaab se teen alag Salim ne us season mein 12 run banaye. Matlab tere real average se data teen guna confused hai.',
        conceptRef: 'duplicate-data',
        emphasis: 'bold',
        displayOrder: 4,
      },
      { id: 'e3d22', speaker: 'salim', text: 'Tu insult kar raha hai ya padha raha hai?', emphasis: 'none', displayOrder: 5 },
      { id: 'e3d23', speaker: 'shyam', text: 'Dono. Multitasking.', emphasis: 'none', displayOrder: 6 },
    ],
  },
  {
    id: 's3-dialogue-duplicate-ml',
    type: 'dialogue',
    order: 9,
    lines: [
      {
        id: 'e3d24',
        speaker: 'shyam',
        text: 'ML mein duplicate ka problem samajh. Maan le ek e-commerce dataset mein ek hi customer 5 baar hai. Model sochega aise 5 customers hain, aur unka behaviour zarurat se zyada important ho jayega.',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e3d25',
        speaker: 'salim',
        text: 'Matlab model kisi ek bande ko poori public samajh lega.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e3d26',
        speaker: 'shyam',
        text: 'Bilkul. Jaise tere ghar mein ek baar maine Ammi ke biryani ki tareef ki, aur ab tak har Eid pe teen plate bhejti hain.',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e3d27', speaker: 'salim', text: 'Wo duplicate nahi, pyaar hai.', emphasis: 'none', displayOrder: 3 },
      { id: 'e3d28', speaker: 'shyam', text: 'Model ke liye dono same hain.', emphasis: 'none', displayOrder: 4 },
    ],
  },
  {
    id: 's3-concept-duplicate-data',
    type: 'concept',
    order: 10,
    conceptName: 'Duplicate Data',
    anchorId: 'duplicate-data',
    simpleDefinition: 'Same record dataset mein ek se zyada baar maujood hai.',
    technicalDefinition:
      'Multiple records in a dataset that represent the same real-world entity. Duplicates bias a model by over-weighting whatever that entity\'s behaviour happens to be.',
    realWorldExample:
      'Ek customer ka naam "Salim Khan", "Salim K." aur "S. Khan" se teen alag records ban jaaye — model unhe teen alag log samjhega.',
    relatedTerms: ['deduplication', 'bias', 'record linkage'],
    bookmarkable: true,
  },
  {
    id: 's3-divider-inconsistent',
    type: 'divider',
    order: 11,
    style: 'scene-break',
    label: '3️⃣ Inconsistent Data: Same Baat, Alag Andaaz',
  },
  {
    id: 's3-dialogue-inconsistent',
    type: 'dialogue',
    order: 12,
    lines: [
      { id: 'e3d29', speaker: 'shyam', text: '"Match jeeta?" column dekh.', emphasis: 'none', displayOrder: 0 },
      { id: 'e3d30', speaker: 'salim', text: 'y, Yes, YES, yes, Y, haan...', emphasis: 'none', displayOrder: 1 },
      { id: 'e3d31', speaker: 'shyam', text: 'Humein pata hai sab ka matlab ek hi hai. Computer ko?', emphasis: 'none', displayOrder: 2 },
      { id: 'e3d32', speaker: 'salim', text: 'Computer ko chhe alag answer dikhenge.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e3d33',
        speaker: 'shyam',
        text: 'Exactly. Aur dates bhi dekh: kahin "15-Aug-2011", kahin "2011-08-15", kahin "15/08/2011".',
        conceptRef: 'inconsistent-data',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e3d34',
        speaker: 'salim',
        text: 'Ye to waisa hai jaise tu mera naam phone mein "Salim", "Salim Bhai" aur "Salim Udhaar" teen naam se save karta hai.',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e3d35',
        speaker: 'shyam',
        text: '"Salim Udhaar" sabse accurate attribute hai. ₹500 abhi tak pending hain.',
        emphasis: 'none',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's3-concept-inconsistent-data',
    type: 'concept',
    order: 13,
    conceptName: 'Inconsistent Data',
    anchorId: 'inconsistent-data',
    simpleDefinition: 'Same cheez ko dataset mein alag-alag tarah likha gaya hai.',
    technicalDefinition:
      'Values representing the same underlying fact but recorded in different formats, spellings, cases or units — e.g. "yes"/"YES"/"Y", three different date formats, or kg vs pounds. Fix by standardizing to one format per column.',
    realWorldExample:
      'Same cheez ke alag naam bhi isi mein aata hai — jaise "AI" aur "Artificial Intelligence" alag category ban jaana.',
    relatedTerms: ['standardization', 'normalization', 'data cleaning'],
    bookmarkable: true,
  },
  {
    id: 's3-divider-noise',
    type: 'divider',
    order: 14,
    style: 'scene-break',
    label: '4️⃣ Noise: Jo Ho Hi Nahi Sakta',
  },
  {
    id: 's3-dialogue-noise',
    type: 'dialogue',
    order: 15,
    lines: [
      { id: 'e3d36', speaker: 'shyam', text: 'Ab age column dekh.', emphasis: 'none', displayOrder: 0 },
      { id: 'e3d37', speaker: 'salim', text: '14, 15, 13, -100, 350, "ABC"...', emphasis: 'none', displayOrder: 1 },
      { id: 'e3d38', speaker: 'shyam', text: 'Bata, kaunse values galat hain?', emphasis: 'none', displayOrder: 2 },
      {
        id: 'e3d39',
        speaker: 'salim',
        text: '-100 saal ka koi nahi hota. 350 saal ka bowler bhi nahi tha. Aur "ABC" age kaise ho sakti hai?',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e3d40',
        speaker: 'shyam',
        text: 'Wo Pappu ne bhara tha. Usse laga form mein naam ki initials maangi hain.',
        emphasis: 'none',
        displayOrder: 4,
      },
      { id: 'e3d41', speaker: 'salim', text: 'Pappu ab kya karta hai?', emphasis: 'none', displayOrder: 5 },
      { id: 'e3d42', speaker: 'shyam', text: 'Data entry operator hai.', emphasis: 'none', displayOrder: 6 },
      {
        id: 'e3d43',
        speaker: 'salim',
        text: 'Isliye duniya ka data kharab hai!',
        stageDirection: 'chai thookne se bachte hue',
        emphasis: 'none',
        displayOrder: 7,
      },
    ],
  },
  {
    id: 's3-concept-noise',
    type: 'concept',
    order: 16,
    conceptName: 'Noise',
    anchorId: 'noise',
    simpleDefinition: 'Data mein random errors ya galat values jo reality ko represent nahi karti.',
    technicalDefinition:
      'Random errors or invalid values introduced by measurement, sensor or entry mistakes — not genuine signal. Usually a candidate for fixing or removing, since it doesn\'t reflect any real underlying case.',
    realWorldExample:
      'Age = -100 ya 350, numeric column mein text ("ABC"), ya faulty sensor reading: 30°C, 30.2°C, 75°C, 29.9°C.',
    relatedTerms: ['measurement error', 'invalid value', 'data cleaning'],
    bookmarkable: true,
  },
  {
    id: 's3-divider-outliers',
    type: 'divider',
    order: 17,
    style: 'scene-break',
    label: '5️⃣ Outliers: Alag Hai, Par Galat Ho Ye Zaroori Nahi',
  },
  {
    id: 's3-dialogue-outlier-raju',
    type: 'dialogue',
    order: 18,
    lines: [
      { id: 'e3d44', speaker: 'salim', text: 'Ab ye dekh! 2012 ka match. Raju: 147 runs.', emphasis: 'none', displayOrder: 0 },
      { id: 'e3d45', speaker: 'shyam', text: 'Baaki sab ke runs?', emphasis: 'none', displayOrder: 1 },
      { id: 'e3d46', speaker: 'salim', text: '10, 15, 8, 22, 12...', emphasis: 'none', displayOrder: 2 },
      { id: 'e3d47', speaker: 'shyam', text: 'To 147 kya hai?', emphasis: 'none', displayOrder: 3 },
      { id: 'e3d48', speaker: 'salim', text: 'Noise! Gully cricket mein 147 kaun banata hai?', emphasis: 'none', displayOrder: 4 },
      {
        id: 'e3d49',
        speaker: 'shyam',
        text: 'Raju ne banaya tha. Main wahan tha. Tu bhi wahan tha. Bas tu fielding karte waqt naali mein gend dhoondh raha tha.',
        emphasis: 'none',
        displayOrder: 5,
      },
      { id: 'e3d50', speaker: 'salim', text: '...Haan, yaad aaya.', emphasis: 'none', displayOrder: 6 },
      {
        id: 'e3d51',
        speaker: 'shyam',
        text: 'Yahi farak hai. 147 baaki values se bahut alag hai, isliye outlier hai. Lekin galat nahi hai. Real hai.',
        conceptRef: 'outlier',
        emphasis: 'bold',
        displayOrder: 7,
      },
    ],
  },
  {
    id: 's3-confusion-noise-vs-outlier',
    type: 'confusion',
    order: 19,
    misconception: 'Agar ek value baaki sab se bahut alag hai, to wo galat hai ya noise hai.',
    clarification:
      'Noise wo hai jo ho hi nahi sakta, ya galti se aayi hai — jaise Age = -100. Outlier wo hai jo possible hai, bas baaki sab se bahut alag hai — jaise Raju ke 147 runs, ya company mein CEO ki salary. Outlier mile to seedha delete mat karo: pehle check karo ki ye typing ki galti hai, ya real but rare case hai, ya domain mein aisi value possible hai. Fraud detection jaise cases mein to outlier hi dhoondhna hota hai.',
    relatedConceptRef: 'outlier',
  },
  {
    id: 's3-concept-outlier',
    type: 'concept',
    order: 20,
    conceptName: 'Outlier',
    anchorId: 'outlier',
    simpleDefinition: 'Ek value jo baaki dataset se bahut alag hai — lekin galat hona zaroori nahi.',
    technicalDefinition:
      'A data point that differs significantly from other observations. Unlike noise, an outlier can be a genuine, valid case — deciding whether to fix, remove, or keep it requires checking whether it is a data-entry error, a real rare event, or expected in the domain.',
    realWorldExample:
      'Gully cricket mein zyada­tar scores 10-20 ke beech hain, lekin Raju ne ek din 147 banaye — real hai, sirf rare hai.',
    relatedTerms: ['anomaly', 'fraud detection', 'rare event'],
    bookmarkable: true,
  },
  {
    id: 's3-examtip-outlier-checklist',
    type: 'examTip',
    order: 21,
    tip: 'Outlier mila to delete mat karo turant. Pehle poocho: (1) kya ye typing ki galti hai, jaise ₹1,000 ki jagah ₹10,00,000 type ho gaya? (2) kya ye real but rare case hai? (3) domain mein aisi value possible hai? Galti ho to fix karo, real ho to sochke decide karo.',
    importance: 'high',
  },
  {
    id: 's3-table-university-dataset',
    type: 'table',
    order: 22,
    caption: 'Exam-style question: Ek university ka student dataset',
    columns: ['Name', 'Age', 'Email', 'Specialization', 'Admission Date', 'CGPA'],
    rows: [
      ['Rina', '22', 'rina@example.com', 'AI', '15-Aug-2022', '8.2'],
      ['Dev', '23', 'dev [at] mail.com', 'Cybersecurity', '2022-08-15', '7.8'],
      ['Aarav', '22', 'aarav@example.com', 'Data Science', '15/08/2022', '9.1'],
      ['Shweta', '22', '(blank)', 'Cybersecurity', '15-Aug-2022', '6.4'],
      ['Rina', '22', 'rina@example.com', 'Artificial Intelligence', '15-Aug-2022', '8.2'],
      ['Mansi', '58', 'mansi123@gmail.com', 'Data Science', '15-Aug-2022', '7.0'],
    ],
    note: 'Issues kya hain? Socho before reading the answer below.',
  },
  {
    id: 's3-example-university-issues',
    type: 'example',
    order: 23,
    title: 'University Dataset — Issues Identified',
    scenario: 'Upar wale dataset mein chhe tarah ke issues chhupe hain — har ek ko uske type se match karo.',
    walkthroughMarkdown:
      'Duplicate: Rina do baar hai (same email, same CGPA). Inconsistent category: "AI" vs "Artificial Intelligence" — same cheez, alag naam. Inconsistent date format: teen alag formats ek hi column mein. Invalid format: "dev [at] mail.com" valid email nahi hai. Missing value: Shweta ka email blank hai. Possible outlier: Mansi ki age 58 — M.Tech mein unusual hai, lekin possible hai.',
    outcome: 'Verify karo, delete nahi — outlier ho sakta hai ki Mansi genuinely ek mature student ho.',
  },
  {
    id: 's3-summary-recap',
    type: 'summary',
    order: 24,
    title: 'Aaj Shyam Ne Salim Ko Kya Sikhaya?',
    points: [
      'Missing values: value absent hai — log jaante nahi, batana nahi chahte, entry miss hui ya data lost hua.',
      'Duplicates: same record kai baar — model ka nazariya bias karte hain.',
      'Inconsistent data: same cheez alag format mein — standardize karna padta hai.',
      'Noise: galat ya impossible values, usually entry/measurement ki galti.',
      'Outliers: bahut alag values — zaroori nahi ki galat hon.',
      'Data clean kiye bina model train karna = garbage in, garbage out.',
    ],
  },
  {
    id: 's3-quiz-episode-3',
    type: 'quiz',
    order: 25,
    title: 'Chai Break Quiz ☕',
    questions: [
      {
        id: 'e3q1',
        questionType: 'short-answer',
        prompt: 'Ek temperature sensor ki readings: 31, 30.5, 31.2, 999, 30.8. "999" kya hai?',
        acceptableAnswers: ['noise', 'sensor error', 'faulty reading'],
        explanation:
          'Zyada chance hai ye noise hai — sensor ka error code ya faulty reading, kyunki normal room temperature 999°C nahi hota.',
      },
      {
        id: 'e3q2',
        questionType: 'true-false',
        prompt: 'Ek bank mein ek customer ka transaction ₹50 lakh ka hai, jabki average ₹5,000 hai. Kya ise delete kar dena chahiye?',
        correctAnswer: false,
        explanation:
          'Nahi. Ye outlier hai, galat ho ye zaroori nahi. Ye genuine bada transaction ya fraud bhi ho sakta hai — verify karna chahiye, delete nahi.',
      },
      {
        id: 'e3q3',
        questionType: 'multiple-choice',
        prompt: '"Male", "M", "male", "MALE" — ek column mein ye values hain. Ye kaunsa issue hai?',
        options: [
          { id: 'a', text: 'Missing values' },
          { id: 'b', text: 'Duplicate data' },
          { id: 'c', text: 'Inconsistent data' },
          { id: 'd', text: 'Outlier' },
        ],
        correctOptionId: 'c',
        explanation: 'Inconsistent data — same cheez (male), alag spelling aur case mein likhi gayi hai.',
      },
    ],
  },
  {
    id: 's3-homework-episode-3',
    type: 'homework',
    order: 26,
    dueLabel: 'Comments mein batao',
    difficulty: 'easy',
    tasks: [
      'Apne phone ki contact list kholo aur dhoondo: ek duplicate contact.',
      'Ek inconsistent naam dhoondo (jaise "Mummy", "Mom", "Maa").',
      'Ek missing value dhoondo (number hai, naam nahi).',
    ],
  },
  {
    id: 's3-dialogue-teaser-banter',
    type: 'dialogue',
    order: 27,
    lines: [
      {
        id: 'e3d52',
        speaker: 'salim',
        text: 'Agli baar meri class. Aur main batāunga ki is kachre ko saaf kaise karte hain.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e3d53', speaker: 'shyam', text: 'Matlab?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e3d54',
        speaker: 'salim',
        text: 'Missing values ko kaise bhara jaata hai, aur outlier kaise pakda jaata hai, IQR aur 3-sigma rule se.',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e3d55', speaker: 'shyam', text: 'Aur Raju ke 147 runs?', emphasis: 'none', displayOrder: 3 },
      { id: 'e3d56', speaker: 'salim', text: 'Unka bhi postmortem hoga. Maths se.', emphasis: 'none', displayOrder: 4 },
    ],
  },
  {
    id: 's3-teaser-next-episode',
    type: 'teaser',
    order: 28,
    nextEpisodeTitle: 'Kachra Saaf Karo: Missing Values Aur Outliers Ka Ilaaj',
    teaserText:
      'Agle Sunday: Salim sikhayega ki missing values kaise bhare jaate hain, aur outliers IQR aur 3-sigma rule se kaise pakde jaate hain.',
  },
];

/**
 * Episode 4 — "Kachra Saaf Karo: Missing Values Aur Outliers Ka Ilaaj". Salim
 * teaches at the boundary wall of the mohalla cricket ground: missing-value
 * imputation, duplicates / inconsistent data, and outlier detection (IQR,
 * 3-sigma with the "masking" gotcha, LOF, Isolation Forest). All numbers
 * (Raju's mean 26.6, sigma ~40.3, upper limit ~147.6; the 12-value IQR
 * exam example Q1 = 11, Q3 = 14.5) were verified by computation.
 */
const episode4ContentBlocks: ContentBlock[] = [
  {
    id: 's4-scene-cricket-ground',
    type: 'scene',
    order: 0,
    sceneTitle: 'Mohalle Ka Cricket Ground',
    location: 'Mohalle ka cricket ground, boundary ki tooti hui deewar',
    time: 'Sunday, 9:30 AM',
    sessionLabel: 'Module 2 · Episode 4',
    backgroundTheme: 'neutral',
    ambientDescription:
      'Ground pe bachche match khel rahe hain. Dono deewar pe baithe hain, haath mein Chhotu ki tapri ki cutting chai. Wahi ground, wahi naali, jahan se Salim kabhi gend nikalta tha. Aaj class Salim ki hai, aur wo ise bhoolne nahi dega.',
    transitionStyle: 'fade',
  },
  {
    id: 's4-dialogue-opening',
    type: 'dialogue',
    order: 1,
    lines: [
      {
        id: 'e4d1',
        speaker: 'salim',
        text: 'To beta Shyam, aaj class kiski hai?',
        stageDirection: 'marker ghumate hue',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e4d2', speaker: 'shyam', text: 'Teri.', emphasis: 'none', displayOrder: 1 },
      { id: 'e4d3', speaker: 'salim', text: 'Zor se bol.', emphasis: 'none', displayOrder: 2 },
      { id: 'e4d4', speaker: 'shyam', text: 'Teri, Salim Sir.', emphasis: 'none', displayOrder: 3 },
      { id: 'e4d5', speaker: 'salim', text: 'Haan. Ab maza aaya.', emphasis: 'bold', displayOrder: 4 },
      {
        id: 'e4d6',
        speaker: 'shyam',
        text: 'Pichhle hafte maine teri diary padh li thi, uska badla le raha hai na?',
        emphasis: 'none',
        displayOrder: 5,
      },
      { id: 'e4d7', speaker: 'salim', text: 'Badla nahi. Education.', emphasis: 'none', displayOrder: 6 },
    ],
  },
  {
    id: 's4-dialogue-recap-500',
    type: 'dialogue',
    order: 2,
    lines: [
      {
        id: 'e4d8',
        speaker: 'salim',
        text: 'Pichhle Sunday tune kachra dikhaya tha: missing values, duplicates, inconsistent data, noise, outliers. Aaj main batata hoon ki is kachre ko saaf kaise karte hain.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e4d9', speaker: 'shyam', text: 'Aur mere ₹500?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e4d10',
        speaker: 'salim',
        text: 'Wahin se shuru karte hain. Tere ₹500 ek missing value hain.',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e4d11', speaker: 'shyam', text: 'To bhar.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e4d12',
        speaker: 'salim',
        text: 'Pehla tareeka hai drop kar do. Row hi delete.',
        emphasis: 'none',
        displayOrder: 4,
      },
      { id: 'e4d13', speaker: 'shyam', text: 'Abe ye handling hai ya chori?', emphasis: 'none', displayOrder: 5 },
      {
        id: 'e4d14',
        speaker: 'salim',
        text: 'Dono. Multitasking. Teri hi line hai, yaad hai?',
        emphasis: 'none',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's4-divider-missing',
    type: 'divider',
    order: 3,
    style: 'scene-break',
    label: '1️⃣ Missing Values Ka Ilaaj',
  },
  {
    id: 's4-table-missing-methods',
    type: 'table',
    order: 4,
    caption: 'Missing values handle karne ke tareeke',
    columns: ['Tareeka', 'Kab use karein', 'Dhyan kahan dena hai'],
    rows: [
      ['Drop rows', 'Bahut kam rows mein value missing ho', 'Zyada rows gayi to data hi khatam'],
      ['Drop column', 'Column ka bada hissa khaali ho (jaise 70–80% blank)', 'Important feature ho to soch ke drop karo'],
      ['Mean se bharo', 'Numerical data, bina outliers ke', 'Outliers mean ko kheench lete hain'],
      ['Median se bharo', 'Numerical data, jab outliers hon', 'Usually safer default'],
      ['Mode se bharo', 'Categorical data (blood group, city)', 'Sabse common value bhar do'],
      ['"Unknown" flag', 'Koi bharosemand andaaza na ho', 'Galat value bharne se ye behtar hai'],
      ['Synthetic data', 'Baaki columns se model andaaza lagaye', 'Jaise KNN-based imputation'],
    ],
  },
  {
    id: 's4-flashback-chanda',
    type: 'flashback',
    order: 5,
    title: 'Mohalla Tournament Ka Chanda',
    dateBadge: '2013',
    bodyMarkdown:
      'Tournament ke liye chanda jama hua tha. Bachchon ne ₹100, ₹150, ₹200 diye the. Phir Sharma Uncle aaye, ₹5,000 diye, aur poore mohalle ko announce bhi kiya.',
    lines: [
      {
        id: 'e4f1',
        speaker: 'shyam',
        text: 'Aur ek bande ke aage likha hi nahi tha ki usne kitna diya.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e4f2', speaker: 'salim', text: 'Wahi aaj ka example hai.', emphasis: 'none', displayOrder: 1 },
    ],
    entryAnimation: 'page-turn',
  },
  {
    id: 's4-formula-mean-vs-median',
    type: 'formula',
    order: 6,
    title: 'Salim\'s Blackboard: Mean vs Median',
    formula: 'Mean = (sum of values) / n ;  Median = beech ki value (ya beech ki do values ka average)',
    variables: [{ symbol: 'n', meaning: 'Known values ki ginti (missing ko chhodkar)' }],
    stepByStepExplanation: [
      'Chanda ki list (ek value missing): ₹100, ₹100, ₹150, ₹200, ₹100, ₹5000, ?',
      'Mean = (100 + 100 + 150 + 200 + 100 + 5000) / 6 = 5650 / 6 ≈ ₹942',
      'Values ko line mein lagao: 100, 100, 100, 150, 200, 5000. Beech ki do values hain 100 aur 150.',
      'Median = (100 + 150) / 2 = ₹125',
    ],
    numericalExample: 'Mean ≈ ₹942 (Sharma Uncle ke ₹5,000 ne kheench liya), Median = ₹125 (bachchon ka asli chanda).',
    allowCopy: true,
  },
  {
    id: 's4-dialogue-mean-median',
    type: 'dialogue',
    order: 7,
    lines: [
      {
        id: 'e4d15',
        speaker: 'shyam',
        text: 'Ek bachche ne ₹942 diye? Uski pocket money to ₹50 thi!',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e4d16',
        speaker: 'salim',
        text: 'Bas. Sharma Uncle ke ₹5,000 ne average ko apni taraf kheench liya. Median sirf beech wala number dekhta hai, isliye ek bada number use bigaad nahi paata.',
        emphasis: 'bold',
        displayOrder: 1,
      },
      { id: 'e4d17', speaker: 'shyam', text: 'Matlab outliers hon to median.', emphasis: 'none', displayOrder: 2 },
      {
        id: 'e4d18',
        speaker: 'salim',
        text: 'Aur blood group jaise category ke liye na mean chalega na median. Wahan mode, yaani jo sabse zyada baar aaya.',
        emphasis: 'none',
        displayOrder: 3,
      },
      { id: 'e4d19', speaker: 'shyam', text: 'Aur agar koi andaaza hi na ho?', emphasis: 'none', displayOrder: 4 },
      {
        id: 'e4d20',
        speaker: 'salim',
        text: 'To seedha "Unknown" likh do. Jhooth bharne se imaandaar "Unknown" behtar hai.',
        emphasis: 'none',
        displayOrder: 5,
      },
    ],
  },
  {
    id: 's4-divider-duplicates',
    type: 'divider',
    order: 8,
    style: 'scene-break',
    label: '2️⃣ Duplicates Aur Inconsistent Data',
  },
  {
    id: 's4-dialogue-duplicates',
    type: 'dialogue',
    order: 9,
    lines: [
      { id: 'e4d21', speaker: 'shyam', text: 'Aur tere teen Salim?', emphasis: 'none', displayOrder: 0 },
      {
        id: 'e4d22',
        speaker: 'salim',
        text: 'Haan haan. Email ya phone jaisi unique cheez se pehchano ki ek hi banda hai, aur ek hi record rakho.',
        stageDirection: 'chidhkar',
        emphasis: 'none',
        displayOrder: 1,
      },
      { id: 'e4d23', speaker: 'shyam', text: 'Aur y, Yes, YES, yes?', emphasis: 'none', displayOrder: 2 },
      {
        id: 'e4d24',
        speaker: 'salim',
        text: 'Sabko ek format mein badal do, jaise "Yes". Dates ko ek format mein (YYYY-MM-DD), units ko ek mein (sab kg). Aur "AI" aur "Artificial Intelligence" ko ek naam do.',
        emphasis: 'bold',
        displayOrder: 3,
      },
    ],
  },
  {
    id: 's4-divider-outliers',
    type: 'divider',
    order: 10,
    style: 'scene-break',
    label: '3️⃣ Outlier Detection: Raju Ka Postmortem',
  },
  {
    id: 's4-dialogue-raju-postmortem',
    type: 'dialogue',
    order: 11,
    lines: [
      { id: 'e4d25', speaker: 'salim', text: 'Ab asli kaam. Raju ka postmortem.', emphasis: 'none', displayOrder: 0 },
      {
        id: 'e4d26',
        speaker: 'shyam',
        text: 'Bechara Raju. Usne bas 147 maare the.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e4d27',
        speaker: 'salim',
        text: 'Aur aaj maths batayega ki wo kitna "alag" tha.',
        emphasis: 'none',
        displayOrder: 2,
      },
    ],
  },
  {
    id: 's4-formula-iqr',
    type: 'formula',
    order: 12,
    title: 'Salim\'s Blackboard: IQR Method',
    formula: 'IQR = Q_3 - Q_1 ;  Lower = Q_1 - 1.5 * IQR ;  Upper = Q_3 + 1.5 * IQR',
    variables: [
      { symbol: 'Q_1', meaning: '25% data isse neeche hai' },
      { symbol: 'Q_3', meaning: '75% data isse neeche hai' },
      { symbol: 'IQR', meaning: 'Beech ke 50% data ka spread' },
    ],
    stepByStepExplanation: [
      '2012 ke match ke 10 scores, sort karke: 8, 9, 10, 11, 12, 14, 15, 18, 22, 147',
      'Step 1: Data ko do halves mein todo. Neeche ka half: 8, 9, 10, 11, 12 → Q1 = 10. Upar ka half: 14, 15, 18, 22, 147 → Q3 = 18.',
      'Step 2: IQR = Q3 − Q1 = 18 − 10 = 8',
      'Step 3: Lower bound = 10 − 1.5 × 8 = −2. Upper bound = 18 + 1.5 × 8 = 30.',
      'Step 4: Jo value range ke bahar hai, wo outlier. 147 > 30 → Raju officially outlier hai. ✅',
    ],
    numericalExample: 'Range −2 se 30. Raju ke 147 runs 30 se bahut upar hain, isliye outlier.',
    allowCopy: true,
  },
  {
    id: 's4-banter-postmortem',
    type: 'banter',
    order: 13,
    speaker: 'salim',
    text: 'Postmortem complete. Raju officially outlier hai. (Shyam: Raju ko pata chala to tujhe naali mein phenk dega. Salim: Main wahan pehle bhi reh chuka hoon. Comfortable hoon.)',
    reactionEmoji: '😂',
  },
  {
    id: 's4-table-three-sigma',
    type: 'table',
    order: 14,
    caption: 'Salim\'s Blackboard: 3-Sigma Rule (normal distribution / bell curve)',
    columns: ['Range', 'Kitna data aata hai'],
    rows: [
      ['μ ± 1σ', '~68%'],
      ['μ ± 2σ', '~95%'],
      ['μ ± 3σ', '~99.7%'],
    ],
    note: 'Rule: jo value μ − 3σ se neeche ya μ + 3σ se upar hai, use outlier maano.',
  },
  {
    id: 's4-example-chhotu-tapri',
    type: 'example',
    order: 15,
    title: 'Chhotu Ki Tapri: 3-Sigma in Action',
    scenario: 'Chhotu ki tapri pe roz average 200 chai bikti hai (μ = 200), σ = 20.',
    walkthroughMarkdown:
      'Normal range = 200 ± 3(20) = **140 se 260**. India–Pakistan match wale din 320 cup bike. 320 > 260, isliye wo din outlier hai.',
    outcome: 'Outlier hai, galat nahi: match ka din real tha.',
  },
  {
    id: 's4-dialogue-masking',
    type: 'dialogue',
    order: 16,
    lines: [
      {
        id: 'e4d28',
        speaker: 'shyam',
        text: 'To Raju ko bhi 3-sigma se pakad lete hain.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e4d29', speaker: 'salim', text: 'Koshish kar.', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e4d30',
        speaker: 'shyam',
        text: 'Mean = 26.6, σ ≈ 40.3. Upper limit = 26.6 + 3 × 40.3 ≈ 147.6...',
        stageDirection: 'calculator dabate hue',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e4d31',
        speaker: 'shyam',
        text: 'Abe! 147 to andar aa gaya!',
        reaction: 'shock',
        emphasis: 'bold',
        displayOrder: 3,
      },
      {
        id: 'e4d32',
        speaker: 'salim',
        text: 'Raju 3-sigma se bach nikla. 😄',
        emphasis: 'highlight',
        conceptRef: 'masking',
        displayOrder: 4,
      },
    ],
  },
  {
    id: 's4-concept-masking',
    type: 'concept',
    order: 17,
    conceptName: 'Masking',
    anchorId: 'masking',
    simpleDefinition: 'Outlier itna bada hota hai ki wo khud mean aur σ ko bada kar deta hai, aur apne aap ko chhupa leta hai.',
    technicalDefinition:
      'A failure mode of mean/standard-deviation based detectors (like the 3-sigma rule): an extreme value inflates both the mean and σ, widening the acceptance range enough that the outlier itself falls inside it. Robust statistics (median, quartiles, as in IQR) are not distorted this way.',
    realWorldExample:
      'Raju ke 147 ne mean ko 26.6 aur σ ko ≈ 40.3 kar diya, to upper limit ≈ 147.6 ho gayi aur 147 "normal" nikla. IQR (upper bound 30) ne use aaram se pakad liya.',
    relatedTerms: ['3-sigma rule', 'IQR', 'robust statistics'],
    bookmarkable: true,
  },
  {
    id: 's4-confusion-iqr-vs-sigma',
    type: 'confusion',
    order: 18,
    misconception: '3-sigma rule aur IQR dono hamesha same outliers pakadte hain, bas formula alag hai.',
    clarification:
      'IQR median aur quartiles pe chalta hai, isliye ek bada number use bewakoof nahi bana pata. 3-sigma mean aur standard deviation pe chalta hai, jo khud outliers se bigad jaate hain (masking). 3-sigma tab achha kaam karta hai jab data bada ho aur lagbhag bell curve jaisa ho.',
    relatedConceptRef: 'masking',
  },
  {
    id: 's4-divider-lof-iforest',
    type: 'divider',
    order: 19,
    style: 'scene-break',
    label: '4️⃣ LOF Aur Isolation Forest',
  },
  {
    id: 's4-dialogue-lof-iforest',
    type: 'dialogue',
    order: 20,
    lines: [
      { id: 'e4d33', speaker: 'shyam', text: 'Aur ye LOF aur Isolation Forest kya hain?', emphasis: 'none', displayOrder: 0 },
      {
        id: 'e4d34',
        speaker: 'salim',
        text: 'LOF, yaani Local Outlier Factor. Soch, mohalle mein saare ghar paas-paas hain, aur ek ghar khet ke beech akela khada hai.',
        emphasis: 'none',
        displayOrder: 1,
      },
      { id: 'e4d35', speaker: 'shyam', text: 'Verma ji ka ghar.', emphasis: 'none', displayOrder: 2 },
      {
        id: 'e4d36',
        speaker: 'salim',
        text: 'Bilkul. LOF dekhta hai ki kisi point ke aas-paas kitni bheed hai, uske padosiyon ke mukable. Agar uske aas-paas bheed bahut kam hai, to wo outlier.',
        conceptRef: 'lof',
        emphasis: 'bold',
        displayOrder: 3,
      },
      { id: 'e4d37', speaker: 'shyam', text: 'Aur Isolation Forest?', emphasis: 'none', displayOrder: 4 },
      {
        id: 'e4d38',
        speaker: 'salim',
        text: '20 sawaal wala game yaad hai? Mohalle ke kisi aam ladke ko pehchanne mein bahut sawaal lagte hain.',
        emphasis: 'none',
        displayOrder: 5,
      },
      { id: 'e4d39', speaker: 'shyam', text: 'Aur Raju ko?', emphasis: 'none', displayOrder: 6 },
      {
        id: 'e4d40',
        speaker: 'salim',
        text: 'Ek hi sawaal. "Jisne 147 maare?" Raju!',
        emphasis: 'highlight',
        displayOrder: 7,
      },
    ],
  },
  {
    id: 's4-table-outlier-methods',
    type: 'table',
    order: 21,
    caption: 'Outlier detection methods ek nazar mein',
    columns: ['Method', 'Idea', 'Kab use karein'],
    rows: [
      ['IQR', 'Q1 aur Q3 se range, uske bahar outlier', 'Chhota data, skewed data, robust default'],
      ['3-sigma', 'Mean se 3σ se door, outlier', 'Bada, lagbhag normal data'],
      ['LOF', 'Neighbourhood ki density compare karo', 'Clusters wala data, local outliers'],
      ['Isolation Forest', 'Random splits se jo jaldi alag ho jaye, wo outlier', 'Bada, high-dimensional data'],
    ],
  },
  {
    id: 's4-examtip-verify-before-delete',
    type: 'examTip',
    order: 22,
    tip: 'Outlier pakadna aur delete karna alag cheezein hain. Pehle check karo ki wo galti hai ya asli. Raju asli tha.',
    importance: 'high',
  },
  {
    id: 's4-example-iqr-exam',
    type: 'example',
    order: 23,
    title: 'Exam-style question: IQR method se outliers dhoondo',
    scenario: 'Data: 10, 2, 11, 15, 11, 14, 13, 17, 12, 22, 14, 11. IQR method se outliers dhoondo.',
    walkthroughMarkdown:
      'Sorted (n = 12): 2, 10, 11, 11, 11, 12, 13, 14, 14, 15, 17, 22. Lower half: 2, 10, 11, 11, 11, 12 → Q1 = (11 + 11)/2 = **11**. Median = (12 + 13)/2 = 12.5. Upper half: 13, 14, 14, 15, 17, 22 → Q3 = (14 + 15)/2 = **14.5**. IQR = 14.5 − 11 = **3.5**. Lower bound = 11 − 1.5(3.5) = **5.75**. Upper bound = 14.5 + 1.5(3.5) = **19.75**.',
    outcome:
      'Outliers: 2 aur 22. Note: quartile nikalne ke alag-alag methods hain, aur kuch thode alag Q1/Q3 dete hain. Jaise (n + 1) wala method Q3 = 14.75 deta hai. Is example mein dono methods se outliers same aate hain. Exam mein jo method use karo, likh do.',
  },
  {
    id: 's4-summary-recap',
    type: 'summary',
    order: 24,
    title: 'Aaj Salim Ne Shyam Ko Kya Sikhaya?',
    points: [
      'Missing values: thodi hon to drop, warna bharo. Numbers mein outliers hon to median, warna mean. Categories mein mode. Andaaza na ho to "Unknown".',
      'Duplicates: unique key se pehchano, ek record rakho.',
      'Inconsistent data: categories, dates aur units ko ek standard format mein lao.',
      'IQR: Q1 − 1.5×IQR se Q3 + 1.5×IQR ke bahar ki values outlier hain.',
      '3-sigma: normal data mein μ ± 3σ ke bahar outlier. Bade outliers mean aur σ ko bigaad ke khud chhup sakte hain (masking).',
      'LOF aur Isolation Forest: bade aur complex data ke liye. LOF density dekhta hai, Isolation Forest dekhta hai ki point kitni jaldi alag ho jaata hai.',
      'Outlier mile to pehle verify karo, phir decide karo.',
    ],
  },
  {
    id: 's4-quiz-episode-4',
    type: 'quiz',
    order: 25,
    title: 'Chai Break Quiz ☕',
    questions: [
      {
        id: 'e4q1',
        questionType: 'multiple-choice',
        prompt:
          'Ek company ke salary column mein kuch values missing hain, aur CEO ki salary baaki sab se bahut zyada hai. Mean se bharoge ya median se?',
        options: [
          { id: 'a', text: 'Mean se' },
          { id: 'b', text: 'Median se' },
        ],
        correctOptionId: 'b',
        explanation: 'Median. CEO ki salary mean ko upar kheench legi, median pe uska asar nahi padta.',
      },
      {
        id: 'e4q2',
        questionType: 'true-false',
        prompt: 'Q1 = 20, Q3 = 40. Kya 75 outlier hai?',
        correctAnswer: true,
        explanation: 'Haan. IQR = 20, upper bound = 40 + 1.5 × 20 = 70. 75 > 70.',
      },
      {
        id: 'e4q3',
        questionType: 'true-false',
        prompt: 'μ = 50, σ = 5, data normal hai. Kya 68 outlier hai?',
        correctAnswer: true,
        explanation: 'Haan. 3-sigma range 35 se 65 hai, aur 68 usse bahar hai.',
      },
      {
        id: 'e4q4',
        questionType: 'short-answer',
        prompt: '"Favourite colour" column mein missing values hain. Kaise bharoge?',
        acceptableAnswers: ['mode', 'unknown', 'most common', 'most frequent'],
        explanation:
          'Mode se, yaani sabse common colour se. Ya agar andaaza na ho to "Unknown" likho. Mean ya median categorical data pe meaningful nahi hain.',
      },
    ],
  },
  {
    id: 's4-homework-episode-4',
    type: 'homework',
    order: 26,
    dueLabel: 'Comments mein batao',
    difficulty: 'medium',
    tasks: [
      'Pichhle 10 din ka apna screen time (ghanton mein) likho.',
      'IQR method se check karo ki koi din outlier hai ya nahi.',
      'Comments mein batao: kaunsa din outlier nikla, aur us din kya hua tha? 😄',
    ],
  },
  {
    id: 's4-dialogue-teaser-banter',
    type: 'dialogue',
    order: 27,
    lines: [
      { id: 'e4d41', speaker: 'shyam', text: 'Agli baar class meri.', emphasis: 'none', displayOrder: 0 },
      { id: 'e4d42', speaker: 'salim', text: 'Kya padhayega?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e4d43',
        speaker: 'shyam',
        text: 'Data saaf to ho gaya, lekin abhi bhi kachcha hai. Agle Sunday data ko pakayenge. Smoothing, aggregation, discretization, aur scaling.',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e4d44', speaker: 'salim', text: 'Data pakayenge?', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e4d45',
        speaker: 'shyam',
        text: 'Haan. Aur teri salary aur meri age ko ek hi taraazu pe taulenge.',
        emphasis: 'none',
        displayOrder: 4,
      },
      { id: 'e4d46', speaker: 'salim', text: 'Aur tere ₹500?', emphasis: 'none', displayOrder: 5 },
      {
        id: 'e4d47',
        speaker: 'shyam',
        text: 'Maine median se bhar diye. Ab tu mujhe ₹125 deta hai.',
        emphasis: 'bold',
        displayOrder: 6,
      },
      { id: 'e4d48', speaker: 'salim', text: 'Ye kaunsa maths hai!', emphasis: 'none', displayOrder: 7 },
    ],
  },
  {
    id: 's4-teaser-next-episode',
    type: 'teaser',
    order: 28,
    nextEpisodeTitle: 'Data Ki Rasoi: Smoothing, Aggregation Aur Scaling',
    nextEpisodeSlug: toSlug('Data Ki Rasoi Smoothing Aggregation Aur Scaling'),
    teaserText:
      'Agle Sunday: Shyam padhayega smoothing, aggregation, discretization, attribute construction aur scaling. Data ko pakane ka waqt aa gaya hai.',
  },
];

/**
 * Episode 5 — "Data Ki Rasoi: Smoothing, Aggregation Aur Scaling". Shyam
 * teaches in his kitchen while aunty makes rajma: data transformation
 * (smoothing via moving averages, aggregation into customer-level summaries,
 * discretization into bins, attribute construction like BMI, and feature
 * scaling comparing Min-Max, Standardization, and Robust Scaling against
 * Raju's 147-run outlier).
 */
const episode5ContentBlocks: ContentBlock[] = [
  {
    id: 's5-scene-kitchen',
    type: 'scene',
    order: 0,
    sceneTitle: 'Shyam Ke Ghar Ki Rasoi',
    location: 'Shyam ke ghar ki rasoi',
    time: 'Sunday, 1:30 PM',
    sessionLabel: 'Module 2 · Episode 5',
    backgroundTheme: 'neutral',
    ambientDescription:
      'Cooker ki seetiyan baj rahi hain. Aunty rajma bana rahi hain, aur dono dost slab ke paas khade hokar jo mile wo chakh rahe hain. Salim ke haath mein ek plate hai jo kisi ne use di nahi thi.',
    transitionStyle: 'fade',
  },
  {
    id: 's5-dialogue-opening',
    type: 'dialogue',
    order: 1,
    lines: [
      { id: 'e5d1', speaker: 'salim', text: 'Aunty, rajma ki khushboo poore mohalle tak ja rahi hai.', emphasis: 'none', displayOrder: 0 },
      { id: 'e5d2', speaker: 'shyam', text: 'Isiliye tu bina bulaye aa gaya.', emphasis: 'none', displayOrder: 1 },
      { id: 'e5d3', speaker: 'salim', text: 'Bulane ki zaroorat kise hai. Apna ghar hai.', emphasis: 'none', displayOrder: 2 },
      { id: 'e5d4', speaker: 'shyam', text: 'Theek hai. To aaj class bhi apne ghar mein. Aur teacher main.', emphasis: 'none', displayOrder: 3 },
      { id: 'e5d5', speaker: 'salim', text: 'Haan, pata hai.', stageDirection: 'aah bharte hue', emphasis: 'none', displayOrder: 4 },
    ],
  },
  {
    id: 's5-dialogue-data-transformation',
    type: 'dialogue',
    order: 2,
    lines: [
      { id: 'e5d6', speaker: 'shyam', text: 'Pichhle hafte tune kachra saaf karwaya. Data ab saaf hai. Lekin abhi bhi kachcha hai.', emphasis: 'none', displayOrder: 0 },
      { id: 'e5d7', speaker: 'salim', text: 'Kachcha matlab?', emphasis: 'none', displayOrder: 1 },
      { id: 'e5d8', speaker: 'shyam', text: 'Jaise ye rajma. Dhoya, saaf kiya. Seedha khayega?', emphasis: 'none', displayOrder: 2 },
      { id: 'e5d9', speaker: 'salim', text: 'Nahi. Pakana padega.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e5d10',
        speaker: 'shyam',
        text: 'Bas. Data ko bhi model ke liye pakana padta hai. Ise kehte hain data transformation: raw data ko aisi form mein badalna jo modelling aur analysis ke liye suitable ho.',
        emphasis: 'bold',
        displayOrder: 4,
      },
      { id: 'e5d11', speaker: 'salim', text: 'Aur is rasoi mein kitni dishes banengi?', emphasis: 'none', displayOrder: 5 },
      { id: 'e5d12', speaker: 'shyam', text: 'Paanch.', emphasis: 'none', displayOrder: 6 },
    ],
  },
  {
    id: 's5-concept-data-transformation',
    type: 'concept',
    order: 3,
    conceptName: 'Data Transformation',
    anchorId: 'data-transformation',
    simpleDefinition:
      'Raw aur saaf data ko aisi form mein badalna jo machine learning model aur analysis ke liye tayyar aur upyogi ho.',
    technicalDefinition:
      'The process of converting data from its raw, cleaned state into appropriate formats, distributions, or representations (via smoothing, aggregation, discretization, attribute construction, and scaling) suitable for statistical modeling and machine learning algorithms.',
    realWorldExample:
      'Jaise kachche rajma ko saaf karne ke baad seedha nahi khaya jaata balki pakana padta hai, waise hi data ko saaf karne ke baad model ke liye transform karna padta hai.',
    relatedTerms: ['feature-engineering', 'preprocessing', 'feature-scaling', 'aggregation'],
    bookmarkable: true,
  },
  {
    id: 's5-table-5-dishes',
    type: 'table',
    order: 4,
    caption: 'Data ki Rasoi: 5 dishes',
    columns: ['Dish', 'Kya karti hai', 'Rasoi wala example'],
    rows: [
      ['Smoothing', 'Noise aur chhote utaar-chadhaav hatati hai', 'Daal chhaan ke kankad nikalna'],
      ['Aggregation', 'Chhoti entries mila ke bada summary banati hai', 'Saare masale ek dabbe mein'],
      ['Discretization', 'Continuous values ko categories mein baant-ti hai', 'Gajar ke tukde karna'],
      ['Attribute construction', 'Purane features se naya feature', 'Laung-elaichi se garam masala'],
      ['Scaling', 'Sab features ko ek taraazu pe laati hai', 'Recipe mein sab kuch grams mein'],
    ],
  },
  {
    id: 's5-divider-smoothing',
    type: 'divider',
    order: 5,
    style: 'scene-break',
    label: '1️⃣ Smoothing: Graph Ka Mood Theek Karo',
  },
  {
    id: 's5-dialogue-smoothing',
    type: 'dialogue',
    order: 6,
    lines: [
      {
        id: 'e5d13',
        speaker: 'shyam',
        text: 'Chhotu ki tapri yaad hai? Roz ki chai ki bikri: ek din 180, agle din 220, phir 150, phir 260. Graph upar-neeche, bilkul tere mood jaisa.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e5d14', speaker: 'salim', text: 'Mera mood bilkul stable hai.', emphasis: 'none', displayOrder: 1 },
      { id: 'e5d15', speaker: 'shyam', text: 'Haan, jab tak koi teri diary na padhe.', emphasis: 'none', displayOrder: 2 },
    ],
  },
  {
    id: 's5-formula-moving-average',
    type: 'formula',
    order: 7,
    title: "Shyam's Blackboard: Moving Average",
    formula: 'SMA_k = (x_1 + x_2 + ... + x_k) / k',
    variables: [
      { symbol: 'k', meaning: 'Window size (kitne time-steps ka average lena hai, yahan k = 5)' },
      { symbol: 'SMA_k', meaning: 'k-day Simple Moving Average' },
    ],
    stepByStepExplanation: [
      'Chhotu ki 7 din ki chai bikri: Din 1: 180, Din 2: 220, Din 3: 150, Din 4: 260, Din 5: 190, Din 6: 210, Din 7: 170.',
      '5-day moving average: har window ke 5 din ka average lo, phir window ek din aage khisakao.',
      'Din 1–5: (180 + 220 + 150 + 260 + 190) / 5 = 1000 / 5 = 200',
      'Din 2–6: (220 + 150 + 260 + 190 + 210) / 5 = 1030 / 5 = 206',
      'Din 3–7: (150 + 260 + 190 + 210 + 170) / 5 = 980 / 5 = 196',
      'Kahan use hota hai: stock prices, sensor readings, website traffic — jahan bhi data bahut fluctuate kare aur trend dekhna ho.',
    ],
    numericalExample:
      'Raw data 150 se 260 tak uchhal raha tha. Smoothed data 196 se 206 ke beech hai, aur asli trend dikhta hai: roz lagbhag 200 chai.',
    allowCopy: true,
  },
  {
    id: 's5-divider-aggregation',
    type: 'divider',
    order: 8,
    style: 'scene-break',
    label: '2️⃣ Aggregation: Har Chai Ka Hisaab Nahi, Poora Pattern',
  },
  {
    id: 's5-dialogue-upi-aggregation',
    type: 'dialogue',
    order: 9,
    lines: [
      { id: 'e5d16', speaker: 'shyam', text: 'Apni UPI history khol.', emphasis: 'none', displayOrder: 0 },
      { id: 'e5d17', speaker: 'salim', text: 'Kyun?', stageDirection: 'ghabrakar', emphasis: 'none', displayOrder: 1 },
      { id: 'e5d18', speaker: 'shyam', text: 'Khol na.', emphasis: 'none', displayOrder: 2 },
      {
        id: 'e5d19',
        speaker: 'salim',
        text: '₹20, ₹20, ₹30, ₹20, ₹60... aur ek ₹12,000.',
        stageDirection: 'dheere se',
        emphasis: 'none',
        displayOrder: 3,
      },
      { id: 'e5d20', speaker: 'shyam', text: '₹12,000 kis baat ke?', emphasis: 'none', displayOrder: 4 },
      { id: 'e5d21', speaker: 'salim', text: 'Wo... naya headphone.', emphasis: 'none', displayOrder: 5 },
      { id: 'e5d22', speaker: 'shyam', text: 'Aur mere ₹500 ke liye paise nahi hain.', emphasis: 'none', displayOrder: 6 },
      {
        id: 'e5d23',
        speaker: 'salim',
        text: '₹125! Median se bhare the, bhool gaya?',
        emphasis: 'bold',
        displayOrder: 7,
      },
    ],
  },
  {
    id: 's5-concept-aggregation',
    type: 'concept',
    order: 10,
    conceptName: 'Aggregation',
    anchorId: 'aggregation',
    simpleDefinition:
      'Kai chhoti-chhoti entries ko group karke ek summary attribute banana, jaise SQL mein GROUP BY.',
    technicalDefinition:
      'A data transformation technique where multiple raw data records are combined into summary measures (mean, sum, frequency, standard deviation) over defined groups (e.g. per customer, per month) to expose high-level patterns and reduce dimensionality.',
    realWorldExample:
      'Model ko Salim ki har ₹20 wali chai ka alag record nahi chahiye; use Salim ka pattern chahiye — monthly total spend, average spend, aur high-value spend.',
    relatedTerms: ['group-by', 'summary-statistics', 'data-reduction'],
    bookmarkable: true,
  },
  {
    id: 's5-table-aggregation-features',
    type: 'table',
    order: 11,
    caption: 'Raw transactions se banaye gaye aggregated monthly features',
    columns: ['Naya feature', 'Matlab'],
    rows: [
      ['Total monthly spend', 'Mahine ka kul kharch'],
      ['Average transaction value', 'Ek payment ka average'],
      ['Transaction frequency', 'Mahine mein kitni baar payment'],
      ['SD of transaction values', 'Kharch kitna upar-neeche hota hai'],
      ['High-value transactions (> ₹10,000)', 'Bade kharch kitni baar'],
    ],
    note: 'Fayda: Data chhota hota hai, noise kam hota hai, aur pattern saaf dikhta hai. Aur bhi examples: Daily sales → weekly → monthly sales; Customer-wise average spending.',
  },
  {
    id: 's5-banter-bank-upi',
    type: 'banter',
    order: 12,
    speaker: 'shyam',
    text: 'Salim: "Aur bank mere baare mein kya sochega?" Shyam: "Yahi ki banda roz ₹20 ki chai peeta hai, aur saal mein ek baar emotional hokar headphone khareedta hai."',
    reactionEmoji: '🎧',
  },
  {
    id: 's5-divider-discretization',
    type: 'divider',
    order: 13,
    style: 'scene-break',
    label: '3️⃣ Discretization: Gajar Ke Tukde',
  },
  {
    id: 's5-dialogue-discretization',
    type: 'dialogue',
    order: 14,
    lines: [
      { id: 'e5d24', speaker: 'shyam', text: 'Aunty, zara gajar kaatne do.', emphasis: 'none', displayOrder: 0 },
      { id: 'e5d25', speaker: 'salim', text: 'Ab tu sabzi kaatega?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e5d26',
        speaker: 'shyam',
        text: 'Haan. Poori gajar ek lambi cheez hai. Kaati to tukde ban gaye. Discretization mein hum continuous value ko tukdon, yaani categories mein baant-te hain.',
        emphasis: 'bold',
        displayOrder: 2,
      },
    ],
  },
  {
    id: 's5-concept-discretization',
    type: 'concept',
    order: 15,
    conceptName: 'Discretization',
    anchorId: 'discretization',
    simpleDefinition:
      'Continuous numerical values ko tukdon yaani categorical bins mein badalna.',
    technicalDefinition:
      'The process of partitioning continuous attributes into a finite number of categorical intervals or bins (e.g. equal-width, equal-frequency, or tree-based splits) to reduce complexity for rule-based models.',
    realWorldExample:
      'Poori gajar ko kaat ke tukde banana — jaise exact age ke bajaye logon ko Young, Adult, aur Senior kehna.',
    relatedTerms: ['binning', 'continuous-to-categorical', 'equal-width-binning', 'equal-frequency-binning'],
    bookmarkable: true,
  },
  {
    id: 's5-table-discretization-examples',
    type: 'table',
    order: 16,
    caption: 'Continuous se Categorical bins ke examples',
    columns: ['Continuous', 'Discretized'],
    rows: [
      ['Age 18–35', 'Young'],
      ['Age 36–59', 'Adult'],
      ['Age 60+', 'Senior'],
      ['GPA 4–6', 'Low'],
      ['GPA 6–8', 'Medium'],
      ['GPA 8–10', 'High'],
    ],
    note: 'Kahan kaam aata hai: Decision Trees aur rule-based models mein. Trade-off: Detail chali jaati hai (36 aur 59 saal wale ek hi bin mein aa jaate hain).',
  },
  {
    id: 's5-flashback-uncle-ball',
    type: 'flashback',
    order: 17,
    title: 'Cricket Ground Pe "Uncle"',
    dateBadge: 'Pichhla Sunday',
    bodyMarkdown:
      'Pichhle Sunday mohalle ke cricket ground ki tooti deewar par class chal rahi thi, tabhi boundary ke paas ek kissa hua tha...',
    lines: [
      {
        id: 'e5f1',
        speaker: 'shyam',
        text: 'Pichhle hafte ground pe ek bachche ne bola tha, "Uncle, ball de do."',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e5f2', speaker: 'salim', text: 'Wo mujhe nahi bola tha!', emphasis: 'none', displayOrder: 1 },
      { id: 'e5f3', speaker: 'shyam', text: 'Tu hi naali ke paas khada tha. Hamesha ki tarah.', emphasis: 'none', displayOrder: 2 },
      {
        id: 'e5f4',
        speaker: 'salim',
        text: 'Ye data mein bias hai. Mere hisaab se main abhi bhi Young bin mein hoon.',
        stageDirection: 'karaahte hue',
        emphasis: 'none',
        displayOrder: 3,
      },
    ],
    entryAnimation: 'page-turn',
  },
  {
    id: 's5-divider-attribute-construction',
    type: 'divider',
    order: 18,
    style: 'scene-break',
    label: '4️⃣ Attribute Construction: Ghar Ka Garam Masala',
  },
  {
    id: 's5-dialogue-garam-masala',
    type: 'dialogue',
    order: 19,
    lines: [
      {
        id: 'e5d27',
        speaker: 'shyam',
        text: 'Aunty jo garam masala banati hain, wo kisi packet se nahi aata. Laung, elaichi, dalchini mila ke banta hai.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e5d28', speaker: 'salim', text: 'Matlab purane features mila ke naya feature?', emphasis: 'none', displayOrder: 1 },
      { id: 'e5d29', speaker: 'shyam', text: 'Bilkul.', emphasis: 'bold', displayOrder: 2 },
    ],
  },
  {
    id: 's5-concept-attribute-construction',
    type: 'concept',
    order: 20,
    conceptName: 'Attribute Construction',
    anchorId: 'attribute-construction',
    simpleDefinition:
      'Existing attributes se naye, zyada meaningful aur useful attributes banana.',
    technicalDefinition:
      'The creation of novel features from existing ones through domain-driven transformations, ratios, differences, interaction terms, or extractions (e.g., date components), improving the expressive power of machine learning models.',
    realWorldExample:
      'Laung, elaichi aur dalchini mila ke garam masala banana — jaise weight aur height mila ke BMI banana, kyunki akela weight misleading hota hai.',
    relatedTerms: ['feature-engineering', 'interaction-term', 'domain-knowledge', 'derived-features'],
    bookmarkable: true,
  },
  {
    id: 's5-table-attribute-construction',
    type: 'table',
    order: 21,
    caption: 'Existing features se naye attributes banane ke examples',
    columns: ['Naya feature', 'Kaise bana', 'Kyun useful'],
    rows: [
      ['BMI', 'weight / height^2', 'Akela weight misleading hai. 70 kg lamba banda fit ho sakta hai, chhota banda nahi'],
      ['Interaction term', 'age × income', 'Do features ka combined asar pakadta hai'],
      ['Day of week, month', 'date se', 'Weekly ya seasonal patterns samajhne ke liye'],
      ['Weekend / holiday flag', 'date se', 'Sunday ko Chhotu ki chai zyada bikti hai'],
    ],
  },
  {
    id: 's5-formula-bmi',
    type: 'formula',
    order: 22,
    title: 'Attribute Construction Formula: BMI',
    formula: 'BMI = weight / height^2',
    variables: [
      { symbol: 'weight', meaning: 'Wazan (kilograms mein)' },
      { symbol: 'height', meaning: 'Lambai (meters mein)' },
    ],
    stepByStepExplanation: [
      'Example: weight = 70 kg, height = 1.75 m',
      'Step 1: height ka square calculate karo: 1.75^2 = 3.0625 m²',
      'Step 2: weight ko divide karo: 70 / 3.0625 ≈ 22.857 kg/m²',
    ],
    numericalExample: 'BMI = 70 / (1.75)^2 = 70 / 3.0625 ≈ 22.9',
    allowCopy: true,
  },
  {
    id: 's5-banter-biryani-bmi',
    type: 'banter',
    order: 23,
    speaker: 'salim',
    text: 'Salim: "Tera BMI Ammi ki biryani ke baad kitna hai?" Shyam: "Wo personal data hai. Missing value samajh." Salim: ""Unknown" se bhar doon?"',
    reactionEmoji: '🍛',
  },
  {
    id: 's5-divider-feature-scaling',
    type: 'divider',
    order: 24,
    style: 'scene-break',
    label: '5️⃣ Feature Scaling: Sab Ek Taraazu Pe',
  },
  {
    id: 's5-dialogue-scaling-taraazu',
    type: 'dialogue',
    order: 25,
    lines: [
      { id: 'e5d30', speaker: 'shyam', text: 'Ab aakhri aur sabse zaroori dish.', emphasis: 'none', displayOrder: 0 },
      { id: 'e5d31', speaker: 'salim', text: 'Wahi taraazu wali baat? Meri salary aur teri age?', emphasis: 'none', displayOrder: 1 },
      { id: 'e5d32', speaker: 'shyam', text: 'Haan. Meri age 27, salary ₹12 lakh. Teri age 26, salary ₹10 lakh.', emphasis: 'none', displayOrder: 2 },
      { id: 'e5d33', speaker: 'salim', text: 'To?', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e5d34',
        speaker: 'shyam',
        text: 'KNN jaise models distance se tay karte hain ki kaun kiske jaisa hai. Age mein farak 1, salary mein farak 2,00,000.',
        emphasis: 'bold',
        displayOrder: 4,
      },
    ],
  },
  {
    id: 's5-formula-unscaled-distance',
    type: 'formula',
    order: 26,
    title: 'Distance Without Scaling (Euclidean Distance)',
    formula: 'Distance = sqrt((age_1 - age_2)^2 + (salary_1 - salary_2)^2)',
    variables: [
      { symbol: 'age', meaning: 'Chhoti value wala feature (range 20–30)' },
      { symbol: 'salary', meaning: 'Badi value wala feature (range ₹4,00,000–₹20,00,000)' },
    ],
    stepByStepExplanation: [
      'Shyam: Age = 27, Salary = ₹12,00,000 | Salim: Age = 26, Salary = ₹10,00,000',
      'Age farak: (27 - 26)² = 1² = 1',
      'Salary farak: (12,00,000 - 10,00,000)² = (2,00,000)² = 40,000,000,000',
      'Total distance: sqrt(1 + 40,000,000,000) ≈ 2,00,000',
    ],
    numericalExample:
      'Distance = sqrt((27-26)^2 + (12,00,000-10,00,000)^2) ≈ 2,00,000. Age ka 1 is calculation mein bilkul gayab ho gaya!',
    allowCopy: true,
  },
  {
    id: 's5-dialogue-distance-result',
    type: 'dialogue',
    order: 27,
    lines: [
      { id: 'e5d35', speaker: 'salim', text: 'To distance mein sirf salary dikhegi.', emphasis: 'none', displayOrder: 0 },
      {
        id: 'e5d36',
        speaker: 'shyam',
        text: 'Bilkul. Age ka koi matlab hi nahi reh jaata. Jaise recipe mein ek cheez grams mein likhi ho aur doosri kilo mein.',
        emphasis: 'bold',
        displayOrder: 1,
      },
    ],
  },
  {
    id: 's5-concept-feature-scaling',
    type: 'concept',
    order: 28,
    conceptName: 'Feature Scaling',
    anchorId: 'feature-scaling',
    simpleDefinition:
      'Sab features ko ek hi taraazu ya standard scale pe laana, taaki bade numbers wale features baaki features pe haavi na ho sakein.',
    technicalDefinition:
      'Rescaling input features so that they share a common numerical range or statistical properties. Essential for distance-based algorithms (KNN, SVM, K-Means) and optimization algorithms like Gradient Descent where varying magnitudes cause uneven parameter updates.',
    realWorldExample:
      'Recipe mein saare masale aur ingredients ko ek standard unit (grams) mein taulna — taaki namak ke 5 gram aur aate ke 2 kilo ka anupaat bigad na jaaye.',
    relatedTerms: ['min-max-scaling', 'standardization', 'z-score', 'robust-scaling', 'gradient-descent'],
    bookmarkable: true,
  },
  {
    id: 's5-formula-min-max',
    type: 'formula',
    order: 29,
    title: "Shyam's Blackboard: A. Min-Max Scaling",
    formula: "x' = (x - x_{min}) / (x_{max} - x_{min})",
    variables: [
      { symbol: 'x_{min}', meaning: 'Feature ki minimum value' },
      { symbol: 'x_{max}', meaning: 'Feature ki maximum value' },
      { symbol: "x'", meaning: 'Scaled value (default range [0, 1])' },
    ],
    stepByStepExplanation: [
      'Output range [0, 1] hoti hai (ya koi bhi custom range [a, b]).',
      'Age (Range 20–30, Shyam = 27): (27 − 20) / (30 − 20) = 7 / 10 = 0.7',
      'Salary (Range ₹4L–₹20L, Shyam = ₹12L): (12 − 4) / (20 − 4) = 8 / 16 = 0.5',
      'Ab dono features [0, 1] range mein barabar ladenge.',
    ],
    numericalExample: 'Age = 0.7, Salary = 0.5. Dono barabar scale pe aa gaye.',
    allowCopy: true,
  },
  {
    id: 's5-formula-standardization',
    type: 'formula',
    order: 30,
    title: "Shyam's Blackboard: B. Standardization (Z-score)",
    formula: 'z = (x - {mu}) / {sigma}',
    variables: [
      { symbol: '{mu}', meaning: 'Mean (average)' },
      { symbol: '{sigma}', meaning: 'Standard deviation' },
      { symbol: 'z', meaning: 'Z-score (mean 0 aur standard deviation 1 par centred)' },
    ],
    stepByStepExplanation: [
      'Result ka mean = 0 aur standard deviation = 1. Data 0 ke aas-paas centred ho jaata hai.',
      'Example: Mean income μ = ₹20,000, σ = ₹5,000',
      'Income ₹10,000: z = (10,000 − 20,000) / 5,000 = −2.0',
      'Income ₹20,000: z = (20,000 − 20,000) / 5,000 = 0.0',
      'Income ₹30,000: z = (30,000 − 20,000) / 5,000 = +2.0',
      'Kab use karein: Jab data lagbhag Gaussian (bell curve) ho. SVM aur Logistic Regression mein bahut common hai.',
    ],
    numericalExample: '₹10k → z = −2.0; ₹20k → z = 0.0; ₹30k → z = +2.0.',
    allowCopy: true,
  },
  {
    id: 's5-formula-robust-scaling',
    type: 'formula',
    order: 31,
    title: "Shyam's Blackboard: C. Robust Scaling",
    formula: "x' = (x - Median) / IQR",
    variables: [
      { symbol: 'Median', meaning: 'Beech ki value (Q2)' },
      { symbol: 'IQR', meaning: 'Interquartile Range (Q3 - Q1)' },
      { symbol: "x'", meaning: 'Robust scaled value' },
    ],
    stepByStepExplanation: [
      'Formula: x_scaled = (x - Median) / IQR',
      'Median aur IQR outliers se nahi bigadte, isliye extreme outliers wale data ke liye best hai.',
    ],
    numericalExample: "x' = (x - Median) / IQR — outliers se poori tarah surakshit.",
    allowCopy: true,
  },
  {
    id: 's5-confusion-scaling',
    type: 'confusion',
    order: 32,
    misconception:
      'Teeno scaling methods (Min-Max, Standardization, Robust) ka kaam same hai, to koi sa bhi use kar lo koi farak nahi padta.',
    clarification:
      'Min-Max outliers se darta hai — ek outlier (jaise Raju ke 147 runs) poori team ko 0 se 0.1 ke beech dabake kuchal deta hai. Robust Scaling median aur IQR use karta hai, isliye outliers ke bawajood baaki team ka distribution safe rehta hai.',
    relatedConceptRef: 'feature-scaling',
  },
  {
    id: 's5-table-raju-scaling',
    type: 'table',
    order: 33,
    caption: 'Raju ke match scores par Min-Max vs Robust Scaling (Median = 13, IQR = 8)',
    columns: ['Score', 'Min-Max', 'Robust (median 13, IQR 8)'],
    rows: [
      ['8', '0.000', '−0.62'],
      ['12', '0.029', '−0.12'],
      ['18', '0.072', '0.62'],
      ['22', '0.101', '1.12'],
      ['147', '1.000', '16.75'],
    ],
    note: 'Min-Max: Raju 1 pe pahunch gaya, aur baaki team 0 se 0.1 ke beech dab gayi. Robust: Baaki team −0.62 se 1.12 ke beech aaram se faili hui hai aur Raju 16.75 pe akela khada hai.',
  },
  {
    id: 's5-example-scaling-exam',
    type: 'example',
    order: 34,
    title: 'Exam-style question: Feature scaling ke common myths',
    scenario: 'Feature scaling ke baare mein ye statements sahi hain ya galat?',
    walkthroughMarkdown:
      '1. **"Scaling guarantee karta hai ki algorithm global minimum pe converge karega"** → **❌ Galat**. Scaling sirf raasta chhota aur seedha karta hai, global minimum par pahunchne ki guarantee nahi deta.\n\n2. **"Scaling normal equation mein XᵀX ko non-invertible hone se rokta hai"** → **❌ Galat**. Invertibility features ke beech linear dependence (multicollinearity) pe depend karti hai, unke scale pe nahi.\n\n3. **"Scaling gradient descent ko local optima mein phansne se rokta hai"** → **❌ Galat**. Linear regression ka cost function strictly convex hota hai jisme local optima hote hi nahi. Aur scaling convexity nahi badalta.\n\n4. **"Scaling gradient descent ko kam iterations mein achhe solution tak pahunchata hai"** → **✅ Sahi**. Cost function ke contours elongated ellipses se zyada gol (circular) ho jaate hain, isliye Gradient Descent zig-zag karne ke bajaye seedha neeche minimum ki taraf jaata hai.',
    outcome:
      'Sirf chautha statement sahi hai! Scaling se Gradient Descent fast aur direct converge karta hai.',
  },
  {
    id: 's5-summary-recap',
    type: 'summary',
    order: 35,
    title: 'Aaj Shyam Ne Salim Ko Kya Sikhaya?',
    points: [
      'Smoothing: Noise hata ke trend dikhao, jaise moving average.',
      'Aggregation: Kai records mila ke summary features banao (daily → monthly, total spend, average transaction value).',
      'Discretization: Continuous values ko bins mein baanto (age → Young/Adult/Senior). Decision trees aur rule-based models ke kaam aata hai, lekin detail jaati hai.',
      'Attribute construction: Purane features se naye banao (BMI, age × income, date → weekend flag).',
      'Min-Max: [0, 1] range, lekin outliers se bigadta hai.',
      'Standardization: mean 0, SD 1. Gaussian data ke liye.',
      'Robust Scaling: median aur IQR. Outliers wale data ke liye.',
      'Scaling KNN, SVM aur gradient descent ke liye zaroori hai. Decision trees ko usually nahi chahiye.',
    ],
  },
  {
    id: 's5-quiz-episode-5',
    type: 'quiz',
    order: 36,
    title: 'Chai Break Quiz ☕',
    questions: [
      {
        id: 'e5q1',
        questionType: 'multiple-choice',
        prompt:
          'Ek dataset mein house size 500–5,000 sq ft hai aur bedrooms 1–5. KNN lagane se pehle kya karoge?',
        options: [
          { id: 'a', text: 'Feature scaling karenge' },
          { id: 'b', text: 'Bedrooms feature ko drop kar denge' },
          { id: 'c', text: 'Kuch karne ki zaroorat nahi hai' },
        ],
        correctOptionId: 'a',
        explanation:
          'Feature scaling zaroori hai. Warna distance formula mein sirf house size dikhega aur bedrooms ka asar khatam ho jaayega.',
      },
      {
        id: 'e5q2',
        questionType: 'short-answer',
        prompt: 'Exam scores ka mean 60 hai aur σ = 10. 75 marks ka z-score kya hai?',
        acceptableAnswers: ['1.5', '+1.5', '1.50'],
        explanation: 'z = (75 − 60) / 10 = 15 / 10 = 1.5.',
      },
      {
        id: 'e5q3',
        questionType: 'short-answer',
        prompt: 'Ages 20 se 60 ke beech hain. Age 50 ka Min-Max scaled value kya hai?',
        acceptableAnswers: ['0.75', '.75', '3/4'],
        explanation: '(50 − 20) / (60 − 20) = 30 / 40 = 0.75.',
      },
      {
        id: 'e5q4',
        questionType: 'multiple-choice',
        prompt: 'Data mein bahut bade extreme outliers hain. Kaunsa scaling method chunoge?',
        options: [
          { id: 'a', text: 'Min-Max Scaling' },
          { id: 'b', text: 'Standardization (Z-score)' },
          { id: 'c', text: 'Robust Scaling' },
        ],
        correctOptionId: 'c',
        explanation: 'Robust Scaling, kyunki median aur IQR outliers se prabhavit nahi hote.',
      },
    ],
  },
  {
    id: 's5-homework-episode-5',
    type: 'homework',
    order: 37,
    dueLabel: 'Comments mein batao',
    difficulty: 'easy',
    tasks: [
      'Apne UPI app ki pichhle mahine ki history dekho aur ye 3 aggregated features nikaalo:',
      '1. Total monthly spend, 2. Average transaction value, 3. ₹1,000 se upar wali transactions ki ginti.',
      'Comments mein sirf ye batao: tumhara sabse funny "outlier" kharcha kya tha? 😄',
    ],
  },
  {
    id: 's5-dialogue-teaser-banter',
    type: 'dialogue',
    order: 38,
    lines: [
      {
        id: 'e5d37',
        speaker: 'salim',
        text: 'Agli baar meri class. Aur Module 2 khatam. Ab asli model banayenge.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e5d38', speaker: 'shyam', text: 'Kaunsa?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e5d39',
        speaker: 'salim',
        text: 'Linear Regression. Ek seedhi line, jo batayegi ki ghar ki keemat kitni hogi.',
        emphasis: 'bold',
        displayOrder: 2,
      },
      {
        id: 'e5d40',
        speaker: 'shyam',
        text: 'Aur mere ₹500 kab milenge, wo bhi batayegi?',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e5d41',
        speaker: 'salim',
        text: 'Uske liye line nahi, chamatkaar chahiye.',
        emphasis: 'highlight',
        displayOrder: 4,
      },
    ],
  },
  {
    id: 's5-teaser-next-episode',
    type: 'teaser',
    order: 39,
    nextEpisodeTitle: 'Ek Seedhi Line Ki Kahani: Linear Regression',
    teaserText:
      'Agle Sunday: Salim sikhayega Linear Regression — ek seedhi line jo ghar ki keemat predict karegi. Aur Module 2 ka grand finale!',
  },
];

/**
 * Episode 3's full multi-voice audio-drama script. Rewritten in a more
 * natural, contraction-heavy register for two Indian men in their
 * mid-twenties — quick back-and-forth, trailing sentences, laughter
 * breaking mid-line — rather than the more formal cadence of the text
 * version above. `url` is intentionally left unset: recording or
 * generating the actual audio (e.g. with a TTS tool or voice actors) is a
 * production step outside this app. Paste the resulting file's URL into
 * the admin "Audio file URL" field once it exists.
 */
const episode3Audio = {
  durationLabel: '7 min listen',
  voiceCast: [
    {
      character: 'shyam' as const,
      voiceDirection:
        'Male, 25-27, Indian. Confident, dry, a half-second delay before the punchline lands. Talks like he already knows he\'s right. Natural Hindi-English code-switching, not textbook-correct — drops word endings the way people actually do ("kahan se mila", not over-enunciated).',
    },
    {
      character: 'salim' as const,
      voiceDirection:
        'Male, 24-26, Indian. Quicker, more reactive, voice jumps up when caught off guard or defensive. Laughs easily and often mid-sentence. Slightly higher energy than Shyam — the one who gets flustered first.',
    },
    {
      character: 'narrator' as const,
      voiceDirection:
        'Warm, unhurried, almost like a friend setting the scene over chai — not a formal announcer voice. Used only for scene-setting; can be dropped entirely if sound effects carry the scene.',
    },
  ],
  script: `[SFX: Halki baarish. Chai ke cups ki khanak.]
NARRATOR: Sunday shaam, saade paanch baje. Salim ka drawing room. Baahar baarish, andar chai aur samose. Aur Shyam ke haath mein ek purana register.
SALIM: (suspicious) Ye register kahan se mila tujhe?
SHYAM: (casual) Teri almari mein. Teri purani diary ke neeche.
SALIM: (shocked) Tune meri diary padhi?!
SHYAM: Nahi yaar. Bas pehla page dekha. (pause, reading slowly) "Meri zindagi ka maqsad: Sachin banna."
SALIM: (embarrassed) Wo Class 6 mein likha tha!
SHYAM: Aur ye register bata raha hai tu Class 6 mein bhi Sachin nahi tha. (page flip SFX) Chal, aaj ka data yahi hai.
[Beat]
SHYAM: Dekh, pichhle hafte tune mujhe attribute types padhaye. Aaj main ek sawaal poochta hoon. Data hai, type bhi pata hai. Phir bhi model galat seekh sakta hai?
SALIM: Haan... agar data hi kharab ho.
SHYAM: Bas. Aaj usi kachre ki baat karenge. Data mein paanch tarah ka kachra hota hai. Missing values, duplicates, inconsistent data, noise, aur outliers.
[SFX: Page flip]
SHYAM: 2011 ka final match. Teri batting ke aage kya likha hai?
SALIM: (leaning in, pause) ...Kuch nahi. Khaali hai.
SHYAM: Kyun?
SALIM: Shayad scorer bhool gaya.
SHYAM: (deadpan) Ya shayad tu zero pe out hua aur tune khud page se mita diya.
SALIM: (offended) Ye allegation hai!
SHYAM: (laughing) Ye missing value hai. Aur samajh, data missing kyun hota hai. Kabhi log jaante hi nahi, jaise kisi se blood group poocho aur usse pata hi nahi. Kabhi batana nahi chahte, jaise salary. Kabhi form bharne wala field skip kar deta hai. Aur kabhi website pe submit karte waqt data hi lost ho jaata hai.
SALIM: Matlab missing kyun hai, ye bhi important hai?
SHYAM: Bilkul. Kyunki usi se decide hoga ki use bharna kaise hai. Wo agle hafte.
[SFX: Page flip]
SHYAM: Ab ye dekh. Season ke players ki list.
SALIM: (reading) Salim Khan... Salim K.... S. Khan... (confused) teen Salim?
SHYAM: Teeno tu hi hai.
SALIM: To?
SHYAM: To club ke records ke hisaab se teen alag Salim ne milke us season mein 12 run banaye.
SALIM: (irritated laugh) Tu insult kar raha hai ya padha raha hai?
SHYAM: Dono. Multitasking.
SHYAM: (serious again) Ye duplicate data hai. Socho ek shopping dataset mein ek hi customer paanch baar aa gaya. Model sochega aise paanch customers hain, aur us ek bande ka behaviour zarurat se zyada important ho jayega.
SALIM: Matlab model ek bande ko poori public samajh lega.
SHYAM: Bilkul. Jaise maine ek baar Ammi ki biryani ki tareef ki thi, aur ab har Eid pe teen plate aati hain.
SALIM: (warm) Wo duplicate nahi hai. Wo pyaar hai.
SHYAM: Model ke liye dono same hain.
[Beat]
SHYAM: Ab "Match jeeta?" wala column dekh.
SALIM: (reading quickly) y... Yes... YES... yes... Y... haan...
SHYAM: Humein pata hai sab ka matlab ek hai. Computer ko?
SALIM: Computer ko chhe alag answer dikhenge.
SHYAM: Exactly. Isko bolte hain inconsistent data. Same cheez, alag tarah likhi hui. Dates mein bhi hota hai. Kahin pandrah August, kahin 2011-08-15, kahin slash wala format.
SALIM: (grinning) Waise hi jaise tu mera number teen naam se save karta hai. Salim, Salim Bhai, aur... Salim Udhaar.
SHYAM: "Salim Udhaar" sabse accurate attribute hai. Paanch sau rupaye abhi tak pending hain.
SALIM: (groans) Phir se shuru...
[SFX: Page flip]
SHYAM: Ab age column dekh.
SALIM: Chaudah... pandrah... terah... (pause) minus sau? Teen sau pachaas? Aur... "ABC"?
SHYAM: Bata, kya galat hai?
SALIM: Minus sau saal ka koi nahi hota! Teen sau pachaas saal ka bowler bhi nahi tha. Aur ABC age kaise ho sakti hai?
SHYAM: Wo Pappu ne bhara tha. Usse laga form mein initials maangi hain.
SALIM: Pappu ab kya karta hai?
SHYAM: (deadpan) Data entry operator hai.
SALIM: (chokes on chai, coughing laugh) Isliye duniya ka data kharab hai!
SHYAM: (laughing) Ye noise hai. Aisi values jo reality mein ho hi nahi sakti, galti se aa gayi. Jaise sensor 30 degree dikha raha tha aur achaanak 75 bol diya.
[Beat]
SALIM: (excited) Ruk ruk, ye dekh! 2012. Raju, ek sau saintaalis runs! Baaki sab ke das, pandrah, aath... Ye bhi noise hai na? Gully cricket mein 147 kaun banata hai?
SHYAM: (calm) Raju ne banaya tha. Main wahan tha. Tu bhi wahan tha.
SALIM: Main?
SHYAM: Haan. Tu fielding karte waqt naali mein gend dhoondh raha tha.
SALIM: (long pause) ...Haan. Yaad aaya.
SHYAM: Yahi fark samajh. 147 baaki values se bahut alag hai, isliye outlier hai. Lekin galat nahi hai. Real hai.
SALIM: To noise aur outlier mein fark kya hai?
SHYAM: (slow, clear, the key line) Noise wo hai jo ho hi nahi sakta, ya galti se aaya. Outlier wo hai jo ho sakta hai, bas baaki sab se bahut alag hai. Jaise company mein CEO ki salary.
SALIM: To outlier mila to delete nahi karna?
SHYAM: Pehle check kar. Typing ki galti hai? Real hai par rare hai? Aur fraud detection mein to outlier hi dhoondhna hota hai. Delete kar diya to chor bhi saath mein delete.
[Beat. SFX: Rain softening.]
SALIM: Theek hai teacher sahab. To aaj ka summary?
SHYAM: Missing values, value hi nahi hai. Duplicates, ek record baar-baar. Inconsistent, same cheez alag format mein. Noise, galat ya impossible values. Aur outliers, bahut alag values, jo galat hon ye zaroori nahi. Aur ye sab saaf kiye bina model banaya to?
SALIM: (together, tired) Garbage in, garbage out.
SHYAM: Shabaash.
[Beat]
SALIM: Agli baar meri class. Aur main batāunga ki is kachre ko saaf kaise karte hain. Missing values kaise bharte hain, aur outlier kaise pakadte hain. IQR aur three-sigma rule se.
SHYAM: Aur Raju ke 147 runs?
SALIM: (mock-serious) Unka bhi postmortem hoga. Maths se.
SHYAM: (laughing) Aur mere paanch sau?
SALIM: Wo missing value hai. Permanently.
[SFX: Both laughing. Rain fades out.]
NARRATOR: Agle Sunday: "Kachra Saaf Karo." Missing values aur outliers ka ilaaj. Tab tak, chai peete raho, seekhte raho.`,
};

/**
 * Episode 6 — "Ek Seedhi Line ki Kahani: Linear Regression".
 * Salim teaches Shyam at Chhotu's tea stall outside Gupta Property Dealer:
 * Linear relationship, independent vs dependent variables, hypothesis function
 * h_theta(x) = theta_0 + theta_1 * x, slope & intercept interpretation, residuals
 * and prediction error, simple vs multiple linear regression, geometry (line, plane, hyperplane),
 * feature weights, and why linear models remain ubiquitous.
 */
const episode6ContentBlocks: ContentBlock[] = [
  {
    id: 's6-scene-tapri',
    type: 'scene',
    order: 0,
    sceneTitle: 'Gupta Property Dealer Ke Bahar, Chhotu Ki Tapri',
    location: 'Gupta Property Dealer ke office ke bahar, Chhotu ki ek aur tapri',
    time: 'Sunday, 6:00 PM',
    sessionLabel: 'Module 3 · Episode 6',
    backgroundTheme: 'rooftop-evening',
    ambientDescription:
      'Shyam ke Bhaiya ki shaadi tay ho gayi hai aur unke liye flat dhoondhna hai. Teen ghante se dono dost Gupta ji ke saath alag-alag flats dekh rahe hain. Haath mein akhbaar ke property wale panne hain, pair dukh rahe hain, aur table par thaki hui cutting chai.',
    transitionStyle: 'fade',
  },
  {
    id: 's6-narration-intro',
    type: 'narration',
    order: 1,
    tone: 'scene-setting',
    bodyMarkdown:
      'Gupta ji office ke andar AC mein baithe kisi NRI client ko phone par "prime location with spiritual aura" bech rahe the. Baahar tapri par Shyam aur Salim plastic ke stool par baithe the, akhbaar ke panne samne bikhre hue the.',
  },
  {
    id: 's6-dialogue-vibe-vs-maths',
    type: 'dialogue',
    order: 2,
    lines: [
      { id: 'e6d1', speaker: 'shyam', text: 'Abe teen ghante ho gaye. Gupta ji har flat ka rate alag bol rahe hain.', emphasis: 'none', displayOrder: 0 },
      { id: 'e6d2', speaker: 'salim', text: 'Kya bola?', emphasis: 'none', displayOrder: 1 },
      { id: 'e6d3', speaker: 'shyam', text: 'Bole, "Ye wala ₹50 lakh, kyunki vibe achhi hai."', emphasis: 'none', displayOrder: 2 },
      { id: 'e6d4', speaker: 'salim', text: 'Vibe? Property dealer ab vibe measure karne lage?', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e6d5',
        speaker: 'shyam',
        text: 'Aur doosra ₹60 lakh, kyunki saamne mandir hai. Bole, "Bhaiya ji, subah subah ghanti ki aawaaz aayegi, bhagwan ka aashirwaad free mein milega."',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e6d6',
        speaker: 'salim',
        text: 'Aur teesre mein pakka bola hoga ki "vastu friendly hawa aati hai toh ₹5 lakh extra"?',
        emphasis: 'none',
        displayOrder: 5,
      },
      { id: 'e6d7', speaker: 'shyam', text: 'Tujhe kaise pata? Exactly wahi bola!', emphasis: 'none', displayOrder: 6 },
      {
        id: 'e6d8',
        speaker: 'salim',
        text: 'To beta, aaj class yahin lagegi. Aur teacher kaun hai?',
        stageDirection: 'chai uthate hue',
        emphasis: 'none',
        displayOrder: 7,
      },
      { id: 'e6d9', speaker: 'shyam', text: 'Tu.', stageDirection: 'aah bharte hue', emphasis: 'none', displayOrder: 8 },
      {
        id: 'e6d10',
        speaker: 'salim',
        text: 'Bilkul. Aaj Gupta ji ki vibe ko maths se harayenge.',
        emphasis: 'bold',
        displayOrder: 9,
      },
    ],
  },
  {
    id: 's6-banter-vibe-tax',
    type: 'banter',
    order: 3,
    speaker: 'shyam',
    text: 'Gupta ji ki "vibe" actually unka 10% commission hai jo unhone flat ke rate mein silent tax ki tarah jod diya hai.',
    reactionEmoji: '💸',
  },
  {
    id: 's6-dialogue-linear-intro',
    type: 'dialogue',
    order: 4,
    lines: [
      {
        id: 'e6d11',
        speaker: 'salim',
        text: 'Pichhle chaar hafte humne data saaf kiya, samjha, pakaya. Missing values bhari, outliers dekhe, scaling ki. Ab pehla asli Machine Learning model: Linear Regression.',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e6d12',
        speaker: 'shyam',
        text: 'Naam se hi dar lag raha hai. Regression sunte hi lagta hai pichhe ja rahe hain.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e6d13',
        speaker: 'salim',
        text: 'Dar mat. Regression ka matlab bas continuous number predict karna hai — jaise price, salary, ya temperature. Aur Linear bas ek seedhi line hai. Seedha sawaal bata: flat bada ho to keemat?',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e6d14', speaker: 'shyam', text: 'Zyada.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e6d15',
        speaker: 'salim',
        text: 'Aur jitna bada, utni zyada. Lagbhag ek hi raftaar se. Ise kehte hain linear relationship.',
        conceptRef: 'linear-relationship',
        emphasis: 'bold',
        displayOrder: 4,
      },
      { id: 'e6d16', speaker: 'shyam', text: 'Aur agar raftaar badalti rahe?', emphasis: 'none', displayOrder: 5 },
      {
        id: 'e6d17',
        speaker: 'salim',
        text: 'To non-linear. Jaise tera wazan aur Ammi ki biryani. Pehli plate se thoda badhta hai, teesri plate ke baad rocket!',
        emphasis: 'none',
        displayOrder: 6,
      },
      {
        id: 'e6d18',
        speaker: 'shyam',
        text: 'Mera wazan har session mein beech mein aana zaroori hai kya? Pichhle hafte rasoi mein bhi BMI nikaal raha tha mera.',
        emphasis: 'none',
        displayOrder: 7,
      },
      {
        id: 'e6d19',
        speaker: 'salim',
        text: 'Tere wazan se best intuition kisi cheez ka nahi milta bhai.',
        emphasis: 'none',
        displayOrder: 8,
      },
    ],
  },
  {
    id: 's6-concept-linear-relationship',
    type: 'concept',
    order: 5,
    conceptName: 'Linear vs Non-linear Relationship',
    anchorId: 'linear-relationship',
    simpleDefinition:
      'Jab ek variable badhne par doosra variable ek constant raftaar (constant rate) se badhe ya ghate, toh relation linear kehlata hai. Agar raftaar badalti rahe, toh non-linear.',
    technicalDefinition:
      'A relationship between two variables is linear if changes in the independent variable produce proportional changes in the dependent variable, forming a straight line graph: dy/dx = constant. In non-linear relationships, the rate of change varies across the input range (curves, polynomials, exponential curves).',
    realWorldExample:
      'Linear: Flat ka size double hua toh construction cost lagbhag double ho gayi. Non-linear: Car ki speed vs fuel consumption, ya biryani ki plates vs Shyam ka wazan.',
    relatedTerms: ['slope', 'rate of change', 'correlation', 'non-linear'],
    bookmarkable: true,
  },
  {
    id: 's6-table-linear-vs-nonlinear',
    type: 'table',
    order: 6,
    caption: 'Linear vs Non-linear Relationship',
    columns: ['Pehlu', 'Linear Relationship', 'Non-linear Relationship'],
    rows: [
      ['Matlab', 'x badha toh y ek constant raftaar se badha (ya ghata)', 'Raftaar data ke hisaab se badalti rehti hai'],
      ['Graph', 'Ekdam seedhi line (Straight Line)', 'Curve, U-shape, S-curve ya wavy curve'],
      ['Mathematical Rate', 'Constant slope (m ya theta_1)', 'Slope badalta rehta hai (derivative depend karta hai x par)'],
      ['Real-world Example', 'Flat ka size vs keemat (lagbhag)', 'Experience vs Salary (career ke end mein plateau ho jaati hai)'],
    ],
    note: 'Real world mein exact straight line rare hoti hai, lekin Linear Regression ek strong approximation deta hai.',
  },
  {
    id: 's6-divider-flats-data',
    type: 'divider',
    order: 7,
    style: 'chai-cup',
    label: 'Akhbaar Ke 5 Flats Ka Data',
  },
  {
    id: 's6-dialogue-newspaper-data',
    type: 'dialogue',
    order: 8,
    lines: [
      { id: 'e6d20', speaker: 'salim', text: 'Akhbaar se paanch flats nikaal. Size aur keemat.', emphasis: 'none', displayOrder: 0 },
      {
        id: 'e6d21',
        speaker: 'shyam',
        text: 'Ruk pen se mark karta hoon. 600 sq ft: ₹31 lakh. 800 sq ft: ₹37 lakh. 1000 sq ft: ₹47 lakh. 1200 sq ft: ₹53 lakh. 1500 sq ft: ₹67 lakh.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e6d22',
        speaker: 'salim',
        text: 'Ab inhe graph pe sochna shuru kar. Size neeche x-axis par, keemat upar y-axis par.',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e6d23',
        speaker: 'shyam',
        text: 'Arre, in paanchon points ko dekhein toh ye lagbhag ek hi seedhi line mein baithte lag rahe hain!',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e6d24',
        speaker: 'salim',
        text: 'Yahi data ka jaadu hai. Ab inke beech se ek aisi seedhi line kheench jo sabke sabse kareeb se guzre.',
        emphasis: 'bold',
        displayOrder: 4,
      },
    ],
  },
  {
    id: 's6-table-flats-dataset',
    type: 'table',
    order: 9,
    caption: 'Akhbaar se nikale gaye 5 flats ka raw dataset',
    columns: ['Flat', 'Size (sq ft)', 'Keemat (₹ Lakh)'],
    rows: [
      ['Flat A', '600', '31'],
      ['Flat B', '800', '37'],
      ['Flat C', '1000', '47'],
      ['Flat D', '1200', '53'],
      ['Flat E', '1500', '67'],
    ],
    note: 'Yeh hamara 5-sample training dataset hai jisse hum model ko fit karenge.',
  },
  {
    id: 's6-chart-raw-scatter',
    type: 'chart',
    order: 10,
    title: 'Raw Data: Flat Size vs Keemat (Scatter Plot)',
    chartType: 'scatter',
    xAxisLabel: 'Flat Size (sq ft)',
    yAxisLabel: 'Keemat (₹ Lakh)',
    dataPoints: [
      { label: 'Flat A (600 sq ft, ₹31L)', values: { size: 600, price: 31 } },
      { label: 'Flat B (800 sq ft, ₹37L)', values: { size: 800, price: 37 } },
      { label: 'Flat C (1000 sq ft, ₹47L)', values: { size: 1000, price: 47 } },
      { label: 'Flat D (1200 sq ft, ₹53L)', values: { size: 1200, price: 53 } },
      { label: 'Flat E (1500 sq ft, ₹67L)', values: { size: 1500, price: 67 } },
    ],
    caption: 'Paanchon flats ke data points graph par ek clear upward trajectory dikha rahe hain — size badhne ke saath keemat badh rahi hai.',
    height: 320,
  },
  {
    id: 's6-dialogue-variables',
    type: 'dialogue',
    order: 11,
    lines: [
      { id: 'e6d25', speaker: 'salim', text: 'Pehle do mukhy kirdaar samajh. Hum kis cheez se kya predict kar rahe hain?', emphasis: 'none', displayOrder: 0 },
      { id: 'e6d26', speaker: 'shyam', text: 'Size se keemat nikaal rahe hain.', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e6d27',
        speaker: 'salim',
        text: 'Toh Size hua hamara Independent variable (input feature x), aur Keemat hui Dependent variable (target output y).',
        conceptRef: 'dependent-independent-variables',
        emphasis: 'bold',
        displayOrder: 2,
      },
      {
        id: 'e6d28',
        speaker: 'shyam',
        text: 'Kyunki keemat size pe depend karti hai, size kisi pe depend nahi karta.',
        emphasis: 'none',
        displayOrder: 3,
      },
      { id: 'e6d29', speaker: 'salim', text: 'Correct. Size independent hai, jaise...', emphasis: 'none', displayOrder: 4 },
      { id: 'e6d30', speaker: 'shyam', text: '...Jaise main!', emphasis: 'none', displayOrder: 5 },
      {
        id: 'e6d31',
        speaker: 'salim',
        text: 'Tu? Tu toh abhi tak Bhaiya se har mahine jeb kharch leta hai. Kahan se independent?',
        emphasis: 'none',
        displayOrder: 6,
      },
      {
        id: 'e6d32',
        speaker: 'shyam',
        text: 'Wo jeb kharch nahi hai, wo family investment hai mujh par! Return on investment tab aayega jab main ML engineer banunga.',
        emphasis: 'none',
        displayOrder: 7,
      },
      { id: 'e6d33', speaker: 'salim', text: 'Us investment ka beta filhaal depreciation ho raha hai.', emphasis: 'none', displayOrder: 8 },
    ],
  },
  {
    id: 's6-concept-variables',
    type: 'concept',
    order: 12,
    conceptName: 'Independent vs Dependent Variable',
    anchorId: 'dependent-independent-variables',
    simpleDefinition:
      'Independent variable (x) input feature hai jo hum pehle se jaante hain. Dependent variable (y) output target hai jise hume predict karna hai.',
    technicalDefinition:
      'The independent variable (feature/regressor/predictor x) is observed to explain or predict changes in the dependent variable (outcome/criterion/target y). In supervised regression, the model learns a functional mapping f: X -> Y.',
    realWorldExample:
      'Flat ka size = x (independent). Flat ki market price = y (dependent). Keemat size pe depend karti hai, isliye dependent.',
    relatedTerms: ['feature', 'target', 'input', 'output', 'regressor', 'response'],
    bookmarkable: true,
  },
  {
    id: 's6-divider-line-formula',
    type: 'divider',
    order: 13,
    style: 'scene-break',
    label: 'School Ki Maths vs Machine Learning Ka Formula',
  },
  {
    id: 's6-dialogue-line-formula',
    type: 'dialogue',
    order: 14,
    lines: [
      { id: 'e6d34', speaker: 'salim', text: 'School mein Class 9-10 mein straight line ka formula yaad hai?', emphasis: 'none', displayOrder: 0 },
      { id: 'e6d35', speaker: 'shyam', text: 'y barabar mx plus c. y = mx + c. Isme m slope hota tha aur c intercept.', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e6d36',
        speaker: 'salim',
        text: 'Shabaash. Ab Machine Learning mein aa. Machine learning walon ne bas iske naam badal diye hain taaki intelligent lagein.',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e6d37', speaker: 'shyam', text: 'Kya likhte hain?', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e6d38',
        speaker: 'salim',
        text: 'h_theta(x) = theta_0 + theta_1 * x. Bas y ban gaya h_theta(x), c ban gaya theta_0, aur m ban gaya theta_1.',
        conceptRef: 'hypothesis-function',
        emphasis: 'bold',
        displayOrder: 4,
      },
      {
        id: 'e6d39',
        speaker: 'shyam',
        text: 'Abe yaar! Theta kyun? m aur c mein kya burai thi? Class 10th ka bachha bhi samajh leta!',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e6d40',
        speaker: 'salim',
        text: 'ML walon ko Greek letters pasand hain. Paper mein Greek symbols daal do toh lagta hai rocket science chal rahi hai.',
        emphasis: 'none',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's6-banter-theta-smart',
    type: 'banter',
    order: 15,
    speaker: 'shyam',
    text: 'ML industry ka golden rule: Jab formula simple ho, toh variables ke naam Greek mein likh do taaki salary ₹25 lakh maang sako.',
    reactionEmoji: '🤓',
  },
  {
    id: 's6-formula-hypothesis',
    type: 'formula',
    order: 16,
    title: "Salim's Blackboard: Hypothesis Function",
    formula: '{h}_{theta}(x) = {theta}_0 + {theta}_1 * x',
    variables: [
      { symbol: 'h_theta(x)', meaning: 'Hypothesis function — model ka predicted output (y_hat ya andaza)' },
      { symbol: 'theta_1', meaning: 'Slope / Weight / Coefficient — x ek unit badhne par y kitna badlega' },
      { symbol: 'theta_0', meaning: 'Intercept / Bias — base price jab x = 0 ho (y-axis crossing point)' },
      { symbol: 'x', meaning: 'Input feature (jaise flat ka size)' },
    ],
    stepByStepExplanation: [
      'School wala y = mx + c aur ML wala h_theta(x) = theta_0 + theta_1 * x bilkul same equation hain.',
      'theta_1 (slope/weight) batata hai line ki dhalan kitni steep hai — yaani rate of change (₹ per sq ft).',
      'theta_0 (intercept/bias) batata hai line y-axis ko kahan touch karti hai — yaani zero size par base value.',
      'Linear Regression ka main goal: theta_0 aur theta_1 ki aisi values dhoondhna jisse line data points ke sabse kareeb baithe (best fit).',
    ],
    numericalExample: 'Agar theta_0 = 6 aur theta_1 = 0.04 ho: 1000 sq ft flat ke liye h_theta(1000) = 6 + 0.04 * 1000 = 6 + 40 = ₹46 Lakh.',
    allowCopy: true,
  },
  {
    id: 's6-dialogue-theta-meaning',
    type: 'dialogue',
    order: 17,
    lines: [
      { id: 'e6d41', speaker: 'shyam', text: 'Achha, toh in paanch flats par best-fit line kya aati hai?', emphasis: 'none', displayOrder: 0 },
      {
        id: 'e6d42',
        speaker: 'salim',
        text: 'In paanch flats pe best-fit line aati hai: theta_0 lagbhag 6.03, theta_1 lagbhag 0.0402. Rounding karke: Keemat (lakh) = 6 + 0.04 * Size (sq ft).',
        emphasis: 'bold',
        displayOrder: 1,
      },
      {
        id: 'e6d43',
        speaker: 'shyam',
        text: 'Is 0.04 aur 6 ka practical matlab kya hua Gupta ji ke terms mein?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e6d44',
        speaker: 'salim',
        text: 'Slope = 0.04 lakh = ₹4,000. Har ek extra sq ft badhne par keemat ₹4,000 badhti hai. Aur intercept = ₹6 lakh. Zameen ki basic cost, location aur Gupta ji ka hidden commission sab yahin chhupa hai!',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e6d45',
        speaker: 'shyam',
        text: 'Toh Bhaiya ka 1100 sq ft flat calculate kar!',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e6d46',
        speaker: 'salim',
        text: '6 + 0.04 * 1100 = 6 + 44 = ₹50 lakh! Fair market price banti hai ₹50 lakh.',
        emphasis: 'bold',
        displayOrder: 5,
      },
      {
        id: 'e6d47',
        speaker: 'shyam',
        text: 'Aur Gupta ji ne bola tha ₹60 lakh! Matlab ₹10 lakh seedha seedha "mandir aur vibe" ka premium kaat rahe hain!',
        emphasis: 'highlight',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's6-chart-best-fit-line',
    type: 'chart',
    order: 18,
    title: 'Best-Fit Line: Keemat = 6 + 0.04 × Size',
    chartType: 'scatter',
    xAxisLabel: 'Flat Size (sq ft)',
    yAxisLabel: 'Keemat (₹ Lakh)',
    dataPoints: [
      { label: 'Flat A (600 sq ft, ₹31L)', values: { size: 600, price: 31 } },
      { label: 'Flat B (800 sq ft, ₹37L)', values: { size: 800, price: 37 } },
      { label: 'Flat C (1000 sq ft, ₹47L)', values: { size: 1000, price: 47 } },
      { label: 'Flat D (1200 sq ft, ₹53L)', values: { size: 1200, price: 53 } },
      { label: 'Flat E (1500 sq ft, ₹67L)', values: { size: 1500, price: 67 } },
    ],
    trendLine: {
      slope: 0.04,
      intercept: 6.0,
      label: 'Best-fit line: y = 6 + 0.04x',
    },
    annotations: [
      { x: 1000, y: 47, label: 'Actual: ₹47L (Model: ₹46L)' },
      { x: 1100, y: 60, label: 'Gupta ji quote: ₹60L (Model: ₹50L)' },
    ],
    caption: 'Red dashed line regression model hai. Gupta ji ka quote (1100 sq ft, ₹60L) line se poore ₹10 lakh upar hawa mein teer maar raha hai.',
    height: 340,
  },
  {
    id: 's6-divider-residual',
    type: 'divider',
    order: 19,
    style: 'scene-break',
    label: 'Galti Ka Farak: Residual Kya Hai?',
  },
  {
    id: 's6-dialogue-residual',
    type: 'dialogue',
    order: 20,
    lines: [
      {
        id: 'e6d48',
        speaker: 'shyam',
        text: 'Ek second ruk. 1000 sq ft wale flat par dhyan de. Akhbaar mein uski actual keemat ₹47 lakh thi. Par hamari best line formula se 6 + 0.04 * 1000 = ₹46 lakh bol rahi hai.',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e6d49',
        speaker: 'salim',
        text: 'Badhiya pakda. Yahi jo 1 lakh ka farak hai, isko bolte hain Residual ya Prediction Error.',
        conceptRef: 'residual',
        emphasis: 'bold',
        displayOrder: 1,
      },
      {
        id: 'e6d50',
        speaker: 'shyam',
        text: 'Matlab line har point se nahi guzarti?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e6d51',
        speaker: 'salim',
        text: 'Asli duniya mein kabhi nahi guzarti! Asli duniya Gupta ji jaisi hai — thodi random, thodi idhar-udhar. Line bas sabke sabse kareeb rehne ki koshish karti hai.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e6d52',
        speaker: 'shyam',
        text: 'Toh residual ka mathematical formula kya hai?',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e6d53',
        speaker: 'salim',
        text: 'Residual = y_actual - y_predicted. Yahan 47 - 46 = +1 lakh. Residual positive matlab model ne kam aanka (underpredicted). Residual negative matlab model ne zyada aanka (overpredicted).',
        emphasis: 'bold',
        displayOrder: 5,
      },
    ],
  },
  {
    id: 's6-concept-residual',
    type: 'concept',
    order: 21,
    conceptName: 'Residual (Prediction Error)',
    anchorId: 'residual',
    simpleDefinition:
      'Asli value (y) aur model ki predicted value (y_hat) ke beech ka vertical fasla ya farak residual kehlata hai: Residual = Actual - Predicted.',
    technicalDefinition:
      'The residual e_i for the i-th observation is defined as e_i = y_i - y_hat_i. In Ordinary Least Squares (OLS), the best-fit line minimizes the sum of squared residuals (SSR), ensuring the algebraic sum of residuals is exactly zero.',
    realWorldExample:
      'Flat C ki actual price = ₹47L. Model prediction = ₹46L. Residual = 47 - 46 = +₹1L (model ne kam aanka). Gupta ji ke quote ka residual = 60 - 50 = +₹10L (vibe markup).',
    relatedTerms: ['prediction error', 'loss', 'residual sum of squares', 'underprediction', 'overprediction'],
    bookmarkable: true,
  },
  {
    id: 's6-confusion-residual',
    type: 'confusion',
    order: 22,
    misconception: 'Achhe regression model mein har data point ka residual 0 hona chahiye, warna model bekaar hai.',
    clarification:
      'Asli data mein natural noise aur unmeasured factors (interior quality, sun orientation, floor level) hote hain. Agar line har point se guzarne lage, toh wo straight line nahi balki zig-zag curve ban jayegi jise Overfitting kehte hain. Residual ka hona bilkul normal hai; model ka goal residuals ko zero karna nahi, balki overall squared errors ko minimum rakhna hai.',
    relatedConceptRef: 'residual',
  },
  {
    id: 's6-banter-gupta-residual',
    type: 'banter',
    order: 23,
    speaker: 'salim',
    text: 'Gupta ji ke quote mein jo ₹10 lakh ka residual hai, use statistics textbooks mein "Gupta Vibe Variance" ghoshit kar dena chahiye.',
    reactionEmoji: '📊',
  },
  {
    id: 's6-divider-multiple-regression',
    type: 'divider',
    order: 24,
    style: 'scene-break',
    label: 'Multiple Linear Regression: Ek Se Bhale Anek Features',
  },
  {
    id: 's6-dialogue-multiple-regression',
    type: 'dialogue',
    order: 25,
    lines: [
      {
        id: 'e6d54',
        speaker: 'shyam',
        text: 'Par Salim, ek baat bata. Flat ki keemat sirf size pe thodi depend karti hai. Bedrooms kitne hain (2 BHK ya 3 BHK), building kitni purani hai, metro station kitna paas hai — ye sab bhi toh matter karega na?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e6d55',
        speaker: 'salim',
        text: 'Bilkul! Exactly yahi farak hai Simple Linear Regression aur Multiple Linear Regression mein.',
        conceptRef: 'multiple-linear-regression',
        emphasis: 'bold',
        displayOrder: 1,
      },
      {
        id: 'e6d56',
        speaker: 'shyam',
        text: 'Matlab jab ek feature ho toh Simple Linear Regression, aur jab kai features hon toh Multiple Linear Regression?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e6d57',
        speaker: 'salim',
        text: 'Ekdam sahi. Formula wahi rehta hai, bas har naye feature ka apna weight (theta) judta chala jaata hai.',
        emphasis: 'none',
        displayOrder: 3,
      },
    ],
  },
  {
    id: 's6-formula-multiple-regression',
    type: 'formula',
    order: 26,
    title: "Salim's Blackboard: Multiple Linear Regression",
    formula: '{h}_{theta}(x) = {theta}_0 + {theta}_1 * x_1 + {theta}_2 * x_2 + {theta}_3 * x_3',
    variables: [
      { symbol: 'theta_0', meaning: 'Intercept (Base price jab saare features zero hon)' },
      { symbol: 'theta_1', meaning: 'Size ka weight (e.g. +₹0.04 Lakh per sq ft)' },
      { symbol: 'theta_2', meaning: 'Bedrooms ka weight (e.g. +₹2.0 Lakh per bedroom)' },
      { symbol: 'theta_3', meaning: 'Building ki umar ka weight (e.g. -₹0.5 Lakh per saal)' },
    ],
    stepByStepExplanation: [
      'Har feature x_i ka ek individual weight theta_i hota hai jo batata hai ki us feature ke 1 unit badhne par target par kya asar padega.',
      'Agar theta_i positive hai, toh feature target ko badhata hai (jaise flat size ya bedrooms).',
      'Agar theta_i negative hai, toh feature target ko ghatata hai (jaise building ki age ya metro station se doori).',
      'Multiple features hone par model sabhi factors ke combined linear effect ko jod kar ek accurate prediction deta hai.',
    ],
    numericalExample: 'Keemat = 5 + 0.04*(Size) + 2*(Bedrooms) - 0.5*(Umar). 1000 sq ft, 2 BHK, 10 saal purani building: 5 + 40 + 4 - 5 = ₹44 Lakh.',
    allowCopy: true,
  },
  {
    id: 's6-dialogue-negative-weight',
    type: 'dialogue',
    order: 27,
    lines: [
      { id: 'e6d58', speaker: 'shyam', text: 'Shyam ka observation: Umar wala theta negative hai. Kyun?', emphasis: 'none', displayOrder: 0 },
      {
        id: 'e6d59',
        speaker: 'salim',
        text: 'Kyunki purani building sasti hoti hai! 10 saal purani building hone ki wajah se -0.5 * 10 = ₹5 lakh minus ho gaye depreciation ke chalte.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e6d60',
        speaker: 'shyam',
        text: 'Samajh gaya. Weight ka sign (+ ya -) batata hai ki feature keemat badhata hai ya ghatata hai, aur weight ka number batata hai ki kitna tagda asar hai.',
        emphasis: 'bold',
        displayOrder: 2,
      },
      {
        id: 'e6d61',
        speaker: 'salim',
        text: 'Aur feature scaling yaad hai pichhle Sunday ki? Agar features alag scale par hon (sq ft hazaron mein, BHK single digit mein), toh weights confuse na hon isliye scaling zaroori thi!',
        emphasis: 'none',
        displayOrder: 3,
      },
      { id: 'e6d62', speaker: 'shyam', text: 'Baap re, ab pichhle hafte ka rajma aur scaling sab connect ho raha hai!', emphasis: 'none', displayOrder: 4 },
    ],
  },
  {
    id: 's6-chart-feature-impact',
    type: 'chart',
    order: 28,
    title: 'Feature Weights: Kaun Keemat Badhata Hai Aur Kaun Ghatata Hai?',
    chartType: 'bar',
    xAxisLabel: 'Feature',
    yAxisLabel: 'Weight / Impact (₹ Lakh)',
    dataPoints: [
      { label: 'Size (per 100 sqft)', values: { weight: 4.0 } },
      { label: 'Bedrooms (per BHK)', values: { weight: 2.0 } },
      { label: 'Metro Proximity (per km paas)', values: { weight: 1.5 } },
      { label: 'Building Age (per 2 yrs)', values: { weight: -1.0 } },
    ],
    caption: 'Positive weights keemat badhate hain; negative weights (jaise building age) depreciation ki wajah se keemat ghatate hain.',
    height: 300,
  },
  {
    id: 's6-table-geometry',
    type: 'table',
    order: 29,
    caption: 'Features vs Geometry: Dimension Kaisi Dikhti Hai?',
    columns: ['Features Ki Sankhya', 'Maths Ki Dimension', 'Geometrical Shape', 'Visual Real Life'],
    rows: [
      ['1 Feature (Size)', '2D (x aur y)', 'Straight Line', 'Notebook par kheenchi hui seedhi line'],
      ['2 Features (Size + BHK)', '3D (x1, x2 aur y)', 'Flat Plane', 'Table ka flat top jo kisi angle par jhuka ho'],
      ['3 ya zyada Features', '4D ya n-D space', 'Hyperplane', 'Dikhayi nahi deta, sirf linear algebra mein rehta hai'],
    ],
    note: 'Hyperplane sunne mein sci-fi lagta hai, par mathematically yeh bas higher dimensions mein flat plane hota hai.',
  },
  {
    id: 's6-dialogue-hyperplane-banter',
    type: 'dialogue',
    order: 30,
    lines: [
      {
        id: 'e6d63',
        speaker: 'salim',
        text: 'Hyperplane koi insaan apni aakhon se 3D duniya mein dekh nahi sakta. Bas maths aur vector algebra mein rehta hai.',
        emphasis: 'none',
        displayOrder: 0,
      },
      { id: 'e6d64', speaker: 'shyam', text: 'Jaise mere udhaar ke ₹500.', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e6d65',
        speaker: 'salim',
        text: 'Tere ₹500 yahan kahan se aa gaye?!',
        stageDirection: 'chai ka cup table pe patakte hue',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e6d66', speaker: 'shyam', text: 'Wo bhi dikhayi nahi dete, bas hisaab mein rehte hain. Hyperplane currency hai meri!', emphasis: 'none', displayOrder: 3 },
      { id: 'e6d67', speaker: 'salim', text: 'Tu har topic mein apne ₹500 ghusane ka award jeetega ek din.', emphasis: 'none', displayOrder: 4 },
    ],
  },
  {
    id: 's6-concept-why-popular',
    type: 'concept',
    order: 31,
    conceptName: 'Linear Regression Itna Famous Kyun Hai?',
    anchorId: 'why-linear-regression-popular',
    simpleDefinition:
      'Yeh samajhne mein aasaan hai, har feature ka asar saaf dikhata hai (interpretable), aur bina kisi heavy server ke mobile ya browser mein microsecond mein chal jaata hai.',
    technicalDefinition:
      'Linear regression remains a foundational industry tool because of: (1) Interpretability (coefficients directly indicate marginal effects); (2) Computational speed and scalability across billions of rows; (3) Trivial deployment (simple dot product in SQL/C++); and (4) It serves as the baseline benchmark against which complex models are evaluated.',
    realWorldExample:
      'Bank loan underwriting aur credit scoring mein regulators ko explain karna padta hai ki model ne decision kyun liya — wahan black-box models ki jagah linear models sabse pehle use hote hain.',
    relatedTerms: ['interpretability', 'scalability', 'baseline model', 'explainability'],
    bookmarkable: true,
  },
  {
    id: 's6-table-industry-applications',
    type: 'table',
    order: 32,
    caption: 'Real-world mein Linear Regression kahan kahan use hota hai?',
    columns: ['Problem', 'Features (x)', 'Target (y)'],
    rows: [
      ['House Price Prediction', 'Size, BHK, Age, Metro proximity', 'Flat ki keemat (₹ Lakh)'],
      ['Employee Salary Banding', 'Experience, Education, Skills, City', 'Annual CTC (₹ Lakh)'],
      ['Bike / Cab Rental Demand', 'Date, Weather, Weekend flag, Humidity', 'Hourly rental rides count'],
      ['Retail Business Forecasting', 'Pichhli sales, Festive discount, Season', 'Agle mahine ka total revenue'],
    ],
    note: 'Output ek continuous number ho toh Regression. Output ek category ho (haan/na, spam/not spam) toh Classification.',
  },
  {
    id: 's6-confusion-regression-vs-classification',
    type: 'confusion',
    order: 33,
    misconception: '"Kal baarish hogi ya nahi" predict karna Linear Regression ka kaam hai.',
    clarification:
      '"Kal baarish hogi ya nahi" ka answer Category hai (Yes ya No) — yeh Classification problem hai. Lekin agar predict karna ho ki "Kal kitne millimeter (mm) baarish hogi" — yeh Continuous Number hai, aur yeh Regression problem hai. Regression = Quantity/Number predict karna. Classification = Category/Class predict karna.',
    relatedConceptRef: 'linear-relationship',
  },
  {
    id: 's6-summary-recap',
    type: 'summary',
    order: 34,
    title: 'Aaj Salim Ne Shyam Ko Kya Sikhaya?',
    points: [
      'Linear relationship: x badhe toh y ek constant proportional raftaar se badhe ya ghate.',
      'x = independent variable (feature/input). y = dependent variable (target/output).',
      'Hypothesis function: h_theta(x) = theta_0 + theta_1 * x. theta_1 slope (weight) hai, theta_0 intercept (bias).',
      'Residual = y_actual - y_predicted. Line har point se nahi guzarti, bas sabke sabse kareeb rehti hai.',
      'Simple Linear Regression = 1 feature. Multiple Linear Regression = kai features, har ek ka apna weight.',
      'Feature weights ka sign (+ ya -) batata hai ki feature target badhata hai ya ghatata hai (jaise building age sasti karti hai).',
      'Geometry: 1 feature = line (2D), 2 features = plane (3D), 3+ features = hyperplane (n-D).',
      'Linear Regression easy, interpretable, scalable aur deploy karne mein super-fast hai, isliye industry ka favourite baseline model hai.',
    ],
  },
  {
    id: 's6-quiz-episode-6',
    type: 'quiz',
    order: 35,
    title: 'Chai Break Quiz ☕',
    questions: [
      {
        id: 's6q1',
        questionType: 'multiple-choice',
        prompt: 'Model hai: Salary (lakh) = 3 + 1.5 * Experience (saal). 4 saal experience wale candidate ki predicted salary kya hogi?',
        options: [
          { id: 'a', text: '₹6.0 Lakh' },
          { id: 'b', text: '₹7.5 Lakh' },
          { id: 'c', text: '₹9.0 Lakh' },
          { id: 'd', text: '₹10.5 Lakh' },
        ],
        correctOptionId: 'c',
        explanation: '3 + 1.5 * 4 = 3 + 6 = ₹9.0 Lakh.',
      },
      {
        id: 's6q2',
        questionType: 'short-answer',
        prompt: 'Usi model mein 1.5 ka kya matlab hai (slope ya intercept)?',
        acceptableAnswers: ['slope', 'slope hai', 'weight'],
        explanation: '1.5 slope (weight) hai. Iska matlab har ek saal experience badhne pe salary ₹1.5 lakh badhti hai.',
      },
      {
        id: 's6q3',
        questionType: 'short-answer',
        prompt: 'Ek ghar ki asli keemat ₹62 lakh hai, model ne ₹58 lakh predict kiya. Residual kitna hai (in lakh)?',
        acceptableAnswers: ['4', '+4', '4 lakh', '+4 lakh'],
        explanation: 'Residual = actual - predicted = 62 - 58 = +₹4 lakh. Model ne keemat kam aanki (underpredicted).',
      },
      {
        id: 's6q4',
        questionType: 'true-false',
        prompt: '"Customer loan chukayega ya default karega (Yes/No)" predict karna Regression problem hai.',
        correctAnswer: false,
        explanation: 'Galat — Yeh Classification problem hai kyunki output categories (Yes/No) hain, continuous number nahi.',
      },
    ],
  },
  {
    id: 's6-homework-episode-6',
    type: 'homework',
    order: 36,
    dueLabel: 'Next Sunday sham tak — comments mein likho',
    difficulty: 'medium',
    tasks: [
      'Apni rozmarra zindagi ki koi ek cheez socho jo kisi doosri cheez ke saath lagbhag linear badhti ya ghat-ti hai (jaise: "Jitne ghante gym mein, utni zyada protein shake ki bills").',
      'Comments mein apna independent variable (x) aur dependent variable (y) likho, aur batao slope positive hai ya negative.',
      'Gupta ji ke flat model (Keemat = 6 + 0.04*Size) mein socho: agar Gupta ji apna commission badha dein, toh slope badlega ya intercept?',
    ],
  },
  {
    id: 's6-dialogue-teaser',
    type: 'dialogue',
    order: 37,
    lines: [
      { id: 'e6d68', speaker: 'shyam', text: 'Ab main sawaal poochhun teacher sahab?', emphasis: 'none', displayOrder: 0 },
      { id: 'e6d69', speaker: 'salim', text: 'Poochh.', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e6d70',
        speaker: 'shyam',
        text: 'Tune bola "sabse achhi line dhoondhna". Par achhi kis hisaab se? Main bhi toh scale leke koi aur line kheench sakta hoon. Model ko kaise pata chalta hai ki yahi line sabse best hai?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e6d71',
        speaker: 'salim',
        text: '...Ye toh agle hafte teri class ka sawaal hai.',
        stageDirection: 'chai ka aakhri ghoonth peete hue rukkar',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e6d72',
        speaker: 'shyam',
        text: 'Haan! Agle Sunday main bataunga ki line ki galti kaise naapte hain, aur sabse achhi line tak pahaad se utar ke kaise pahunchte hain.',
        emphasis: 'bold',
        displayOrder: 4,
      },
      { id: 'e6d73', speaker: 'salim', text: 'Pahaad se?', emphasis: 'none', displayOrder: 5 },
      { id: 'e6d74', speaker: 'shyam', text: 'Haan. Aankh par patti baandh ke!', emphasis: 'none', displayOrder: 6 },
      { id: 'e6d75', speaker: 'salim', text: 'Aur Gupta ji?', emphasis: 'none', displayOrder: 7 },
      { id: 'e6d76', speaker: 'shyam', text: 'Unhe bhi tapri par bulayenge. Unki vibe ka residual nikalenge!', emphasis: 'none', displayOrder: 8 },
    ],
  },
  {
    id: 's6-teaser-next-episode',
    type: 'teaser',
    order: 38,
    nextEpisodeTitle: 'Galti Ka Hisaab: Cost Function Aur Gradient Descent',
    nextEpisodeSlug: toSlug('Galti Ka Hisaab Cost Function Aur Gradient Descent'),
    teaserText:
      'Agle Sunday: Shyam batayega ki line ki galti (MSE) kaise naapte hain, aur andhere pahaad se utar kar best line tak Gradient Descent se kaise pahunchte hain.',
  },
];

/**
 * Episode 7 — "Galti ka Hisaab: Cost Function aur Gradient Descent".
 * Module 3, Episode 7: Shyam teaches Salim.
 * Covers Squared Error Cost Function, Global Minimum, Gradient Descent,
 * Simultaneous Update, Learning Rate (alpha), Convergence, and MSE vs MAE vs RMSE.
 */
const episode7ContentBlocks: ContentBlock[] = [
  {
    id: 's7-scene-mandir-fog',
    type: 'scene',
    order: 0,
    sessionLabel: 'Sunday Session #07 · Module 3 · Episode 7',
    sceneTitle: 'Pahadi Mandir Aur Kohre Ka Chakravyuh',
    location: 'Shehar ke bahar pahadi wala mandir',
    time: 'Sunday, 7:30 AM',
    ambientDescription:
      'Dono dost subah-subah 400 seedhiyan chadh ke upar pahunche hain. Darshan ho gaye, boondi ka prasad kha liya. Aur ab achaanak itna ghana kohra utar aaya hai ki do kadam aage kuch nahi dikhta.',
    backgroundTheme: 'balcony-morning',
    transitionStyle: 'fade',
  },
  {
    id: 's7-narration-intro',
    type: 'narration',
    order: 1,
    tone: 'scene-setting',
    bodyMarkdown:
      'Pichhle Sunday Salim ne Gupta ji ki "vibe-based" flat pricing ko Linear Regression ki seedhi line se hara diya tha. Lekin jaate-jaate Shyam ne ek teekha sawaal chhoda tha: **"Model ko kaise pata chalta hai ki kaunsi line sabse achhi hai?"** Aaj subah 7:30 baje, kohre se dhaki pahadi par, Shyam us sawaal ka hisaab chukane aaya hai.',
  },
  {
    id: 's7-dialogue-fog-opening',
    type: 'dialogue',
    order: 2,
    lines: [
      {
        id: 'e7d1',
        speaker: 'salim',
        text: 'Abe Shyam, subah 6 baje uthake 400 seedhiyan chadhwa di. Ab itna kohra hai ki kuch dikh hi nahi raha. Neeche kaise utrenge?',
        stageDirection: 'thandi hawa mein haath ragadte hue',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e7d2',
        speaker: 'shyam',
        text: 'Simple. Aankhein band kar.',
        emphasis: 'bold',
        displayOrder: 1,
      },
      {
        id: 'e7d3',
        speaker: 'salim',
        text: 'Pagal hai kya? Pehle se kuch nahi dikh raha!',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e7d4',
        speaker: 'shyam',
        text: 'Toh farak kya padega? Aankh khuli ho ya band, visibility toh zero hai. Waise aaj teacher kaun hai?',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e7d5',
        speaker: 'salim',
        text: 'Tu.',
        stageDirection: 'lambhi aah bharte hue',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e7d6',
        speaker: 'shyam',
        text: 'Toh sun. Aaj isi kohre mein neeche utarna seekhenge — aur Gupta ji ki vibe ka asli hisaab bhi lagayenge. Topic hai: Cost Function aur Gradient Descent.',
        emphasis: 'bold',
        displayOrder: 5,
      },
    ],
  },
  {
    id: 's7-banter-prasad',
    type: 'banter',
    order: 3,
    speaker: 'salim',
    text: 'Main boondi ke prasad ke lalach mein aaya tha, aur isne subah 7:30 baje pahadi par Calculus ki class laga di.',
    reactionEmoji: '🌫️',
  },
  {
    id: 's7-divider-cost-function',
    type: 'divider',
    order: 4,
    style: 'chai-cup',
    label: '1. Cost Function: Galti Ki Keemat',
  },
  {
    id: 's7-dialogue-cost-intro',
    type: 'dialogue',
    order: 5,
    lines: [
      {
        id: 'e7d7',
        speaker: 'shyam',
        text: 'Pehle pichhle hafte ka sawaal. Tune bola tha "sabse achhi line" chahiye. Achhi kis hisaab se?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e7d8',
        speaker: 'salim',
        text: 'Jo sab data points ke sabse kareeb se guzre.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e7d9',
        speaker: 'shyam',
        text: 'Kareeb kitna? Naapega kaise?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e7d10',
        speaker: 'salim',
        text: 'Residual se! Asli keemat minus model ka andaaza.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e7d11',
        speaker: 'shyam',
        text: 'Bilkul! Har point ki galti nikaal, sabko mila ke ek single score bana. Us score ko kehte hain Cost Function.',
        conceptRef: 'cost-function',
        emphasis: 'bold',
        displayOrder: 4,
      },
      {
        id: 'e7d12',
        speaker: 'salim',
        text: 'Cost matlab keemat? Jaise meri cutting chai ka bill?',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e7d13',
        speaker: 'shyam',
        text: 'Haan, galti ki keemat. Line jitni kharab, cost utni zyada. Humein wo line chahiye jiski cost sabse kam ho.',
        emphasis: 'none',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's7-confusion-residual-sum',
    type: 'confusion',
    order: 6,
    misconception: 'Salim ka idea: "Saare residuals ko seedha jod do — total galti mil jaayegi!"',
    clarification:
      'Agar ek point ki galti +5 hai aur doosre ki -5, toh seedha jodne par total 0 aayega! Model dikhega 100% perfect, jabki dono jagah galat hai. Isliye har galti ka square karte hain: minus bhi plus ban jaata hai, aur badi galti ko badi saza milti hai.',
    relatedConceptRef: 'cost-function',
  },
  {
    id: 's7-formula-cost-function',
    type: 'formula',
    order: 7,
    title: "Shyam's Blackboard: Squared Error Cost Function",
    formula: '{J}({θ}_0, {θ}_1) = (1 / 2{m}) · Σ ({h}_{θ}({x}^(i)) − {y}^(i))^2',
    variables: [
      { symbol: 'J(theta_0, theta_1)', meaning: 'Cost function — poori line kitni galat hai uska ek number' },
      { symbol: 'm', meaning: 'Total data points ki ginti (number of training examples)' },
      { symbol: 'h_theta(x^(i))', meaning: 'i-th data point ke liye model ka predicted value' },
      { symbol: 'y^(i)', meaning: 'i-th data point ka asli (actual) value' },
      { symbol: '1 / (2m)', meaning: 'Average nikalne ke liye 1/m, aur 1/2 isliye taaki derivative lete waqt power wala 2 cancel ho jaaye' },
    ],
    stepByStepExplanation: [
      'Har point i ke liye prediction minus actual nikaalo: (h_theta(x^(i)) - y^(i)).',
      'Us galti ka square karo taaki negative aur positive galtiyaan ek doosre ko cancel na karein.',
      'Saare m points ki squared galtiyon ko jodo aur m se divide karke average nikaalo.',
      '1/2 ka extra factor sirf calculus ko saaf rakhne ke liye hai — minimum ki jagah isse nahi badalti.',
      'Goal: theta_0 aur theta_1 ki wo values dhoondhna jahan J(theta_0, theta_1) minimum ho.',
    ],
    numericalExample:
      'Agar 2 points par errors +2 aur -2 hon (m = 2): J = (1 / 4) * (2^2 + (-2)^2) = (1 / 4) * 8 = 2.0.',
    allowCopy: true,
  },
  {
    id: 's7-dialogue-three-lines',
    type: 'dialogue',
    order: 8,
    lines: [
      {
        id: 'e7d14',
        speaker: 'salim',
        text: 'Formula toh samajh aaya, par ye katori jaisa kaise dikhta hai? Number daal ke dikha.',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e7d15',
        speaker: 'shyam',
        text: 'Maan le hamare paas 3 simple points hain: (1, 1), (2, 2), (3, 3). Aur simple rakhne ke liye theta_0 = 0 fix kar dete hain. Ab alag-alag theta_1 try karte hain.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e7d16',
        speaker: 'salim',
        text: 'Agar theta_1 = 1 rakhein toh predictions 1, 2, 3 aayenge — bilkul exact match! Cost = 0.',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e7d17',
        speaker: 'shyam',
        text: 'Perfect. Ab theta_1 = 0.5 rakha toh predictions 0.5, 1, 1.5 — cost aati hai 0.58. Aur theta_1 = 0 rakha toh predictions 0, 0, 0 — cost seedha 2.33! Aur agar theta_1 = 1.5 rakhein toh wapas 0.58.',
        emphasis: 'none',
        displayOrder: 3,
      },
    ],
  },
  {
    id: 's7-table-cost-bowl',
    type: 'table',
    order: 9,
    caption: 'Teen se zyada slopes try karne par Cost J(theta_1) ki symmetry',
    columns: ['Slope (theta_1)', 'Predictions for (1,2,3)', 'Cost J(theta_1)', 'Status'],
    rows: [
      ['0.0', '0, 0, 0', '2.33', 'Bahut zyada galti'],
      ['0.5', '0.5, 1.0, 1.5', '0.58', 'Thodi kam galti'],
      ['1.0', '1.0, 2.0, 3.0', '0.00', 'Global Minimum (Best fit!)'],
      ['1.5', '1.5, 3.0, 4.5', '0.58', 'Wapas galti badhne lagi'],
      ['2.0', '2.0, 4.0, 6.0', '2.33', 'Bahut zyada galti'],
    ],
    note: 'theta_1 = 1 ke dono taraf cost bilkul symmetric badhti hai — yahi convex katori (bowl) banati hai.',
  },
  {
    id: 's7-chart-cost-bowl',
    type: 'chart',
    order: 10,
    title: 'Cost Function Bowl: J(theta_1) vs theta_1',
    chartType: 'line',
    xAxisLabel: 'Slope (theta_1)',
    yAxisLabel: 'Cost J(theta_1)',
    dataPoints: [
      { label: '0.0', values: { theta1: 0.0, cost: 2.33 } },
      { label: '0.25', values: { theta1: 0.25, cost: 1.31 } },
      { label: '0.5', values: { theta1: 0.5, cost: 0.58 } },
      { label: '0.75', values: { theta1: 0.75, cost: 0.15 } },
      { label: '1.0', values: { theta1: 1.0, cost: 0.0 } },
      { label: '1.25', values: { theta1: 1.25, cost: 0.15 } },
      { label: '1.5', values: { theta1: 1.5, cost: 0.58 } },
      { label: '1.75', values: { theta1: 1.75, cost: 1.31 } },
      { label: '2.0', values: { theta1: 2.0, cost: 2.33 } },
    ],
    caption: 'Dekho! Katori ki sirf ek tali hai (theta_1 = 1, J = 0). Yahi Global Minimum hai.',
  },
  {
    id: 's7-concept-global-minimum',
    type: 'concept',
    order: 11,
    anchorId: 'cost-function',
    conceptName: 'Cost Function & Global Minimum (Convex Bowl)',
    simpleDefinition:
      'Linear Regression ka Squared Error Cost Function hamesha convex hota hai — yaani ek smooth katori jaisa jiski sirf ek tali (Global Minimum) hoti hai.',
    technicalDefinition:
      'J(theta) = (1/2m) * sum((h_theta(x^(i)) - y^(i))^2) ek convex quadratic function hai. Squaring se negative aur positive residuals cancel nahi hote aur bade errors ko quadratic penalty milti hai.',
    realWorldExample:
      'Deep Learning mein pahad aur ghaatiyaan bahut saari hoti hain (local minima), toh model kahin bhi phans sakta hai. Lekin Linear Regression ek single katori hai: tum kahin se bhi goli chhodo, wo neeche ek hi tali par aake rukegi.',
    relatedTerms: ['Squared Error', 'Convexity', 'Global Minimum', 'Residual'],
    bookmarkable: true,
  },
  {
    id: 's7-divider-gradient-descent',
    type: 'divider',
    order: 12,
    style: 'scene-break',
    label: '2. Gradient Descent: Kohre Mein Pahaad Utarna',
  },
  {
    id: 's7-dialogue-gd-discovery',
    type: 'dialogue',
    order: 13,
    lines: [
      {
        id: 'e7d18',
        speaker: 'shyam',
        text: 'Ab kohre wale sawal pe wapas aa. Kuch dikh nahi raha. Neeche kaise jaayega?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e7d19',
        speaker: 'salim',
        text: 'Pair se zameen tatolunga. Jis taraf dhalaan neeche ja rahi ho, udhar ek chhota kadam rakhunga.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e7d20',
        speaker: 'shyam',
        text: 'Phir?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e7d21',
        speaker: 'salim',
        text: 'Phir wahan ruk ke zameen tatolunga, phir ek kadam. Tab tak jab tak zameen bilkul sapaat na ho jaaye.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e7d22',
        speaker: 'shyam',
        text: 'Badhai ho! Tune abhi Gradient Descent khoj liya.',
        conceptRef: 'gradient-descent',
        emphasis: 'bold',
        displayOrder: 4,
      },
      {
        id: 'e7d23',
        speaker: 'salim',
        text: 'Bas itna sa? Log iske naam se itna kyun daraate hain?',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e7d24',
        speaker: 'shyam',
        text: 'Pair se dhalaan mehsoos karna = Gradient (derivative / slope). Neeche ki taraf kadam rakhna = Descent. Bas isi ka naam Gradient Descent hai.',
        emphasis: 'none',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's7-formula-gd-update',
    type: 'formula',
    order: 14,
    title: "Shyam's Blackboard: Gradient Descent Update Rule",
    formula: '{θ}_j := {θ}_j − {α} · ∂{J} / ∂{θ}_j   (j = 0, 1)',
    variables: [
      { symbol: 'theta_j', meaning: 'Parameter jo update ho raha hai (theta_0 ya theta_1)' },
      { symbol: 'alpha', meaning: 'Learning Rate — har kadam kitna bada hoga' },
      { symbol: 'dJ / dtheta_j', meaning: 'Gradient — us point par katori ki dhalaan (slope)' },
    ],
    stepByStepExplanation: [
      'theta_0 aur theta_1 ki kisi random starting value se shuru karo (jaise 0, 0).',
      'Partial derivatives nikaalo: dJ/dtheta_0 = (1/m) * sum(h_theta(x^(i)) - y^(i)), aur dJ/dtheta_1 = (1/m) * sum((h_theta(x^(i)) - y^(i)) * x^(i)).',
      'Minus sign isliye hai kyunki humein hamesha dhalaan ke ulti taraf (neeche) jaana hai.',
      'Agar slope positive (+) hai toh theta ghat-ta hai (left jaata hai); agar slope negative (-) hai toh theta - alpha(-) = theta + alpha(+) badhta hai (right jaata hai).',
      'CRITICAL: theta_0 aur theta_1 dono ko SIMULTANEOUSLY update karo (purani values use karke temp variables mein nikaalo, phir dono ek saath assign karo).',
    ],
    allowCopy: true,
  },
  {
    id: 's7-exam-tip-simultaneous',
    type: 'examTip',
    order: 15,
    importance: 'high',
    tip: 'Interview & Bug Alert (Simultaneous Update): Kabhi bhi theta_0 ko update karke turant nayi theta_0 ko dJ/dtheta_1 ke calculation mein mat daalna! Pehle temp0 aur temp1 dono purani values se compute karo, phir ek saath theta_0 = temp0, theta_1 = temp1 set karo.',
  },
  {
    id: 's7-divider-learning-rate',
    type: 'divider',
    order: 16,
    style: 'chai-cup',
    label: '3. Learning Rate (alpha): Kadam Ka Size',
  },
  {
    id: 's7-dialogue-learning-rate',
    type: 'dialogue',
    order: 17,
    lines: [
      {
        id: 'e7d25',
        speaker: 'shyam',
        text: 'Kohra yaad rakh. Agar tu zameen tatolne ke baad bahut bada kadam le — matlab chhalaang maar de — toh kya hoga?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e7d26',
        speaker: 'salim',
        text: 'Seedha khaai mein! Ya katori ki doosri deewar par chadh jaunga.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e7d27',
        speaker: 'shyam',
        text: 'Bilkul! Tali ke upar se kood ke doosri taraf, aur wahan se aur ooncha. Isse kehte hain Divergence. Kabhi neeche nahi pahunchega.',
        emphasis: 'bold',
        displayOrder: 2,
      },
      {
        id: 'e7d28',
        speaker: 'salim',
        text: 'Aur agar bahut chhota, cheenti jaisa kadam liya toh?',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e7d29',
        speaker: 'shyam',
        text: 'Pahunch toh jaayega, par agle Sunday tak yahin pahadi par khada rahega.',
        emphasis: 'none',
        displayOrder: 4,
      },
    ],
  },
  {
    id: 's7-table-learning-rates',
    type: 'table',
    order: 18,
    caption: 'Data (1,1), (2,2), (3,3) par theta_1 = 0 se shuru karke teen Learning Rates ka asar',
    columns: ['Step', 'alpha = 0.01 (Slow)', 'alpha = 0.1 (Just Right)', 'alpha = 1.0 (Diverge!)'],
    rows: [
      ['1', '0.047', '0.467', '4.67'],
      ['2', '0.091', '0.716', '-12.44'],
      ['3', '0.134', '0.848', '50.30'],
      ['4', '0.174', '0.919', '-179.75'],
      ['5', '0.213', '0.957', '663.76'],
      ['6', '0.249', '0.977', '-2429.13'],
    ],
    note: 'Dhyan do: alpha = 0.1 par har step chhota hota ja raha hai (0.467 -> 0.249 -> 0.132...) kyunki tali ke paas dhalaan khud kam ho jaati hai — automatic brake!',
  },
  {
    id: 's7-chart-gd-convergence',
    type: 'chart',
    order: 19,
    title: 'Gradient Descent Convergence (alpha = 0.1): Step-by-Step toward theta_1 = 1.0',
    chartType: 'line',
    xAxisLabel: 'Iteration Step',
    yAxisLabel: 'Slope (theta_1)',
    dataPoints: [
      { label: 'Step 0', values: { step: 0, theta1: 0.0 } },
      { label: 'Step 1', values: { step: 1, theta1: 0.467 } },
      { label: 'Step 2', values: { step: 2, theta1: 0.716 } },
      { label: 'Step 3', values: { step: 3, theta1: 0.848 } },
      { label: 'Step 4', values: { step: 4, theta1: 0.919 } },
      { label: 'Step 5', values: { step: 5, theta1: 0.957 } },
      { label: 'Step 6', values: { step: 6, theta1: 0.977 } },
    ],
    caption: 'Shuru mein bade kadam, aur jaise-jaise theta_1 = 1.0 ke kareeb aata hai, curve smooth hoke flat hone lagta hai.',
  },
  {
    id: 's7-sim-gradient-descent',
    type: 'simulation',
    order: 19,
    preset: 'gradient-descent',
    title: 'Khud Chala Ke Dekho: Kohre Mein Gradient Descent Simulator',
    defaultLearningRate: 0.1,
    defaultInitialTheta1: 0,
    maxSteps: 40,
    caption:
      'Play dabao ya α = 1.0 preset select karke dekho kaise Salim katori ki doosri deewar par kood jaata hai!',
  },
  {
    id: 's7-concept-learning-rate',
    type: 'concept',
    order: 20,
    anchorId: 'gradient-descent',
    conceptName: 'Learning Rate (alpha) & Convergence',
    simpleDefinition:
      'Learning rate (alpha) ek hyperparameter hai jo decide karta hai ki Gradient Descent har step mein kitna aage badhega aur kab rukega.',
    technicalDefinition:
      'theta_j := theta_j - alpha * (dJ / dtheta_j). Bahut bada alpha divergence karwata hai, bahut chhota alpha slow convergence. Convergence tab maante hain jab |J_old - J_new| < 0.001 ho.',
    realWorldExample:
      'Tali ke paas pahunchne par slope khud 0 ke kareeb aa jaata hai, isliye fixed alpha ke saath bhi kadam apne aap chhote hote jaate hain. Aur Module 2 ki Feature Scaling katori ko gol banati hai taaki GD zig-zag kiye bina seedha tali mein gire!',
    relatedTerms: ['Hyperparameter', 'Divergence', 'Convergence', 'Feature Scaling'],
    bookmarkable: true,
  },
  {
    id: 's7-flashback-andha-bhainsa',
    type: 'flashback',
    order: 21,
    dateBadge: 'Bachpan · Gali No. 4',
    title: 'Andha Bhainsa Aur Naali Wala Global Minimum',
    entryAnimation: 'page-turn',
    bodyMarkdown:
      'Bachpan mein Gali No. 4 mein **Andha Bhainsa** khelte waqt Shyam, Salim ki aankh par patti baandh deta tha.\n\n**Salim:** "Aur main har baar seedha gali ke kone wali naali mein girta tha!"\n\n**Shyam:** "Kyunki tu hamesha dhalaan pe chalta tha."\n\n**Salim:** "Kyunki tu mujhe ulta gradient chillata tha — left, left!"\n\n**Shyam:** "Wo noisy gradient tha. Phir bhi tu har baar usi naali mein pahunchta tha."\n\n**Salim:** *(garv se)* "Kyunki naali mera global minimum hai."',
  },
  {
    id: 's7-divider-metrics',
    type: 'divider',
    order: 22,
    style: 'scene-break',
    label: '4. MSE vs MAE vs RMSE: Galti Naapne Ke Teen Tareeke',
  },
  {
    id: 's7-formula-metrics',
    type: 'formula',
    order: 23,
    title: "Shyam's Blackboard: MSE, MAE aur RMSE",
    formula: '{MSE} = (1 / {m}) · Σ ({y}_i − {ŷ}_i)^2   |   {MAE} = (1 / {m}) · Σ |{y}_i − {ŷ}_i|   |   {RMSE} = √{MSE}',
    variables: [
      { symbol: 'MSE', meaning: 'Mean Squared Error — galtiyon ke square ka average (unit: lakh^2)' },
      { symbol: 'MAE', meaning: 'Mean Absolute Error — seedhi absolute galti ka average (unit: lakh)' },
      { symbol: 'RMSE', meaning: 'Root Mean Squared Error — MSE ka square root, wapas asli unit (lakh) mein' },
    ],
    stepByStepExplanation: [
      'MSE har jagah smooth aur differentiable hai, isliye Gradient Descent se training ke liye default choice hai.',
      'MAE mein |error| ka graph 0 par V-shape (nukeela kona) banata hai, jahan derivative define nahi hota — GD ko wahan dikkat hoti hai.',
      'RMSE ka unit wahi hota hai jo target y ka (₹ lakh), isliye business ya client ko samjhana aasaan hota hai.',
    ],
    allowCopy: true,
  },
  {
    id: 's7-example-gupta-outlier',
    type: 'example',
    order: 24,
    title: 'Gupta ji ki Vibe ka Residual: Ek Outlier Sab Badal Deta Hai',
    scenario:
      'Pichhle hafte ki line (Keemat = 6 + 0.04 * Size) par 5 flats ka error +1, -1, +1, -1, +1 tha. Tab MSE = 1, MAE = 1, RMSE = 1. Ab Gupta ji ka mandir wala flat jodo: line boli ₹50L, Gupta ji bole ₹60L (error = +10 lakh!).',
    walkthroughMarkdown:
      '1. **5 flats par:** sum of |errors| = 5 → `MAE = 1.0` | sum of squared errors = 5 → `MSE = 1.0` | `RMSE = 1.0`.\n2. **Gupta ji ka 6th flat (+10 error) jodte hi:** total |errors| = 5 + 10 = 15 → `MAE = 15 / 6 = 2.5` (2.5× badha).\n3. **Squared errors total** = 5 + 10² = 5 + 100 = 105 → `MSE = 105 / 6 = 17.5` (seedha 17.5× badha!).\n4. **RMSE** = √17.5 = `4.18 lakh` (~4.2× badha).',
    outcome:
      'Sirf ek outlier ne MSE ko 17.5 guna kar diya kyunki 10 ka square 100 hota hai! Agar data mein outliers hon toh MAE zyada sachchi tasveer dikhata hai.',
  },
  {
    id: 's7-chart-outlier-metrics',
    type: 'chart',
    order: 25,
    title: 'Ek Outlier (Gupta ji ka ₹60L Flat) Ka Asar: MAE vs RMSE vs MSE',
    chartType: 'bar',
    xAxisLabel: 'Metric (After adding +10L outlier; Before = 1.0 for all)',
    yAxisLabel: 'Error Value',
    dataPoints: [
      { label: 'MAE (2.5x)', values: { value: 2.5 } },
      { label: 'RMSE (4.2x)', values: { value: 4.18 } },
      { label: 'MSE (17.5x)', values: { value: 17.5 } },
    ],
    caption: 'Square hone ki wajah se MSE outliers par rocket ki tarah react karta hai.',
  },
  {
    id: 's7-sim-outlier-impact',
    type: 'simulation',
    order: 25,
    preset: 'outlier-impact',
    title: 'Gupta ji ka Price Slider: Dekho MSE Kaise Rocket Banta Hai',
    defaultOutlierPrice: 60,
    caption:
      'Slider ko ₹50L se ₹100L tak kheench ke dekho — MAE dheere badhta hai, jabki MSE aasmaan chhoo leta hai.',
  },
  {
    id: 's7-table-metrics-comparison',
    type: 'table',
    order: 26,
    caption: 'Kaunsa Metric Kab Chunein?',
    columns: ['Metric', 'Pros', 'Cons', 'Best Use Case'],
    rows: [
      ['MSE', 'Har jagah differentiable; smooth convex bowl', 'Outliers se bahut prabhavit; unit square (lakh^2)', 'Model training (Gradient Descent)'],
      ['MAE', 'Outliers se robust; asli unit mein', '0 par nukeela kona (non-differentiable)', 'Outlier-heavy data ki reporting'],
      ['RMSE', 'Asli unit (₹ lakh) mein; bade errors pakadta hai', 'Outliers se prabhavit hota hai', 'Stakeholders ko error batane ke liye'],
    ],
  },
  {
    id: 's7-banter-gupta-square',
    type: 'banter',
    order: 27,
    speaker: 'salim',
    text: 'Toh Gupta ji ki vibe ka residual tha ₹10 lakh... aur MSE mein ban gaya 100. Bhagwan ka aashirwaad, square hoke!',
    reactionEmoji: '🙏',
  },
  {
    id: 's7-summary-episode-7',
    type: 'summary',
    order: 28,
    title: 'Aaj Shyam Ne Salim Ko Kya Sikhaya?',
    points: [
      'Cost Function J(theta) batata hai line kitni galat hai: J = (1 / 2m) * sum(h_theta(x) - y)^2.',
      'Residuals ka square karte hain taaki + aur - cancel na hon aur badi galti ko badi saza mile.',
      'Linear regression ki squared error cost convex (katori jaisi) hai — sirf ek Global Minimum hota hai.',
      'Gradient Descent: dhalaan (gradient) dekho, ulti taraf kadam lo, aur parameters ko simultaneously update karo.',
      'Learning rate alpha: bahut bada toh diverge, bahut chhota toh slow; sahi alpha par minimum ke paas kadam khud chhote ho jaate hain.',
      'Convergence tab hota hai jab cost aur parameters badalna band kar dein.',
      'Training mein MSE default hai (smooth), jabki reporting mein RMSE (asli unit) ya MAE (outlier-robust) use hota hai.',
    ],
  },
  {
    id: 's7-quiz-chai-break',
    type: 'quiz',
    order: 29,
    title: 'Chai Break Quiz ☕',
    questions: [
      {
        id: 's7q1',
        questionType: 'short-answer',
        prompt: 'Data points (1, 2) aur (2, 4) hain (m = 2). Agar theta_0 = 0 aur theta_1 = 1 ho, toh Cost J kitna hoga?',
        acceptableAnswers: ['1.25', '1.250'],
        explanation: 'Predictions hain 1 aur 2. Errors: (1 - 2) = -1, (2 - 4) = -2. J = (1 / (2*2)) * ((-1)^2 + (-2)^2) = (1/4) * (1 + 4) = 5/4 = 1.25.',
      },
      {
        id: 's7q2',
        questionType: 'multiple-choice',
        prompt: 'Kisi point par gradient dJ/dtheta_1 = -3 hai aur learning rate alpha = 0.1 hai. Update ke baad theta_1 kya karega?',
        options: [
          { id: 'a', text: '0.3 se ghatega (decrease)' },
          { id: 'b', text: '0.3 se badhega (increase)' },
          { id: 'c', text: 'Wahi rahega (no change)' },
          { id: 'd', text: 'Zero ho jaayega' },
        ],
        correctOptionId: 'b',
        explanation: 'theta_1 := theta_1 - alpha * (-3) = theta_1 + 0.3. Negative slope ka matlab minimum right side mein hai, isliye theta_1 badhega.',
      },
      {
        id: 's7q3',
        questionType: 'multiple-choice',
        prompt: 'Training ke dauraan har iteration par Cost J badhti hi ja rahi hai. Sabse pehle kya check karoge?',
        options: [
          { id: 'a', text: 'Data mein aur rows add karna' },
          { id: 'b', text: 'Learning rate alpha kam karna (shyad GD diverge kar raha hai)' },
          { id: 'c', text: 'alpha ko 10x bada karna' },
          { id: 'd', text: 'Intercept ko delete karna' },
        ],
        correctOptionId: 'b',
        explanation: 'Jab cost har step par badhe, toh learning rate bahut bada hai aur Gradient Descent katori ke upar se kood ke diverge kar raha hai.',
      },
      {
        id: 's7q4',
        questionType: 'multiple-choice',
        prompt: 'Data mein kuch bade outliers hain, aur model ki performance stakeholders ko batani hai. Kaunsa metric sabse behtar hai?',
        options: [
          { id: 'a', text: 'MSE' },
          { id: 'b', text: 'MAE' },
          { id: 'c', text: 'R-squared sirf' },
          { id: 'd', text: 'Squared Residual Sum' },
        ],
        correctOptionId: 'b',
        explanation: 'MAE (Mean Absolute Error) outliers ko square nahi karta isliye unse kam prabhavit hota hai, aur asli unit mein report hota hai.',
      },
    ],
  },
  {
    id: 's7-homework-episode-7',
    type: 'homework',
    order: 30,
    dueLabel: 'Agle Sunday subah tak',
    difficulty: 'medium',
    tasks: [
      'Apne pichhle 5 din ka "kitne baje sone ka plan tha" vs "asal mein kitne baje soye" likho (ghanton mein).',
      'Har din ka residual nikaalo, aur unka MAE aur MSE calculate karo.',
      'Comments mein batao: tumhara biggest residual kis din tha, aur MSE ne us ek raat ko kitni saza di! 😄',
    ],
  },
  {
    id: 's7-dialogue-teaser',
    type: 'dialogue',
    order: 31,
    lines: [
      { id: 'e7d30', speaker: 'salim', text: 'Agli baar meri class. Kohra bhi chhant gaya, ab neeche chalte hain.', emphasis: 'none', displayOrder: 0 },
      { id: 'e7d31', speaker: 'shyam', text: 'Kya padhayega?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e7d32',
        speaker: 'salim',
        text: 'Aaj tune har kadam lene se pehle saare m points ko dekha. Par agar data mein 1 crore points hon? Har ek kadam ke liye 1 crore baar hisaab lagayega?',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e7d33', speaker: 'shyam', text: '...Usme toh ek step mein hi shaam ho jaayegi.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e7d34',
        speaker: 'salim',
        text: 'Isliye agle Sunday: Gradient Descent ke teen bhai-behen — Batch, Mini-Batch, aur Stochastic. Aur ek aisa formula jo bina pahaad utre seedha tali pe pahuncha de!',
        emphasis: 'bold',
        displayOrder: 4,
      },
      { id: 'e7d35', speaker: 'shyam', text: 'Bina pahaad utre? Kaise?', emphasis: 'none', displayOrder: 5 },
      { id: 'e7d36', speaker: 'salim', text: 'Seedha Helicopter (Normal Equation) se.', emphasis: 'none', displayOrder: 6 },
      { id: 'e7d37', speaker: 'shyam', text: 'Aur mere ₹500?', emphasis: 'none', displayOrder: 7 },
      { id: 'e7d38', speaker: 'salim', text: 'Unka gradient zero hai, bhai. Hilenge hi nahi.', emphasis: 'none', displayOrder: 8 },
    ],
  },
  {
    id: 's7-teaser-next-episode',
    type: 'teaser',
    order: 32,
    nextEpisodeTitle: 'Pahaad Utarne ke Teen Tareeke, aur Ek Helicopter',
    nextEpisodeSlug: toSlug('Pahaad Utarne Ke Teen Tareeke Aur Ek Helicopter'),
    teaserText:
      'Agle Sunday: Batch, Mini-Batch aur Stochastic Gradient Descent — aur Normal Equation ka seedha helicopter shortcut!',
  },
];

/**
 * Episode 7 (English version) — "Counting the Mistakes: Cost Function & Gradient Descent".
 */
const episode7ContentBlocksEn: ContentBlock[] = [
  {
    id: 's7-en-scene-mandir-fog',
    type: 'scene',
    order: 0,
    sessionLabel: 'Sunday Session #07 · Module 3 · Episode 7',
    sceneTitle: 'Hilltop Temple & The Fog Maze',
    location: 'Hilltop temple on the outskirts of town',
    time: 'Sunday, 7:30 AM',
    ambientDescription:
      'Both friends climbed 400 steps early in the morning. Prayers are done, sweet prasad is eaten — and suddenly a thick blanket of fog rolls in so dense you cannot see two steps ahead.',
    backgroundTheme: 'balcony-morning',
    transitionStyle: 'fade',
  },
  {
    id: 's7-en-narration-intro',
    type: 'narration',
    order: 1,
    tone: 'scene-setting',
    bodyMarkdown:
      'Last Sunday, Salim defeated Gupta ji\'s "vibe-based" apartment pricing with a straight line of Linear Regression. Before leaving, Shyam dropped a sharp question: **"How does the model actually know which line is the best one?"** This Sunday at 7:30 AM, on a fog-covered hilltop, Shyam is here to settle that debt.',
  },
  {
    id: 's7-en-dialogue-fog-opening',
    type: 'dialogue',
    order: 2,
    lines: [
      {
        id: 'e7d1-en',
        speaker: 'salim',
        text: 'Dude Shyam, you dragged me up 400 stairs at 6 AM. Now the fog is so thick we cannot see a thing. How are we getting down?',
        stageDirection: 'rubbing his hands in the chilly breeze',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e7d2-en',
        speaker: 'shyam',
        text: 'Simple. Close your eyes.',
        emphasis: 'bold',
        displayOrder: 1,
      },
      {
        id: 'e7d3-en',
        speaker: 'salim',
        text: 'Have you lost it? I already cannot see anything!',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e7d4-en',
        speaker: 'shyam',
        text: 'Then what difference does it make? Eyes open or shut, visibility is zero. By the way, who is the teacher today?',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e7d5-en',
        speaker: 'salim',
        text: 'You.',
        stageDirection: 'letting out a long sigh',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e7d6-en',
        speaker: 'shyam',
        text: 'Then listen up. Today we learn how to walk down a mountain in complete fog — and settle the score on Gupta ji\'s "vibe." Topic: Cost Function and Gradient Descent.',
        emphasis: 'bold',
        displayOrder: 5,
      },
    ],
  },
  {
    id: 's7-en-banter-prasad',
    type: 'banter',
    order: 3,
    speaker: 'salim',
    text: 'I came here for free temple prasad, and he turned a 7:30 AM hilltop into a Calculus lecture.',
    reactionEmoji: '🌫️',
  },
  {
    id: 's7-en-divider-cost-function',
    type: 'divider',
    order: 4,
    style: 'chai-cup',
    label: '1. Cost Function: The Price of Being Wrong',
  },
  {
    id: 's7-en-dialogue-cost-intro',
    type: 'dialogue',
    order: 5,
    lines: [
      {
        id: 'e7d7-en',
        speaker: 'shyam',
        text: 'First, last week\'s question. You said we want "the best line." Best by what measure?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e7d8-en',
        speaker: 'salim',
        text: 'The one that passes closest to all the data points.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e7d9-en',
        speaker: 'shyam',
        text: 'How close? How do you measure it?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e7d10-en',
        speaker: 'salim',
        text: 'Using residuals! Actual price minus predicted price.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e7d11-en',
        speaker: 'shyam',
        text: 'Exactly. Compute the error for every point and combine them into one single score. That score is the Cost Function.',
        conceptRef: 'cost-function-en',
        emphasis: 'bold',
        displayOrder: 4,
      },
      {
        id: 'e7d12-en',
        speaker: 'salim',
        text: 'Cost like a price tag? Like my cutting chai bill?',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e7d13-en',
        speaker: 'shyam',
        text: 'Yes, the price of mistakes. Worse the line, higher the cost. We want the line with the lowest possible cost.',
        emphasis: 'none',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's7-en-confusion-residual-sum',
    type: 'confusion',
    order: 6,
    misconception: 'Salim\'s idea: "Just add up all the residuals directly — that gives the total error!"',
    clarification:
      'If one point has an error of +5 and another has -5, adding them gives 0! The line would look 100% perfect even though it is wrong on both points. That is why we square every error: negatives become positive, and large errors get punished much more heavily.',
    relatedConceptRef: 'cost-function-en',
  },
  {
    id: 's7-en-formula-cost-function',
    type: 'formula',
    order: 7,
    title: "Shyam's Blackboard: Squared Error Cost Function",
    formula: '{J}({θ}_0, {θ}_1) = (1 / 2{m}) · Σ ({h}_{θ}({x}^(i)) − {y}^(i))^2',
    variables: [
      { symbol: 'J(theta_0, theta_1)', meaning: 'Cost function — one number summarizing how wrong the entire line is' },
      { symbol: 'm', meaning: 'Total number of training data points' },
      { symbol: 'h_theta(x^(i))', meaning: 'Model\'s predicted value for the i-th data point' },
      { symbol: 'y^(i)', meaning: 'Actual (true) value for the i-th data point' },
      { symbol: '1 / (2m)', meaning: '1/m averages the error; the extra 1/2 cancels the exponent 2 when taking derivatives' },
    ],
    stepByStepExplanation: [
      'For each point i, compute prediction minus actual: (h_theta(x^(i)) - y^(i)).',
      'Square that error so positive and negative mistakes never cancel each other out.',
      'Sum the squared errors across all m points and divide by m to get the average.',
      'The extra 1/2 is purely for cleaner calculus — it does not change where the minimum is.',
      'Goal: find the values of theta_0 and theta_1 that minimize J(theta_0, theta_1).',
    ],
    numericalExample:
      'If 2 points have errors +2 and -2 (m = 2): J = (1 / 4) * (2^2 + (-2)^2) = (1 / 4) * 8 = 2.0.',
    allowCopy: true,
  },
  {
    id: 's7-en-dialogue-three-lines',
    type: 'dialogue',
    order: 8,
    lines: [
      {
        id: 'e7d14-en',
        speaker: 'salim',
        text: 'The formula makes sense, but how does it form a bowl? Plug in some real numbers.',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e7d15-en',
        speaker: 'shyam',
        text: 'Suppose we have 3 simple points: (1, 1), (2, 2), (3, 3). To keep it simple, fix theta_0 = 0 and test different values of theta_1.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e7d16-en',
        speaker: 'salim',
        text: 'If theta_1 = 1, predictions are 1, 2, 3 — an exact match! Cost = 0.',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e7d17-en',
        speaker: 'shyam',
        text: 'Spot on. With theta_1 = 0.5, predictions are 0.5, 1, 1.5 — cost is 0.58. With theta_1 = 0, predictions are 0, 0, 0 — cost jumps to 2.33! And at theta_1 = 1.5, it rises back to 0.58.',
        emphasis: 'none',
        displayOrder: 3,
      },
    ],
  },
  {
    id: 's7-en-table-cost-bowl',
    type: 'table',
    order: 9,
    caption: 'Symmetry of Cost J(theta_1) across different slopes',
    columns: ['Slope (theta_1)', 'Predictions for (1,2,3)', 'Cost J(theta_1)', 'Status'],
    rows: [
      ['0.0', '0, 0, 0', '2.33', 'Very high error'],
      ['0.5', '0.5, 1.0, 1.5', '0.58', 'Moderate error'],
      ['1.0', '1.0, 2.0, 3.0', '0.00', 'Global Minimum (Best fit!)'],
      ['1.5', '1.5, 3.0, 4.5', '0.58', 'Error rises again'],
      ['2.0', '2.0, 4.0, 6.0', '2.33', 'Very high error'],
    ],
    note: 'Notice how the cost rises symmetrically on both sides of theta_1 = 1 — forming a smooth convex bowl.',
  },
  {
    id: 's7-en-chart-cost-bowl',
    type: 'chart',
    order: 10,
    title: 'Cost Function Bowl: J(theta_1) vs theta_1',
    chartType: 'line',
    xAxisLabel: 'Slope (theta_1)',
    yAxisLabel: 'Cost J(theta_1)',
    dataPoints: [
      { label: '0.0', values: { theta1: 0.0, cost: 2.33 } },
      { label: '0.25', values: { theta1: 0.25, cost: 1.31 } },
      { label: '0.5', values: { theta1: 0.5, cost: 0.58 } },
      { label: '0.75', values: { theta1: 0.75, cost: 0.15 } },
      { label: '1.0', values: { theta1: 1.0, cost: 0.0 } },
      { label: '1.25', values: { theta1: 1.25, cost: 0.15 } },
      { label: '1.5', values: { theta1: 1.5, cost: 0.58 } },
      { label: '1.75', values: { theta1: 1.75, cost: 1.31 } },
      { label: '2.0', values: { theta1: 2.0, cost: 2.33 } },
    ],
    caption: 'Look at that: the bowl has only one bottom (theta_1 = 1, J = 0). That is the Global Minimum.',
  },
  {
    id: 's7-en-concept-global-minimum',
    type: 'concept',
    order: 11,
    anchorId: 'cost-function-en',
    conceptName: 'Cost Function & Global Minimum (Convex Bowl)',
    simpleDefinition:
      'Linear Regression\'s Squared Error Cost Function is always convex — shaped like a smooth bowl with a single lowest point (Global Minimum).',
    technicalDefinition:
      'J(theta) = (1/2m) * sum((h_theta(x^(i)) - y^(i))^2) is a convex quadratic function. Squaring ensures positive and negative residuals do not cancel out and penalizes larger errors quadratically.',
    realWorldExample:
      'Deep Neural Networks have bumpy landscapes with many hills and valleys (local minima), so models can get stuck. Linear Regression is one smooth bowl: no matter where you drop a marble, it rolls down to the exact same bottom.',
    relatedTerms: ['Squared Error', 'Convexity', 'Global Minimum', 'Residual'],
    bookmarkable: true,
  },
  {
    id: 's7-en-divider-gradient-descent',
    type: 'divider',
    order: 12,
    style: 'scene-break',
    label: '2. Gradient Descent: Descending a Foggy Mountain',
  },
  {
    id: 's7-en-dialogue-gd-discovery',
    type: 'dialogue',
    order: 13,
    lines: [
      {
        id: 'e7d18-en',
        speaker: 'shyam',
        text: 'Back to the fog problem. You cannot see a thing. How do you get down the hill?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e7d19-en',
        speaker: 'salim',
        text: 'I will feel the ground with my foot. Whichever direction slopes downward, I take one small step that way.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e7d20-en',
        speaker: 'shyam',
        text: 'And then?',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e7d21-en',
        speaker: 'salim',
        text: 'Feel the slope again, take another step. Repeat until the ground feels completely flat.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e7d22-en',
        speaker: 'shyam',
        text: 'Congratulations! You just invented Gradient Descent.',
        conceptRef: 'gradient-descent-en',
        emphasis: 'bold',
        displayOrder: 4,
      },
      {
        id: 'e7d23-en',
        speaker: 'salim',
        text: 'That\'s it? Why do people make it sound so intimidating?',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e7d24-en',
        speaker: 'shyam',
        text: 'Feeling the slope with your foot = Gradient (derivative). Stepping downhill = Descent. Put them together: Gradient Descent.',
        emphasis: 'none',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's7-en-formula-gd-update',
    type: 'formula',
    order: 14,
    title: "Shyam's Blackboard: Gradient Descent Update Rule",
    formula: '{θ}_j := {θ}_j − {α} · ∂{J} / ∂{θ}_j   (j = 0, 1)',
    variables: [
      { symbol: 'theta_j', meaning: 'Parameter being updated (theta_0 or theta_1)' },
      { symbol: 'alpha', meaning: 'Learning Rate — controls how big each step is' },
      { symbol: 'dJ / dtheta_j', meaning: 'Gradient — the slope of the cost bowl at that point' },
    ],
    stepByStepExplanation: [
      'Start with random initial values for theta_0 and theta_1 (e.g., 0, 0).',
      'Compute partial derivatives: dJ/dtheta_0 = (1/m) * sum(h_theta(x^(i)) - y^(i)), and dJ/dtheta_1 = (1/m) * sum((h_theta(x^(i)) - y^(i)) * x^(i)).',
      'The minus sign ensures we always move opposite to the upward slope (downhill).',
      'If slope is positive (+), theta decreases (moves left); if slope is negative (-), theta - alpha(-) = theta + alpha(+) increases (moves right).',
      'CRITICAL: Update theta_0 and theta_1 SIMULTANEOUSLY using their old values (compute temp0 and temp1 first, then assign both).',
    ],
    allowCopy: true,
  },
  {
    id: 's7-en-exam-tip-simultaneous',
    type: 'examTip',
    order: 15,
    importance: 'high',
    tip: 'Interview & Bug Alert (Simultaneous Update): Never update theta_0 first and immediately plug that new theta_0 into the dJ/dtheta_1 calculation! Always compute temp0 and temp1 from the old values first, then update both together.',
  },
  {
    id: 's7-en-divider-learning-rate',
    type: 'divider',
    order: 16,
    style: 'chai-cup',
    label: '3. Learning Rate (alpha): Step Size Matters',
  },
  {
    id: 's7-en-dialogue-learning-rate',
    type: 'dialogue',
    order: 17,
    lines: [
      {
        id: 'e7d25-en',
        speaker: 'shyam',
        text: 'Remember the fog. If you feel the slope and take a giant leap instead of a small step, what happens?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e7d26-en',
        speaker: 'salim',
        text: 'Straight into a ditch! Or I overshoot right up the opposite wall of the bowl.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e7d27-en',
        speaker: 'shyam',
        text: 'Exactly! You jump over the bottom, land higher on the other side, and bounce even higher. That is Divergence — you never reach the minimum.',
        emphasis: 'bold',
        displayOrder: 2,
      },
      {
        id: 'e7d28-en',
        speaker: 'salim',
        text: 'And if I take tiny, ant-sized steps?',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e7d29-en',
        speaker: 'shyam',
        text: 'You will reach the bottom... sometime next Sunday.',
        emphasis: 'none',
        displayOrder: 4,
      },
    ],
  },
  {
    id: 's7-en-table-learning-rates',
    type: 'table',
    order: 18,
    caption: 'Effect of three Learning Rates starting from theta_1 = 0 on (1,1), (2,2), (3,3)',
    columns: ['Step', 'alpha = 0.01 (Too Small)', 'alpha = 0.1 (Just Right)', 'alpha = 1.0 (Diverges!)'],
    rows: [
      ['1', '0.047', '0.467', '4.67'],
      ['2', '0.091', '0.716', '-12.44'],
      ['3', '0.134', '0.848', '50.30'],
      ['4', '0.174', '0.919', '-179.75'],
      ['5', '0.213', '0.957', '663.76'],
      ['6', '0.249', '0.977', '-2429.13'],
    ],
    note: 'Notice that with alpha = 0.1, steps naturally shrink (0.467 -> 0.249 -> 0.132...) because the slope flattens near the bottom — built-in braking!',
  },
  {
    id: 's7-en-chart-gd-convergence',
    type: 'chart',
    order: 19,
    title: 'Gradient Descent Convergence (alpha = 0.1): Step-by-Step toward theta_1 = 1.0',
    chartType: 'line',
    xAxisLabel: 'Iteration Step',
    yAxisLabel: 'Slope (theta_1)',
    dataPoints: [
      { label: 'Step 0', values: { step: 0, theta1: 0.0 } },
      { label: 'Step 1', values: { step: 1, theta1: 0.467 } },
      { label: 'Step 2', values: { step: 2, theta1: 0.716 } },
      { label: 'Step 3', values: { step: 3, theta1: 0.848 } },
      { label: 'Step 4', values: { step: 4, theta1: 0.919 } },
      { label: 'Step 5', values: { step: 5, theta1: 0.957 } },
      { label: 'Step 6', values: { step: 6, theta1: 0.977 } },
    ],
    caption: 'Big strides at first, then smaller and smaller steps as it smoothly flattens out toward theta_1 = 1.0.',
  },
  {
    id: 's7-en-sim-gradient-descent',
    type: 'simulation',
    order: 19,
    preset: 'gradient-descent',
    title: 'Try It Yourself: Foggy Mountain Gradient Descent Simulator',
    defaultLearningRate: 0.1,
    defaultInitialTheta1: 0,
    maxSteps: 40,
    caption:
      'Hit Play or click the α = 1.0 preset to watch the ball overshoot and diverge off the bowl!',
  },
  {
    id: 's7-en-concept-learning-rate',
    type: 'concept',
    order: 20,
    anchorId: 'gradient-descent-en',
    conceptName: 'Learning Rate (alpha) & Convergence',
    simpleDefinition:
      'The learning rate (alpha) is a hyperparameter we choose before training. It controls how big each Gradient Descent step is and how quickly we converge.',
    technicalDefinition:
      'theta_j := theta_j - alpha * (dJ / dtheta_j). Too large alpha causes divergence; too small alpha slows convergence. Convergence is reached when |J_old - J_new| < 0.001.',
    realWorldExample:
      'Near the bottom, the slope approaches 0, so steps shrink automatically. And remember Feature Scaling from Module 2? Scaled features make the bowl round so Gradient Descent marches straight to the bottom instead of zig-zagging!',
    relatedTerms: ['Hyperparameter', 'Divergence', 'Convergence', 'Feature Scaling'],
    bookmarkable: true,
  },
  {
    id: 's7-en-flashback-andha-bhainsa',
    type: 'flashback',
    order: 21,
    dateBadge: 'Childhood · Lane No. 4',
    title: 'Blindman\'s Buff & The Gutter Global Minimum',
    entryAnimation: 'page-turn',
    bodyMarkdown:
      'Back in Lane No. 4, whenever they played **Blindman\'s Buff**, Shyam used to tie the blindfold on Salim.\n\n**Salim:** "And every single time, I walked straight into the street gutter!"\n\n**Shyam:** "Because you always followed the downward slope."\n\n**Salim:** "Because you kept yelling the wrong gradient — left, left!"\n\n**Shyam:** "That was a noisy gradient. Yet you still ended up in the exact same gutter every time."\n\n**Salim:** *(proudly)* "Because that gutter is my global minimum."',
  },
  {
    id: 's7-en-divider-metrics',
    type: 'divider',
    order: 22,
    style: 'scene-break',
    label: '4. MSE vs MAE vs RMSE: Three Ways to Measure Error',
  },
  {
    id: 's7-en-formula-metrics',
    type: 'formula',
    order: 23,
    title: "Shyam's Blackboard: MSE, MAE, and RMSE",
    formula: '{MSE} = (1 / {m}) · Σ ({y}_i − {ŷ}_i)^2   |   {MAE} = (1 / {m}) · Σ |{y}_i − {ŷ}_i|   |   {RMSE} = √{MSE}',
    variables: [
      { symbol: 'MSE', meaning: 'Mean Squared Error — average of squared errors (unit: lakh^2)' },
      { symbol: 'MAE', meaning: 'Mean Absolute Error — average of absolute errors (unit: lakh)' },
      { symbol: 'RMSE', meaning: 'Root Mean Squared Error — square root of MSE, back in original units (lakh)' },
    ],
    stepByStepExplanation: [
      'MSE is smooth and differentiable everywhere, making it the default choice for Gradient Descent training.',
      'MAE has a sharp V-shaped corner at 0 where the derivative is undefined — which makes Gradient Descent tricky.',
      'RMSE shares the exact same unit as target y (₹ lakh), making it intuitive to report to clients or managers.',
    ],
    allowCopy: true,
  },
  {
    id: 's7-en-example-gupta-outlier',
    type: 'example',
    order: 24,
    title: 'Gupta ji\'s "Vibe" Residual: One Outlier Changes Everything',
    scenario:
      'On last week\'s line (Price = 6 + 0.04 * Size), the 5 flats had errors of +1, -1, +1, -1, +1. So MSE = 1, MAE = 1, RMSE = 1. Now add Gupta ji\'s temple-view flat: the line predicts ₹50L, Gupta ji quotes ₹60L (error = +10 lakh!).',
    walkthroughMarkdown:
      '1. **On the 5 flats:** sum of |errors| = 5 → `MAE = 1.0` | sum of squared errors = 5 → `MSE = 1.0` | `RMSE = 1.0`.\n2. **Adding Gupta ji\'s 6th flat (+10 error):** total |errors| = 5 + 10 = 15 → `MAE = 15 / 6 = 2.5` (up 2.5×).\n3. **Total squared errors** = 5 + 10² = 5 + 100 = 105 → `MSE = 105 / 6 = 17.5` (jumps 17.5×!).\n4. **RMSE** = √17.5 = `4.18 lakh` (~4.2× increase).',
    outcome:
      'A single outlier multiplied MSE by 17.5x because squaring 10 turns it into 100! When your dataset has outliers, MAE gives a much fairer picture.',
  },
  {
    id: 's7-en-chart-outlier-metrics',
    type: 'chart',
    order: 25,
    title: 'Impact of One Outlier (Gupta ji\'s ₹60L Flat): MAE vs RMSE vs MSE',
    chartType: 'bar',
    xAxisLabel: 'Metric (After +10L outlier; Before = 1.0 for all)',
    yAxisLabel: 'Error Value',
    dataPoints: [
      { label: 'MAE (2.5x)', values: { value: 2.5 } },
      { label: 'RMSE (4.2x)', values: { value: 4.18 } },
      { label: 'MSE (17.5x)', values: { value: 17.5 } },
    ],
    caption: 'Because errors are squared, MSE skyrockets in the presence of outliers.',
  },
  {
    id: 's7-en-sim-outlier-impact',
    type: 'simulation',
    order: 25,
    preset: 'outlier-impact',
    title: 'Gupta ji\'s Price Slider: Watch MSE Skyrocket',
    defaultOutlierPrice: 60,
    caption:
      'Drag the flat quote from ₹50L to ₹100L — MAE barely budges while MSE explodes quadratically.',
  },
  {
    id: 's7-en-table-metrics-comparison',
    type: 'table',
    order: 26,
    caption: 'Which Metric Should You Pick?',
    columns: ['Metric', 'Pros', 'Cons', 'Best Use Case'],
    rows: [
      ['MSE', 'Differentiable everywhere; smooth convex bowl', 'Heavily sensitive to outliers; squared units (lakh^2)', 'Model training (Gradient Descent)'],
      ['MAE', 'Robust to outliers; original units', 'Sharp corner at 0 (not differentiable)', 'Reporting when data has outliers'],
      ['RMSE', 'Original units (₹ lakh); flags big errors', 'Sensitive to outliers', 'Communicating error to stakeholders'],
    ],
  },
  {
    id: 's7-en-banter-gupta-square',
    type: 'banter',
    order: 27,
    speaker: 'salim',
    text: 'So Gupta ji\'s vibe residual was ₹10 lakh... and in MSE it became 100. God\'s blessings, squared!',
    reactionEmoji: '🙏',
  },
  {
    id: 's7-en-summary-episode-7',
    type: 'summary',
    order: 28,
    title: 'What Shyam Taught Salim Today',
    points: [
      'Cost Function J(theta) measures how wrong a line is: J = (1 / 2m) * sum(h_theta(x) - y)^2.',
      'We square residuals so + and - errors do not cancel out and big errors are penalized more.',
      'Linear Regression\'s squared error cost is convex (bowl-shaped): guaranteed to have a single Global Minimum.',
      'Gradient Descent: check the slope (gradient), step downhill, and update parameters simultaneously.',
      'Learning rate alpha: too big -> diverges; too small -> slow; right size -> steps shrink naturally near the bottom.',
      'Convergence occurs when cost and parameters stop changing meaningfully.',
      'MSE is great for training (smooth), while RMSE (original units) and MAE (outlier-robust) shine for reporting.',
    ],
  },
  {
    id: 's7-en-quiz-chai-break',
    type: 'quiz',
    order: 29,
    title: 'Chai Break Quiz ☕',
    questions: [
      {
        id: 's7q1-en',
        questionType: 'short-answer',
        prompt: 'Given points (1, 2) and (2, 4) (m = 2), if theta_0 = 0 and theta_1 = 1, what is the Cost J?',
        acceptableAnswers: ['1.25', '1.250'],
        explanation: 'Predictions are 1 and 2. Errors: (1 - 2) = -1, (2 - 4) = -2. J = (1 / (2*2)) * ((-1)^2 + (-2)^2) = (1/4) * (1 + 4) = 5/4 = 1.25.',
      },
      {
        id: 's7q2-en',
        questionType: 'multiple-choice',
        prompt: 'At a certain point, gradient dJ/dtheta_1 = -3 and learning rate alpha = 0.1. What happens to theta_1 after one update?',
        options: [
          { id: 'a', text: 'Decreases by 0.3' },
          { id: 'b', text: 'Increases by 0.3' },
          { id: 'c', text: 'Stays unchanged' },
          { id: 'd', text: 'Becomes zero' },
        ],
        correctOptionId: 'b',
        explanation: 'theta_1 := theta_1 - alpha * (-3) = theta_1 + 0.3. A negative slope means the minimum is to the right, so theta_1 increases.',
      },
      {
        id: 's7q3-en',
        questionType: 'multiple-choice',
        prompt: 'During training, Cost J keeps increasing at every iteration. What should you check first?',
        options: [
          { id: 'a', text: 'Add more rows to the dataset' },
          { id: 'b', text: 'Decrease the learning rate alpha (GD is likely diverging)' },
          { id: 'c', text: 'Increase alpha by 10x' },
          { id: 'd', text: 'Remove the intercept term' },
        ],
        correctOptionId: 'b',
        explanation: 'When cost climbs every step, the learning rate is too large and Gradient Descent is overshooting the bowl and diverging.',
      },
      {
        id: 's7q4-en',
        questionType: 'multiple-choice',
        prompt: 'Your dataset has several large outliers, and you need to report model accuracy to stakeholders. Which metric is best?',
        options: [
          { id: 'a', text: 'MSE' },
          { id: 'b', text: 'MAE' },
          { id: 'c', text: 'R-squared only' },
          { id: 'd', text: 'Sum of squared residuals' },
        ],
        correctOptionId: 'b',
        explanation: 'MAE (Mean Absolute Error) does not square errors, so it is far less distorted by outliers while staying in the original units.',
      },
    ],
  },
  {
    id: 's7-en-homework-episode-7',
    type: 'homework',
    order: 30,
    dueLabel: 'Before next Sunday morning',
    difficulty: 'medium',
    tasks: [
      'Write down your planned bedtime vs. actual bedtime (in hours) for the last 5 days.',
      'Calculate the residual for each day, then compute both MAE and MSE.',
      'Drop in the comments: which day had your biggest residual, and how badly did MSE punish that one late night? 😄',
    ],
  },
  {
    id: 's7-en-dialogue-teaser',
    type: 'dialogue',
    order: 31,
    lines: [
      { id: 'e7d30-en', speaker: 'salim', text: 'Next week is my turn to teach. The fog has cleared too — let\'s head down.', emphasis: 'none', displayOrder: 0 },
      { id: 'e7d31-en', speaker: 'shyam', text: 'What are you teaching?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e7d32-en',
        speaker: 'salim',
        text: 'Today you scanned all m points before taking a single step. What if there are 10 million points? Will you sum 10 million rows before every single step?',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e7d33-en', speaker: 'shyam', text: '...One step would take until evening.', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e7d34-en',
        speaker: 'salim',
        text: 'That is why next Sunday we cover Gradient Descent\'s three siblings — Batch, Mini-Batch, and Stochastic. Plus a formula that skips the hike altogether!',
        emphasis: 'bold',
        displayOrder: 4,
      },
      { id: 'e7d35-en', speaker: 'shyam', text: 'Skips the hike? How?', emphasis: 'none', displayOrder: 5 },
      { id: 'e7d36-en', speaker: 'salim', text: 'By helicopter — the Normal Equation.', emphasis: 'none', displayOrder: 6 },
      { id: 'e7d37-en', speaker: 'shyam', text: 'And what about my ₹500?', emphasis: 'none', displayOrder: 7 },
      { id: 'e7d38-en', speaker: 'salim', text: 'Its gradient is zero, buddy. It is not moving.', emphasis: 'none', displayOrder: 8 },
    ],
  },
  {
    id: 's7-en-teaser-next-episode',
    type: 'teaser',
    order: 32,
    nextEpisodeTitle: 'Three Ways Down the Mountain, and a Helicopter',
    nextEpisodeSlug: toSlug('Pahaad Utarne Ke Teen Tareeke Aur Ek Helicopter'),
    teaserText:
      'Next Sunday: Batch, Mini-Batch, and Stochastic Gradient Descent — plus the Normal Equation helicopter shortcut!',
  },
];

/**
 * Episode 8 — "Pahaad Utarne ke Teen Tareeke, aur Ek Helicopter".
 * Module 3, Episode 8: Salim teaches Shyam.
 * Covers Batch/Stochastic/Mini-Batch GD, Multiple-feature GD numerical (Dr. Mehra),
 * Normal Equation (closed-form solution) + Halwai example, and Linear Regression assumptions.
 */
const episode8ContentBlocks: ContentBlock[] = [
  {
    id: 's8-scene-shaadi-chhat',
    type: 'scene',
    order: 0,
    sessionLabel: 'Sunday Session #08 · Module 3 · Episode 8',
    sceneTitle: 'Shaadi Ki Chhat, Halwai Ki Kadhai Aur Dr. Mehra',
    location: 'Shyam ke ghar ki chhat, Bhaiya ki shaadi se teen din pehle',
    time: 'Sunday, 11:00 AM',
    ambientDescription:
      'Chhat par halwai ki bhatti lagi hai. Badi kadhai mein garma-garam boondi chhan rahi hai aur 500 laddoo bandhne hain. Neeche aangan mein Dr. Mehra (Mausi ke devar) poore khandaan ka BP check kar rahe hain, kyunki Mummy ka order hai: "Shaadi mein koi behosh nahi hona chahiye." Salim ke haath mein laddoo hai — aur ye uska teesra hai.',
    backgroundTheme: 'balcony-morning',
    transitionStyle: 'fade',
  },
  {
    id: 's8-narration-intro',
    type: 'narration',
    order: 1,
    tone: 'scene-setting',
    bodyMarkdown:
      'Pichhle Sunday Shyam ne kohre mein pahaad utarne ka tareeka — **Gradient Descent** — sikhaya tha. Lekin har ek kadam ke liye poore dataset ko ghumna bade data par bahut slow padta hai. Aaj shaadi ke laddoo chakhte hue Salim teen naye raaste batayega — aur ek seedha **Helicopter**.',
  },
  {
    id: 's8-dialogue-laddoo-opening',
    type: 'dialogue',
    order: 2,
    lines: [
      {
        id: 'e8d1',
        speaker: 'shyam',
        text: 'Abe, ye laddoo mehmaanon ke liye hain! Teen kha chuka hai tu.',
        stageDirection: 'laddoo ka dabba Salim ke haath se kheenchne ki koshish karte hue',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d2',
        speaker: 'salim',
        text: 'Main bhi toh mehmaan hoon.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e8d3',
        speaker: 'shyam',
        text: 'Tu ghar ka hai, nalayak.',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e8d4',
        speaker: 'salim',
        text: 'Toh ghar ke laddoo pe pehla haq mera! Waise aaj teacher kaun hai?',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e8d5',
        speaker: 'shyam',
        text: 'Tu. Par jaldi padha, Mummy ne mujhe tent wale ka hisaab dekhne bheja hai.',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e8d6',
        speaker: 'salim',
        text: 'Bilkul. Aur aaj ka topic halwai ji ne khud tayyar kar diya hai! Pichhle hafte pahaad utarte waqt har kadam se pehle tune kya kiya?',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e8d7',
        speaker: 'shyam',
        text: 'Saare data points ki galti dekhi, average gradient nikaala, phir ek kadam liya.',
        emphasis: 'none',
        displayOrder: 6,
      },
      {
        id: 'e8d8',
        speaker: 'salim',
        text: 'Ab soch — Bhaiya ki shaadi mein 500 laddoo bane. Halwai ji ko meetha check karke cheeni adjust karni hai. Kya wo saare 500 laddoo chakhenge?',
        emphasis: 'none',
        displayOrder: 7,
      },
      {
        id: 'e8d9',
        speaker: 'shyam',
        text: 'Saare chakh liye toh baaraat mein kya khilayenge?',
        emphasis: 'bold',
        displayOrder: 8,
      },
      {
        id: 'e8d10',
        speaker: 'salim',
        text: 'Bas! Yahi aaj ka pehla sawaal hai: har update se pehle kitna data dekhna hai?',
        emphasis: 'bold',
        displayOrder: 9,
      },
    ],
  },
  {
    id: 's8-divider-gd-variants',
    type: 'divider',
    order: 3,
    style: 'chai-cup',
    label: '1. Gradient Descent Ke Teen Bhai',
  },
  {
    id: 's8-table-halwai-analogies',
    type: 'table',
    order: 4,
    caption: 'Halwai ji ke teen tareeke vs Gradient Descent ke teen variants',
    columns: ['Tareeka', 'Halwai ji kya karte hain', 'ML mein har update par'],
    rows: [
      ['Batch GD', 'Saare 500 laddoo chakho, phir cheeni adjust karo', 'Poora dataset (sab m examples) dekh ke 1 update'],
      ['Stochastic GD (SGD)', 'Ek random laddoo chakho, turant cheeni adjust karo', 'Sirf 1 random example par turant weight update'],
      ['Mini-Batch GD', 'Ek thaali ke 32 laddoo chakho, phir adjust karo', 'Ek chhota batch (k = 32, 64, 128 examples) par update'],
    ],
  },
  {
    id: 's8-formula-gd-variants',
    type: 'formula',
    order: 5,
    title: "Salim's Blackboard: Formula Mein Farak",
    formula: 'Batch: {θ}_j := {θ}_j − {α}·(1/{m})·Σ({h}({x}^(i))−{y}^(i)){x}_j^(i)  |  Mini-Batch: (1/{k})·Σ_1^k  |  SGD: sirf 1 example {i}',
    variables: [
      { symbol: 'm', meaning: 'Poora dataset size (Batch GD har kadam mein sab m rows padhta hai)' },
      { symbol: 'k', meaning: 'Mini-batch size — aam taur par 32, 64, 128 ya 256' },
      { symbol: '1 Epoch', meaning: 'Poore dataset m par ek poori chakkar (Batch = 1 update/epoch, SGD = m updates/epoch)' },
    ],
    stepByStepExplanation: [
      'Batch GD: Saare m examples ka average gradient nikaal kar ek smooth update karta hai.',
      'Mini-Batch GD: Sirf k examples ka average nikaalta hai — GPU vectorization aur speed dono milte hain.',
      'Stochastic GD (SGD): Bina average ke har ek random example i ke baad turant weights update karta hai.',
    ],
    allowCopy: true,
  },
  {
    id: 's8-dialogue-dance-oscillation',
    type: 'dialogue',
    order: 6,
    lines: [
      {
        id: 'e8d11',
        speaker: 'shyam',
        text: 'Batch toh sabse accurate hai na? Saara data dekh ke bina galti kadam leta hai.',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d12',
        speaker: 'salim',
        text: 'Accurate aur smooth zaroor hai. Lekin 1 crore rows aur 5,000 features soch! Ek chhote se kadam ke liye poora 1 crore rows ka hisaab, aur aise hazaaron kadam!',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e8d13',
        speaker: 'shyam',
        text: 'Halwai ji 500 laddoo chakh ke wahin so jaayenge.',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e8d14',
        speaker: 'salim',
        text: 'Aur SGD bijli ki tarah tez hai — ek laddoo chakha, turant update! Par har laddoo thoda alag hota hai. Kisi mein boondi zyada, kisi mein meetha kam. Isliye kadam seedhe nahi, idhar-udhar jhoomte hue chalte hain.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e8d15',
        speaker: 'shyam',
        text: 'Bilkul waise hi jaise tu shaadi ke DJ par naachta hai.',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e8d16',
        speaker: 'salim',
        text: 'Main bahut achha naachta hoon!',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e8d17',
        speaker: 'shyam',
        text: 'Tu naachta nahi, minimum ke aas-paas oscillate karta hai.',
        emphasis: 'bold',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's8-sim-gd-variants',
    type: 'simulation',
    order: 7,
    preset: 'gd-variants',
    title: 'Khud Dekho: Batch vs Mini-Batch vs Stochastic (Salim ka Wedding Dance!)',
    defaultLearningRate: 0.14,
    maxSteps: 40,
    caption:
      'Method chips switch karke Play dabao — Batch seedha minimum jaata hai, Mini-Batch tez aur steady rehta hai, aur SGD zig-zag dance karta hai!',
  },
  {
    id: 's8-concept-gd-comparison',
    type: 'concept',
    order: 8,
    anchorId: 'gd-variants',
    conceptName: 'Batch vs Stochastic vs Mini-Batch GD',
    simpleDefinition:
      'Teeno algorithms ek hi update rule use karte hain — farak sirf itna hai ki ek kadam lene se pehle kitne examples dekhe jaate hain.',
    technicalDefinition:
      'Batch GD har epoch mein 1 exact gradient step leta hai (O(m) per step). SGD har sample par noisy step leta hai (m steps/epoch) jisse learning rate decay ke saath converge hota hai. Mini-Batch (k=32..256) variance kam karta hai aur SIMD/GPU parallelism ka poora fayda uthata hai.',
    realWorldExample:
      'Bonus trick: jab cost surface mein chhote gaddhe (local minima) hon, toh SGD ka jhoomta hua noise un gaddhon se bahar nikalne mein madad karta hai! scikit-learn mein SGDRegressor aur SGDClassifier isi par chalte hain.',
    relatedTerms: ['Epoch', 'Batch Size', 'Learning Rate Decay', 'Local Minima'],
    bookmarkable: true,
  },
  {
    id: 's8-table-gd-comparison',
    type: 'table',
    order: 9,
    caption: 'Teeno GD variants ka side-by-side comparison',
    columns: ['Feature', 'Batch GD', 'Stochastic GD (SGD)', 'Mini-Batch GD'],
    rows: [
      ['Data per update', 'Poora dataset (m)', '1 random example', 'k examples (32–256)'],
      ['Speed per update', 'Sabse slow', 'Sabse tez', 'Tez + vectorized'],
      ['Raasta (Path)', 'Smooth, seedha', 'Zig-zag, noisy', 'Halka jhoomta, control mein'],
      ['Memory requirement', 'Poora data RAM mein', 'Bahut kam', 'Kam'],
      ['Bade data par', 'Mushkil / Slow', 'Chalta hai (needs α decay)', 'Industry Default ✅'],
    ],
  },
  {
    id: 's8-divider-dr-mehra',
    type: 'divider',
    order: 10,
    style: 'scene-break',
    label: '2. Multiple Features Ke Saath GD: Dr. Mehra Ka Numerical',
  },
  {
    id: 's8-dialogue-dr-mehra',
    type: 'dialogue',
    order: 11,
    lines: [
      {
        id: 'e8d18',
        speaker: 'shyam',
        text: 'Neeche aangan se Dr. Mehra chilla rahe hain — "Shyam, in teen mehmaanon ki reading note kar lo!"',
        stageDirection: 'chhat ki railng se neeche jhaankte hue',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d19',
        speaker: 'salim',
        text: 'Perfect! Aaj ka multiple-features numerical yahin se banega. Teen mehmaan, do features — BMI (x₁) aur Diastolic BP (x₂) — aur ek health score target y.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e8d20',
        speaker: 'shyam',
        text: 'Chalo solve karte hain. Starting weights: θ₀ = 5, θ₁ = −0.03, θ₂ = −0.03, aur α = 0.02.',
        emphasis: 'none',
        displayOrder: 2,
      },
    ],
  },
  {
    id: 's8-table-dr-mehra-data',
    type: 'table',
    order: 12,
    caption: 'Dr. Mehra ka dataset (m = 3): Model h(x) = θ₀ + θ₁·BMI + θ₂·Diastolic',
    columns: ['Mehmaan', 'BMI (x₁)', 'Diastolic BP (x₂)', 'Health Score (y)', 'Predicted h(x)', 'Error (h − y)'],
    rows: [
      ['Mausi', '35', '80', '1.81', '5 − 1.05 − 2.40 = 1.55', '−0.26'],
      ['Chacha', '25', '80', '1.22', '5 − 0.75 − 2.40 = 1.85', '+0.63'],
      ['Fufa ji', '30', '100', '1.71', '5 − 0.90 − 3.00 = 1.10', '−0.61'],
    ],
    note: 'Shuruati cost J_old = (1 / 6) * [(-0.26)^2 + (0.63)^2 + (-0.61)^2] = (0.0676 + 0.3969 + 0.3721) / 6 ≈ 0.139.',
  },
  {
    id: 's8-formula-mehra-numerical',
    type: 'formula',
    order: 13,
    title: "Salim's Blackboard: Gradients aur Simultaneous Update",
    formula: '∂{J}/∂{θ}_0 = −0.08  |  ∂{J}/∂{θ}_1 = −3.883  |  ∂{J}/∂{θ}_2 = −10.467  ⟹  {θ}_new = [5.0016, 0.0477, 0.1793]',
    variables: [
      { symbol: 'dJ / dtheta_0', meaning: '(1/3) * (-0.26 + 0.63 - 0.61) = -0.24 / 3 = -0.08 (kyunki x_0 = 1)' },
      { symbol: 'dJ / dtheta_1', meaning: '(1/3) * [(-0.26)(35) + (0.63)(25) + (-0.61)(30)] = -11.65 / 3 = -3.883' },
      { symbol: 'dJ / dtheta_2', meaning: '(1/3) * [(-0.26)(80) + (0.63)(80) + (-0.61)(100)] = -31.4 / 3 = -10.467' },
    ],
    stepByStepExplanation: [
      'Har parameter θ_j ka gradient uske feature x_j se multiply hokar aata hai.',
      'θ₀ update: 5 - 0.02 * (-0.08) = 5.0016.',
      'θ₁ update: -0.03 - 0.02 * (-3.883) = -0.03 + 0.0777 = 0.0477.',
      'θ₂ update: -0.03 - 0.02 * (-10.467) = -0.03 + 0.2093 = 0.1793.',
    ],
    allowCopy: true,
  },
  {
    id: 's8-chart-gradient-explosion',
    type: 'chart',
    order: 14,
    title: 'Unscaled Features Ka Khel: Har Parameter Ka Gradient Magnitude |∂J / ∂θⱼ|',
    chartType: 'bar',
    xAxisLabel: 'Parameter (Feature Scale)',
    yAxisLabel: 'Gradient Magnitude',
    dataPoints: [
      { label: 'θ₀ (x₀ = 1)', values: { value: 0.08 } },
      { label: 'θ₁ (BMI: 25–35)', values: { value: 3.883 } },
      { label: 'θ₂ (BP: 80–100)', values: { value: 10.467 } },
    ],
    caption: 'BP ka scale 80–100 hone ki wajah se θ₂ ka gradient θ₀ se 130× bada hai — ek hi α = 0.02 par θ₂ aasmaan chhoo leta hai!',
  },
  {
    id: 's8-confusion-mehra-explosion',
    type: 'confusion',
    order: 15,
    misconception: 'Shyam calculator dekh ke chaunk gaya: "Pehle cost 0.139 thi... 1 kadam ke baad cost seedha 209.2 ho gayi! Ye kaisa descent hai?!"',
    clarification:
      'Ye pahaad se utarna nahi, helicopter se kood jaana hai! Kyunki BP (80–100) scale mein x₀ (1) se bahut bada hai, θ₂ ka gradient (−10.47) bahut massive aaya. α = 0.02 par kadam itna bada tha ki model tali ke upar se kood ke doosri pahadi par chadh gaya. Do ilaaj: (1) Feature Scaling (Episode 5) se BMI aur BP ko same scale par laao, ya (2) α ko 0.0001 tak chhota karo.',
    relatedConceptRef: 'gd-variants',
  },
  {
    id: 's8-table-alpha-mehra',
    type: 'table',
    order: 16,
    caption: 'Dr. Mehra ke data par 1 step ke baad α ka asar (J_old = 0.139)',
    columns: ['Learning Rate (α)', 'Ek step ke baad Cost J_new', 'Result'],
    rows: [
      ['0.02', '209.2', '💥 Diverge (1,500× badh gayi!)'],
      ['0.001', '0.54', '❌ Ab bhi badhi'],
      ['0.0001', '0.132', '✅ Kam hui!'],
    ],
  },
  {
    id: 's8-exam-tip-check-cost',
    type: 'examTip',
    order: 17,
    importance: 'high',
    tip: 'Exam & Debugging Tip: GD ka numerical step solve karne ke baad hamesha nayi θ se J_new check karo. Agar J_new > J_old ho, toh ya toh α bahut bada hai ya features scaled nahi hain!',
  },
  {
    id: 's8-banter-mummy-behosh',
    type: 'banter',
    order: 18,
    speaker: 'shyam',
    text: 'Toh Dr. Mehra ki readings ne hamara ML model hi behosh kar diya! Bas Mummy ko mat batana.',
    reactionEmoji: '🩺',
  },
  {
    id: 's8-divider-normal-equation',
    type: 'divider',
    order: 19,
    style: 'chai-cup',
    label: '3. Normal Equation: Seedha Helicopter',
  },
  {
    id: 's8-dialogue-helicopter',
    type: 'dialogue',
    order: 20,
    lines: [
      {
        id: 'e8d21',
        speaker: 'shyam',
        text: 'Yaar ye kadam lena, α dhoondhna, scaling karna... itna jhanjhat! Linear Regression ke liye koi seedha shortcut nahi hai?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d22',
        speaker: 'salim',
        text: 'Hai na! Helicopter — yaani Normal Equation (Closed-Form Solution). Bina ek bhi kadam liye, matrix algebra se seedha tali ka exact address nikaal deta hai.',
        conceptRef: 'normal-equation',
        emphasis: 'bold',
        displayOrder: 1,
      },
    ],
  },
  {
    id: 's8-formula-normal-equation',
    type: 'formula',
    order: 21,
    title: "Salim's Blackboard: The Normal Equation (Helicopter)",
    formula: '{θ} = ({X}^T {X})^{-1} {X}^T {y}',
    variables: [
      { symbol: 'X', meaning: 'n × (d + 1) design matrix, jiska pehla column hamesha 1s ka hota hai (intercept θ₀ ke liye)' },
      { symbol: 'y', meaning: 'n × 1 target vector' },
      { symbol: 'X^T X', meaning: '(d + 1) × (d + 1) square matrix — iska inverse nikalna sabse mehenga step hai' },
    ],
    stepByStepExplanation: [
      'Saare predictions ek saath matrix form mein: y_hat = X · θ.',
      'Cost J(θ) = (1 / 2n) * (Xθ - y)^T (Xθ - y).',
      'Minimum par poora gradient zero hota hai: dJ/dθ = 0 ⟹ X^T X θ = X^T y.',
      'Dono taraf (X^T X)^(-1) se multiply karo: θ = (X^T X)^(-1) X^T y. Koi α nahi, koi iteration nahi!',
    ],
    allowCopy: true,
  },
  {
    id: 's8-example-halwai-helpers',
    type: 'example',
    order: 22,
    title: 'Halwai ji ke Helpers: Experience vs Laddoo Thaaliyaan/Ghanta',
    scenario:
      '4 helpers ka data hai — Experience (x): [1, 2, 3, 4] saal, aur Thaaliyaan/ghanta (y): [3, 4, 6, 7]. Bina Gradient Descent chalaye Normal Equation se exact best line nikaalte hain.',
    walkthroughMarkdown:
      '1. **Matrix X** (pehla column 1s): rows `[1,1], [1,2], [1,3], [1,4]` aur `y = [3, 4, 6, 7]`.\n2. **XᵀX aur Xᵀy:** `XᵀX = [[4, 10], [10, 30]]`, `Xᵀy = [20, 57]`.\n3. **2×2 Inverse:** `det = 4(30) − 10(10) = 20`. So `(XᵀX)⁻¹ = (1/20) · [[30, −10], [−10, 4]]`.\n4. **θ calculate karo:** `θ = (1/20) · [30(20) − 10(57), −10(20) + 4(57)] = (1/20) · [30, 28] = [1.5, 1.4]`!',
    outcome:
      'Model ready: ŷ = 1.5 + 1.4x. Ek 5-saal experienced helper ek ghante mein 1.5 + 1.4(5) = 8.5 thaaliyaan laddoo bandhega!',
  },
  {
    id: 's8-chart-halwai-normal-eq',
    type: 'chart',
    order: 23,
    title: 'Normal Equation Result: Helper Experience vs Laddoo Thaaliyaan/hr',
    chartType: 'scatter',
    xAxisLabel: 'Experience (Saal)',
    yAxisLabel: 'Thaaliyaan / Ghanta',
    dataPoints: [
      { label: 'Helper 1 (1 yr)', values: { x: 1, y: 3 } },
      { label: 'Helper 2 (2 yr)', values: { x: 2, y: 4 } },
      { label: 'Helper 3 (3 yr)', values: { x: 3, y: 6 } },
      { label: 'Helper 4 (4 yr)', values: { x: 4, y: 7 } },
    ],
    trendLine: { slope: 1.4, intercept: 1.5, label: 'ŷ = 1.5 + 1.4x' },
    annotations: [{ x: 4, y: 7, label: 'Exact Normal Eq Fit' }],
    caption: 'Bina ek bhi GD step liye, Normal Equation seedha exact line θ₀ = 1.5, θ₁ = 1.4 de deta hai.',
  },
  {
    id: 's8-dialogue-helicopter-cost',
    type: 'dialogue',
    order: 24,
    lines: [
      {
        id: 'e8d23',
        speaker: 'shyam',
        text: 'Agar ye itna aasaan hai, toh tune GD mein itna dimaag kyun khapaya? Sab helicopter se kyun nahi jaate?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d24',
        speaker: 'salim',
        text: 'Kyunki helicopter bahut mehenga padta hai jab features badhte hain! X^T X ka size (d+1)×(d+1) hota hai. Matrix inverse nikalne ka kharcha O(d^3) ke hisaab se badhta hai.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e8d25',
        speaker: 'shyam',
        text: 'Matlab 5,000 features hon toh 5,001 × 5,001 matrix ka inverse?! Bhaiya ki shaadi ka poora budget wahin udd jaayega!',
        emphasis: 'none',
        displayOrder: 2,
      },
    ],
  },
  {
    id: 's8-chart-normal-eq-cost',
    type: 'chart',
    order: 25,
    title: 'Helicopter Ka Bill: Features (d) Badhne Par O(d³) Compute Explosion',
    chartType: 'line',
    xAxisLabel: 'Number of Features (d, in thousands)',
    yAxisLabel: 'Relative Compute Cost',
    dataPoints: [
      { label: '1k', values: { featuresK: 1, cost: 1 } },
      { label: '2k', values: { featuresK: 2, cost: 8 } },
      { label: '4k', values: { featuresK: 4, cost: 64 } },
      { label: '6k', values: { featuresK: 6, cost: 216 } },
      { label: '8k', values: { featuresK: 8, cost: 512 } },
      { label: '10k', values: { featuresK: 10, cost: 1000 } },
    ],
    caption: 'Features 10× badhne par Normal Equation ka compute 1,000× badh jaata hai! Rule of thumb: d > 10,000 ho toh Gradient Descent chuno.',
  },
  {
    id: 's8-concept-normal-equation',
    type: 'concept',
    order: 26,
    anchorId: 'normal-equation',
    conceptName: 'Normal Equation vs Gradient Descent',
    simpleDefinition:
      'Normal Equation ek step mein exact optimal θ nikaalta hai, jabki Gradient Descent iterative steps se pahunchta hai.',
    technicalDefinition:
      'θ = (X^T X)^(-1) X^T y ko learning rate ya feature scaling ki zaroorat nahi hoti, lekin matrix inversion O(d^3) lagta hai. Agar X^T X singular (non-invertible) ho toh np.linalg.pinv (pseudo-inverse) ya redundant feature removal/regularization use karte hain.',
    realWorldExample:
      'X^T X invertible kab nahi hota? Do cases: (1) Redundant features (jaise size sq ft aur sq meter dono ek saath), ya (2) Features rows se zyada hon (d > n). Aur haan — Logistic Regression ya Neural Nets mein Normal Equation kaam nahi aata, wahan sirf GD chalta hai!',
    relatedTerms: ['Closed-Form Solution', 'Matrix Inverse', 'Pseudo-Inverse', 'O(d³)'],
    bookmarkable: true,
  },
  {
    id: 's8-table-gd-vs-normal',
    type: 'table',
    order: 27,
    caption: 'Gradient Descent vs Normal Equation: Kab Kaunsa Use Karein?',
    columns: ['Aspect', 'Gradient Descent', 'Normal Equation'],
    rows: [
      ['Learning rate α', 'Chunna padta hai', 'Zaroorat nahi'],
      ['Iterations', 'Kai steps chahiye', '1 direct calculation'],
      ['Feature scaling', 'Bahut zaroori', 'Zaroori nahi'],
      ['Bahut features (d > 10,000)', 'Tez chalta hai ✅', 'Bahut slow (~O(d³)) ❌'],
      ['Doosre ML/DL models par', 'Sab par chalta hai ✅', 'Sirf Linear Regression ❌'],
    ],
  },
  {
    id: 's8-divider-assumptions',
    type: 'divider',
    order: 28,
    style: 'scene-break',
    label: '4. Linear Regression Ke Assumptions',
  },
  {
    id: 's8-dialogue-assumptions',
    type: 'dialogue',
    order: 29,
    lines: [
      {
        id: 'e8d26',
        speaker: 'shyam',
        text: 'Ek baat bata — kya ye seedhi line wala model har dataset par blind chala sakte hain?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d27',
        speaker: 'salim',
        text: 'Nahi bhai. Linear Regression ki 6 shartein hain — bilkul Mummy ki shaadi wali sharton ki tarah: "Naachna hai, par izzat se."',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e8d28',
        speaker: 'shyam',
        text: 'Wo shart khaas tere liye thi.',
        emphasis: 'none',
        displayOrder: 2,
      },
    ],
  },
  {
    id: 's8-table-assumptions',
    type: 'table',
    order: 30,
    caption: 'Linear Regression ke 6 Core Assumptions (aur unhe check karne ke tareeke)',
    columns: ['#', 'Assumption', 'Matlab', 'Kaise Check Karein'],
    rows: [
      ['1', 'Linearity', 'x aur y ka relation lagbhag seedhi line ho', 'Scatter plot / Pair plot'],
      ['2', 'Normality of Residuals', 'Residuals bell curve (Normal) follow karein', 'Histogram, Q-Q plot'],
      ['3', 'No Multicollinearity', 'Features aapas mein heavily correlated na hon', 'Heatmap, VIF (< 5 ideal)'],
      ['4', 'Zero Mean Residuals', 'Galtiyaan kisi ek direction mein biased na hon', 'mean(residuals) ≈ 0'],
      ['5', 'No Autocorrelation', 'Ek residual agle par depend na kare (time series!)', 'Durbin-Watson test (≈ 2 best)'],
      ['6', 'Homoscedasticity', 'Residuals ka spread har x par barabar ho (no funnel)', 'Residual vs Predicted plot'],
    ],
    note: 'Durbin-Watson (0 se 4): ≈ 2 matlab no autocorrelation ✅ | < 2 matlab positive | > 2 matlab negative autocorrelation.',
  },
  {
    id: 's8-example-multicollinearity',
    type: 'example',
    order: 31,
    title: 'Multicollinearity: Height, Weight aur BMI ek hi kahani suna rahe hain!',
    scenario:
      'Maan lo tumhare model mein 3 features hain: Height, Weight, aur BMI. Kya dikkat hogi?',
    walkthroughMarkdown:
      'Kyunki `BMI = Weight / Height²`, ye teeno features aapas mein heavily correlated hain. Model confuse ho jaata hai ki y par asar Height ka hai ya BMI ka — weights ajeeb tarah se bade ya opposite sign ke ho jaate hain (high **VIF**).',
    outcome:
      'Bilkul waise jaise shaadi mein 3 Chacha ek hi baat par 3 alag opinion dein aur Bhaiya confuse ho jaayein! Ilaaj: redundant feature hatao ya Regularization (Episode 9!) lagao.',
  },
  {
    id: 's8-summary-episode-8',
    type: 'summary',
    order: 32,
    title: 'Aaj Salim Ne Shyam Ko Kya Sikhaya?',
    points: [
      'Batch GD har update par poora data (m) dekhta hai — smooth hai par bade data par slow.',
      'Stochastic GD (SGD) 1 random example par update karta hai — tez par noisy (wedding dance!).',
      'Mini-Batch GD k examples (32–256) par update karta hai — speed aur stability ka industry default.',
      'Multiple features mein unscaled features + bada α = 1 hi step mein Cost explosion (Dr. Mehra case!).',
      'Normal Equation θ = (X^T X)^(-1) X^T y bina α aur iterations ke seedha solution deta hai, par O(d³) mehenga hai.',
      'Agar X^T X singular ho toh pseudo-inverse (pinv) use karo ya redundant features hatao.',
      '6 Assumptions: Linearity, Normal residuals, No multicollinearity (VIF), Mean ≈ 0, No autocorrelation (DW ≈ 2), Homoscedasticity.',
    ],
  },
  {
    id: 's8-quiz-chai-break',
    type: 'quiz',
    order: 33,
    title: 'Chai Break Quiz ☕',
    questions: [
      {
        id: 's8q1',
        questionType: 'multiple-choice',
        prompt: 'Tumhare paas 5 crore rows ka dataset hai. Kaunsa Gradient Descent variant sabse sahi rahega?',
        options: [
          { id: 'a', text: 'Batch GD' },
          { id: 'b', text: 'Mini-Batch GD' },
          { id: 'c', text: 'Normal Equation' },
          { id: 'd', text: 'Pure Stochastic GD bina decay ke' },
        ],
        correctOptionId: 'b',
        explanation: 'Mini-Batch GD (e.g., k=64 ya 128) 5 crore rows par tez vectorization aur controlled convergence deta hai — yahi industry default hai.',
      },
      {
        id: 's8q2',
        questionType: 'multiple-choice',
        prompt: 'Agar X^T X = [[2, 4], [4, 10]] aur X^T y = [6, 16]^T ho, toh Normal Equation se θ = [θ₀, θ₁] kya aayega?',
        options: [
          { id: 'a', text: '[1, 2]' },
          { id: 'b', text: '[-1, 2]' },
          { id: 'c', text: '[2, -1]' },
          { id: 'd', text: '[3, 1]' },
        ],
        correctOptionId: 'b',
        explanation: 'det = 2(10) - 4(4) = 4. Inverse = (1/4)[[10, -4], [-4, 2]]. Multiply by [6, 16]: (1/4)[60 - 64, -24 + 32] = (1/4)[-4, 8] = [-1, 2].',
      },
      {
        id: 's8q3',
        questionType: 'multiple-choice',
        prompt: 'Dataset mein 10,000 features hain. Normal Equation chuno ya Gradient Descent?',
        options: [
          { id: 'a', text: 'Normal Equation (kyunki α nahi chahiye)' },
          { id: 'b', text: 'Gradient Descent (kyunki 10,001 × 10,001 inverse O(d³) bahut mehenga hai)' },
        ],
        correctOptionId: 'b',
        explanation: '10,000 features par O(d³) matrix inversion bahut slow aur memory-heavy ho jaata hai; Mini-Batch Gradient Descent kahin zyada tez chalta hai.',
      },
      {
        id: 's8q4',
        questionType: 'multiple-choice',
        prompt: 'Residual check karne par Durbin-Watson test ki value 0.6 aayi. Iska kya matlab hai?',
        options: [
          { id: 'a', text: 'No autocorrelation (sab perfect hai)' },
          { id: 'b', text: 'Positive autocorrelation (residuals ek doosre par depend kar rahe hain)' },
          { id: 'c', text: 'Negative autocorrelation' },
          { id: 'd', text: 'Zero mean error' },
        ],
        correctOptionId: 'b',
        explanation: 'Durbin-Watson ≈ 2 ka matlab no autocorrelation. 0.6 value 2 se kaafi kam hai, jo strong positive autocorrelation dikhati hai (time series mein common).',
      },
    ],
  },
  {
    id: 's8-homework-episode-8',
    type: 'homework',
    order: 34,
    dueLabel: 'Agle Sunday shaam tak',
    difficulty: 'medium',
    tasks: [
      'Socho tum shaadi ke halwai ho aur 1,000 laddoo bane hain. Tum Batch, Stochastic ya Mini-Batch mein se kaunsa tareeka chunoge aur batch size k kya rakhoge?',
      'Comments mein apna jawab aur reason likho — sabse funny reason wale ko Salim ek laddoo dega (agar bacha toh!). 😄',
    ],
  },
  {
    id: 's8-dialogue-teaser',
    type: 'dialogue',
    order: 35,
    lines: [
      { id: 'e8d29', speaker: 'shyam', text: 'Agli baar meri class. Shaadi ke baad seedha milenge!', emphasis: 'none', displayOrder: 0 },
      { id: 'e8d30', speaker: 'salim', text: 'Kya padhayega?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e8d31',
        speaker: 'shyam',
        text: 'Tujhe Chintu yaad hai? Mohalle ka topper, jo Class 10 mein pichhle saal ke saare papers ratt ke gaya tha?',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e8d32', speaker: 'salim', text: 'Haan! Aur jab board exam mein naya paper aaya toh...', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e8d33',
        speaker: 'shyam',
        text: '...seedha fail! Agle Sunday wahi kahani: Overfitting, Underfitting, aur Regularization — Ridge aur Lasso.',
        emphasis: 'bold',
        displayOrder: 4,
      },
      { id: 'e8d34', speaker: 'salim', text: 'Waise Chintu aajkal karta kya hai?', emphasis: 'none', displayOrder: 5 },
      { id: 'e8d35', speaker: 'shyam', text: 'Gupta ji ke saath property dealer ban gaya hai. Har flat ka rate ratta hua hai!', emphasis: 'none', displayOrder: 6 },
      { id: 'e8d36', speaker: 'salim', text: 'Tabhi dono har naye flat par "vibe" bolte hain!', emphasis: 'none', displayOrder: 7 },
    ],
  },
  {
    id: 's8-teaser-next-episode',
    type: 'teaser',
    order: 36,
    nextEpisodeTitle: 'Ratta Maar Model: Overfitting aur Regularization',
    nextEpisodeSlug: toSlug('Ratta Maar Model Overfitting Aur Regularization'),
    teaserText:
      'Agle Sunday: Shyam sikhayega Overfitting vs Underfitting, Bias-Variance Tradeoff, aur Ridge & Lasso Regularization — Chintu topper ki kahani ke saath!',
  },
];

/**
 * Episode 8 (English version) — "Three Ways Down the Mountain, and a Helicopter".
 */
const episode8ContentBlocksEn: ContentBlock[] = [
  {
    id: 's8-en-scene-shaadi-chhat',
    type: 'scene',
    order: 0,
    sessionLabel: 'Sunday Session #08 · Module 3 · Episode 8',
    sceneTitle: 'Wedding Rooftop, Frying Boondi & Dr. Mehra',
    location: 'Shyam\'s rooftop, three days before his brother\'s wedding',
    time: 'Sunday, 11:00 AM',
    ambientDescription:
      'A caterer\'s stove is roaring on the rooftop. Golden boondi is frying in a giant wok to roll 500 wedding laddoos. Downstairs in the courtyard, Dr. Mehra (the family relative) is checking everyone\'s blood pressure under Mom\'s strict decree: "Nobody faints at this wedding." Salim already has a laddoo in hand — his third.',
    backgroundTheme: 'balcony-morning',
    transitionStyle: 'fade',
  },
  {
    id: 's8-en-narration-intro',
    type: 'narration',
    order: 1,
    tone: 'scene-setting',
    bodyMarkdown:
      'Last Sunday, Shyam taught **Gradient Descent** in the hilltop fog. But scanning an entire massive dataset before every single step is painfully slow at scale. Today, between laddoos on a bustling wedding rooftop, Salim reveals three ways down the mountain — plus a direct **Helicopter**.',
  },
  {
    id: 's8-en-dialogue-laddoo-opening',
    type: 'dialogue',
    order: 2,
    lines: [
      {
        id: 'e8d1-en',
        speaker: 'shyam',
        text: 'Hey! Those laddoos are for the wedding guests. That is your third one!',
        stageDirection: 'trying to snatch the box out of Salim\'s hands',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d2-en',
        speaker: 'salim',
        text: 'I am a guest too.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e8d3-en',
        speaker: 'shyam',
        text: 'You practically live here.',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e8d4-en',
        speaker: 'salim',
        text: 'Then family gets first dibs! Wait — I am teaching today, right?',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e8d5-en',
        speaker: 'shyam',
        text: 'Yes. Just make it snappy — Mom sent me to settle the tent vendor\'s bill.',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e8d6-en',
        speaker: 'salim',
        text: 'Deal. And the caterer practically set up today\'s lesson! Last week, what did you do before taking a single step downhill?',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e8d7-en',
        speaker: 'shyam',
        text: 'Checked the error on all data points, averaged the gradient, then took one step.',
        emphasis: 'none',
        displayOrder: 6,
      },
      {
        id: 'e8d8-en',
        speaker: 'salim',
        text: 'Now imagine 500 laddoos are made for the wedding. The chef needs to check sweetness and adjust sugar. Will he taste all 500?',
        emphasis: 'none',
        displayOrder: 7,
      },
      {
        id: 'e8d9-en',
        speaker: 'shyam',
        text: 'If he eats all 500, what will the guests eat?',
        emphasis: 'bold',
        displayOrder: 8,
      },
      {
        id: 'e8d10-en',
        speaker: 'salim',
        text: 'Exactly! That is today\'s first question: how much data should we inspect before each update?',
        emphasis: 'bold',
        displayOrder: 9,
      },
    ],
  },
  {
    id: 's8-en-divider-gd-variants',
    type: 'divider',
    order: 3,
    style: 'chai-cup',
    label: '1. Three Siblings of Gradient Descent',
  },
  {
    id: 's8-en-table-halwai-analogies',
    type: 'table',
    order: 4,
    caption: 'The caterer\'s three tasting strategies vs. Gradient Descent variants',
    columns: ['Method', 'What the Chef Does', 'What ML Does Per Update'],
    rows: [
      ['Batch GD', 'Taste all 500 laddoos, then adjust sugar', 'Scan the entire dataset (all m examples) for 1 update'],
      ['Stochastic GD (SGD)', 'Taste 1 random laddoo, adjust immediately', 'Update weights immediately using just 1 random example'],
      ['Mini-Batch GD', 'Taste a tray of 32 laddoos, then adjust', 'Update using a small batch (k = 32, 64, 128 examples)'],
    ],
  },
  {
    id: 's8-en-formula-gd-variants',
    type: 'formula',
    order: 5,
    title: "Salim's Blackboard: Spot the Difference",
    formula: 'Batch: {θ}_j := {θ}_j − {α}·(1/{m})·Σ({h}({x}^(i))−{y}^(i)){x}_j^(i)  |  Mini-Batch: (1/{k})·Σ_1^k  |  SGD: single example {i}',
    variables: [
      { symbol: 'm', meaning: 'Full dataset size (Batch GD reads all m rows for a single step)' },
      { symbol: 'k', meaning: 'Mini-batch size — typically 32, 64, 128, or 256' },
      { symbol: '1 Epoch', meaning: 'One full pass over m examples (Batch = 1 update/epoch, SGD = m updates/epoch)' },
    ],
    stepByStepExplanation: [
      'Batch GD averages the gradient over all m examples for a smooth, exact step.',
      'Mini-Batch GD averages over k examples — giving both speed and GPU vectorization.',
      'Stochastic GD (SGD) updates weights immediately after every single random example i.',
    ],
    allowCopy: true,
  },
  {
    id: 's8-en-dialogue-dance-oscillation',
    type: 'dialogue',
    order: 6,
    lines: [
      {
        id: 'e8d11-en',
        speaker: 'shyam',
        text: 'Batch is the most accurate one, right? It sees all the data before moving.',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d12-en',
        speaker: 'salim',
        text: 'Accurate and smooth, yes. Now imagine 10 million rows and 5,000 features! Scanning 10 million rows just for one tiny step — thousands of times!',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e8d13-en',
        speaker: 'shyam',
        text: 'The chef would fall asleep tasting 500 laddoos.',
        emphasis: 'none',
        displayOrder: 2,
      },
      {
        id: 'e8d14-en',
        speaker: 'salim',
        text: 'Meanwhile SGD is lightning fast — taste one, update! But every laddoo varies slightly. More sugar here, crunchier there. So the steps wobble left and right.',
        emphasis: 'none',
        displayOrder: 3,
      },
      {
        id: 'e8d15-en',
        speaker: 'shyam',
        text: 'Just like your dancing at weddings.',
        emphasis: 'none',
        displayOrder: 4,
      },
      {
        id: 'e8d16-en',
        speaker: 'salim',
        text: 'I am a great dancer!',
        emphasis: 'none',
        displayOrder: 5,
      },
      {
        id: 'e8d17-en',
        speaker: 'shyam',
        text: 'You do not dance, Salim — you oscillate around the minimum.',
        emphasis: 'bold',
        displayOrder: 6,
      },
    ],
  },
  {
    id: 's8-en-sim-gd-variants',
    type: 'simulation',
    order: 7,
    preset: 'gd-variants',
    title: 'Interactive Lab: Batch vs Mini-Batch vs Stochastic (Salim\'s Wedding Dance!)',
    defaultLearningRate: 0.14,
    maxSteps: 40,
    caption:
      'Switch between the 3 methods and press Play — watch Batch go straight down, Mini-Batch stay fast and steady, and SGD zig-zag!',
  },
  {
    id: 's8-en-concept-gd-comparison',
    type: 'concept',
    order: 8,
    anchorId: 'gd-variants-en',
    conceptName: 'Batch vs Stochastic vs Mini-Batch GD',
    simpleDefinition:
      'All three use the exact same update equation — the only difference is how many examples they inspect before taking a step.',
    technicalDefinition:
      'Batch GD takes 1 exact step per epoch (O(m) per step). SGD takes m noisy steps per epoch and requires learning rate decay to settle at the minimum. Mini-Batch (k=32..256) reduces gradient variance while unlocking vectorized/GPU speed.',
    realWorldExample:
      'Bonus perk: on bumpy non-convex landscapes with local minima, SGD\'s noisy path helps bounce out of shallow traps! scikit-learn\'s SGDRegressor and SGDClassifier use this exact idea.',
    relatedTerms: ['Epoch', 'Batch Size', 'Learning Rate Decay', 'Local Minima'],
    bookmarkable: true,
  },
  {
    id: 's8-en-table-gd-comparison',
    type: 'table',
    order: 9,
    caption: 'Comparing all three Gradient Descent variants',
    columns: ['Feature', 'Batch GD', 'Stochastic GD (SGD)', 'Mini-Batch GD'],
    rows: [
      ['Data per update', 'Full dataset (m)', '1 random example', 'k examples (32–256)'],
      ['Speed per update', 'Slowest', 'Fastest', 'Fast + vectorized'],
      ['Path behavior', 'Smooth, direct', 'Zig-zag, noisy', 'Slight wobble, controlled'],
      ['Memory usage', 'Needs full dataset', 'Minimal', 'Low'],
      ['On massive datasets', 'Impractical / Slow', 'Works (with α decay)', 'Industry Default ✅'],
    ],
  },
  {
    id: 's8-en-divider-dr-mehra',
    type: 'divider',
    order: 10,
    style: 'scene-break',
    label: '2. Multiple Features GD: Dr. Mehra\'s Numerical',
  },
  {
    id: 's8-en-dialogue-dr-mehra',
    type: 'dialogue',
    order: 11,
    lines: [
      {
        id: 'e8d18-en',
        speaker: 'shyam',
        text: 'Dr. Mehra is shouting from the courtyard — "Shyam, note down these three guests\' readings!"',
        stageDirection: 'leaning over the rooftop railing',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d19-en',
        speaker: 'salim',
        text: 'Perfect! Today\'s multiple-feature numerical is served. Three guests, two features — BMI (x₁) and Diastolic BP (x₂) — and a health score target y.',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e8d20-en',
        speaker: 'shyam',
        text: 'Let\'s crunch it. Starting weights: θ₀ = 5, θ₁ = −0.03, θ₂ = −0.03, and α = 0.02.',
        emphasis: 'none',
        displayOrder: 2,
      },
    ],
  },
  {
    id: 's8-en-table-dr-mehra-data',
    type: 'table',
    order: 12,
    caption: 'Dr. Mehra\'s dataset (m = 3): Model h(x) = θ₀ + θ₁·BMI + θ₂·Diastolic',
    columns: ['Guest', 'BMI (x₁)', 'Diastolic BP (x₂)', 'Health Score (y)', 'Predicted h(x)', 'Error (h − y)'],
    rows: [
      ['Aunt (Mausi)', '35', '80', '1.81', '5 − 1.05 − 2.40 = 1.55', '−0.26'],
      ['Uncle (Chacha)', '25', '80', '1.22', '5 − 0.75 − 2.40 = 1.85', '+0.63'],
      ['Uncle (Fufa ji)', '30', '100', '1.71', '5 − 0.90 − 3.00 = 1.10', '−0.61'],
    ],
    note: 'Initial cost J_old = (1 / 6) * [(-0.26)^2 + (0.63)^2 + (-0.61)^2] = (0.0676 + 0.3969 + 0.3721) / 6 ≈ 0.139.',
  },
  {
    id: 's8-en-formula-mehra-numerical',
    type: 'formula',
    order: 13,
    title: "Salim's Blackboard: Gradients & Simultaneous Update",
    formula: '∂{J}/∂{θ}_0 = −0.08  |  ∂{J}/∂{θ}_1 = −3.883  |  ∂{J}/∂{θ}_2 = −10.467  ⟹  {θ}_new = [5.0016, 0.0477, 0.1793]',
    variables: [
      { symbol: 'dJ / dtheta_0', meaning: '(1/3) * (-0.26 + 0.63 - 0.61) = -0.24 / 3 = -0.08 (since x_0 = 1)' },
      { symbol: 'dJ / dtheta_1', meaning: '(1/3) * [(-0.26)(35) + (0.63)(25) + (-0.61)(30)] = -11.65 / 3 = -3.883' },
      { symbol: 'dJ / dtheta_2', meaning: '(1/3) * [(-0.26)(80) + (0.63)(80) + (-0.61)(100)] = -31.4 / 3 = -10.467' },
    ],
    stepByStepExplanation: [
      'Each parameter θ_j\'s gradient multiplies each error by its corresponding feature x_j.',
      'θ₀ update: 5 - 0.02 * (-0.08) = 5.0016.',
      'θ₁ update: -0.03 - 0.02 * (-3.883) = -0.03 + 0.0777 = 0.0477.',
      'θ₂ update: -0.03 - 0.02 * (-10.467) = -0.03 + 0.2093 = 0.1793.',
    ],
    allowCopy: true,
  },
  {
    id: 's8-en-chart-gradient-explosion',
    type: 'chart',
    order: 14,
    title: 'Effect of Unscaled Features: Gradient Magnitude |∂J / ∂θⱼ| per Parameter',
    chartType: 'bar',
    xAxisLabel: 'Parameter (Feature Scale)',
    yAxisLabel: 'Gradient Magnitude',
    dataPoints: [
      { label: 'θ₀ (x₀ = 1)', values: { value: 0.08 } },
      { label: 'θ₁ (BMI: 25–35)', values: { value: 3.883 } },
      { label: 'θ₂ (BP: 80–100)', values: { value: 10.467 } },
    ],
    caption: 'Because BP ranges from 80–100, θ₂\'s gradient is 130× larger than θ₀\'s — so α = 0.02 launches θ₂ straight out of the bowl!',
  },
  {
    id: 's8-en-confusion-mehra-explosion',
    type: 'confusion',
    order: 15,
    misconception: 'Shyam checks his calculator in shock: "Cost was 0.139 before... after 1 step it is 209.2! What kind of descent goes UP 1,500×?!"',
    clarification:
      'That is not hiking down — that is jumping out of a helicopter! Because BP (80–100) is much larger than x₀ (1), θ₂\'s gradient (−10.47) is massive. At α = 0.02, the step overshoots right up the opposite wall. Two fixes from earlier episodes: (1) Scale your features (Episode 5) so BMI and BP share a similar range, or (2) shrink α down to 0.0001.',
    relatedConceptRef: 'gd-variants-en',
  },
  {
    id: 's8-en-table-alpha-mehra',
    type: 'table',
    order: 16,
    caption: 'Cost J_new after 1 step on Dr. Mehra\'s data (J_old = 0.139)',
    columns: ['Learning Rate (α)', 'Cost J_new after 1 step', 'Outcome'],
    rows: [
      ['0.02', '209.2', '💥 Diverged (1,500× higher!)'],
      ['0.001', '0.54', '❌ Still increased'],
      ['0.0001', '0.132', '✅ Decreased!'],
    ],
  },
  {
    id: 's8-en-exam-tip-check-cost',
    type: 'examTip',
    order: 17,
    importance: 'high',
    tip: 'Exam & Debugging Tip: Always recompute Cost J_new after a manual GD update. If J_new > J_old, either your learning rate α is too big or your features need scaling!',
  },
  {
    id: 's8-en-banter-mummy-behosh',
    type: 'banter',
    order: 18,
    speaker: 'shyam',
    text: 'Dr. Mehra\'s readings literally made our ML model faint! Just don\'t tell Mom.',
    reactionEmoji: '🩺',
  },
  {
    id: 's8-en-divider-normal-equation',
    type: 'divider',
    order: 19,
    style: 'chai-cup',
    label: '3. Normal Equation: The Helicopter Shortcut',
  },
  {
    id: 's8-en-dialogue-helicopter',
    type: 'dialogue',
    order: 20,
    lines: [
      {
        id: 'e8d21-en',
        speaker: 'shyam',
        text: 'Taking steps, picking α, scaling features... all this hassle! Isn\'t there a direct shortcut for Linear Regression?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d22-en',
        speaker: 'salim',
        text: 'There is! The Helicopter — known as the Normal Equation (Closed-Form Solution). Zero steps, straight to the exact bottom using matrix algebra.',
        conceptRef: 'normal-equation-en',
        emphasis: 'bold',
        displayOrder: 1,
      },
    ],
  },
  {
    id: 's8-en-formula-normal-equation',
    type: 'formula',
    order: 21,
    title: "Salim's Blackboard: The Normal Equation (Helicopter)",
    formula: '{θ} = ({X}^T {X})^{-1} {X}^T {y}',
    variables: [
      { symbol: 'X', meaning: 'n × (d + 1) design matrix whose first column is all 1s (for intercept θ₀)' },
      { symbol: 'y', meaning: 'n × 1 target vector' },
      { symbol: 'X^T X', meaning: '(d + 1) × (d + 1) square matrix — inverting this is the expensive part' },
    ],
    stepByStepExplanation: [
      'Write all predictions at once in matrix form: y_hat = X · θ.',
      'Cost J(θ) = (1 / 2n) * (Xθ - y)^T (Xθ - y).',
      'At the global minimum, the gradient is zero: dJ/dθ = 0 ⟹ X^T X θ = X^T y.',
      'Multiply both sides by (X^T X)^(-1): θ = (X^T X)^(-1) X^T y. No α, no iterations!',
    ],
    allowCopy: true,
  },
  {
    id: 's8-en-example-halwai-helpers',
    type: 'example',
    order: 22,
    title: 'Caterer\'s Helpers: Years of Experience vs Laddoo Trays/Hour',
    scenario:
      'We have 4 helpers — Experience (x): [1, 2, 3, 4] years, Trays/hour (y): [3, 4, 6, 7]. Let\'s jump straight to the exact line using the Normal Equation.',
    walkthroughMarkdown:
      '1. **Design Matrix X** (column of 1s prepended): rows `[1,1], [1,2], [1,3], [1,4]` and `y = [3, 4, 6, 7]`.\n2. **XᵀX and Xᵀy:** `XᵀX = [[4, 10], [10, 30]]`, `Xᵀy = [20, 57]`.\n3. **2×2 Inverse:** `det = 4(30) − 10(10) = 20`. Thus `(XᵀX)⁻¹ = (1/20) · [[30, −10], [−10, 4]]`.\n4. **Solve θ:** `θ = (1/20) · [30(20) − 10(57), −10(20) + 4(57)] = (1/20) · [30, 28] = [1.5, 1.4]`!',
    outcome:
      'Model ready: ŷ = 1.5 + 1.4x. A helper with 5 years of experience will pack 1.5 + 1.4(5) = 8.5 trays per hour!',
  },
  {
    id: 's8-en-chart-halwai-normal-eq',
    type: 'chart',
    order: 23,
    title: 'Normal Equation Result: Helper Experience vs Laddoo Trays/Hour',
    chartType: 'scatter',
    xAxisLabel: 'Experience (Years)',
    yAxisLabel: 'Trays / Hour',
    dataPoints: [
      { label: 'Helper 1 (1 yr)', values: { x: 1, y: 3 } },
      { label: 'Helper 2 (2 yr)', values: { x: 2, y: 4 } },
      { label: 'Helper 3 (3 yr)', values: { x: 3, y: 6 } },
      { label: 'Helper 4 (4 yr)', values: { x: 4, y: 7 } },
    ],
    trendLine: { slope: 1.4, intercept: 1.5, label: 'ŷ = 1.5 + 1.4x' },
    annotations: [{ x: 4, y: 7, label: 'Exact Normal Eq Fit' }],
    caption: 'Without taking a single GD step, the Normal Equation returns the exact line θ₀ = 1.5, θ₁ = 1.4.',
  },
  {
    id: 's8-en-dialogue-helicopter-cost',
    type: 'dialogue',
    order: 24,
    lines: [
      {
        id: 'e8d23-en',
        speaker: 'shyam',
        text: 'If it is that easy, why did we torture ourselves with Gradient Descent? Why doesn\'t everyone take the helicopter?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d24-en',
        speaker: 'salim',
        text: 'Because helicopters get insanely expensive as features grow! X^T X is a (d+1)×(d+1) matrix, and inverting it costs roughly O(d^3).',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e8d25-en',
        speaker: 'shyam',
        text: 'So with 5,000 features, inverting a 5,001 × 5,001 matrix would burn through the entire wedding budget!',
        emphasis: 'none',
        displayOrder: 2,
      },
    ],
  },
  {
    id: 's8-en-chart-normal-eq-cost',
    type: 'chart',
    order: 25,
    title: 'The Helicopter Bill: O(d³) Compute Explosion as Features (d) Grow',
    chartType: 'line',
    xAxisLabel: 'Number of Features (d, in thousands)',
    yAxisLabel: 'Relative Compute Cost',
    dataPoints: [
      { label: '1k', values: { featuresK: 1, cost: 1 } },
      { label: '2k', values: { featuresK: 2, cost: 8 } },
      { label: '4k', values: { featuresK: 4, cost: 64 } },
      { label: '6k', values: { featuresK: 6, cost: 216 } },
      { label: '8k', values: { featuresK: 8, cost: 512 } },
      { label: '10k', values: { featuresK: 10, cost: 1000 } },
    ],
    caption: '10× more features means 1,000× more compute for Normal Equation! Rule of thumb: switch to Gradient Descent when d > 10,000.',
  },
  {
    id: 's8-en-concept-normal-equation',
    type: 'concept',
    order: 26,
    anchorId: 'normal-equation-en',
    conceptName: 'Normal Equation vs Gradient Descent',
    simpleDefinition:
      'The Normal Equation finds exact optimal θ in one shot, while Gradient Descent walks toward it iteratively.',
    technicalDefinition:
      'θ = (X^T X)^(-1) X^T y needs no learning rate or feature scaling, but matrix inversion costs O(d^3). If X^T X is singular (non-invertible), use pseudo-inverse (np.linalg.pinv) or drop redundant features / add regularization.',
    realWorldExample:
      'When is X^T X non-invertible? Two cases: (1) Redundant features (e.g., flat size in both sq ft and sq meters), or (2) More features than rows (d > n). Also, Normal Equation does not work for Logistic Regression or Neural Networks — only GD works there!',
    relatedTerms: ['Closed-Form Solution', 'Matrix Inverse', 'Pseudo-Inverse', 'O(d³)'],
    bookmarkable: true,
  },
  {
    id: 's8-en-table-gd-vs-normal',
    type: 'table',
    order: 27,
    caption: 'Gradient Descent vs. Normal Equation: Which to Use?',
    columns: ['Aspect', 'Gradient Descent', 'Normal Equation'],
    rows: [
      ['Learning rate α', 'Must choose and tune', 'Not needed'],
      ['Iterations', 'Many steps', '1 direct calculation'],
      ['Feature scaling', 'Essential', 'Not needed'],
      ['Many features (d > 10,000)', 'Scales well ✅', 'Too slow (~O(d³)) ❌'],
      ['Other ML/DL models', 'Works everywhere ✅', 'Only Linear Regression ❌'],
    ],
  },
  {
    id: 's8-en-divider-assumptions',
    type: 'divider',
    order: 28,
    style: 'scene-break',
    label: '4. Assumptions of Linear Regression',
  },
  {
    id: 's8-en-dialogue-assumptions',
    type: 'dialogue',
    order: 29,
    lines: [
      {
        id: 'e8d26-en',
        speaker: 'shyam',
        text: 'One question — can we blindly slap this straight-line model onto any dataset?',
        emphasis: 'none',
        displayOrder: 0,
      },
      {
        id: 'e8d27-en',
        speaker: 'salim',
        text: 'Nope. Linear Regression has 6 conditions — just like Mom\'s wedding rules: "You may dance, but respectfully."',
        emphasis: 'none',
        displayOrder: 1,
      },
      {
        id: 'e8d28-en',
        speaker: 'shyam',
        text: 'That rule was specifically written for you.',
        emphasis: 'none',
        displayOrder: 2,
      },
    ],
  },
  {
    id: 's8-en-table-assumptions',
    type: 'table',
    order: 30,
    caption: 'The 6 Core Assumptions of Linear Regression (and how to verify them)',
    columns: ['#', 'Assumption', 'Meaning', 'How to Check'],
    rows: [
      ['1', 'Linearity', 'Relationship between x and y is roughly linear', 'Scatter plot / Pair plot'],
      ['2', 'Normality of Residuals', 'Residuals follow a bell curve (Normal distribution)', 'Histogram, Q-Q plot'],
      ['3', 'No Multicollinearity', 'Features are not heavily correlated with each other', 'Heatmap, VIF (< 5 ideal)'],
      ['4', 'Zero Mean Residuals', 'Model errors are not systematically biased one way', 'mean(residuals) ≈ 0'],
      ['5', 'No Autocorrelation', 'One residual does not depend on the next (time series!)', 'Durbin-Watson test (≈ 2 best)'],
      ['6', 'Homoscedasticity', 'Spread of residuals stays roughly constant across x', 'Residual vs Predicted plot'],
    ],
    note: 'Durbin-Watson (0 to 4): ≈ 2 means no autocorrelation ✅ | < 2 means positive | > 2 means negative autocorrelation.',
  },
  {
    id: 's8-en-example-multicollinearity',
    type: 'example',
    order: 31,
    title: 'Multicollinearity: Height, Weight, and BMI Tell the Same Story!',
    scenario:
      'Suppose your model includes three features: Height, Weight, and BMI. What goes wrong?',
    walkthroughMarkdown:
      'Since `BMI = Weight / Height²`, these features carry redundant, overlapping information. The model gets confused about which feature actually drives y, causing weights to swing wildly (high **VIF**).',
    outcome:
      'Just like three uncles at a wedding giving three conflicting versions of the same advice! Fix: drop redundant features or add Regularization (Episode 9!).',
  },
  {
    id: 's8-en-summary-episode-8',
    type: 'summary',
    order: 32,
    title: 'What Salim Taught Shyam Today',
    points: [
      'Batch GD uses all m examples per step — smooth, but too slow on huge datasets.',
      'Stochastic GD (SGD) updates on 1 random example — fast, but noisy (the wedding dance!).',
      'Mini-Batch GD uses k examples (32–256) — the industry standard balancing speed and stability.',
      'With multiple features, unscaled ranges + large α can explode Cost in a single step (Dr. Mehra\'s case!).',
      'Normal Equation θ = (X^T X)^(-1) X^T y solves directly without α or iterations, but costs O(d³).',
      'If X^T X is non-invertible, use pseudo-inverse (pinv) or remove redundant features.',
      '6 Assumptions: Linearity, Normal residuals, No multicollinearity (VIF), Mean ≈ 0, No autocorrelation (DW ≈ 2), Homoscedasticity.',
    ],
  },
  {
    id: 's8-en-quiz-chai-break',
    type: 'quiz',
    order: 33,
    title: 'Chai Break Quiz ☕',
    questions: [
      {
        id: 's8q1-en',
        questionType: 'multiple-choice',
        prompt: 'You have 50 million rows of training data. Which Gradient Descent variant is the best choice?',
        options: [
          { id: 'a', text: 'Batch GD' },
          { id: 'b', text: 'Mini-Batch GD' },
          { id: 'c', text: 'Normal Equation' },
          { id: 'd', text: 'Pure Stochastic GD without decay' },
        ],
        correctOptionId: 'b',
        explanation: 'Mini-Batch GD (e.g., k=64 or 128) unlocks vectorized speed and smooth convergence on 50M rows — the industry default.',
      },
      {
        id: 's8q2-en',
        questionType: 'multiple-choice',
        prompt: 'Given X^T X = [[2, 4], [4, 10]] and X^T y = [6, 16]^T, what does the Normal Equation yield for θ = [θ₀, θ₁]?',
        options: [
          { id: 'a', text: '[1, 2]' },
          { id: 'b', text: '[-1, 2]' },
          { id: 'c', text: '[2, -1]' },
          { id: 'd', text: '[3, 1]' },
        ],
        correctOptionId: 'b',
        explanation: 'det = 2(10) - 4(4) = 4. Inverse = (1/4)[[10, -4], [-4, 2]]. Multiplying by [6, 16] gives (1/4)[60 - 64, -24 + 32] = (1/4)[-4, 8] = [-1, 2].',
      },
      {
        id: 's8q3-en',
        questionType: 'multiple-choice',
        prompt: 'Your dataset has 10,000 features. Should you pick Normal Equation or Gradient Descent?',
        options: [
          { id: 'a', text: 'Normal Equation (since it needs no α)' },
          { id: 'b', text: 'Gradient Descent (inverting a 10,001 × 10,001 matrix costs O(d³))' },
        ],
        correctOptionId: 'b',
        explanation: 'At 10,000 features, O(d³) matrix inversion becomes prohibitively slow and memory-heavy; Mini-Batch Gradient Descent is far faster.',
      },
      {
        id: 's8q4-en',
        questionType: 'multiple-choice',
        prompt: 'A Durbin-Watson test on your residuals returns 0.6. What does this indicate?',
        options: [
          { id: 'a', text: 'No autocorrelation (everything is fine)' },
          { id: 'b', text: 'Positive autocorrelation (residuals depend on previous residuals)' },
          { id: 'c', text: 'Negative autocorrelation' },
          { id: 'd', text: 'Zero mean error' },
        ],
        correctOptionId: 'b',
        explanation: 'Durbin-Watson ≈ 2 means no autocorrelation. A value of 0.6 is far below 2, indicating strong positive autocorrelation (common in time series).',
      },
    ],
  },
  {
    id: 's8-en-homework-episode-8',
    type: 'homework',
    order: 34,
    dueLabel: 'Before next Sunday evening',
    difficulty: 'medium',
    tasks: [
      'Imagine you are the wedding caterer with 1,000 laddoos. Would you choose Batch, Stochastic, or Mini-Batch tasting — and what batch size k?',
      'Drop your answer and reasoning in the comments — Salim promises 1 laddoo to the funniest explanation (if any are left!). 😄',
    ],
  },
  {
    id: 's8-en-dialogue-teaser',
    type: 'dialogue',
    order: 35,
    lines: [
      { id: 'e8d29-en', speaker: 'shyam', text: 'Next week is my turn to teach. Straight after the wedding!', emphasis: 'none', displayOrder: 0 },
      { id: 'e8d30-en', speaker: 'salim', text: 'What is the topic?', emphasis: 'none', displayOrder: 1 },
      {
        id: 'e8d31-en',
        speaker: 'shyam',
        text: 'Remember Chintu? Our neighborhood topper who memorized every single past exam paper word-for-word in 10th grade?',
        emphasis: 'none',
        displayOrder: 2,
      },
      { id: 'e8d32-en', speaker: 'salim', text: 'Oh yeah! And when a brand-new question paper showed up...', emphasis: 'none', displayOrder: 3 },
      {
        id: 'e8d33-en',
        speaker: 'shyam',
        text: '...he flunked! Next Sunday is that exact story: Overfitting, Underfitting, and Regularization — Ridge & Lasso.',
        emphasis: 'bold',
        displayOrder: 4,
      },
      { id: 'e8d34-en', speaker: 'salim', text: 'Wait, what does Chintu do these days?', emphasis: 'none', displayOrder: 5 },
      { id: 'e8d35-en', speaker: 'shyam', text: 'He is a property dealer with Gupta ji. Memorized every flat\'s price!', emphasis: 'none', displayOrder: 6 },
      { id: 'e8d36-en', speaker: 'salim', text: 'No wonder both of them price every new flat by "vibe"!', emphasis: 'none', displayOrder: 7 },
    ],
  },
  {
    id: 's8-en-teaser-next-episode',
    type: 'teaser',
    order: 36,
    nextEpisodeTitle: 'The Cramming Model: Overfitting and Regularization',
    nextEpisodeSlug: toSlug('Ratta Maar Model Overfitting Aur Regularization'),
    teaserText:
      'Next Sunday: Shyam explains Overfitting vs Underfitting, Bias-Variance Tradeoff, and Ridge & Lasso Regularization — starring Chintu the Topper!',
  },
];

async function seed(): Promise<void> {
  const parsed = contentBlocksSchema.safeParse(contentBlocks);
  if (!parsed.success) {
    console.error('Seed content blocks failed validation:');
    console.error(parsed.error.format());
    process.exit(1);
  }

  const parsedEpisode2 = contentBlocksSchema.safeParse(episode2ContentBlocks);
  if (!parsedEpisode2.success) {
    console.error('Episode 2 seed content blocks failed validation:');
    console.error(parsedEpisode2.error.format());
    process.exit(1);
  }

  const parsedEpisode3 = contentBlocksSchema.safeParse(episode3ContentBlocks);
  if (!parsedEpisode3.success) {
    console.error('Episode 3 seed content blocks failed validation:');
    console.error(parsedEpisode3.error.format());
    process.exit(1);
  }

  const parsedEpisode3Audio = episodeAudioSchema.safeParse(episode3Audio);
  if (!parsedEpisode3Audio.success) {
    console.error('Episode 3 audio script failed validation:');
    console.error(parsedEpisode3Audio.error.format());
    process.exit(1);
  }

  const parsedEpisode4 = contentBlocksSchema.safeParse(episode4ContentBlocks);
  if (!parsedEpisode4.success) {
    console.error('Episode 4 seed content blocks failed validation:');
    console.error(parsedEpisode4.error.format());
    process.exit(1);
  }

  const parsedEpisode5 = contentBlocksSchema.safeParse(episode5ContentBlocks);
  if (!parsedEpisode5.success) {
    console.error('Episode 5 seed content blocks failed validation:');
    console.error(parsedEpisode5.error.format());
    process.exit(1);
  }

  const parsedEpisode6 = contentBlocksSchema.safeParse(episode6ContentBlocks);
  if (!parsedEpisode6.success) {
    console.error('Episode 6 seed content blocks failed validation:');
    console.error(parsedEpisode6.error.format());
    process.exit(1);
  }

  const parsedEpisode7 = contentBlocksSchema.safeParse(episode7ContentBlocks);
  if (!parsedEpisode7.success) {
    console.error('Episode 7 seed content blocks failed validation:');
    console.error(parsedEpisode7.error.format());
    process.exit(1);
  }

  const parsedEpisode7En = contentBlocksSchema.safeParse(episode7ContentBlocksEn);
  if (!parsedEpisode7En.success) {
    console.error('Episode 7 (English) seed content blocks failed validation:');
    console.error(parsedEpisode7En.error.format());
    process.exit(1);
  }

  const parsedEpisode8 = contentBlocksSchema.safeParse(episode8ContentBlocks);
  if (!parsedEpisode8.success) {
    console.error('Episode 8 seed content blocks failed validation:');
    console.error(parsedEpisode8.error.format());
    process.exit(1);
  }

  const parsedEpisode8En = contentBlocksSchema.safeParse(episode8ContentBlocksEn);
  if (!parsedEpisode8En.success) {
    console.error('Episode 8 (English) seed content blocks failed validation:');
    console.error(parsedEpisode8En.error.format());
    process.exit(1);
  }

  await ensureAllIndexes();
  const db = await getDb();

  const now = new Date();

  const seriesSlug = toSlug('Machine Learning with Shyam and Salim');
  const seriesResult = await db.collection<Omit<SeriesDocument, '_id'>>(COLLECTIONS.SERIES).findOneAndUpdate(
    { slug: seriesSlug },
    {
      $set: {
        title: 'Machine Learning with Shyam and Salim',
        description:
          'Har Sunday, Shyam aur Salim ek-doosre ko Machine Learning sikhate hain — ek module, ek episode, ek Sunday at a time.',
        shortDescription: 'Do dost, ek chai, aur Machine Learning — module by module.',
        status: 'published',
        displayOrder: 0,
        totalModules: 2,
      },
      $setOnInsert: { createdAt: now },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );
  const series = seriesResult!;
  const seriesId = series._id.toHexString();

  const moduleSlug = toSlug('Module 2 Understanding and Preparing Data');
  const moduleResult = await db.collection<Omit<ModuleDocument, '_id'>>(COLLECTIONS.MODULES).findOneAndUpdate(
    { seriesId, slug: moduleSlug },
    {
      $set: {
        title: 'Module 2: Understanding and Preparing Data',
        description: 'Data objects, attributes, GIGO, aur data preparation ke fundamentals.',
        moduleNumber: 2,
        displayOrder: 1,
        status: 'published',
      },
      $setOnInsert: { createdAt: now },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );
  const moduleDoc = moduleResult!;
  const moduleId = moduleDoc._id.toHexString();

  const episodeSlug = toSlug('Machine Learning Mein Data Ki Aukaat');
  const readingTime = calculateReadingTime(parsed.data);

  await db.collection<Omit<EpisodeDocument, '_id'>>(COLLECTIONS.EPISODES).findOneAndUpdate(
    { slug: episodeSlug },
    {
      $set: {
        seriesId,
        moduleId,
        seriesSlug,
        seriesTitle: series.title,
        moduleSlug,
        moduleTitle: moduleDoc.title,
        title: 'Machine Learning Mein Data Ki Aukaat',
        subtitle: 'Pehla Sunday: GIGO, data objects, aur attributes — chai aur pakode ke saath',
        episodeNumber: 1,
        teacherCharacter: 'shyam',
        studentCharacter: 'salim',
        excerpt:
          'Ek Sunday subah, Shyam bina bataye Salim ke ghar chai peene aa jaata hai — aur usi pakoda-aur-chai ke beech samjhata hai ki Machine Learning mein "data ki aukaat" kyun sabse pehle aati hai.',
        location: "Salim's dining table",
        sessionDate: new Date('2026-02-08T05:45:00.000Z'),
        readingTime,
        contentBlocks: parsed.data,
        tags: ['data', 'fundamentals', 'gigo'],
        concepts: ['garbage-in-garbage-out', 'data-object', 'attribute'],
        status: 'published',
        // Published at the episode's own session date, not "now" — two
        // episodes seeded in the same script run must not share a
        // publishedAt timestamp, or "latest episode" queries (sorted by
        // publishedAt) have no stable winner.
        publishedAt: new Date('2026-02-08T05:45:00.000Z'),
        featured: false,
        seo: {
          metaTitle: 'Machine Learning Mein Data Ki Aukaat',
          metaDescription:
            'Shyam aur Salim samjhate hain GIGO, data objects aur attributes — Machine Learning ki sabse zaroori buniyaad.',
          noIndex: false,
        },
        createdBy: SEED_ACTOR,
        updatedBy: SEED_ACTOR,
      },
      $setOnInsert: { createdAt: now, revision: 1 },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );

  const episode2Slug = toSlug('Bengaluru Lucknow Data Ke Types Ki Kahani');
  const readingTime2 = calculateReadingTime(parsedEpisode2.data);

  await db.collection<Omit<EpisodeDocument, '_id'>>(COLLECTIONS.EPISODES).findOneAndUpdate(
    { slug: episode2Slug },
    {
      $set: {
        seriesId,
        moduleId,
        seriesSlug,
        seriesTitle: series.title,
        moduleSlug,
        moduleTitle: moduleDoc.title,
        title: 'Bengaluru + Lucknow = ? | Data Ke Types Ki Kahani',
        subtitle: 'Doosra Sunday: Nominal, Ordinal, Interval, Ratio aur Discrete vs Continuous',
        episodeNumber: 2,
        teacherCharacter: 'salim',
        studentCharacter: 'shyam',
        excerpt:
          'Is hafte roles badal gaye hain — Salim sikhata hai, Shyam seekhta hai. Chhat par parathon ke beech, dono seekhte hain ki har attribute pe har mathematical operation meaningful kyun nahi hota.',
        location: "Shyam's rooftop",
        sessionDate: new Date('2026-02-15T05:15:00.000Z'),
        readingTime: readingTime2,
        contentBlocks: parsedEpisode2.data,
        tags: ['data', 'attributes', 'data-types'],
        concepts: ['nominal-attribute', 'ordinal-attribute', 'interval-attribute', 'ratio-attribute'],
        status: 'published',
        publishedAt: new Date('2026-02-15T05:15:00.000Z'),
        featured: false,
        seo: {
          metaTitle: 'Bengaluru + Lucknow = ? | Data Ke Types Ki Kahani',
          metaDescription:
            'Salim aur Shyam samjhate hain nominal, ordinal, interval aur ratio attributes — aur discrete vs continuous data — Machine Learning ki zaroori buniyaad.',
          noIndex: false,
        },
        createdBy: SEED_ACTOR,
        updatedBy: SEED_ACTOR,
      },
      $setOnInsert: { createdAt: now, revision: 1 },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );

  const episode3Slug = toSlug('Data Mein Kachra Kahan Se Aata Hai');
  const readingTime3 = calculateReadingTime(parsedEpisode3.data);

  await db.collection<Omit<EpisodeDocument, '_id'>>(COLLECTIONS.EPISODES).findOneAndUpdate(
    { slug: episode3Slug },
    {
      $set: {
        seriesId,
        moduleId,
        seriesSlug,
        seriesTitle: series.title,
        moduleSlug,
        moduleTitle: moduleDoc.title,
        title: 'Data Mein Kachra Kahan Se Aata Hai?',
        subtitle: 'Teesra Sunday: Missing values, duplicates, inconsistent data, noise aur outliers',
        episodeNumber: 3,
        teacherCharacter: 'shyam',
        studentCharacter: 'salim',
        excerpt:
          'Baarish wali Sunday shaam, ek purana mohalla cricket register nikalta hai aur Shyam, Salim ko dikhata hai ki data mein paanch tarah ka kachra kahan chhupa hota hai.',
        location: "Salim's drawing room",
        sessionDate: new Date('2026-02-22T12:00:00.000Z'),
        readingTime: readingTime3,
        contentBlocks: parsedEpisode3.data,
        // Audio deliberately NOT attached for this episode — the TTS
        // pipeline (Indic Parler-TTS, Edge TTS, Google Chirp 3 HD) is
        // still being evaluated for accent/expressiveness quality.
        // `episode3Audio` above (still validated, just above) and the
        // scripts under scripts/tts/ remain ready to use once a pipeline
        // is settled; EpisodeAudioPlayer only renders when `audio` is
        // present on the document, so leaving it unset here is enough to
        // keep it off the public page — no UI code change needed.
        tags: ['data', 'data-quality', 'data-cleaning'],
        concepts: ['missing-values', 'duplicate-data', 'inconsistent-data', 'noise', 'outlier'],
        status: 'published',
        publishedAt: new Date('2026-02-22T12:00:00.000Z'),
        featured: true,
        seo: {
          metaTitle: 'Data Mein Kachra Kahan Se Aata Hai?',
          metaDescription:
            'Shyam aur Salim samjhate hain data quality issues — missing values, duplicates, inconsistent data, noise aur outliers.',
          noIndex: false,
        },
        createdBy: SEED_ACTOR,
        updatedBy: SEED_ACTOR,
      },
      // Explicitly removes any `audio` field a previous seed run may have
      // already written for this episode — $set alone only adds/updates
      // listed fields, it doesn't clear ones left out.
      $unset: { audio: '' },
      $setOnInsert: { createdAt: now, revision: 1 },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );

  const episode4Slug = toSlug('Kachra Saaf Karo Missing Values Aur Outliers Ka Ilaaj');
  const readingTime4 = calculateReadingTime(parsedEpisode4.data);

  await db.collection<Omit<EpisodeDocument, '_id'>>(COLLECTIONS.EPISODES).findOneAndUpdate(
    { slug: episode4Slug },
    {
      $set: {
        seriesId,
        moduleId,
        seriesSlug,
        seriesTitle: series.title,
        moduleSlug,
        moduleTitle: moduleDoc.title,
        title: 'Kachra Saaf Karo: Missing Values Aur Outliers Ka Ilaaj',
        subtitle: 'Chautha Sunday: Missing values, duplicates, inconsistent data aur outlier detection (IQR, 3-sigma, LOF, Isolation Forest)',
        episodeNumber: 4,
        teacherCharacter: 'salim',
        studentCharacter: 'shyam',
        excerpt:
          'Mohalle ke cricket ground ki tooti deewar pe, cutting chai ke saath, Salim apna badla leta hai aur Shyam ko sikhata hai ki missing values kaise bharte hain aur Raju ke 147 runs ka maths se postmortem kaise hota hai.',
        location: 'Mohalle ka cricket ground, boundary ki tooti hui deewar',
        // 9:30 AM IST on Sunday 2026-03-01.
        sessionDate: new Date('2026-03-01T04:00:00.000Z'),
        readingTime: readingTime4,
        contentBlocks: parsedEpisode4.data,
        tags: ['data', 'data-cleaning', 'missing-values', 'outliers'],
        concepts: ['missing-values', 'imputation', 'iqr', 'three-sigma-rule', 'masking', 'lof', 'isolation-forest'],
        status: 'published',
        publishedAt: new Date('2026-03-01T04:00:00.000Z'),
        featured: false,
        seo: {
          metaTitle: 'Kachra Saaf Karo: Missing Values Aur Outliers Ka Ilaaj',
          metaDescription:
            'Salim aur Shyam samjhate hain missing values ka ilaaj, duplicates, inconsistent data, aur outlier detection IQR, 3-sigma, LOF aur Isolation Forest se.',
          noIndex: false,
        },
        createdBy: SEED_ACTOR,
        updatedBy: SEED_ACTOR,
      },
      $setOnInsert: { createdAt: now, revision: 1 },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );

  const episode5Slug = toSlug('Data Ki Rasoi Smoothing Aggregation Aur Scaling');
  const readingTime5 = calculateReadingTime(parsedEpisode5.data);

  await db.collection<Omit<EpisodeDocument, '_id'>>(COLLECTIONS.EPISODES).findOneAndUpdate(
    { slug: episode5Slug },
    {
      $set: {
        seriesId,
        moduleId,
        seriesSlug,
        seriesTitle: series.title,
        moduleSlug,
        moduleTitle: moduleDoc.title,
        title: 'Data Ki Rasoi: Smoothing, Aggregation Aur Scaling',
        subtitle: 'Paanchwa Sunday: Data transformation — smoothing, aggregation, discretization, attribute construction aur feature scaling',
        episodeNumber: 5,
        teacherCharacter: 'shyam',
        studentCharacter: 'salim',
        excerpt:
          'Cooker ki seetiyan aur aunty ke rajma ki khushboo ke beech, Shyam aur Salim rasoi mein khade hokar seekhte hain ki data ko model ke liye kaise pakaya jaata hai: smoothing, aggregation, discretization aur feature scaling.',
        location: 'Shyam ke ghar ki rasoi',
        // 1:30 PM IST on Sunday 2026-03-08.
        sessionDate: new Date('2026-03-08T08:00:00.000Z'),
        readingTime: readingTime5,
        contentBlocks: parsedEpisode5.data,
        tags: ['data', 'data-transformation', 'feature-scaling', 'aggregation', 'smoothing'],
        concepts: ['data-transformation', 'aggregation', 'discretization', 'attribute-construction', 'feature-scaling'],
        status: 'published',
        publishedAt: new Date('2026-03-08T08:00:00.000Z'),
        featured: false,
        seo: {
          metaTitle: 'Data Ki Rasoi: Smoothing, Aggregation Aur Scaling',
          metaDescription:
            'Shyam aur Salim samjhate hain data transformation — smoothing, aggregation, discretization, attribute construction aur feature scaling (Min-Max, Standardization, Robust).',
          noIndex: false,
        },
        createdBy: SEED_ACTOR,
        updatedBy: SEED_ACTOR,
      },
      $setOnInsert: { createdAt: now, revision: 1 },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );

  const module3Slug = toSlug('Module 3 Linear Models');
  const module3Result = await db.collection<Omit<ModuleDocument, '_id'>>(COLLECTIONS.MODULES).findOneAndUpdate(
    { seriesId, slug: module3Slug },
    {
      $set: {
        title: 'Module 3: Linear Models',
        description: 'Linear Regression, cost functions, gradient descent, aur foundational predictive modeling.',
        moduleNumber: 3,
        displayOrder: 2,
        status: 'published',
      },
      $setOnInsert: { createdAt: now },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );
  const module3Doc = module3Result!;
  const module3Id = module3Doc._id.toHexString();

  const episode6Slug = toSlug('Ek Seedhi Line Ki Kahani Linear Regression');
  const readingTime6 = calculateReadingTime(parsedEpisode6.data);

  await db.collection<Omit<EpisodeDocument, '_id'>>(COLLECTIONS.EPISODES).findOneAndUpdate(
    { slug: episode6Slug },
    {
      $set: {
        seriesId,
        moduleId: module3Id,
        seriesSlug,
        seriesTitle: series.title,
        moduleSlug: module3Slug,
        moduleTitle: module3Doc.title,
        title: 'Ek Seedhi Line ki Kahani: Linear Regression',
        subtitle: 'Sunday Session #06: Gupta ji ki vibe vs Maths — Linear relationship, hypothesis function, residuals aur multiple regression',
        episodeNumber: 6,
        teacherCharacter: 'salim',
        studentCharacter: 'shyam',
        excerpt:
          'Gupta Property Dealer ke office ke bahar tapri par, Shyam aur Salim cutting chai ke saath flat ke rate ka hisaab lagate hain — aur Gupta ji ki "vibe" ko Linear Regression ke maths se harate hain.',
        location: 'Gupta Property Dealer ke office ke bahar, Chhotu ki ek aur tapri',
        // 6:00 PM IST on Sunday 2026-03-15.
        sessionDate: new Date('2026-03-15T12:30:00.000Z'),
        readingTime: readingTime6,
        contentBlocks: parsedEpisode6.data,
        tags: ['machine-learning', 'linear-regression', 'supervised-learning', 'regression', 'maths'],
        concepts: ['linear-relationship', 'dependent-independent-variables', 'residual', 'why-linear-regression-popular'],
        status: 'published',
        publishedAt: new Date('2026-03-15T12:30:00.000Z'),
        featured: true,
        seo: {
          metaTitle: 'Ek Seedhi Line ki Kahani: Linear Regression',
          metaDescription:
            'Salim aur Shyam samjhate hain Linear Regression — linear relationship, hypothesis function, slope and intercept, residuals aur multiple regression.',
          noIndex: false,
        },
        createdBy: SEED_ACTOR,
        updatedBy: SEED_ACTOR,
      },
      $setOnInsert: { createdAt: now, revision: 1 },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );

  const episode7Slug = toSlug('Galti Ka Hisaab Cost Function Aur Gradient Descent');
  const readingTime7 = calculateReadingTime(parsedEpisode7.data);

  await db.collection<Omit<EpisodeDocument, '_id'>>(COLLECTIONS.EPISODES).findOneAndUpdate(
    { slug: episode7Slug },
    {
      $set: {
        seriesId,
        moduleId: module3Id,
        seriesSlug,
        seriesTitle: series.title,
        moduleSlug: module3Slug,
        moduleTitle: module3Doc.title,
        title: 'Galti ka Hisaab: Cost Function aur Gradient Descent',
        titleEn: 'Counting the Mistakes: Cost Function & Gradient Descent',
        subtitle:
          'Sunday Session #07: Kohre mein pahad utarna — Squared Error, Global Minimum, Learning Rate, Convergence aur MSE vs MAE vs RMSE',
        subtitleEn:
          'Sunday Session #07: Descending a foggy mountain — Squared Error, Global Minimum, Learning Rate, Convergence, and MSE vs MAE vs RMSE',
        episodeNumber: 7,
        teacherCharacter: 'shyam',
        studentCharacter: 'salim',
        excerpt:
          'Pahadi wale mandir par ghane kohre ke beech, Shyam Salim ko sikhata hai ki "sabse achhi line" ka hisaab Cost Function (MSE) aur Gradient Descent se kaise lagate hain.',
        excerptEn:
          'Trapped in dense fog at a hilltop temple, Shyam teaches Salim how to find the "best line" using the Squared Error Cost Function and Gradient Descent.',
        location: 'Shehar ke bahar pahadi wala mandir',
        // 7:30 AM IST on Sunday 2026-03-22.
        sessionDate: new Date('2026-03-22T02:00:00.000Z'),
        readingTime: readingTime7,
        contentBlocks: parsedEpisode7.data,
        contentBlocksEn: parsedEpisode7En.data,
        tags: ['machine-learning', 'cost-function', 'gradient-descent', 'mse', 'linear-models'],
        concepts: ['cost-function', 'gradient-descent'],
        status: 'published',
        publishedAt: new Date('2026-03-22T02:00:00.000Z'),
        featured: true,
        seo: {
          metaTitle: 'Galti ka Hisaab: Cost Function aur Gradient Descent',
          metaDescription:
            'Shyam aur Salim samjhate hain Cost Function (MSE), Global Minimum, Gradient Descent, Learning Rate (alpha), Convergence aur MSE vs MAE vs RMSE.',
          noIndex: false,
        },
        createdBy: SEED_ACTOR,
        updatedBy: SEED_ACTOR,
      },
      $setOnInsert: { createdAt: now, revision: 1 },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );

  const episode8Slug = toSlug('Pahaad Utarne Ke Teen Tareeke Aur Ek Helicopter');
  const readingTime8 = calculateReadingTime(parsedEpisode8.data);

  await db.collection<Omit<EpisodeDocument, '_id'>>(COLLECTIONS.EPISODES).findOneAndUpdate(
    { slug: episode8Slug },
    {
      $set: {
        seriesId,
        moduleId: module3Id,
        seriesSlug,
        seriesTitle: series.title,
        moduleSlug: module3Slug,
        moduleTitle: module3Doc.title,
        title: 'Pahaad Utarne ke Teen Tareeke, aur Ek Helicopter',
        titleEn: 'Three Ways Down the Mountain, and a Helicopter',
        subtitle:
          'Sunday Session #08: Batch, Stochastic & Mini-Batch GD, Dr. Mehra ka multiple-feature numerical, Normal Equation aur Linear Regression ke assumptions',
        subtitleEn:
          'Sunday Session #08: Batch, Stochastic & Mini-Batch GD, Dr. Mehra\'s multi-feature numerical, the Normal Equation, and Linear Regression assumptions',
        episodeNumber: 8,
        teacherCharacter: 'salim',
        studentCharacter: 'shyam',
        excerpt:
          'Shaadi ki chhat par halwai ke laddoo chakhte hue, Salim batata hai Batch vs Mini-Batch vs Stochastic GD, Dr. Mehra ke BP readings par multiple-feature GD, aur Normal Equation ka seedha helicopter!',
        excerptEn:
          'Over wedding laddoos on the rooftop, Salim breaks down Batch vs Mini-Batch vs Stochastic GD, Dr. Mehra\'s multi-feature GD numerical, and the Normal Equation helicopter shortcut!',
        location: 'Shyam ke ghar ki chhat, Bhaiya ki shaadi se teen din pehle',
        // 11:00 AM IST on Sunday 2026-03-29.
        sessionDate: new Date('2026-03-29T05:30:00.000Z'),
        readingTime: readingTime8,
        contentBlocks: parsedEpisode8.data,
        contentBlocksEn: parsedEpisode8En.data,
        tags: [
          'machine-learning',
          'gradient-descent',
          'mini-batch-gd',
          'normal-equation',
          'linear-regression',
        ],
        concepts: ['gd-variants', 'normal-equation'],
        status: 'published',
        publishedAt: new Date('2026-03-29T05:30:00.000Z'),
        featured: true,
        seo: {
          metaTitle: 'Pahaad Utarne ke Teen Tareeke, aur Ek Helicopter',
          metaDescription:
            'Salim aur Shyam samjhate hain Batch, Stochastic aur Mini-Batch Gradient Descent, multiple-feature GD numerical, Normal Equation aur Linear Regression ke assumptions.',
          noIndex: false,
        },
        createdBy: SEED_ACTOR,
        updatedBy: SEED_ACTOR,
      },
      $setOnInsert: { createdAt: now, revision: 1 },
      $currentDate: { updatedAt: true },
    },
    { upsert: true, returnDocument: 'after' },
  );

  console.warn('Seed complete:');
  console.warn(`  series:    /series/${seriesSlug}`);
  console.warn(`  module 2:  /series/${seriesSlug}/module/${moduleSlug}`);
  console.warn(`  module 3:  /series/${seriesSlug}/module/${module3Slug}`);
  console.warn(`  episode 1: /episodes/${episodeSlug}`);
  console.warn(`  episode 2: /episodes/${episode2Slug}`);
  console.warn(`  episode 3: /episodes/${episode3Slug} (audio not attached yet)`);
  console.warn(`  episode 4: /episodes/${episode4Slug}`);
  console.warn(`  episode 5: /episodes/${episode5Slug}`);
  console.warn(`  episode 6: /episodes/${episode6Slug}`);
  console.warn(`  episode 7: /episodes/${episode7Slug}`);
  console.warn(`  episode 8: /episodes/${episode8Slug}`);
}

seed()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  });
