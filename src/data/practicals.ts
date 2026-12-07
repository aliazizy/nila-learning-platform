import { RequiredPractical } from '../types';

export const REQUIRED_PRACTICALS: RequiredPractical[] = [
  {
    id: 'rp1_microscopy',
    number: 1,
    title: 'Microscopy: Onion Epidermal Cells & Cheek Cells',
    topicId: 'cell_biology',
    paper: 1,
    summary: 'Use a light microscope to observe, draw, and label biological specimens and calculate magnification using the formula: Magnification = Image Size / Actual Size.',
    independentVariable: 'Type of biological specimen / objective lens magnification (4x, 10x, 40x).',
    dependentVariable: 'Clarity and apparent size of cellular structures (e.g. nucleus, cell wall).',
    controlVariables: ['Staining intensity', 'Cover slip placement technique (lowered at 45° angle to avoid air bubbles)', 'Light diaphragm adjustment'],
    hazards: [
      { hazard: 'Iodine / Methylene blue stain', risk: 'Irritant to eyes and stains skin/clothing', precaution: 'Wear safety goggles and handle with dropper pipette; wash immediately if spilled.' },
      { hazard: 'Glass slides and cover slips', risk: 'Sharp glass edges can cause cuts', precaution: 'Handle carefully by edges; dispose of broken glass in dedicated sharps bin.' },
      { hazard: 'High voltage lamp / mirror in direct sun', risk: 'Eye damage from focused sunlight', precaution: 'Never use direct sunlight with mirror; adjust LED illumination gently.' }
    ],
    methodSteps: [
      '1. Peel a thin, transparent epidermal layer from inside an onion bulb using forceps.',
      '2. Place flat on a clean glass microscope slide without folding.',
      '3. Add 2 drops of iodine solution to stain cellular structures (starch/cell wall/nucleus).',
      '4. Slowly lower a cover slip onto the specimen at a 45° angle using a mounted needle to avoid trapping air bubbles.',
      '5. Place slide on the microscope stage and secure with stage clips.',
      '6. Select the lowest power objective lens (4x). Look from side and use coarse adjustment knob to raise stage close to lens.',
      '7. Look through eyepiece lens and use fine adjustment knob until cells are sharply focused.',
      '8. Switch to higher magnification (10x or 40x) and refocus using fine adjustment only.',
      '9. Produce a scientific pencil drawing: clear unbroken lines, no shading, scale bar, and labelled structures with straight uncrossed lines.'
    ],
    graphGuidance: 'Produce biological drawings with scale bar: Image Size / Magnification = Actual Size.',
    calculationEquation: 'Magnification = Image Size (mm x 1000 for µm) / Actual Real Size (µm)',
    commonErrors: [
      'Trapping air bubbles under cover slip (looks like black-bordered circles).',
      'Using coarse focus on high power (can crush the glass slide).',
      'Forgetting to convert mm to µm (multiply by 1000).'
    ],
    examQuestions: [
      {
        id: 'rp1_q1',
        topicId: 'cell_biology',
        subtopicId: 'microscopy',
        specReference: 'AQA 4.1.1.5 RP1',
        paper: 1,
        tier: 'Both',
        commandWord: 'Calculate',
        marks: 3,
        questionText: 'An onion cell measures 48 mm in length in a photograph taken under a light microscope. The actual length of the onion cell is 120 µm. Calculate the magnification used. Show your working.',
        contextData: {
          type: 'scenario',
          content: 'Image length = 48 mm. Real cell length = 120 µm.'
        },
        markScheme: [
          { point: 'Convert mm to µm: 48 mm = 48,000 µm (or 120 µm = 0.12 mm)', isBold: true },
          { point: 'Correct formula: Magnification = 48,000 / 120 (or 48 / 0.12)' },
          { point: 'Correct final answer: 400 (or x400)', isBold: true }
        ],
        examinerReportSnippet: 'Candidates who remembered to convert units scored full marks. Common error was dividing 48 by 120 directly giving 0.4x.',
        modelAnswer: 'Step 1: Convert image size to same units (48 mm x 1000 = 48,000 µm). Step 2: Magnification = Image / Actual = 48,000 / 120 = 400. Magnification = x400.'
      }
    ]
  },
  {
    id: 'rp2_osmosis',
    number: 2,
    title: 'Osmosis: Effect of Sucrose Concentration on Plant Tissue',
    topicId: 'cell_biology',
    paper: 1,
    summary: 'Investigate the effect of a range of concentrations of salt or sugar solutions on the mass of plant potato cylinders to determine internal isotonic concentration.',
    independentVariable: 'Concentration of sucrose solution (e.g. 0.0, 0.2, 0.4, 0.6, 0.8, 1.0 mol/dm³).',
    dependentVariable: 'Percentage change in mass of potato cylinders (%).',
    controlVariables: [
      'Volume of sucrose solution in boiling tubes (30 cm³)',
      'Dimensions / surface area of potato cylinders (cut with same cork borer)',
      'Temperature of solutions and room',
      'Time cylinders are left in solution (e.g. 2 hours or overnight)',
      'Dabbing technique before weighing (gently roll on paper towel to remove excess surface liquid)'
    ],
    hazards: [
      { hazard: 'Cork borer and scalpel', risk: 'Sharp cutting edges can cause lacerations to fingers', precaution: 'Always cut downwards onto a white tile, never hold potato in palm of hand while cutting.' },
      { hazard: 'Glass boiling tubes', risk: 'Breakage if dropped', precaution: 'Place in test tube rack at all times.' }
    ],
    methodSteps: [
      '1. Use a cork borer (size 6) to cut 5 identical cylinders of potato from the same potato.',
      '2. Trim each cylinder to exactly 30 mm in length using a scalpel and ruler on a tile.',
      '3. Measure and record the initial mass of each potato cylinder using a 2-decimal-place balance.',
      '4. Measure 30 cm³ of different sucrose solutions (0.0 mol/dm³ pure water, 0.2, 0.4, 0.6, 0.8 mol/dm³) into labelled boiling tubes.',
      '5. Place one potato cylinder into each tube and leave for 2 hours.',
      '6. Remove cylinders, gently roll once on paper towel to remove excess surface liquid without squeezing.',
      '7. Measure and record final mass of each cylinder.',
      '8. Calculate percentage change in mass: ((Final mass - Initial mass) / Initial mass) x 100.',
      '9. Plot graph of % change in mass (y-axis) against sucrose concentration (x-axis). The x-intercept (where line crosses 0% change) is the isotonic concentration of potato tissue.'
    ],
    graphGuidance: 'Plot % change in mass vs Sucrose Concentration. X-intercept where y=0 represents the internal cytoplasm concentration (no net osmosis).',
    calculationEquation: '% Change in Mass = ((Final Mass - Initial Mass) / Initial Mass) x 100',
    commonErrors: [
      'Calculating raw change in mass instead of PERCENTAGE change in mass (starting masses were not identical).',
      'Not drying excess water before weighing (adds artificial mass).',
      'Squeezing cylinders when drying (forces cell water out).'
    ],
    examQuestions: [
      {
        id: 'rp2_q1',
        topicId: 'cell_biology',
        subtopicId: 'cell_transport',
        specReference: 'AQA 4.1.3.2 RP2',
        paper: 1,
        tier: 'Both',
        commandWord: 'Explain',
        marks: 4,
        questionText: 'Explain why the potato cylinder placed in pure distilled water (0.0 mol/dm³) gained mass, while the cylinder in 0.8 mol/dm³ sucrose solution lost mass.',
        markScheme: [
          { point: 'In distilled water, the solution outside has a higher water concentration / more dilute than inside potato cells', isBold: true },
          { point: 'Water moves INTO potato cells by OSMOSIS across partially permeable membrane causing mass gain', isBold: true },
          { point: 'In 0.8 mol/dm³ solution, solution outside is more concentrated / lower water concentration than inside potato cells' },
          { point: 'Water moves OUT OF potato cells by osmosis causing mass loss / cells become flaccid/plasmolysed', isBold: true }
        ],
        examinerReportSnippet: 'Students who mentioned "water moves" rather than just "substances move" and explicitly referenced osmosis gained full marks.',
        modelAnswer: 'In pure water (0.0 mol/dm³), the external solution is more dilute (higher water potential) than the potato cytoplasm. Water enters the cells by osmosis across the partially permeable cell membrane, increasing mass. In 0.8 mol/dm³ sucrose, the external solution is more concentrated (lower water potential) than the cytoplasm. Water leaves the potato cells by osmosis down the water concentration gradient, decreasing mass.'
      }
    ]
  },
  {
    id: 'rp3_food_tests',
    number: 3,
    title: 'Food Tests: Carbohydrates, Lipids & Proteins',
    topicId: 'organisation',
    paper: 1,
    summary: 'Use qualitative chemical reagents to test for glucose (reducing sugar), starch, protein, and lipids in food samples.',
    independentVariable: 'Food sample tested (e.g. bread, egg white, butter, apple).',
    dependentVariable: 'Colour change observed with specific reagent.',
    controlVariables: ['Volume of food extract (2 cm³)', 'Volume of reagent added (10 drops / 2 cm³)', 'Water bath temperature (75-80°C for Benedict\'s)'],
    hazards: [
      { hazard: 'Biuret reagent (contains Copper sulfate & Sodium hydroxide)', risk: 'Corrosive; burns skin and damages eyes', precaution: 'Wear eye protection, gloves; rinse immediately with plenty of cold water if on skin.' },
      { hazard: 'Hot water bath for Benedict\'s test', risk: 'Scalding from boiling water / test tube splutter', precaution: 'Use test tube tongs, point tube away from face, place in water bath rack.' },
      { hazard: 'Ethanol for emulsion test', risk: 'Highly flammable', precaution: 'Keep away from open Bunsen flames.' }
    ],
    methodSteps: [
      '1. Prepare food sample: crush food with pestle and mortar, mix with distilled water, filter using funnel and filter paper to get clear filtrate (except for lipid test).',
      '2. Benedict\'s test for Sugars (Glucose): Add 2 cm³ food sample + 10 drops Benedict\'s reagent. Place in 80°C hot water bath for 5 mins. Positive result: Blue -> Green -> Yellow -> Brick-red precipitate.',
      '3. Iodine test for Starch: Add 2 cm³ food sample + 3 drops Iodine solution. Positive result: Browny-orange -> Blue-black.',
      '4. Biuret test for Proteins: Add 2 cm³ food sample + 2 cm³ Biuret reagent (or Potassium hydroxide + Copper sulfate), shake gently. Positive result: Pale blue -> Purple/Lilac.',
      '5. Ethanol Emulsion test for Lipids: Add 2 cm³ food sample + 2 cm³ Ethanol, shake vigorously, then pour into equal volume of cold distilled water. Positive result: Clear -> Cloudy white emulsion.'
    ],
    graphGuidance: 'Qualitative results summary table of food samples vs reagent colours.',
    commonErrors: [
      'Forgetting to heat Benedict\'s reagent in a hot water bath (it will stay blue without heat).',
      'Filtering the sample for the lipid test (lipids stick to filter paper).',
      'Confusing Biuret (lilac/purple for protein) with Benedict\'s (brick red for sugar).'
    ],
    examQuestions: [
      {
        id: 'rp3_q1',
        topicId: 'organisation',
        subtopicId: 'enzymes_digestion',
        specReference: 'AQA 4.2.2.1 RP3',
        paper: 1,
        tier: 'Both',
        commandWord: 'Describe',
        marks: 4,
        questionText: 'Describe how a student could test a liquid food sample to show that it contains both starch and protein. Include the reagents used and the positive colour changes.',
        markScheme: [
          { point: 'Add iodine solution to test for starch', isBold: true },
          { point: 'Positive colour change for starch: turns from orange/brown to blue-black', isBold: true },
          { point: 'Add Biuret reagent (or NaOH + CuSO4) to test for protein', isBold: true },
          { point: 'Positive colour change for protein: turns from blue to purple / lilac', isBold: true }
        ],
        examinerReportSnippet: 'Candidates scored well. The most frequent loss of marks was omitting the initial reagent colour or saying iodine turns "black" instead of "blue-black".',
        modelAnswer: 'To test for starch, add 3 drops of iodine solution to a portion of the food sample; a positive result turns from orange-brown to blue-black. To test for protein, add 2 cm³ of Biuret reagent to a fresh portion and shake gently; a positive result turns from pale blue to purple/lilac.'
      }
    ]
  },
  {
    id: 'rp4_enzymes',
    number: 4,
    title: 'Enzymes: Effect of pH on Amylase Activity',
    topicId: 'organisation',
    paper: 1,
    summary: 'Investigate the effect of pH on the rate of reaction of the amylase enzyme breaking down starch into maltose.',
    independentVariable: 'pH of buffer solution (pH 3, 5, 6.8, 7, 8, 9).',
    dependentVariable: 'Time taken for starch to be completely broken down (seconds), calculated as Rate = 1000 / time.',
    controlVariables: ['Temperature (35°C water bath)', 'Volume and concentration of starch solution (5 cm³)', 'Volume and concentration of amylase enzyme (1 cm³)', 'Interval between testing drops on spotting tile (every 30 seconds)'],
    hazards: [
      { hazard: 'Iodine solution and amylase enzyme', risk: 'Mild irritant / allergic sensitivity to enzyme powder', precaution: 'Wear eye protection; avoid skin contact.' },
      { hazard: 'Hot water bath (35-40°C)', risk: 'Scalding', precaution: 'Careful handling.' }
    ],
    methodSteps: [
      '1. Place single drops of iodine solution into each well of a white spotting tile.',
      '2. In a test tube, mix 2 cm³ of amylase solution and 2 cm³ of pH 7 buffer solution.',
      '3. In a second test tube, place 5 cm³ of starch solution.',
      '4. Place both test tubes in a 35°C water bath and leave for 10 minutes to reach temperature equilibrium.',
      '5. Pour amylase mixture into starch tube, mix immediately, and start a stopwatch.',
      '6. Every 30 seconds, use a clean glass rod / pipette to transfer one drop of reaction mixture to a fresh well on the spotting tile.',
      '7. Record time when iodine solution remains orange-brown (no blue-black colour, indicating all starch has been digested).',
      '8. Repeat experiment using buffer solutions of different pH values (pH 3, pH 5, pH 6, pH 7, pH 8, pH 9).',
      '9. Calculate Rate = 1000 / time (s⁻¹) and plot Rate against pH.'
    ],
    graphGuidance: 'Plot Rate of Reaction (y-axis) vs pH (x-axis). Bell-shaped curve with peak at optimum pH (approx pH 7 for salivary amylase).',
    calculationEquation: 'Rate of reaction = 1 / time (s⁻¹) or 1000 / time (s⁻¹)',
    commonErrors: [
      'Taking samples at too large time intervals (e.g. every 2 minutes instead of 30 seconds reduces accuracy).',
      'Not allowing amylase and starch to reach water bath temperature before mixing.',
      'Assuming enzyme "dies" at extreme pH rather than "denatures".'
    ],
    examQuestions: [
      {
        id: 'rp4_q1',
        topicId: 'organisation',
        subtopicId: 'enzymes_digestion',
        specReference: 'AQA 4.2.2.1 RP4',
        paper: 1,
        tier: 'Higher',
        commandWord: 'Explain',
        marks: 4,
        questionText: 'Explain why the time taken for amylase to break down starch was very fast at pH 7 (optimum), but no starch was broken down at pH 3 even after 30 minutes.',
        markScheme: [
          { point: 'At pH 7 (optimum), the active site has the complementary shape to the starch substrate', isBold: true },
          { point: 'Maximum number of successful collisions and enzyme-substrate complexes formed per second' },
          { point: 'At pH 3 (acidic), extreme pH breaks ionic and hydrogen bonds holding protein tertiary structure', isBold: true },
          { point: 'Active site changes shape (enzyme is denatured), starch can no longer bind / fit, so reaction stops', isBold: true }
        ],
        examinerReportSnippet: 'Higher tier candidates who specified bonds breaking in the active site and used the word "denatured" scored 4/4. Saying the enzyme "died" lost the explanation mark.',
        modelAnswer: 'At pH 7 (optimum pH), the active site of amylase has a perfectly complementary 3D shape to the starch substrate, forming maximum enzyme-substrate complexes per second. At pH 3 (strong acid), hydrogen and ionic bonds in the enzyme protein break. The active site permanently changes shape (the enzyme denatures), meaning starch can no longer bind to the active site and no catalysis occurs.'
      }
    ]
  },
  {
    id: 'rp5_photosynthesis',
    number: 5,
    title: 'Photosynthesis: Light Intensity & Pondweed (Inverse Square Law)',
    topicId: 'bioenergetics',
    paper: 1,
    summary: 'Investigate the effect of light intensity on the rate of photosynthesis in Cabomba/Elodea pondweed using an LED lamp and verifying the Inverse Square Law.',
    independentVariable: 'Distance of LED lamp from pondweed (10 cm, 20 cm, 30 cm, 40 cm, 50 cm).',
    dependentVariable: 'Rate of photosynthesis (number of oxygen bubbles counted per minute or volume of gas in gas syringe in cm³/min).',
    controlVariables: [
      'LED lamp used (does not emit excess heat, unlike incandescent bulb)',
      'Concentration of sodium hydrogen carbonate solution (provides excess dissolved CO2 so CO2 is not limiting)',
      'Length and cut angle of pondweed stem',
      'Water bath temperature / beaker water buffer',
      'Acclimatisation time at each distance (2 minutes before counting)'
    ],
    hazards: [
      { hazard: 'Mains electricity near water', risk: 'Electric shock hazard', precaution: 'Keep lamp plugs and electrical wires away from water splashes; dry hands before touching switches.' },
      { hazard: 'Scalpel for cutting pondweed', risk: 'Cuts', precaution: 'Cut on tile.' }
    ],
    methodSteps: [
      '1. Cut a piece of Cabomba pondweed (approx 8 cm) diagonally across the stem under water.',
      '2. Place pondweed cut-end upwards into a boiling tube filled with 0.2% sodium hydrogen carbonate solution.',
      '3. Place boiling tube in a beaker of water (heat sink) to keep temperature constant.',
      '4. Position an LED lamp at a distance of 10 cm from the boiling tube, measured with a metre ruler.',
      '5. Leave for 2 minutes for the pondweed to acclimatise to the light intensity.',
      '6. Start a stopwatch and count the number of oxygen bubbles produced from the cut stem in 1 minute.',
      '7. Repeat count 2 more times to calculate a mean bubbles per minute.',
      '8. Repeat procedure at distances of 20 cm, 30 cm, 40 cm, and 50 cm.',
      '9. Calculate Light Intensity using Inverse Square Law: Light Intensity = 1 / distance² (e.g. 1 / 10² = 0.01; 1 / 20² = 0.0025).'
    ],
    graphGuidance: 'Plot Bubbles per minute (y-axis) vs Distance (x-axis) showing decline, or Bubbles per minute (y-axis) vs Light Intensity (1/d² on x-axis) showing a directly proportional straight line through origin until another factor limits.',
    calculationEquation: 'Light Intensity ∝ 1 / (distance)²',
    commonErrors: [
      'Using a standard filament lamp without a water heat shield (adds temperature as a confounding variable).',
      'Counting bubbles of different sizes (solution: collect gas in an inverted measuring cylinder / gas syringe).',
      'Not allowing acclimatisation time when changing lamp distance.'
    ],
    examQuestions: [
      {
        id: 'rp5_q1',
        topicId: 'bioenergetics',
        subtopicId: 'photosynthesis_limiting',
        specReference: 'AQA 4.4.1.2 RP5',
        paper: 1,
        tier: 'Higher',
        commandWord: 'Calculate',
        marks: 3,
        questionText: 'A lamp is moved from a distance of 10 cm to a distance of 30 cm from the pondweed. (a) Calculate the change in light intensity as a fraction of the original. (b) Explain what will happen to the rate of photosynthesis assuming light was the limiting factor.',
        markScheme: [
          { point: 'Use Inverse Square Law: 1/d² = 1/10² = 1/100 (0.01) at 10 cm', isBold: true },
          { point: 'At 30 cm: 1/30² = 1/900. Ratio = (1/900) / (1/100) = 1/9 (or drops by a factor of 9 / decreases to 11.1%)', isBold: true },
          { point: 'Rate of photosynthesis will decrease by a factor of 9 / drop to 1/9th because light energy absorbed by chlorophyll decreases proportionally' }
        ],
        examinerReportSnippet: 'Many students incorrectly said light intensity decreases by 3x instead of 9x (1/3²). Higher tier candidates applying 1/d² gained full credit.',
        modelAnswer: 'Using the Inverse Square Law: Light intensity ∝ 1/d². At 10 cm: 1/100 = 0.01. At 30 cm: 1/900 = 0.00111. The light intensity decreases by a factor of 9 (to 1/9 of original). Consequently, the rate of photosynthesis will drop by a factor of 9.'
      }
    ]
  },
  {
    id: 'rp6_reaction_time',
    number: 6,
    title: 'Reaction Time: Ruler Drop Test',
    topicId: 'homeostasis_response',
    paper: 2,
    summary: 'Investigate the effect of a factor (such as caffeine or dominant hand) on human reaction time using the ruler drop test.',
    independentVariable: 'Factor investigated (e.g. dominant vs non-dominant hand, or before vs after caffeinated drink).',
    dependentVariable: 'Reaction time (converted from ruler drop distance in cm into seconds using v² = u² + 2as or conversion chart).',
    controlVariables: [
      'Same drop height (ruler zero mark level with top of thumb/forefinger)',
      'Same starting hand position (forefinger and thumb 2 cm apart resting on edge of table)',
      'No warning / visual cues before dropping',
      'Same ruler and same drop technique'
    ],
    hazards: [
      { hazard: 'Caffeine intake (if testing coffee/energy drink)', risk: 'Heart palpitations, anxiety, allergies', precaution: 'Check medical history; limit intake; do not test pregnant students or those with caffeine sensitivity.' },
      { hazard: 'Ruler edge', risk: 'Scratches/cuts', precaution: 'Use wooden or smooth plastic ruler.' }
    ],
    methodSteps: [
      '1. Person 1 sits upright with their forearm resting comfortably on a table, hand hanging over the edge.',
      '2. Person 2 holds a 30 cm ruler vertically with the zero mark aligned with Person 1\'s thumb and forefinger (2 cm gap).',
      '3. Without warning, Person 2 releases the ruler.',
      '4. Person 1 catches the ruler as quickly as possible between thumb and forefinger.',
      '5. Record distance on ruler directly above Person 1\'s thumb in cm.',
      '6. Repeat 5 times and calculate a mean catch distance (discarding obvious anomalies).',
      '7. Convert distance to reaction time using standard conversion formula: t = √(2d / g) where g = 9.8 m/s².',
      '8. Repeat test on Person 1 after consuming a caffeinated beverage (wait 15 minutes) or using the non-dominant hand.'
    ],
    graphGuidance: 'Bar chart comparing mean reaction times across tested conditions with range error bars.',
    calculationEquation: 'Time (s) = √( (2 x distance in metres) / 9.8 )',
    commonErrors: [
      'Allowing ruler to touch fingers before drop.',
      'Not resting arm on table (whole arm moves rather than fingers).',
      'Giving verbal or physical cues before releasing ruler.'
    ],
    examQuestions: [
      {
        id: 'rp6_q1',
        topicId: 'homeostasis_response',
        subtopicId: 'nervous_reflex',
        specReference: 'AQA 4.5.2.1 RP6',
        paper: 2,
        tier: 'Both',
        commandWord: 'Describe',
        marks: 4,
        questionText: 'Describe the pathway of the nerve impulse from the moment Person 1 sees the ruler drop until they catch it with their fingers.',
        markScheme: [
          { point: 'Light stimulus detected by photoreceptors in retina of eye', isBold: true },
          { point: 'Electrical impulse travels along sensory neurone (optic nerve) to CNS / brain', isBold: true },
          { point: 'Impulse processed across synapses to motor neurone' },
          { point: 'Motor neurone transmits impulse to effector muscle in hand/fingers to contract', isBold: true }
        ],
        examinerReportSnippet: 'Students often omitted the receptor (retina) or called the brain an effector. An effector must be the hand muscle.',
        modelAnswer: 'The falling ruler is detected as a visual stimulus by light receptors in the retina. An electrical impulse travels along the sensory neurone to the brain (CNS). The impulse crosses synapses in the brain to a motor neurone, which carries the impulse to the effector muscles in the fingers, causing them to contract and catch the ruler.'
      }
    ]
  },
  {
    id: 'rp7_field_investigation',
    number: 7,
    title: 'Field Investigation: Sampling with Quadrats & Transects',
    topicId: 'ecology',
    paper: 2,
    summary: 'Measure the population size of a common plant species (e.g. dandelions/daisies) in a habitat using random sampling with a 0.5m x 0.5m quadrat, and investigate the effect of an abiotic factor (e.g. light intensity) using a transect line.',
    independentVariable: 'Sample location (random coordinates) OR distance along transect line away from tree canopy (metres).',
    dependentVariable: 'Number of plant individuals per quadrat or percentage ground cover (%) & abiotic measurement (light lux meter).',
    controlVariables: ['Quadrat size (0.5m x 0.5m = 0.25 m² area)', 'Method of counting (only count plants with root base inside quadrat frame)'],
    hazards: [
      { hazard: 'Slippery grass / uneven terrain / animal faeces', risk: 'Trips, falls, infection from soil pathogens', precaution: 'Wear sturdy footwear; wash hands with soap and water after field work.' },
      { hazard: 'Stinging plants / prickles', risk: 'Skin irritation', precaution: 'Wear gloves and long trousers.' }
    ],
    methodSteps: [
      'Part A: Random Sampling for Population Size:',
      '1. Lay out two 20-metre tape measures at right angles to form a 20m x 20m grid (total area = 400 m²).',
      '2. Use a random number generator on a calculator/app to generate 10 pairs of random coordinates (e.g. x=4, y=17).',
      '3. Place a 0.5m x 0.5m (0.25 m²) quadrat at each generated coordinate pair.',
      '4. Count and record the number of target plant individuals (e.g. dandelions) inside each quadrat.',
      '5. Calculate the mean number of dandelions per quadrat (e.g. 3.2 per 0.25 m² = 12.8 per m²).',
      '6. Estimate total population: (Total field area / Area of 1 quadrat) x Mean number per quadrat = (400 / 0.25) x 3.2 = 5,120 dandelions.',
      'Part B: Systematic Sampling along a Transect:',
      '1. Lay a 30m tape measure (transect line) from underneath a dense tree canopy into open sunny field.',
      '2. Place a 0.5m x 0.5m quadrat at 2-metre intervals along the transect line.',
      '3. Count dandelion population and measure light intensity using a calibrated light meter at each point.',
      '4. Plot a kite diagram or line graph of plant abundance vs distance and light intensity.'
    ],
    graphGuidance: 'Line graph showing dandelion count (left y-axis) and light intensity (right y-axis) plotted against distance along transect line (x-axis).',
    calculationEquation: 'Total Population = (Total Habitat Area / Sampled Quadrat Area) x Total Count in Samples',
    commonErrors: [
      'Throwing the quadrat over shoulder instead of using random coordinates (NOT truly random, tends to cluster in center and is hazardous).',
      'Sampling too few quadrats (10+ quadrats required for a representative sample).',
      'Forgetting that 0.5m x 0.5m quadrat has an area of 0.25 m² (not 0.5 m²).'
    ],
    examQuestions: [
      {
        id: 'rp7_q1',
        topicId: 'ecology',
        subtopicId: 'cycles_sampling',
        specReference: 'AQA 4.7.2.1 RP7',
        paper: 2,
        tier: 'Both',
        commandWord: 'Calculate',
        marks: 3,
        questionText: 'A lawn has an area of 800 m². A student placed ten 0.5m x 0.5m quadrats randomly on the lawn and counted a total of 45 daisy plants across the ten quadrats. Calculate the estimated total daisy population on the lawn.',
        markScheme: [
          { point: 'Calculate sampled area: 10 quadrats x 0.25 m² = 2.5 m²', isBold: true },
          { point: 'Calculate mean density or ratio: (800 m² / 2.5 m²) x 45 (or 4.5 daisies / 0.25 m² = 18 daisies/m²)', isBold: true },
          { point: 'Correct estimated population: 14,400 daisies', isBold: true }
        ],
        examinerReportSnippet: 'A common calculation mistake was multiplying by 0.5 instead of 0.25 for quadrat area. Those who set out working clearly scored 3/3.',
        modelAnswer: 'Area of 1 quadrat = 0.5m x 0.5m = 0.25 m². Total area sampled = 10 x 0.25 m² = 2.5 m². Total daisy population = (800 m² / 2.5 m²) x 45 = 320 x 45 = 14,400 daisies.'
      }
    ]
  },
  {
    id: 'rp8_decay_milk',
    number: 8,
    title: 'Decay: Effect of Temperature on the Rate of Milk Decay',
    topicId: 'ecology',
    paper: 2,
    summary: 'Investigate the effect of temperature on the rate of decay of fresh milk by measuring pH change using the enzyme lipase and phenolphthalein indicator.',
    independentVariable: 'Temperature of milk mixture (20°C, 30°C, 40°C, 50°C, 60°C).',
    dependentVariable: 'Time taken for milk solution to turn from pink to white/colourless (seconds), calculated as Rate = 1000 / time.',
    controlVariables: ['Volume of milk (5 cm³)', 'Volume of sodium carbonate alkaline solution (7 cm³)', 'Volume of phenolphthalein indicator (5 drops)', 'Volume and concentration of lipase enzyme (1 cm³)'],
    hazards: [
      { hazard: 'Sodium carbonate and phenolphthalein', risk: 'Skin/eye irritant', precaution: 'Wear safety goggles; rinse immediately with water.' },
      { hazard: 'Water baths up to 60°C', risk: 'Burns/scalds', precaution: 'Use test tube tongs.' }
    ],
    methodSteps: [
      '1. Label a test tube "Milk" and add 5 cm³ of full-fat milk, 5 drops of phenolphthalein indicator, and 7 cm³ of sodium carbonate solution (solution turns bright pink because it is alkaline, pH > 8.3).',
      '2. Label a second test tube "Lipase" and add 1 cm³ of lipase solution.',
      '3. Place both tubes in a thermostatically controlled 20°C water bath and leave for 5 minutes with a thermometer to reach temperature.',
      '4. Pour lipase into milk tube, mix thoroughly with stirring rod, and immediately start stopwatch.',
      '5. Stir continuously until pink colour disappears completely (turns white as fatty acids are produced, lowering pH < 8.3).',
      '6. Record time in seconds.',
      '7. Repeat procedure at 30°C, 40°C, 50°C, and 60°C.',
      '8. Calculate Rate = 1000 / time and plot Rate against Temperature.'
    ],
    graphGuidance: 'Plot Rate of decay against Temperature showing optimum peak around 40°C followed by sharp drop to zero at 60°C due to enzyme denaturation.',
    calculationEquation: 'Rate of decay = 1000 / time taken for colour change (s⁻¹)',
    commonErrors: [
      'Not allowing tubes to equilibrate to target temperature before mixing.',
      'Subjective judgment of the exact end-point colour (solution: use a colorimeter or white card background).',
      'Confusing indicator action: phenolphthalein is pink in alkali, colourless in acid.'
    ],
    examQuestions: [
      {
        id: 'rp8_q1',
        topicId: 'ecology',
        subtopicId: 'cycles_sampling',
        specReference: 'AQA 4.7.2.1 RP8',
        paper: 2,
        tier: 'Both',
        commandWord: 'Explain',
        marks: 3,
        questionText: 'Explain why the milk solution turned from pink to colourless when lipase was added.',
        markScheme: [
          { point: 'Lipase enzyme digests / hydrolyses lipids / fats in milk into fatty acids and glycerol', isBold: true },
          { point: 'Fatty acids lower the pH of the mixture / make the solution acidic', isBold: true },
          { point: 'Phenolphthalein indicator turns from pink in alkaline conditions to colourless / white in acidic / neutral conditions' }
        ],
        examinerReportSnippet: 'Full marks awarded to candidates who named the products of lipid digestion (fatty acids) and linked this to decreasing pH.',
        modelAnswer: 'The enzyme lipase digests the lipids (fats) in milk into glycerol and fatty acids. The production of fatty acids lowers the pH of the solution (neutralising the alkaline sodium carbonate). As the pH falls below 8.3, the phenolphthalein indicator changes from bright pink to colourless.'
      }
    ]
  }
];
