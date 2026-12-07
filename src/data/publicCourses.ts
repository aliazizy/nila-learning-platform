export interface PublicCourse {
  id: string;
  title: string;
  subject: string;
  examBoard: 'AQA' | 'Edexcel' | 'OCR';
  level: string;
  tier: 'Higher' | 'Foundation' | 'All';
  description: string;
  topicsCount: number;
  estimatedHours: number;
  highlightedTopics: string[];
  isAvailable: boolean;
}

export const PUBLIC_COURSES: PublicCourse[] = [
  {
    id: 'aqa-bio-higher',
    title: 'AQA GCSE Biology — Higher Tier',
    subject: 'Biology',
    examBoard: 'AQA',
    level: 'GCSE (Grades 9–4)',
    tier: 'Higher',
    description: 'Master cell biology, organ systems, bioenergetics, genetics, and ecology with exam board-specific examiner alerts and Socratic remediation.',
    topicsCount: 7,
    estimatedHours: 24,
    highlightedTopics: ['1. Cell Biology', '2. Organisation', '4. Bioenergetics', '6. Inheritance & Evolution'],
    isAvailable: true,
  },
  {
    id: 'aqa-bio-foundation',
    title: 'AQA GCSE Biology — Foundation Tier',
    subject: 'Biology',
    examBoard: 'AQA',
    level: 'GCSE (Grades 5–1)',
    tier: 'Foundation',
    description: 'Clear, bite-sized diagnostic lessons tailored for core GCSE Biology concepts with structured recall questions and diagram analysis.',
    topicsCount: 7,
    estimatedHours: 20,
    highlightedTopics: ['1. Cell Structure', '3. Infection & Response', '5. Homeostasis', '7. Ecology'],
    isAvailable: true,
  },
  {
    id: 'edexcel-bio-higher',
    title: 'Edexcel GCSE (9–1) Biology',
    subject: 'Biology',
    examBoard: 'Edexcel',
    level: 'GCSE (Grades 9–1)',
    tier: 'Higher',
    description: 'Comprehensive coverage of key biological concepts, genetics, and core practicals for the Edexcel specification.',
    topicsCount: 9,
    estimatedHours: 26,
    highlightedTopics: ['Topic 1: Key Concepts', 'Topic 3: Genetics', 'Topic 5: Health & Disease'],
    isAvailable: true,
  },
  {
    id: 'ocr-bio-gateway',
    title: 'OCR Gateway GCSE Biology A',
    subject: 'Biology',
    examBoard: 'OCR',
    level: 'GCSE (Grades 9–1)',
    tier: 'Higher',
    description: 'Focus on understanding organisms, community interactions, and experimental skills for OCR Gateway Science.',
    topicsCount: 6,
    estimatedHours: 22,
    highlightedTopics: ['B1: Cell-Level Systems', 'B3: Organism Systems', 'B6: Global Challenges'],
    isAvailable: true,
  },
  {
    id: 'gcse-chemistry-trilogy',
    title: 'GCSE Chemistry (Combined Science Trilogy)',
    subject: 'Chemistry',
    examBoard: 'AQA',
    level: 'GCSE (Grades 9–1)',
    tier: 'All',
    description: 'Atomic structure, bonding, quantitative chemistry, and organic reactions designed to build fundamental chemical intuition.',
    topicsCount: 10,
    estimatedHours: 28,
    highlightedTopics: ['C1: Atomic Structure', 'C2: Bonding & Properties', 'C4: Chemical Changes'],
    isAvailable: true,
  },
  {
    id: 'gcse-physics-trilogy',
    title: 'GCSE Physics (Combined Science Trilogy)',
    subject: 'Physics',
    examBoard: 'AQA',
    level: 'GCSE (Grades 9–1)',
    tier: 'All',
    description: 'Energy transfers, electricity, particle model of matter, and atomic structure with step-by-step equation problem solving.',
    topicsCount: 7,
    estimatedHours: 24,
    highlightedTopics: ['P1: Energy', 'P2: Electricity', 'P4: Atomic Structure'],
    isAvailable: true,
  },
];
