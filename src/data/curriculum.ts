import { TopicId, TopicInfo, ExamBoard } from '../types';

export const EXAM_BOARD_NAMES: Record<ExamBoard, { name: string; specCode: string; description: string }> = {
  AQA: {
    name: 'AQA GCSE Biology',
    specCode: '8461 (Separate) / 8464 (Trilogy Combined)',
    description: 'UK most popular board. Strict focus on 6-mark level descriptors, required practicals 1-10, and specific keywords (e.g., "denature", "concentration gradient").'
  },
  EDEXCEL: {
    name: 'Pearson Edexcel GCSE (9-1) Biology',
    specCode: '1BI0 (Separate) / 1SC0 (Combined)',
    description: 'Strong mathematical emphasis (10% marks), core practicals, and 6-mark extended open response questions with command word emphasis.'
  },
  OCR: {
    name: 'OCR Gateway Science Biology A',
    specCode: 'J247 (Separate) / J250 (Combined)',
    description: 'Concept-led narrative, practical activity groups (PAGs), and deep focus on cellular energetics and genetics.'
  },
  EDUQAS: {
    name: 'Eduqas / WJEC GCSE Biology',
    specCode: 'C400U (Separate) / C400QS',
    description: 'Component 1 and 2 assessments with specified practical investigations and specified mathematical skills.'
  }
};

export const GCSE_TOPICS: TopicInfo[] = [
  {
    id: 'cell_biology',
    title: '1. Cell Biology',
    paper: 1,
    weighting: '~16.6% of GCSE',
    description: 'Cell structure, eukaryotic vs prokaryotic, microscopy, cell division & mitosis, stem cells, and transport (diffusion, osmosis, active transport).',
    iconName: 'Microscope',
    subtopics: [
      {
        id: 'cell_structure',
        name: 'Cell Structure & Organelles',
        specCode: '4.1.1.1 / 4.1.1.2',
        paper: 1,
        youtubeVideoId: 'BrvX5Wzaz5k',
        videoName: 'Why_You_Aren_t_Just_One_Giant_Cell.mp4',
        duration: '8:14',
        keyConcepts: [
          'Eukaryotes (plant & animal cells) have DNA in nucleus and membrane-bound organelles.',
          'Prokaryotes (bacteria) are smaller, lack nucleus, have circular DNA loop and plasmids.',
          'Organelle functions: Nucleus (stores genetic info), Mitochondria (aerobic respiration site releasing energy), Ribosomes (protein synthesis), Chloroplasts (contain chlorophyll for photosynthesis), Vacuole (cell sap for turgidity), Cell Wall (cellulose for strength).'
        ],
        mandatoryKeywords: ['eukaryote', 'prokaryote', 'plasmid', 'mitochondria', 'ribosome', 'chloroplast', 'cellulose', 'vacuole'],
        commonMisconceptionIds: ['respiration_vs_breathing', 'energy_production_vs_release'],
        examinerTips: [
          'Never say mitochondria "produce" or "make" energy. Examiners only award marks for "release energy via aerobic respiration".',
          'Ribosomes are found in both eukaryotes and prokaryotes; chloroplasts are NOT in animal cells.'
        ],
        typicalMarks: 4
      },
      {
        id: 'microscopy',
        name: 'Microscopy & Magnification',
        specCode: '4.1.1.5',
        paper: 1,
        youtubeVideoId: 'h7qs6TAoUOE',
        videoName: 'How Microscopes Reveal the Invisible World of Cells',
        duration: '7:15',
        keyConcepts: [
          'Light microscope: lower resolution (200nm) and magnification (x1500), views live specimens in colour.',
          'Electron microscope: higher resolution (0.2nm) and magnification (x2,000,000), views dead specimens in vacuum in 2D/3D (TEM/SEM).',
          'Formula: Magnification = Image Size / Real Size (I = M x A).'
        ],
        mandatoryKeywords: ['resolution', 'magnification', 'micrometre', 'nanometre', 'electron microscope', 'sub-cellular structures'],
        commonMisconceptionIds: ['unit_conversion_magnification'],
        examinerTips: [
          'Always convert units before calculating! 1 mm = 1000 µm = 1,000,000 nm.',
          'Remember: resolution is the ability to distinguish between two separate points.'
        ],
        typicalMarks: 4
      },
      {
        id: 'cell_transport',
        name: 'Cell Transport (Diffusion, Osmosis, Active Transport)',
        specCode: '4.1.3.1 / 4.1.3.2 / 4.1.3.3',
        paper: 1,
        youtubeVideoId: '2Q785cY0KDk',
        videoName: 'How to vital Substances get inside cells',
        keyConcepts: [
          'Diffusion: net movement of particles from high to low concentration down a concentration gradient (passive, no energy).',
          'Osmosis: net movement of water molecules from a dilute solution (high water potential) to a concentrated solution (low water potential) across a partially permeable membrane.',
          'Active transport: movement of substances against a concentration gradient (low to high) requiring energy (ATP) from respiration and carrier proteins.'
        ],
        mandatoryKeywords: ['concentration gradient', 'partially permeable membrane', 'dilute', 'concentrated', 'against gradient', 'energy from respiration', 'turgid', 'plasmolysed'],
        commonMisconceptionIds: ['active_transport_diffusion', 'osmosis_direction_water'],
        examinerTips: [
          'In osmosis questions, always mention WATER molecules, not "molecules" or "substances".',
          'Active transport ALWAYS requires "energy from respiration". Stating just "energy" often loses 1 mark.'
        ],
        typicalMarks: 6
      },
      {
        id: 'cell_division',
        name: 'Cell Division, Mitosis & Stem Cells',
        specCode: '4.1.2.1 / 4.1.2.2 / 4.1.2.3',
        paper: 1,
        youtubeVideoId: 'v0h4Zr29Nho',
        videoName: 'Cell Division, Mitosis & Stem Cells',
        keyConcepts: [
          'Cell cycle stages: 1. DNA replicates and organelles increase. 2. Mitosis (chromosomes pulled to opposite poles, nucleus divides). 3. Cytoplasm and membrane divide to form 2 identical diploid daughter cells.',
          'Stem cells: unspecialised cells capable of differentiating into specialised cells. Embryonic (pluripotent) vs Adult bone marrow (multipotent) vs Meristem tissue in plants.'
        ],
        mandatoryKeywords: ['mitosis', 'differentiation', 'stem cell', 'meristem', 'therapeutic cloning', 'identical daughter cells', 'chromosome'],
        commonMisconceptionIds: ['mitosis_vs_meiosis'],
        examinerTips: [
          'Mitosis produces 2 genetically identical daughter cells for growth and repair. Meiosis produces 4 non-identical haploid gametes for sexual reproduction.'
        ],
        typicalMarks: 5
      }
    ]
  },
  {
    id: 'organisation',
    title: '2. Organisation',
    paper: 1,
    weighting: '~16.6% of GCSE',
    description: 'Human digestive system, enzymes & lock-and-key, blood & cardiovascular system, coronary heart disease, and plant tissues & transpiration.',
    iconName: 'HeartPulse',
    subtopics: [
      {
        id: 'enzymes_digestion',
        name: 'Enzymes & Lock-and-Key Mechanism',
        specCode: '4.2.2.1',
        paper: 1,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Enzymes are biological catalysts (protein molecules).',
          'Lock and Key model: substrate has a complementary shape to the active site, forming an enzyme-substrate complex.',
          'Factors: temperature and pH. High temp/extreme pH causes bonds to break, altering active site shape -> enzyme is DENATURED (substrate can no longer fit).',
          'Digestive enzymes: Amylase/Carbohydrase (starch -> sugars), Protease (proteins -> amino acids), Lipase (lipids -> glycerol + fatty acids). Bile: neutralises stomach acid and emulsifies fats (increases surface area).'
        ],
        mandatoryKeywords: ['catalyst', 'active site', 'complementary', 'substrate', 'denatured', 'emulsify', 'optimum', 'surface area'],
        commonMisconceptionIds: ['enzymes_die_when_heated', 'bile_is_an_enzyme'],
        examinerTips: [
          'NEVER say an enzyme "dies" or "melts" at high temperatures. Enzymes are molecules, not living things; they "denature".',
          'Bile is NOT an enzyme; it emulsifies lipids mechanically into smaller droplets to increase surface area for lipase.'
        ],
        typicalMarks: 6
      },
      {
        id: 'cardiovascular_system',
        name: 'Heart, Blood Vessels & Coronary Heart Disease',
        specCode: '4.2.2.2 / 4.2.2.4',
        paper: 1,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Double circulatory system: right side pumps deoxygenated blood to lungs, left side pumps oxygenated blood to body.',
          'Left ventricle has thicker muscular wall because it must pump blood at higher pressure to the entire body.',
          'Vessels: Arteries (thick elastic walls, narrow lumen, high pressure), Veins (valves to prevent backflow, thin walls, wide lumen, low pressure), Capillaries (one-cell-thick walls for short diffusion pathway).',
          'Coronary Heart Disease (CHD): layers of fatty material build up inside coronary arteries, narrowing them -> reduced blood flow & oxygen to heart muscle -> risk of heart attack. Treatments: Stents, Statins, Heart valve replacement, Artificial heart.'
        ],
        mandatoryKeywords: ['double circulation', 'left ventricle', 'coronary artery', 'stent', 'statin', 'cholesterol', 'valve', 'short diffusion pathway'],
        commonMisconceptionIds: ['artery_vein_blood_type', 'heart_pumps_to_heart_only'],
        examinerTips: [
          'In evaluation questions on Stents vs Statins: evaluate pros (statins reduce cholesterol, stents keep artery open instantly) and cons (statins require daily pills and side effects; stents carry surgical/infection risk).'
        ],
        typicalMarks: 6
      },
      {
        id: 'plant_transport',
        name: 'Plant Tissues, Transpiration & Translocation',
        specCode: '4.2.3.1 / 4.2.3.2',
        paper: 1,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Xylem: hollow dead tubes strengthened with lignin, transports water and dissolved mineral ions ONE WAY from roots to leaves (transpiration stream).',
          'Phloem: living elongated cells with sieve plates, transports dissolved sugars (sucrose) in BOTH directions (translocation).',
          'Transpiration: evaporation and diffusion of water vapour from stomata in leaves. Factors increasing rate: higher temperature, higher light intensity, higher wind speed, lower humidity.'
        ],
        mandatoryKeywords: ['xylem', 'phloem', 'lignin', 'transpiration', 'translocation', 'stomata', 'guard cells', 'humidity'],
        commonMisconceptionIds: ['transpiration_vs_translocation'],
        examinerTips: [
          'Xylem transports water/minerals unidirectionally; Phloem translocates sugars bidirectionally using energy.'
        ],
        typicalMarks: 4
      }
    ]
  },
  {
    id: 'infection_response',
    title: '3. Infection and Response',
    paper: 1,
    weighting: '~16.6% of GCSE',
    description: 'Pathogens (viruses, bacteria, fungi, protists), human defence system, immunity & vaccination, antibiotics vs painkillers, and monoclonal antibodies (Higher).',
    iconName: 'ShieldAlert',
    subtopics: [
      {
        id: 'pathogens_diseases',
        name: 'Pathogens & Communicable Diseases',
        specCode: '4.3.1.1 / 4.3.1.2',
        paper: 1,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Pathogens are microorganisms that cause infectious diseases: viruses (reproduce inside host cells causing cell lysis), bacteria (produce toxins that damage tissues), fungi, protists (e.g. malaria via mosquito vector).',
          'Examples: Measles (viral), HIV (viral), TMV (viral in plants), Salmonella (bacterial food poisoning), Gonorrhoea (bacterial STD), Rose black spot (fungal), Malaria (protist).'
        ],
        mandatoryKeywords: ['pathogen', 'toxin', 'cell lysis', 'vector', 'communicable', 'antigen'],
        commonMisconceptionIds: ['antibiotics_kill_viruses'],
        examinerTips: [
          'State clearly how pathogens damage cells: bacteria produce TOXINS; viruses live and reproduce INSIDE cells and BURST them.'
        ],
        typicalMarks: 4
      },
      {
        id: 'immunity_vaccination',
        name: 'Human Defence, Immunity & Vaccines',
        specCode: '4.3.1.6 / 4.3.1.7',
        paper: 1,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Non-specific defences: skin barrier, nose hairs & mucus, cilia & mucus in trachea/bronchi, stomach hydrochloric acid.',
          'White blood cells (WBC): 1. Phagocytosis (engulf and digest pathogens), 2. Antibody production (specific to pathogen antigens), 3. Antitoxin production (neutralise bacterial toxins).',
          'Vaccines: contain dead or inactive forms of a pathogen. Stimulates WBCs to produce complementary antibodies. Memory cells remain, so secondary response is FASTER, PRODUCING HIGHER CONCENTRATION OF ANTIBODIES, destroying pathogen before symptoms develop.'
        ],
        mandatoryKeywords: ['phagocytosis', 'antibody', 'antigen', 'memory cell', 'antitoxin', 'secondary immune response', 'herd immunity'],
        commonMisconceptionIds: ['vaccine_contains_antibodies', 'antibody_vs_antibiotic'],
        examinerTips: [
          'Vaccines contain DEAD/INACTIVE PATHOGENS, NOT antibodies! They trigger the body to make its OWN antibodies and memory cells.',
          'Antibiotics only kill BACTERIA; they do NOT kill viruses because viruses reproduce inside host cells where antibiotics cannot reach without damaging host tissue.'
        ],
        typicalMarks: 6
      },
      {
        id: 'drug_development',
        name: 'Drug Discovery, Testing & Monoclonal Antibodies',
        specCode: '4.3.1.8 / 4.3.2 (Higher)',
        paper: 1,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Traditional drugs from plants/microorganisms: Aspirin (willow bark), Digitalis (foxglove), Penicillin (Alexander Fleming / Penicillium mould).',
          'Drug testing stages: 1. Preclinical testing (on human cells, tissues, and live animals for toxicity, efficacy, dosage). 2. Clinical trials (Phase 1 on healthy volunteers for safety/dosage, Phase 2/3 on patients for efficacy, double-blind trials with placebo to eliminate bias).',
          'Monoclonal antibodies (Higher): produced from single clone of hybridoma cells (B-lymphocyte fused with tumour cell). Specific to one binding site on one protein antigen. Uses: pregnancy tests (HCG), cancer targeting, lab diagnosis.'
        ],
        mandatoryKeywords: ['preclinical', 'clinical trials', 'placebo', 'double-blind', 'hybridoma', 'lymphocyte', 'monoclonal antibody', 'toxicity', 'efficacy'],
        commonMisconceptionIds: ['placebo_purpose'],
        examinerTips: [
          'Explain double-blind: NEITHER doctor nor patient knows who receives the real drug or placebo, preventing psychological bias/placebo effect.'
        ],
        typicalMarks: 5
      }
    ]
  },
  {
    id: 'bioenergetics',
    title: '4. Bioenergetics',
    paper: 1,
    weighting: '~16.6% of GCSE',
    description: 'Photosynthesis equation, limiting factors, Inverse Square Law, aerobic & anaerobic respiration, response to exercise, and metabolism.',
    iconName: 'Zap',
    subtopics: [
      {
        id: 'photosynthesis_limiting',
        name: 'Photosynthesis & Limiting Factors',
        specCode: '4.4.1.1 / 4.4.1.2',
        paper: 1,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Photosynthesis: endothermic reaction where light energy is absorbed by chlorophyll in chloroplasts. Equation: 6CO2 + 6H2O -> C6H12O6 + 6O2.',
          'Limiting factors: light intensity, carbon dioxide concentration, temperature, amount of chlorophyll.',
          'Graph interpretation: the factor on the x-axis is limiting while the line is increasing; when the curve plateaus/levels off, another factor has become limiting.',
          'Inverse Square Law: Light Intensity ∝ 1 / distance² (doubling distance reduces light intensity by factor of 4).'
        ],
        mandatoryKeywords: ['endothermic', 'chlorophyll', 'limiting factor', 'inverse square law', 'plateau', 'glucose', 'starch'],
        commonMisconceptionIds: ['plants_get_food_from_soil', 'inverse_square_law_math'],
        examinerTips: [
          'Photosynthesis is ENDOTHERMIC (absorbs light energy); respiration is EXOTHERMIC (releases energy).',
          'If temperature rises above ~45°C, photosynthesis rate drops to zero because enzymes denature.'
        ],
        typicalMarks: 6
      },
      {
        id: 'respiration_metabolism',
        name: 'Respiration & Exercise',
        specCode: '4.4.2.1 / 4.4.2.2 / 4.4.2.3',
        paper: 1,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Respiration is an EXOTHERMIC chemical reaction occurring continuously in all living cells to release energy from glucose.',
          'Aerobic: Glucose + Oxygen -> Carbon Dioxide + Water (releases large amount of energy).',
          'Anaerobic in muscles: Glucose -> Lactic Acid (incomplete breakdown, releases much less energy). Causes muscle fatigue & creates oxygen debt.',
          'Anaerobic in yeast (Fermentation): Glucose -> Ethanol + Carbon Dioxide (used in bread & alcoholic drinks).',
          'Exercise response: heart rate, breathing rate, and breath volume increase to supply more oxygenated blood to working muscles.'
        ],
        mandatoryKeywords: ['exothermic', 'aerobic', 'anaerobic', 'lactic acid', 'oxygen debt', 'fermentation', 'metabolism', 'glycogen'],
        commonMisconceptionIds: ['respiration_creates_energy', 'plants_do_not_respire'],
        examinerTips: [
          'Plants respire 24 HOURS A DAY. In dark, plants only respire (take in O2, release CO2). In bright light, photosynthesis rate exceeds respiration rate.',
          'Oxygen debt: amount of extra oxygen required after exercise to react with accumulated lactic acid in liver to convert it back to glucose.'
        ],
        typicalMarks: 5
      }
    ]
  },
  {
    id: 'homeostasis_response',
    title: '5. Homeostasis and Response',
    paper: 2,
    weighting: '~16.6% of GCSE',
    description: 'Homeostasis principles, nervous system & reflex arc, human endocrine system, blood glucose control & diabetes, thermoregulation, and kidneys & ADH (Higher).',
    iconName: 'Activity',
    subtopics: [
      {
        id: 'nervous_reflex',
        name: 'Nervous System & Reflex Arc',
        specCode: '4.5.2.1',
        paper: 2,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Homeostasis: regulation of internal conditions of a cell or organism to maintain optimum conditions for enzyme action and cell function (temperature, blood glucose, water levels).',
          'Reflex arc components: Stimulus -> Receptor -> Sensory Neurone -> Synapse -> Relay Neurone (CNS) -> Synapse -> Motor Neurone -> Effector (Muscle/Gland) -> Response.',
          'Synapse: gap between two neurones; electrical impulse triggers chemical neurotransmitter diffusion across synaptic cleft, binding to receptors on next neurone.',
          'Reflexes are automatic and rapid because they DO NOT involve conscious parts of the brain (protective function).'
        ],
        mandatoryKeywords: ['homeostasis', 'receptor', 'sensory neurone', 'relay neurone', 'motor neurone', 'effector', 'synapse', 'neurotransmitter', 'reflex'],
        commonMisconceptionIds: ['reflex_involves_brain_thinking', 'electrical_impulse_jumps_synapse'],
        examinerTips: [
          'Impulses do NOT jump across the synapse! They trigger chemical diffusion of neurotransmitters across the gap.',
          'Effectors can be MUSCLES (contract) or GLANDS (secrete hormones).'
        ],
        typicalMarks: 6
      },
      {
        id: 'hormonal_glucose',
        name: 'Hormones, Blood Glucose & Diabetes',
        specCode: '4.5.3.1 / 4.5.3.2',
        paper: 2,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Endocrine system secretes hormones (chemical messengers) directly into bloodstream to target organs (slower, longer-lasting than nervous system). Pituitary gland = "master gland".',
          'Blood glucose control (Pancreas):',
          'If too high -> Pancreas secretes INSULIN -> causes cells to take in glucose, liver and muscle cells convert glucose into GLYCOGEN.',
          'If too low -> Pancreas secretes GLUCAGON -> causes liver to convert stored GLYCOGEN back into GLUCOSE and release into blood.',
          'Type 1 Diabetes: pancreas fails to produce sufficient insulin (treated with insulin injections).',
          'Type 2 Diabetes: body cells no longer respond to insulin (risk factor: obesity, treated with carbohydrate-controlled diet and exercise).'
        ],
        mandatoryKeywords: ['insulin', 'glucagon', 'glycogen', 'pancreas', 'negative feedback', 'Type 1 diabetes', 'Type 2 diabetes', 'endocrine'],
        commonMisconceptionIds: ['glucose_glycogen_glucagon_confusion'],
        examinerTips: [
          'Do NOT mix up GLUCOSE (soluble sugar in blood), GLYCOGEN (insoluble storage polymer in liver), and GLUCAGON (hormone from pancreas). Examiners penalise spelling errors that blur these three.'
        ],
        typicalMarks: 6
      },
      {
        id: 'water_kidney_adh',
        name: 'Water Balance, Kidneys & ADH (Higher)',
        specCode: '4.5.3.3 (Higher)',
        paper: 2,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Kidney function: filtration of blood (glucose, mineral ions, urea, water enter nephron) followed by selective reabsorption of all glucose and some water/ions.',
          'Negative feedback control of water (ADH):',
          'If blood is too concentrated (low water) -> Pituitary gland releases MORE ADH -> Kidney tubules become MORE permeable to water -> MORE water reabsorbed -> small volume of concentrated urine.',
          'If blood is too dilute (high water) -> Pituitary releases LESS ADH -> Kidney tubules become LESS permeable -> LESS water reabsorbed -> large volume of dilute urine.'
        ],
        mandatoryKeywords: ['ADH', 'selective reabsorption', 'kidney tubule', 'permeability', 'urea', 'nephron', 'pituitary gland'],
        commonMisconceptionIds: ['adh_effect_on_urine'],
        examinerTips: [
          'More ADH = MORE permeable tubules = MORE water reabsorbed into blood = LESS urine output.'
        ],
        typicalMarks: 4
      }
    ]
  },
  {
    id: 'inheritance_evolution',
    title: '6. Inheritance, Variation & Evolution',
    paper: 2,
    weighting: '~16.6% of GCSE',
    description: 'DNA structure & protein synthesis (Higher), meiosis, genetic crosses & Punnett squares, inherited disorders, selective breeding, genetic engineering, and Darwinian natural selection.',
    iconName: 'Dna',
    subtopics: [
      {
        id: 'dna_reproduction',
        name: 'DNA, Genome & Meiosis',
        specCode: '4.6.1.1 / 4.6.1.2',
        paper: 2,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Genome: entire genetic material of an organism.',
          'DNA: polymer of repeating nucleotides forming a double helix. 4 bases: A pairs with T, C pairs with G.',
          'Meiosis: produces 4 genetically different haploid gametes (sperm/egg, pollen/ovule) with half normal chromosome number (23 in humans). Chromosomes replicate, cell divides twice.',
          'Fertilisation restores diploid number (46 chromosomes in humans).'
        ],
        mandatoryKeywords: ['genome', 'nucleotide', 'double helix', 'meiosis', 'gamete', 'haploid', 'diploid', 'variation'],
        commonMisconceptionIds: ['mitosis_vs_meiosis', 'gene_vs_allele'],
        examinerTips: [
          'Mitosis: 2 identical diploid cells. Meiosis: 4 non-identical haploid cells.'
        ],
        typicalMarks: 5
      },
      {
        id: 'genetic_crosses',
        name: 'Genetic Crosses & Inherited Disorders',
        specCode: '4.6.1.4 / 4.6.1.6',
        paper: 2,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Alleles: different versions of the same gene. Genotype: combination of alleles (e.g. Bb). Phenotype: expressed physical characteristic.',
          'Homozygous (same alleles: BB or bb), Heterozygous (different alleles: Bb). Dominant allele expressed even with 1 copy; Recessive allele expressed only with 2 copies.',
          'Inherited disorders:',
          '- Polydactyly (extra fingers/toes) caused by a DOMINANT allele.',
          '- Cystic Fibrosis (thick mucus in lungs/digestive system) caused by a RECESSIVE allele (requires 2 carrier parents for 25% child probability).'
        ],
        mandatoryKeywords: ['allele', 'genotype', 'phenotype', 'homozygous', 'heterozygous', 'dominant', 'recessive', 'cystic fibrosis', 'polydactyly', 'Punnett square'],
        commonMisconceptionIds: ['dominant_means_more_common'],
        examinerTips: [
          'Always construct a clear 2x2 Punnett square, label gametes clearly, and state both genotypes AND phenotypes with exact ratio/probability (e.g., 3:1 or 75% normal, 25% CF).'
        ],
        typicalMarks: 6
      },
      {
        id: 'evolution_selection',
        name: 'Natural Selection, Evolution & Speciation',
        specCode: '4.6.2.2 / 4.6.3',
        paper: 2,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Charles Darwin theory of Natural Selection:',
          '1. Genetic variation exists within population due to random mutations.',
          '2. Organisms with advantageous characteristics best suited to environmental selection pressures are more likely to SURVIVE and REPRODUCE.',
          '3. Advantageous alleles are passed on to offspring.',
          '4. Over many generations, the frequency of the advantageous allele increases in the population -> EVOLUTION.',
          'Antibiotic resistance in bacteria: random mutation gives resistance -> antibiotics kill non-resistant bacteria -> resistant bacteria survive, reproduce without competition -> resistant strain emerges.'
        ],
        mandatoryKeywords: ['mutation', 'variation', 'selection pressure', 'survive and reproduce', 'pass on advantageous allele', 'antibiotic resistance'],
        commonMisconceptionIds: ['lamarck_acquired_characteristics', 'bacteria_become_immune'],
        examinerTips: [
          'NEVER say animals "decide to adapt" or "get used to" their environment. Adaptations arise from random MUTATIONS that provide a survival advantage.',
          'Bacteria do NOT "become immune" to antibiotics; random mutations confer RESISTANCE, and resistant individuals survive.'
        ],
        typicalMarks: 6
      }
    ]
  },
  {
    id: 'ecology',
    title: '7. Ecology',
    paper: 2,
    weighting: '~16.6% of GCSE',
    description: 'Communities, biotic & abiotic factors, adaptations, feeding relationships & food webs, carbon & water cycles, biodiversity, and human impact.',
    iconName: 'Trees',
    subtopics: [
      {
        id: 'communities_factors',
        name: 'Communities, Abiotic/Biotic Factors & Adaptations',
        specCode: '4.7.1.1 / 4.7.1.2 / 4.7.1.4',
        paper: 2,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Ecosystem: interaction of a community of living organisms (biotic) with non-living (abiotic) parts of their environment.',
          'Abiotic factors: light intensity, temperature, moisture levels, soil pH, wind intensity, CO2 levels.',
          'Biotic factors: food availability, new predators, new pathogens, competition between species.',
          'Adaptations: Structural (physical features e.g. thick fur, large ears), Behavioural (actions e.g. migration), Functional (internal processes e.g. concentrated urine, hibernation slowing metabolism).'
        ],
        mandatoryKeywords: ['interdependence', 'abiotic', 'biotic', 'structural adaptation', 'behavioural', 'functional', 'extremophile'],
        commonMisconceptionIds: ['abiotic_vs_biotic'],
        examinerTips: [
          'Classify adaptations accurately: Camel storing fat in hump is STRUCTURAL; producing dry faeces/concentrated urine to save water is FUNCTIONAL.'
        ],
        typicalMarks: 4
      },
      {
        id: 'cycles_sampling',
        name: 'Cycles & Field Sampling (Quadrats & Transects)',
        specCode: '4.7.2.1 / 4.7.2.2',
        paper: 2,
        youtubeVideoId: 'none',
        videoName: 'none',
        keyConcepts: [
          'Carbon cycle: Photosynthesis absorbs CO2. Respiration (plants, animals, decomposers) and Combustion release CO2. Microorganisms decompose dead organisms under warm, moist, aerobic conditions.',
          'Water cycle: Evaporation, Transpiration, Condensation, Precipitation.',
          'Field sampling methods:',
          '- Random sampling using Quadrats and random coordinates (grid + random number generator) to estimate total population.',
          '- Systematic sampling using a Transect line and quadrats at regular intervals to investigate change across an environmental gradient (e.g. light from under tree canopy to open field).'
        ],
        mandatoryKeywords: ['carbon cycle', 'combustion', 'decomposition', 'quadrat', 'transect', 'random sampling', 'environmental gradient', 'mean population'],
        commonMisconceptionIds: ['quadrat_calculation_errors'],
        examinerTips: [
          'Always explain HOW to make quadrat sampling random: place a grid over area and use a random number generator for coordinates to avoid human bias.',
          'Formula: Total Population = (Total Area / Sampled Area) x Total Organisms Counted.'
        ],
        typicalMarks: 6
      }
    ]
  }
];
