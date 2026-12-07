import { ExamQuestion } from '../types';

export const EXAM_QUESTIONS_BANK: ExamQuestion[] = [
  {
    id: 'eq_cell_1',
    topicId: 'cell_biology',
    subtopicId: 'cell_structure',
    specReference: 'AQA 4.1.1.1 / Edexcel 1.1',
    paper: 1,
    tier: 'Higher',
    commandWord: 'Compare',
    marks: 6,
    questionText: 'Compare the structure of a eukaryotic plant cell with a prokaryotic bacterial cell. In your answer you should refer to similarities and differences in organelles, genetic material, and cell size.',
    contextData: {
      type: 'scenario',
      content: 'A student is studying electron micrographs of a palisade mesophyll cell and an Escherichia coli bacterium.'
    },
    markScheme: [
      { point: 'Level 3 (5-6 marks): Detailed comparison covering organelles, genetic material, and cell size with correct biological terminology.', isBold: true },
      { point: 'Similarities: Both have a cytoplasm, cell membrane, ribosomes, and a cell wall (plant cell wall made of cellulose; bacterial made of murein/peptidoglycan).' },
      { point: 'Organelle differences: Plant cells contain mitochondria, chloroplasts, and a permanent vacuole; bacterial cells lack all membrane-bound organelles.', isBold: true },
      { point: 'Genetic material differences: Plant cell DNA is linear and enclosed in a membrane-bound nucleus; bacterial DNA is a single circular loop in the cytoplasm and may contain small rings of plasmid DNA.', isBold: true },
      { point: 'Size difference: Plant cells are much larger (approx 10-100 µm) compared to bacterial cells (approx 0.5-5 µm).', isBold: true }
    ],
    examinerReportSnippet: 'Examiners noted that higher scoring students explicitly distinguished between linear chromosomal DNA inside a nucleus versus circular plasmid/loop DNA without a nucleus. Mentioning plasmids gained significant credit.',
    modelAnswer: 'Both eukaryotic plant cells and prokaryotic bacterial cells share a cell membrane, cytoplasm, ribosomes for protein synthesis, and an outer cell wall. However, they differ in several key structures: 1. Genetic material: The plant cell has linear chromosomes enclosed inside a true membrane-bound nucleus, whereas the bacterial cell lacks a nucleus; its DNA consists of a single circular DNA loop free in the cytoplasm, often accompanied by small circular plasmid rings. 2. Sub-cellular structures: Plant cells contain membrane-bound organelles such as mitochondria (for aerobic respiration), chloroplasts (for photosynthesis), and a permanent cell sap vacuole. Bacteria lack all membrane-bound organelles. 3. Cell wall composition: Plant cell walls are composed of cellulose, whereas bacterial cell walls are made of peptidoglycan/murein. 4. Size: Plant cells are considerably larger (typically 10–100 µm) compared to bacterial cells (typically 1–5 µm).'
  },
  {
    id: 'eq_cell_2',
    topicId: 'cell_biology',
    subtopicId: 'cell_transport',
    specReference: 'AQA 4.1.3.3 / OCR B1.3',
    paper: 1,
    tier: 'Higher',
    commandWord: 'Explain',
    marks: 4,
    questionText: 'Explain how root hair cells are adapted to absorb water and mineral ions from the soil. Include the mechanisms of transport for both substances in your answer.',
    markScheme: [
      { point: 'Long root hair projection provides a large surface area to volume ratio for rapid absorption', isBold: true },
      { point: 'Water is absorbed by OSMOSIS from high water potential in soil to low water potential in cell sap / cytoplasm down a water potential gradient', isBold: true },
      { point: 'Mineral ions (e.g. nitrates/magnesium) are absorbed by ACTIVE TRANSPORT against a concentration gradient', isBold: true },
      { point: 'Large number of mitochondria to release energy (ATP) via aerobic respiration to power carrier proteins in active transport', isBold: true }
    ],
    examinerReportSnippet: 'Top students clearly distinguished between the passive movement of water via osmosis and the active pumping of mineral ions requiring energy from respiration in mitochondria.',
    modelAnswer: 'Root hair cells have a long microscopic hair-like extension that provides a very large surface area to volume ratio, accelerating absorption. Water is absorbed from the soil into the cell by osmosis, moving from a region of higher water concentration in the soil to lower water concentration in the root hair cell across the partially permeable cell membrane. Mineral ions (such as nitrates) are present in low concentrations in soil and are absorbed by active transport against the concentration gradient. The root hair cell contains many mitochondria to release energy via aerobic respiration to power the active transport carrier proteins.'
  },
  {
    id: 'eq_org_1',
    topicId: 'organisation',
    subtopicId: 'cardiovascular_system',
    specReference: 'AQA 4.2.2.2 / Edexcel 2.4',
    paper: 1,
    tier: 'Higher',
    commandWord: 'Evaluate',
    marks: 6,
    questionText: 'Coronary heart disease (CHD) occurs when fatty deposits build up inside coronary arteries. Evaluate the use of statins compared with stents in treating patients with CHD. Include pros, cons, and a justified conclusion.',
    markScheme: [
      { point: 'Level 3 (5-6 marks): Balanced evaluation with specific advantages and disadvantages of BOTH statins and stents, ending with a reasoned conclusion.', isBold: true },
      { point: 'Statins Advantages: Non-invasive (daily medication), reduces "bad" LDL cholesterol production in liver, slows down rate of future fatty deposit buildup, reduces risk of strokes and heart attacks.', isBold: true },
      { point: 'Statins Disadvantages: Must be taken regularly/daily for life (patient compliance risk), takes time to have an effect (not immediate), potential side effects (headaches, liver dysfunction, muscle aches).', isBold: true },
      { point: 'Stents Advantages: Immediate effect to widen narrowed artery and restore blood flow/oxygen to heart muscle, long-lasting recovery time from surgery is relatively fast.', isBold: true },
      { point: 'Stents Disadvantages: Invasive surgical procedure carrying risk of infection or bleeding, risk of blood clot formation (thrombosis) near the stent mesh requiring blood thinners.', isBold: true },
      { point: 'Justified Conclusion: e.g., Stents are superior in emergency acute blockages to prevent imminent heart attack, whereas Statins are best for long-term prevention in mild-moderate risk patients.' }
    ],
    examinerReportSnippet: 'Many candidates gave generic answers ("surgery is dangerous"). High-scoring candidates stated specific medical risks (e.g. thrombosis on stent mesh vs daily statin commitment & liver side effects) and provided an explicit concluding evaluation.',
    modelAnswer: 'Statins and stents are two common treatments for CHD. Statins are daily prescription tablets that lower blood cholesterol by inhibiting liver cholesterol synthesis. Advantages: Non-invasive, reduce the risk of future arterial narrowing and strokes. Disadvantages: Must be taken continuously for life; forgotten doses reduce efficacy; potential side effects include muscle pain and rare liver damage; effects are not immediate. Stents are mechanical mesh tubes inserted into narrowed coronary arteries during surgery. Advantages: Provide immediate mechanical widening of the lumen, rapidly restoring blood flow and oxygen to cardiac muscle. Disadvantages: Requires an invasive surgical procedure with risks of surgical complications, hospital infection, or thrombosis (clots forming on the mesh). Conclusion: In acute critical blockages, stents are essential for immediate restoration of coronary perfusion; however, statins are advantageous as a preventative non-surgical therapy for long-term systemic cholesterol management.'
  },
  {
    id: 'eq_inf_1',
    topicId: 'infection_response',
    subtopicId: 'immunity_vaccination',
    specReference: 'AQA 4.3.1.7 / OCR B2.2',
    paper: 1,
    tier: 'Both',
    commandWord: 'Explain',
    marks: 5,
    questionText: 'Explain how vaccinating a large proportion of a population against measles prevents individuals who CANNOT be vaccinated (such as newborn babies or immunocompromised patients) from contracting the disease.',
    markScheme: [
      { point: 'Vaccine contains dead or inactive form of the measles pathogen', isBold: true },
      { point: 'White blood cells stimulated to produce specific antibodies and MEMORY CELLS', isBold: true },
      { point: 'Vaccinated individuals become immune, so they do not catch measles or transmit the virus', isBold: true },
      { point: 'This is HERD IMMUNITY: the pathogen cannot easily spread through the population because there are too few susceptible hosts', isBold: true },
      { point: 'Therefore un-vaccinated individuals are protected as their chance of encountering an infected person is extremely low', isBold: true }
    ],
    examinerReportSnippet: 'The term "herd immunity" was recognized by examiners as the core concept. Candidates who explained both individual immunity mechanism and the collective transmission barrier scored 5/5.',
    modelAnswer: 'A measles vaccine introduces an inactive or weakened form of the measles pathogen into the body. This stimulates white blood cells (lymphocytes) to produce complementary antibodies and long-lived memory cells without causing the disease. If infected later, memory cells rapidly produce large concentrations of antibodies, destroying the virus before symptoms develop. When a high percentage (approx 95%) of the population is vaccinated and immune, the measles virus cannot easily transmit between people because there are very few susceptible hosts. This is known as herd immunity. Consequently, unvaccinated individuals (like newborns or immuno-compromised patients) are protected because the likelihood of coming into contact with an infected person is drastically reduced.'
  },
  {
    id: 'eq_bio_1',
    topicId: 'bioenergetics',
    subtopicId: 'photosynthesis_limiting',
    specReference: 'AQA 4.4.1.2 / Edexcel 6.3',
    paper: 1,
    tier: 'Higher',
    commandWord: 'Explain',
    marks: 5,
    questionText: 'A commercial tomato grower in the UK heats a greenhouse to 25°C, burns propane gas to raise carbon dioxide levels to 0.1%, and uses high-power LED grow lamps. Explain why increasing the carbon dioxide concentration from 0.04% to 0.1% increases the yield of tomatoes, and why raising temperature above 45°C would cause the yield to crash.',
    markScheme: [
      { point: 'Carbon dioxide is a reactant / raw material for photosynthesis (CO2 + H2O -> Glucose + O2)', isBold: true },
      { point: 'At 0.04%, CO2 was the LIMITING FACTOR; increasing CO2 increases the rate of photosynthesis', isBold: true },
      { point: 'More glucose is produced and converted into cellulose/proteins/stored biomass, resulting in a larger fruit yield', isBold: true },
      { point: 'Above 45°C, the high temperature breaks chemical bonds in the tertiary structure of photosynthetic enzymes (e.g. RuBisCO / enzymes in chloroplasts)', isBold: true },
      { point: 'The active site changes shape / enzymes DENATURE, meaning substrates can no longer bind, halting photosynthesis and causing yield to crash', isBold: true }
    ],
    examinerReportSnippet: 'Students who linked increased photosynthesis to increased glucose synthesis and cellular biomass scored top marks. On the high temperature part, saying enzymes "die" was rejected.',
    modelAnswer: 'Carbon dioxide is a key reactant required for photosynthesis. At atmospheric levels (0.04%), carbon dioxide concentration is often the limiting factor restricting the rate of photosynthesis. By elevating CO2 to 0.1%, the rate of photosynthesis increases significantly, producing more glucose. This glucose is converted into cellulose for cell walls, amino acids for proteins, and stored sugars/biomass in the tomato fruits, boosting overall crop yield. However, if the temperature exceeds 45°C, excessive thermal energy breaks the chemical bonds that maintain the 3D tertiary shape of photosynthetic enzymes in the plant cells. The active site of these enzymes becomes irreversibly altered (the enzymes denature), preventing substrate binding. Photosynthesis stops completely, causing crop yield to collapse.'
  },
  {
    id: 'eq_hom_1',
    topicId: 'homeostasis_response',
    subtopicId: 'hormonal_glucose',
    specReference: 'AQA 4.5.3.2 / OCR B4.2',
    paper: 2,
    tier: 'Both',
    commandWord: 'Describe',
    marks: 5,
    questionText: 'Describe how the human body responds when blood glucose concentration becomes too high after eating a meal rich in carbohydrates.',
    markScheme: [
      { point: 'High blood glucose is detected by receptors in the PANCREAS', isBold: true },
      { point: 'The pancreas secretes the hormone INSULIN into the bloodstream', isBold: true },
      { point: 'Insulin stimulates body cells to take up glucose from blood for respiration', isBold: true },
      { point: 'Insulin stimulates liver and muscle cells to convert excess soluble glucose into insoluble GLYCOGEN for storage', isBold: true },
      { point: 'Blood glucose concentration decreases back to normal homeostatic set-point (via negative feedback)', isBold: true }
    ],
    examinerReportSnippet: 'Common spelling errors between glucagon and glycogen were strictly monitored. Insulin causing glucose to convert into glycogen in liver/muscles was the core mark.',
    modelAnswer: 'When blood glucose rises following carbohydrate digestion, the increase is detected by the pancreas. The pancreas responds by secreting the hormone insulin directly into the bloodstream. Insulin causes body cells to increase their uptake of glucose for cellular respiration. Furthermore, insulin causes excess glucose to be absorbed by liver and muscle cells, where it is converted into the insoluble storage carbohydrate glycogen. As a result, glucose is removed from the blood, causing blood glucose concentration to fall back to its normal homeostatic level through negative feedback.'
  },
  {
    id: 'eq_inh_1',
    topicId: 'inheritance_evolution',
    subtopicId: 'genetic_crosses',
    specReference: 'AQA 4.6.1.6 / Edexcel 3.12',
    paper: 2,
    tier: 'Both',
    commandWord: 'Calculate',
    marks: 4,
    questionText: 'Cystic fibrosis is an inherited disorder caused by a recessive allele (c). Two parents who do NOT have cystic fibrosis have a child who has cystic fibrosis. (a) State the genotype of each parent. (b) Draw a genetic cross (Punnett square) and determine the probability that their next child will be a carrier of cystic fibrosis without suffering from the disease.',
    contextData: {
      type: 'scenario',
      content: 'Cystic fibrosis allele = c (recessive). Normal healthy allele = C (dominant).'
    },
    markScheme: [
      { point: 'Parent genotypes must both be heterozygous: Cc and Cc (carriers)', isBold: true },
      { point: 'Correct Punnett square gametes: C and c from Parent 1, C and c from Parent 2', isBold: true },
      { point: 'Correct offspring genotypes: CC, Cc, Cc, cc', isBold: true },
      { point: 'Correct carrier probability: 2 in 4 / 50% / 0.5 / 1/2 (Cc offspring are carriers)', isBold: true }
    ],
    examinerReportSnippet: 'Well answered generally. Candidates who clearly differentiated between the probability of being affected (25% cc) versus being a healthy carrier (50% Cc) gained full marks.',
    modelAnswer: '(a) Because neither parent has the disorder but their child has the recessive condition (cc), both parents must carry the recessive allele. Therefore, Parent 1 genotype = Cc, Parent 2 genotype = Cc. (b) Punnett Square Cross: Gametes C, c x C, c -> Offspring: CC (25% unaffected non-carrier), Cc (25% carrier), Cc (25% carrier), cc (25% affected with cystic fibrosis). Probability of being a carrier (Cc): 2 out of 4 = 50% (or 0.5).'
  },
  {
    id: 'eq_eco_1',
    topicId: 'ecology',
    subtopicId: 'cycles_sampling',
    specReference: 'AQA 4.7.2.2 / Edexcel 9.5',
    paper: 2,
    tier: 'Higher',
    commandWord: 'Explain',
    marks: 6,
    questionText: 'Explain how carbon is recycled in an ecosystem from dead organic matter (such as fallen tree leaves) back into the atmosphere, and how it is subsequently incorporated into new plant biomass. In your answer, refer to the organisms and processes involved.',
    markScheme: [
      { point: 'Decomposers / microorganisms (bacteria and fungi) secrete enzymes to digest dead leaves extracellularly', isBold: true },
      { point: 'Microorganisms absorb soluble breakdown products (e.g. glucose) and carry out aerobic RESPIRATION', isBold: true },
      { point: 'Respiration in decomposers releases carbon dioxide (CO2) gas back into the atmosphere', isBold: true },
      { point: 'Plants absorb this atmospheric CO2 through stomata in leaves', isBold: true },
      { point: 'Plants use CO2 in PHOTOSYNTHESIS (powered by light absorbed by chlorophyll) to produce glucose', isBold: true },
      { point: 'Glucose is synthesised into cellulose (for cell walls), starch, lipids, and amino acids/proteins to form new plant biomass', isBold: true }
    ],
    examinerReportSnippet: 'High-level responses explained the chemical link: decay enzymes -> glucose -> respiration releases CO2 -> photosynthesis absorbs CO2 -> synthesis of new organic biomass (cellulose/proteins).',
    modelAnswer: 'When dead leaves fall, decomposers such as bacteria and fungi break down the complex organic matter by secreting digestive enzymes. The microorganisms absorb the digested soluble compounds (such as glucose) and use them in aerobic respiration to release energy. A waste product of respiration is carbon dioxide (CO2), which is released back into the atmosphere. Green plants then absorb this atmospheric carbon dioxide through the stomata in their leaves. In chloroplasts, chlorophyll absorbs light energy to drive photosynthesis, combining CO2 and water to synthesise glucose (C6H12O6). The plant converts this glucose into cellulose for cell walls, starch for storage, and combines it with soil nitrates to form amino acids and proteins, incorporating the recycled carbon into new living plant biomass.'
  }
];
