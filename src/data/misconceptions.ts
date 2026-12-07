import { Misconception } from '../types';

export const MISCONCEPTIONS_DATABASE: Misconception[] = [
  {
    id: 'active_transport_diffusion',
    topicId: 'cell_biology',
    title: 'Active Transport vs Diffusion Gradient',
    faultyBelief: 'Active transport moves particles down a concentration gradient or does not require cellular energy.',
    scientificTruth: 'Active transport moves substances AGAINST the concentration gradient (from low to high concentration) and requires energy released from aerobic respiration and transport proteins.',
    diagnosticQuestion: 'If glucose concentration is higher inside a root hair cell than in the surrounding soil water, how does the plant cell absorb more glucose, and what does this process require?',
    expectedFaultyAnswer: 'By diffusion, moving down the gradient without energy.',
    remediationSnippet: 'Diffusion only works when particles move from HIGH to LOW concentration. When moving from LOW (outside) to HIGH (inside), the cell must pump particles AGAINST the gradient. This is ACTIVE TRANSPORT and requires energy released from respiration.',
    followUpQuestion: 'Why would a cyanide poison that stops aerobic respiration in root cells immediately halt active transport of mineral ions?',
    followUpExpected: 'Because active transport requires energy released from respiration; without respiration, no energy (ATP) is available to power the protein carriers.'
  },
  {
    id: 'osmosis_direction_water',
    topicId: 'cell_biology',
    title: 'Osmosis & Solution Concentrations',
    faultyBelief: 'Sugar or salt moves into/out of the cell during osmosis, or water moves from concentrated to dilute.',
    scientificTruth: 'Osmosis is purely the net diffusion of WATER molecules from a dilute solution (high water potential) to a concentrated solution (low water potential) across a partially permeable membrane.',
    diagnosticQuestion: 'Before I explain osmosis: what happens to the mass of a plant potato cylinder placed in a 20% concentrated sucrose solution, and why?',
    expectedFaultyAnswer: 'The potato absorbs sugar so its mass increases, or sugar enters the cell.',
    remediationSnippet: 'Sugar molecules are too large to pass through the partially permeable cell membrane. Instead, WATER molecules leave the potato cells by osmosis (from higher water concentration inside to lower water concentration outside in the solution), causing the potato cells to become plasmolysed/flaccid and lose mass.',
    followUpQuestion: 'If the potato cylinder mass stayed exactly unchanged at 0.3 mol/dm³ sucrose, what does this tell us about the concentration inside the potato cytoplasm?',
    followUpExpected: 'The cytoplasm inside the potato cells has the exact same concentration (isotonic) as 0.3 mol/dm³ sucrose, so there is no net movement of water.'
  },
  {
    id: 'enzymes_die_when_heated',
    topicId: 'organisation',
    title: 'Enzyme Denaturation vs "Dying"',
    faultyBelief: 'Enzymes are living organisms that die or melt when heated above their optimum temperature.',
    scientificTruth: 'Enzymes are protein molecules (not living cells). High temperatures break the bonds holding the 3D tertiary protein structure, changing the shape of the active site so the substrate is no longer complementary (denaturation).',
    diagnosticQuestion: 'A student wrote: "At 60°C, the amylase enzyme died because it was too hot." What is scientifically incorrect with this statement?',
    expectedFaultyAnswer: 'The enzyme didn\'t die, it just melted or fell asleep.',
    remediationSnippet: 'Enzymes are protein molecules, not living organisms, so they cannot "die". At high temperatures (above 40°C), excess kinetic energy breaks the chemical bonds holding the protein chain in shape. The ACTIVE SITE changes shape. The substrate can no longer fit into the active site (no longer complementary), so no enzyme-substrate complexes can form. The enzyme is DENATURED.',
    followUpQuestion: 'Why can a denatured enzyme not resume functioning even after the temperature cools back down to 37°C?',
    followUpExpected: 'The change to the active site shape is permanent; the broken chemical bonds cannot reassemble into their original complementary conformation.'
  },
  {
    id: 'antibiotics_kill_viruses',
    topicId: 'infection_response',
    title: 'Antibiotics vs Viruses',
    faultyBelief: 'Antibiotics can cure viral infections such as colds, influenza, or measles.',
    scientificTruth: 'Antibiotics only kill BACTERIA (by damaging bacterial cell walls or interfering with bacterial metabolism). Viruses reproduce inside host cells and lack cell walls, so antibiotics are completely ineffective and could lead to antibiotic resistance.',
    diagnosticQuestion: 'If a patient has a severe case of influenza (flu), why will a doctor refuse to prescribe amoxicillin (an antibiotic)?',
    expectedFaultyAnswer: 'Because the flu is too strong for amoxicillin or the doctor wants to give painkillers first.',
    remediationSnippet: 'Influenza is caused by a VIRUS, not bacteria. Viruses live and reproduce INSIDE human host cells. Antibiotics only target bacterial cellular structures (like cell walls or bacterial ribosomes) and cannot kill viruses. Prescribing antibiotics for viral illnesses would harm beneficial body bacteria and select for antibiotic-resistant bacteria.',
    followUpQuestion: 'What type of medication can relieve the headache and fever symptoms of a cold without killing the pathogen?',
    followUpExpected: 'Painkillers (e.g. paracetamol/ibuprofen) treat symptoms of disease but do not kill pathogens.'
  },
  {
    id: 'plants_get_food_from_soil',
    topicId: 'bioenergetics',
    title: 'Plant Nutrition & Photosynthesis Carbon Source',
    faultyBelief: 'Plants absorb their food (glucose/organic mass) from the soil through their roots.',
    scientificTruth: 'Plants make their own food (glucose) by photosynthesis using carbon dioxide from the air and water from the soil. The carbon in glucose comes exclusively from CO2 diffused through stomata.',
    diagnosticQuestion: 'Where does the vast majority of the dry biomass and carbon in a giant 5-tonne oak tree come from as it grows from an acorn?',
    expectedFaultyAnswer: 'From nutrients, soil, and minerals absorbed through the roots.',
    remediationSnippet: 'The dry biomass of a plant comes from carbon dioxide absorbed from the AIR through stomata. In photosynthesis, light energy converts CO2 and H2O into glucose (C6H12O6), which is converted into cellulose for cell walls and starch for storage. Roots only absorb water and tiny amounts of dissolved mineral ions (like nitrates for proteins and magnesium for chlorophyll).',
    followUpQuestion: 'Why does a plant deficient in magnesium ions have yellow leaves and stunted growth?',
    followUpExpected: 'Magnesium is required to synthesise chlorophyll; without chlorophyll, less light is absorbed, resulting in less photosynthesis and less glucose for growth.'
  },
  {
    id: 'respiration_creates_energy',
    topicId: 'bioenergetics',
    title: 'Respiration "Creates" Energy vs Energy Release',
    faultyBelief: 'Respiration creates or produces new energy, or is the same process as breathing/ventilation.',
    scientificTruth: 'Energy cannot be created or destroyed (Law of Conservation of Energy). Respiration is an exothermic chemical reaction occurring in cells that RELEASES chemical energy stored in glucose.',
    diagnosticQuestion: 'In an exam, why would writing "Mitochondria produce energy for the cell" receive 0 marks from an AQA or Edexcel examiner?',
    expectedFaultyAnswer: 'Because ribosomes produce energy instead, or because it should say ATP.',
    remediationSnippet: 'Examiners strictly penalise the phrase "produce/make energy". Energy is not created; it is RELEASED from chemical bonds in glucose through the exothermic reaction of aerobic respiration.',
    followUpQuestion: 'Complete the sentence using exact GCSE mark scheme terms: "Mitochondria are the site of aerobic respiration, which..."',
    followUpExpected: '...releases energy for metabolic processes in the cell.'
  },
  {
    id: 'plants_do_not_respire',
    topicId: 'bioenergetics',
    title: 'Plant Respiration vs Photosynthesis',
    faultyBelief: 'Plants only photosynthesise and animals only respire, or plants only respire in the dark.',
    scientificTruth: 'All living cells (including plant cells) respire continuously 24 hours a day to survive. Photosynthesis only occurs when light is present.',
    diagnosticQuestion: 'A glass bell jar containing a healthy potted geranium plant is kept in total darkness for 24 hours. What happens to the oxygen and carbon dioxide levels inside the jar?',
    expectedFaultyAnswer: 'Oxygen levels stay the same because plants only make oxygen, or plants fall asleep.',
    remediationSnippet: 'In the dark, photosynthesis CANNOT happen (no light energy). However, the plant cells are still alive and must RESPIRE continuously. Respiration takes in oxygen and releases carbon dioxide. Therefore, oxygen levels decrease and carbon dioxide levels increase.',
    followUpQuestion: 'At what light intensity does the rate of photosynthesis in a leaf exactly equal the rate of respiration, and what is this point called?',
    followUpExpected: 'The compensation point (where net gas exchange is zero because CO2 produced by respiration equals CO2 absorbed by photosynthesis).'
  },
  {
    id: 'glucose_glycogen_glucagon_confusion',
    topicId: 'homeostasis_response',
    title: 'Glucose vs Glycogen vs Glucagon',
    faultyBelief: 'Confusing the soluble blood sugar, the insoluble storage carbohydrate, and the pancreatic hormone.',
    scientificTruth: 'Glucose is the soluble monomer sugar in blood. Glycogen is the insoluble storage polymer in liver/muscles. Glucagon is the hormone secreted by the pancreas when blood glucose is low.',
    diagnosticQuestion: 'When blood sugar drops after fasting for 8 hours, what hormone is secreted by the pancreas, and what does it trigger the liver to do?',
    expectedFaultyAnswer: 'Insulin converts glucose into glycogen.',
    remediationSnippet: 'Memory trick: "GLUCA-GON when glucose is GONE". When blood glucose is low, the pancreas secretes GLUCAGON (hormone). Glucagon stimulates liver cells to break down stored GLYCOGEN into GLUCOSE and release it into the blood. When blood glucose is high (after eating), the pancreas secretes INSULIN, converting glucose into stored glycogen.',
    followUpQuestion: 'Why is glucose converted into insoluble glycogen for storage inside liver cells rather than stored as free glucose molecules?',
    followUpExpected: 'Free glucose is soluble and would alter the water potential, causing water to enter cells by osmosis and causing swelling/lysis. Glycogen is insoluble and has no osmotic effect.'
  },
  {
    id: 'dominant_means_more_common',
    topicId: 'inheritance_evolution',
    title: 'Dominant Allele vs Population Frequency',
    faultyBelief: 'A dominant allele is always more common or "stronger/better" in a population than a recessive allele.',
    scientificTruth: 'Dominant simply means the allele is expressed in the phenotype when at least one copy is present (heterozygous). It has nothing to do with frequency or evolutionary fitness (e.g. Polydactyly is dominant but very rare).',
    diagnosticQuestion: 'Polydactyly (having extra fingers or toes) is caused by a dominant allele (D). Why is the majority of the UK population born with 5 digits (dd)?',
    expectedFaultyAnswer: 'Because dominant genes take over eventually or polydactyly is recessive.',
    remediationSnippet: 'Dominant alleles do NOT automatically spread or become common. The recessive allele (d for 5 digits) happens to be vastly more frequent in the gene pool. Dominant only refers to how the gene is expressed in an individual (Dd or DD gives polydactyly), not its frequency in the population.',
    followUpQuestion: 'If one parent is heterozygous for polydactyly (Dd) and the other has normal 5 digits (dd), what is the percentage chance their child has polydactyly?',
    followUpExpected: '50% (Punnett cross of Dd x dd gives 2 Dd and 2 dd).'
  },
  {
    id: 'lamarck_acquired_characteristics',
    topicId: 'inheritance_evolution',
    title: 'Natural Selection vs "Organisms Deciding to Adapt"',
    faultyBelief: 'Organisms choose to evolve or pass on physical characteristics acquired during their lifetime (e.g. giraffes stretching necks).',
    scientificTruth: 'Evolution occurs via Darwinian natural selection: random mutations produce genetic variation; individuals with advantageous alleles are more likely to survive and reproduce, passing alleles to offspring.',
    diagnosticQuestion: 'A student explains: "Arctic foxes developed white fur because they needed to blend into the snow so they could hide from predators." How would you re-write this using Darwinian natural selection?',
    expectedFaultyAnswer: 'The foxes adapted to the cold weather by turning their fur white over winter.',
    remediationSnippet: 'Organisms do not develop traits because they "need" them. Correct 4-step GCSE model: 1. Random mutations created genetic variation in fur color. 2. Foxes with whiter fur were better camouflaged in snow, so were more likely to survive and catch prey. 3. These surviving foxes reproduced and passed on the advantageous allele for white fur to offspring. 4. Over many generations, the frequency of the white fur allele increased.',
    followUpQuestion: 'Why does indiscriminate overuse of antibiotics in farming accelerate the evolution of resistant bacterial strains?',
    followUpExpected: 'It creates strong selection pressure: non-resistant bacteria are killed, while rare mutants with resistance alleles survive, reproduce rapidly without competition, and increase in frequency.'
  }
];
