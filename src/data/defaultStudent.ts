import { StudentModel, SpacedCard, DailySessionStep } from '../types';

const INITIAL_SPACED_CARDS: SpacedCard[] = [
  {
    id: 'sc_1',
    topicId: 'cell_biology',
    subtopicId: 'cell_transport',
    prompt: 'Define active transport in plant root hair cells.',
    answer: 'The movement of mineral ions from a lower concentration in soil to a higher concentration inside root hair cells (against concentration gradient) using energy from respiration via carrier proteins.',
    keyTerminology: ['against concentration gradient', 'low to high', 'energy from respiration', 'carrier proteins'],
    box: 2,
    lastReviewed: new Date(Date.now() - 2 * 86400000).toISOString(),
    nextReviewDue: new Date(Date.now() - 86400000).toISOString(), // Due now
    intervalDays: 2,
    streak: 2,
    easeFactor: 2.5
  },
  {
    id: 'sc_2',
    topicId: 'organisation',
    subtopicId: 'enzymes_digestion',
    prompt: 'What happens to an enzyme when it is heated significantly above its optimum temperature?',
    answer: 'Excess thermal kinetic energy breaks bonds holding the tertiary protein structure. The active site permanently changes shape (denatured) so the substrate is no longer complementary and cannot bind.',
    keyTerminology: ['denatured', 'active site changes shape', 'bonds break', 'no longer complementary'],
    box: 1,
    lastReviewed: new Date(Date.now() - 3 * 86400000).toISOString(),
    nextReviewDue: new Date(Date.now() - 86400000).toISOString(), // Due now
    intervalDays: 1,
    streak: 1,
    easeFactor: 2.3
  },
  {
    id: 'sc_3',
    topicId: 'bioenergetics',
    subtopicId: 'photosynthesis_limiting',
    prompt: 'State the Inverse Square Law formula relating light intensity to lamp distance.',
    answer: 'Light Intensity ∝ 1 / (distance)². If distance is doubled (x2), light intensity decreases by a factor of 4 (1/4th).',
    keyTerminology: ['1/d²', 'inverse square law', 'factor of 4'],
    box: 1,
    lastReviewed: new Date(Date.now() - 4 * 86400000).toISOString(),
    nextReviewDue: new Date(Date.now() - 86400000).toISOString(), // Due now
    intervalDays: 1,
    streak: 0,
    easeFactor: 2.1
  },
  {
    id: 'sc_4',
    topicId: 'infection_response',
    subtopicId: 'immunity_vaccination',
    prompt: 'Why are antibiotics ineffective against viral diseases such as influenza or colds?',
    answer: 'Viruses live and reproduce inside host cells and do not have cell walls or bacterial metabolism. Antibiotics only kill bacteria by targeting bacterial cell walls or ribosomes.',
    keyTerminology: ['viruses live inside host cells', 'lack cell walls', 'only kill bacteria'],
    box: 3,
    lastReviewed: new Date(Date.now() - 6 * 86400000).toISOString(),
    nextReviewDue: new Date(Date.now() + 86400000).toISOString(),
    intervalDays: 7,
    streak: 3,
    easeFactor: 2.6
  },
  {
    id: 'sc_5',
    topicId: 'homeostasis_response',
    subtopicId: 'hormonal_glucose',
    prompt: 'Explain what hormone the pancreas secretes when blood glucose is low and what it does.',
    answer: 'The pancreas secretes GLUCAGON. Glucagon travels in blood and stimulates liver and muscle cells to convert stored insoluble GLYCOGEN back into soluble GLUCOSE.',
    keyTerminology: ['glucagon', 'pancreas', 'glycogen into glucose', 'liver cells'],
    box: 2,
    lastReviewed: new Date(Date.now() - 2 * 86400000).toISOString(),
    nextReviewDue: new Date(Date.now() - 86400000).toISOString(),
    intervalDays: 2,
    streak: 2,
    easeFactor: 2.4
  }
];

export function generateDailySessionSteps(): DailySessionStep[] {
  return [
    {
      id: 'step_1',
      type: 'retrieval',
      title: '1. Active Transport & Cell Transport — Spaced Recall',
      description: 'Rapid active recall question on root hair concentration gradients.',
      topicId: 'cell_biology',
      completed: false
    },
    {
      id: 'step_2',
      type: 'misconception_remediation',
      title: '2. Photosynthesis vs Plant Respiration — Misconception Hunter',
      description: 'Diagnostic probe on gas exchange in darkness vs light.',
      topicId: 'bioenergetics',
      misconceptionId: 'plants_do_not_respire',
      completed: false
    },
    {
      id: 'step_3',
      type: 'practical',
      title: '3. Potato Osmosis RP2 — Variable & Graph Analysis',
      description: 'Find the isotonic point on a mass change curve.',
      topicId: 'cell_biology',
      completed: false
    },
    {
      id: 'step_4',
      type: 'calculation',
      title: '4. Inverse Square Law Math — Precision Calculation',
      description: 'Calculate light intensity factor change when moving lamp.',
      topicId: 'bioenergetics',
      completed: false
    },
    {
      id: 'step_5',
      type: 'exam_6_marker',
      title: '5. Carbon Recycling & Ecology — 6-Mark Exam Mastery',
      description: 'Write an extended response using exact AQA/Edexcel mark scheme points.',
      topicId: 'ecology',
      questionId: 'eq_eco_1',
      completed: false
    }
  ];
}

export const DEFAULT_STUDENT_MODEL: StudentModel = {
  name: 'Alex',
  aiProvider: 'mistral',
  aiModel: 'mistral-medium-3.5',
  narratorVoice: 'InstantUK',
  voicePitch: 1.05,
  voiceRate: 1.02,
  examBoard: 'AQA',
  tier: 'Higher',
  targetGrade: 8,
  currentGradeEstimate: 6.4,
  studyStreakDays: 5,
  lastActiveDate: new Date().toISOString().split('T')[0],
  topicMastery: {
    cell_biology: 78,
    organisation: 68,
    infection_response: 52,
    bioenergetics: 48,
    homeostasis_response: 62,
    inheritance_evolution: 56,
    ecology: 80
  },
  examSkills: {
    recall: 76,
    application: 62,
    calculations: 44,
    extendedWriting: 50,
    dataInterpretation: 65,
    requiredPracticals: 58
  },
  misconceptions: [
    {
      id: 'mr_1',
      misconceptionId: 'active_transport_diffusion',
      topicId: 'cell_biology',
      status: 'reviewing',
      diagnosedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      attemptsCount: 2
    },
    {
      id: 'mr_2',
      misconceptionId: 'plants_do_not_respire',
      topicId: 'bioenergetics',
      status: 'active',
      diagnosedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      attemptsCount: 1
    },
    {
      id: 'mr_3',
      misconceptionId: 'antibiotics_kill_viruses',
      topicId: 'infection_response',
      status: 'cleared',
      diagnosedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
      attemptsCount: 3
    }
  ],
  spacedCards: INITIAL_SPACED_CARDS,
  completedQuestionsCount: 14,
  totalMarksScored: 58,
  totalMarksPossible: 76,
  completedPracticals: ['rp1_microscopy', 'rp3_food_tests'],
  dailySession: {
    date: new Date().toISOString().split('T')[0],
    completed: false,
    steps: generateDailySessionSteps()
  }
};

const STORAGE_KEY = 'bioelite_gcse_student_v1';

export function loadStudentModel(): StudentModel {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return DEFAULT_STUDENT_MODEL;
    const parsed = JSON.parse(data);
    
    // Ensure default AI provider is Mistral Medium 3.5 if not set
    if (!parsed.aiProvider) {
      parsed.aiProvider = 'mistral';
    }
    if (!parsed.aiModel) {
      parsed.aiModel = 'mistral-medium-3.5';
    }

    // Ensure instant UK voice is default unless user explicitly chose cloud voice
    if (!parsed.narratorVoice || parsed.narratorVoice === 'Achird') {
      parsed.narratorVoice = 'InstantUK';
    }

    // Refresh daily session if date has changed
    const today = new Date().toISOString().split('T')[0];
    if (parsed.dailySession?.date !== today) {
      parsed.dailySession = {
        date: today,
        completed: false,
        steps: generateDailySessionSteps()
      };
    }
    return parsed;
  } catch {
    return DEFAULT_STUDENT_MODEL;
  }
}

export function saveStudentModel(model: StudentModel): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(model));
  } catch (err) {
    console.error('Failed to save student model to localStorage', err);
  }
}
