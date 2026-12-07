import { FC, useState } from 'react';
import { Layers } from 'lucide-react';

export type DiagramType = 
  | 'cell_structure' 
  | 'osmosis' 
  | 'enzymes' 
  | 'heart' 
  | 'photosynthesis' 
  | 'reflex_arc'
  | 'genetic_cross';

interface DiagramVisualizerProps {
  initialDiagram?: DiagramType;
  onSelectTopic?: (topicId: string) => void;
}

export const DiagramVisualizer: FC<DiagramVisualizerProps> = ({ initialDiagram = 'cell_structure' }) => {
  const [activeDiagram, setActiveDiagram] = useState<DiagramType>(initialDiagram);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [cellType, setCellType] = useState<'plant' | 'animal' | 'bacteria'>('plant');
  const [solutionType, setSolutionType] = useState<'hypotonic' | 'isotonic' | 'hypertonic'>('hypertonic');
  const [enzymeState, setEnzymeState] = useState<'normal' | 'complex' | 'denatured'>('normal');
  const [crossParents, setCrossParents] = useState<{ p1: 'CC' | 'Cc' | 'cc'; p2: 'Cc' | 'cc' }>({ p1: 'Cc', p2: 'Cc' });

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-sm text-gray-900 flex flex-col min-h-[390px]">
      {/* Header & Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-emerald-600" />
          <h3 className="font-bold text-sm text-gray-900">Interactive GCSE Biology Visualiser</h3>
        </div>

        {/* Diagram selector tabs */}
        <div className="flex items-center gap-1 overflow-x-auto p-1 bg-gray-100 rounded-xl border border-gray-200 text-xs font-semibold">
          <button
            onClick={() => { setActiveDiagram('cell_structure'); setSelectedElement(null); }}
            className={`px-2 py-1 rounded-lg transition ${activeDiagram === 'cell_structure' ? 'bg-gray-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Cells
          </button>
          <button
            onClick={() => { setActiveDiagram('osmosis'); setSelectedElement(null); }}
            className={`px-2 py-1 rounded-lg transition ${activeDiagram === 'osmosis' ? 'bg-gray-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Osmosis
          </button>
          <button
            onClick={() => { setActiveDiagram('enzymes'); setSelectedElement(null); }}
            className={`px-2 py-1 rounded-lg transition ${activeDiagram === 'enzymes' ? 'bg-gray-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Enzymes
          </button>
          <button
            onClick={() => { setActiveDiagram('heart'); setSelectedElement(null); }}
            className={`px-2 py-1 rounded-lg transition ${activeDiagram === 'heart' ? 'bg-gray-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Heart
          </button>
          <button
            onClick={() => { setActiveDiagram('photosynthesis'); setSelectedElement(null); }}
            className={`px-2 py-1 rounded-lg transition ${activeDiagram === 'photosynthesis' ? 'bg-gray-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Limiting Factors
          </button>
          <button
            onClick={() => { setActiveDiagram('reflex_arc'); setSelectedElement(null); }}
            className={`px-2 py-1 rounded-lg transition ${activeDiagram === 'reflex_arc' ? 'bg-gray-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Reflex Arc
          </button>
          <button
            onClick={() => { setActiveDiagram('genetic_cross'); setSelectedElement(null); }}
            className={`px-2 py-1 rounded-lg transition ${activeDiagram === 'genetic_cross' ? 'bg-gray-900 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Punnett Cross
          </button>
        </div>
      </div>

      {/* Main Diagram Area */}
      <div className="flex-1 py-3 flex flex-col justify-center items-center">
        {/* 1. CELLS & ORGANELLES */}
        {activeDiagram === 'cell_structure' && (
          <div className="w-full flex flex-col items-center">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-gray-500 font-semibold">Specimen:</span>
              <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200 text-xs font-semibold">
                <button
                  onClick={() => { setCellType('plant'); setSelectedElement('chloroplast'); }}
                  className={`px-2.5 py-1 rounded-md transition ${cellType === 'plant' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-600'}`}
                >
                  🌿 Plant Cell
                </button>
                <button
                  onClick={() => { setCellType('animal'); setSelectedElement('mitochondria'); }}
                  className={`px-2.5 py-1 rounded-md transition ${cellType === 'animal' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-600'}`}
                >
                  🐾 Animal Cell
                </button>
                <button
                  onClick={() => { setCellType('bacteria'); setSelectedElement('plasmid'); }}
                  className={`px-2.5 py-1 rounded-md transition ${cellType === 'bacteria' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-600'}`}
                >
                  🦠 Bacterium (Prokaryote)
                </button>
              </div>
            </div>

            <div className="relative w-full max-w-lg bg-gray-50 p-3 rounded-xl border border-gray-200 flex justify-center">
              <svg viewBox="0 0 500 320" className="w-full h-auto max-h-[260px]">
                {cellType === 'plant' && (
                  <g>
                    {/* Plant cell wall */}
                    <rect x="50" y="30" width="400" height="260" rx="30" fill="#ECFDF5" stroke="#10B981" strokeWidth="12" />
                    {/* Cell membrane */}
                    <rect x="62" y="42" width="376" height="236" rx="22" fill="#D1FAE5" opacity="0.6" stroke="#059669" strokeWidth="3" />
                    {/* Cytoplasm */}
                    <rect x="65" y="45" width="370" height="230" rx="20" fill="#E6FFFA" opacity="0.4" />
                    {/* Large permanent vacuole */}
                    <path
                      d="M 170 80 Q 280 60 360 120 Q 380 200 300 240 Q 200 250 160 180 Z"
                      fill="#BAE6FD"
                      opacity="0.7"
                      stroke="#0284C7"
                      strokeWidth="2"
                      className="cursor-pointer hover:opacity-90 transition"
                      onClick={() => setSelectedElement('vacuole')}
                    />
                    <text x="250" y="160" fill="#0369A1" fontSize="13" fontWeight="bold" textAnchor="middle">Vacuole (Cell Sap)</text>

                    {/* Nucleus */}
                    <circle
                      cx="120"
                      cy="120"
                      r="40"
                      fill="#818CF8"
                      stroke="#4F46E5"
                      strokeWidth="3"
                      className="cursor-pointer hover:stroke-amber-500 transition"
                      onClick={() => setSelectedElement('nucleus')}
                    />
                    <text x="120" y="125" fill="#FFFFFF" fontSize="12" fontWeight="bold" textAnchor="middle">Nucleus</text>

                    {/* Chloroplasts */}
                    {[
                      { cx: 100, cy: 220 },
                      { cx: 380, cy: 90 },
                      { cx: 370, cy: 230 },
                    ].map((pos, i) => (
                      <g key={i} className="cursor-pointer" onClick={() => setSelectedElement('chloroplast')}>
                        <ellipse cx={pos.cx} cy={pos.cy} rx="26" ry="16" fill="#15803D" stroke="#166534" strokeWidth="2" />
                        <line x1={pos.cx - 15} y1={pos.cy} x2={pos.cx + 15} y2={pos.cy} stroke="#86EFAC" strokeWidth="2" strokeDasharray="3,2" />
                      </g>
                    ))}
                    <text x="100" y="248" fill="#166534" fontSize="10" fontWeight="bold" textAnchor="middle">Chloroplast</text>

                    {/* Mitochondria */}
                    {[
                      { cx: 180, cy: 65 },
                      { cx: 170, cy: 250 },
                    ].map((pos, i) => (
                      <g key={i} className="cursor-pointer" onClick={() => setSelectedElement('mitochondria')}>
                        <ellipse cx={pos.cx} cy={pos.cy} rx="20" ry="11" fill="#DC2626" stroke="#991B1B" strokeWidth="2" />
                        <path d={`M ${pos.cx - 12} ${pos.cy} Q ${pos.cx} ${pos.cy - 5} ${pos.cx + 12} ${pos.cy}`} stroke="#FCA5A5" strokeWidth="1.5" fill="none" />
                      </g>
                    ))}

                    {/* Ribosomes */}
                    <circle cx="160" cy="110" r="3.5" fill="#D97706" onClick={() => setSelectedElement('ribosomes')} className="cursor-pointer" />
                    <circle cx="140" cy="180" r="3.5" fill="#D97706" onClick={() => setSelectedElement('ribosomes')} className="cursor-pointer" />
                    <circle cx="210" cy="220" r="3.5" fill="#D97706" onClick={() => setSelectedElement('ribosomes')} className="cursor-pointer" />
                  </g>
                )}

                {cellType === 'animal' && (
                  <g>
                    {/* Animal irregular cell membrane */}
                    <path
                      d="M 100 80 Q 250 40 400 90 Q 450 200 380 260 Q 220 290 90 230 Q 50 140 100 80 Z"
                      fill="#FEF3C7"
                      opacity="0.6"
                      stroke="#D97706"
                      strokeWidth="4"
                      className="cursor-pointer"
                      onClick={() => setSelectedElement('membrane')}
                    />
                    {/* Cytoplasm */}
                    <text x="350" y="220" fill="#92400E" fontSize="12" fontWeight="bold" opacity="0.8">Cytoplasm</text>

                    {/* Nucleus */}
                    <circle
                      cx="240"
                      cy="150"
                      r="45"
                      fill="#818CF8"
                      stroke="#4F46E5"
                      strokeWidth="3"
                      className="cursor-pointer hover:stroke-amber-500 transition"
                      onClick={() => setSelectedElement('nucleus')}
                    />
                    <text x="240" y="155" fill="#FFFFFF" fontSize="13" fontWeight="bold" textAnchor="middle">Nucleus</text>

                    {/* Mitochondria */}
                    {[
                      { cx: 140, cy: 110 },
                      { cx: 150, cy: 200 },
                      { cx: 340, cy: 110 },
                      { cx: 320, cy: 180 },
                    ].map((pos, i) => (
                      <g key={i} className="cursor-pointer" onClick={() => setSelectedElement('mitochondria')}>
                        <ellipse cx={pos.cx} cy={pos.cy} rx="22" ry="12" fill="#DC2626" stroke="#991B1B" strokeWidth="2" />
                        <path d={`M ${pos.cx - 14} ${pos.cy} Q ${pos.cx} ${pos.cy - 6} ${pos.cx + 14} ${pos.cy}`} stroke="#FCA5A5" strokeWidth="1.5" fill="none" />
                      </g>
                    ))}
                    <text x="140" y="132" fill="#991B1B" fontSize="10" fontWeight="bold" textAnchor="middle">Mitochondria</text>

                    {/* Ribosomes */}
                    {[
                      { cx: 200, cy: 80 },
                      { cx: 280, cy: 85 },
                      { cx: 200, cy: 230 },
                      { cx: 270, cy: 230 },
                    ].map((pos, i) => (
                      <circle key={i} cx={pos.cx} cy={pos.cy} r="4" fill="#D97706" onClick={() => setSelectedElement('ribosomes')} className="cursor-pointer" />
                    ))}
                  </g>
                )}

                {cellType === 'bacteria' && (
                  <g>
                    {/* Capsule / Cell Wall */}
                    <rect x="100" y="60" width="300" height="180" rx="60" fill="#E0E7FF" stroke="#4F46E5" strokeWidth="8" />
                    {/* Bacterial membrane */}
                    <rect x="110" y="70" width="280" height="160" rx="50" fill="#EEF2FF" stroke="#6366F1" strokeWidth="2" />
                    
                    {/* Circular DNA Loop */}
                    <path
                      d="M 170 140 Q 220 90 270 140 Q 310 180 250 190 Q 180 180 210 130 Q 230 110 270 130"
                      fill="none"
                      stroke="#DB2777"
                      strokeWidth="4"
                      className="cursor-pointer hover:stroke-black transition"
                      onClick={() => setSelectedElement('bacterial_dna')}
                    />
                    <text x="250" y="150" fill="#9D174D" fontSize="12" fontWeight="bold" textAnchor="middle">Circular DNA Loop</text>

                    {/* Plasmids */}
                    <circle cx="150" cy="110" r="14" fill="none" stroke="#D97706" strokeWidth="3" className="cursor-pointer" onClick={() => setSelectedElement('plasmid')} />
                    <circle cx="340" cy="180" r="12" fill="none" stroke="#D97706" strokeWidth="3" className="cursor-pointer" onClick={() => setSelectedElement('plasmid')} />
                    <text x="150" y="135" fill="#B45309" fontSize="10" fontWeight="bold" textAnchor="middle">Plasmid</text>

                    {/* Flagellum */}
                    <path d="M 400 150 Q 450 110 470 180 T 495 150" fill="none" stroke="#64748B" strokeWidth="4" />
                    <text x="450" y="200" fill="#475569" fontSize="10" fontWeight="bold">Flagellum</text>
                  </g>
                )}
              </svg>
            </div>

            {/* Clicked Organelle Information Box */}
            <div className="w-full max-w-lg mt-2.5 p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-800">
              {selectedElement === 'chloroplast' && (
                <div>
                  <span className="font-bold text-emerald-800 text-xs sm:text-sm">🌿 Chloroplast (Plant Only)</span>
                  <p className="text-gray-700 mt-0.5">Contains the green pigment <span className="text-emerald-700 font-semibold">chlorophyll</span> which absorbs light energy for <span className="text-emerald-700 font-semibold">photosynthesis</span> to produce glucose.</p>
                  <p className="text-amber-800 font-medium mt-0.5">⚠️ Examiner Tip: Chloroplasts are NOT found in underground plant cells (e.g. root hair cells) because they receive no light.</p>
                </div>
              )}
              {selectedElement === 'mitochondria' && (
                <div>
                  <span className="font-bold text-red-800 text-xs sm:text-sm">⚡ Mitochondria (Eukaryotes)</span>
                  <p className="text-gray-700 mt-0.5">Site of <span className="text-red-700 font-semibold">aerobic respiration</span>, where glucose and oxygen react to <span className="text-emerald-700 font-bold">RELEASE energy (ATP)</span> for cellular metabolic processes.</p>
                  <p className="text-amber-800 font-medium mt-0.5">⚠️ Examiner Trap: Never say mitochondria "make" or "produce" energy. Always write "release energy from respiration".</p>
                </div>
              )}
              {selectedElement === 'nucleus' && (
                <div>
                  <span className="font-bold text-indigo-800 text-xs sm:text-sm">🧬 Nucleus (Eukaryotes Only)</span>
                  <p className="text-gray-700 mt-0.5">Enclosed by a nuclear membrane. Contains genetic material (<span className="text-indigo-700 font-semibold">DNA chromosomes</span>) that controls the activities of the cell and codes for proteins.</p>
                </div>
              )}
              {selectedElement === 'plasmid' && (
                <div>
                  <span className="font-bold text-amber-800 text-xs sm:text-sm">🦠 Plasmid (Prokaryotes/Bacteria Only)</span>
                  <p className="text-gray-700 mt-0.5">Small, circular rings of extra DNA that can be transferred between bacteria. Often carry genes for <span className="text-amber-700 font-semibold">antibiotic resistance</span>.</p>
                </div>
              )}
              {selectedElement === 'vacuole' && (
                <div>
                  <span className="font-bold text-sky-800 text-xs sm:text-sm">💧 Permanent Vacuole (Plant Only)</span>
                  <p className="text-gray-700 mt-0.5">Filled with <span className="text-sky-700 font-semibold">cell sap</span> (weak solution of sugar and salts). Maintains internal turgor pressure to keep the plant cell <span className="text-emerald-700 font-semibold">turgid</span> and upright.</p>
                </div>
              )}
              {selectedElement === 'ribosomes' && (
                <div>
                  <span className="font-bold text-amber-800 text-xs sm:text-sm">⚪ Ribosomes (All Cells)</span>
                  <p className="text-gray-700 mt-0.5">Microscopic structures found in both eukaryotes and prokaryotes where <span className="text-amber-700 font-semibold">protein synthesis</span> occurs (joining amino acids together into polypeptide chains).</p>
                </div>
              )}
              {!selectedElement && (
                <div className="text-gray-500 text-center py-1">
                  👆 Click on any organelle above (Nucleus, Mitochondria, Chloroplast, Vacuole, Plasmid) for its GCSE specification role and examiner gotchas!
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. OSMOSIS */}
        {activeDiagram === 'osmosis' && (
          <div className="w-full flex flex-col items-center">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2 w-full">
              <span className="text-xs text-gray-500 font-semibold">External Solution:</span>
              <div className="flex max-w-full overflow-x-auto bg-gray-100 p-0.5 rounded-lg border border-gray-200 text-xs font-semibold">
                <button
                  onClick={() => setSolutionType('hypotonic')}
                  className={`shrink-0 whitespace-nowrap px-2.5 py-1 rounded-md transition ${solutionType === 'hypotonic' ? 'bg-sky-600 text-white shadow-2xs' : 'text-gray-600'}`}
                >
                  💧 Pure Water (Hypotonic)
                </button>
                <button
                  onClick={() => setSolutionType('isotonic')}
                  className={`shrink-0 whitespace-nowrap px-2.5 py-1 rounded-md transition ${solutionType === 'isotonic' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-gray-600'}`}
                >
                  ⚖️ Equal Conc (Isotonic)
                </button>
                <button
                  onClick={() => setSolutionType('hypertonic')}
                  className={`shrink-0 whitespace-nowrap px-2.5 py-1 rounded-md transition ${solutionType === 'hypertonic' ? 'bg-amber-600 text-white shadow-2xs' : 'text-gray-600'}`}
                >
                  🍬 Conc Sugar (Hypertonic)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-xl">
              {/* Plant cell state */}
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-center">
                <h4 className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-1">Plant Cell (With Cellulose Wall)</h4>
                <svg viewBox="0 0 240 180" className="w-full h-32 mx-auto">
                  {/* Outer rigid cell wall */}
                  <rect x="20" y="20" width="200" height="140" rx="15" fill="#ECFDF5" stroke="#10B981" strokeWidth="6" />
                  
                  {solutionType === 'hypotonic' && (
                    <g>
                      <rect x="26" y="26" width="188" height="128" rx="10" fill="#BAE6FD" opacity="0.7" stroke="#0284C7" strokeWidth="2" />
                      <circle cx="120" cy="90" r="35" fill="#0369A1" opacity="0.6" />
                      <path d="M 5 90 L 25 90" stroke="#0284C7" strokeWidth="3" />
                      <path d="M 235 90 L 215 90" stroke="#0284C7" strokeWidth="3" />
                      <text x="120" y="95" fill="#FFFFFF" fontSize="13" fontWeight="bold" textAnchor="middle">TURGID</text>
                    </g>
                  )}

                  {solutionType === 'isotonic' && (
                    <g>
                      <rect x="35" y="35" width="170" height="110" rx="10" fill="#E0F2FE" opacity="0.6" stroke="#0284C7" strokeWidth="2" />
                      <text x="120" y="95" fill="#0F172A" fontSize="13" fontWeight="bold" textAnchor="middle">FLACCID (Normal)</text>
                    </g>
                  )}

                  {solutionType === 'hypertonic' && (
                    <g>
                      <ellipse cx="120" cy="90" rx="60" ry="35" fill="#FEF3C7" opacity="0.8" stroke="#D97706" strokeWidth="2" strokeDasharray="4,2" />
                      <path d="M 70 90 L 40 90" stroke="#D97706" strokeWidth="3" />
                      <path d="M 170 90 L 200 90" stroke="#D97706" strokeWidth="3" />
                      <text x="120" y="95" fill="#92400E" fontSize="12" fontWeight="bold" textAnchor="middle">PLASMOLYSED</text>
                    </g>
                  )}
                </svg>
                <div className="text-[11px] text-gray-600 mt-1">
                  {solutionType === 'hypotonic' && 'Water enters by osmosis down concentration gradient. Cell swells and becomes TURGID (cell wall prevents bursting).'}
                  {solutionType === 'isotonic' && 'No net movement of water. Potato mass remains unchanged.'}
                  {solutionType === 'hypertonic' && 'Water leaves by osmosis. Cell membrane pulls away from cell wall (PLASMOLYSIS). Potato cylinder LOSES mass.'}
                </div>
              </div>

              {/* Red Blood Cell state */}
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-center">
                <h4 className="text-[11px] font-bold text-red-800 uppercase tracking-wider mb-1">Animal Cell (Red Blood Cell - No Wall)</h4>
                <svg viewBox="0 0 240 180" className="w-full h-32 mx-auto">
                  {solutionType === 'hypotonic' && (
                    <g>
                      <path d="M 90 50 Q 140 30 170 60 Q 200 110 160 140 Q 110 160 80 130 Q 40 90 90 50" fill="#FEE2E2" stroke="#EF4444" strokeWidth="3" strokeDasharray="5,5" />
                      <text x="120" y="95" fill="#991B1B" fontSize="13" fontWeight="bold" textAnchor="middle">LYSED (BURST)</text>
                    </g>
                  )}

                  {solutionType === 'isotonic' && (
                    <g>
                      <circle cx="120" cy="90" r="45" fill="#EF4444" stroke="#B91C1C" strokeWidth="3" />
                      <ellipse cx="120" cy="90" rx="20" ry="15" fill="#991B1B" />
                      <text x="120" y="95" fill="#FFFFFF" fontSize="11" fontWeight="bold" textAnchor="middle">Biconcave Disc</text>
                    </g>
                  )}

                  {solutionType === 'hypertonic' && (
                    <g>
                      <path d="M 80 70 L 100 60 L 120 75 L 140 60 L 160 80 L 150 110 L 160 130 L 130 140 L 100 130 L 80 110 Z" fill="#FEE2E2" stroke="#DC2626" strokeWidth="2" />
                      <text x="120" y="95" fill="#991B1B" fontSize="11" fontWeight="bold" textAnchor="middle">CRENATED</text>
                    </g>
                  )}
                </svg>
                <div className="text-[11px] text-gray-600 mt-1">
                  {solutionType === 'hypotonic' && '⚠️ Animal cells lack a rigid cell wall, so excess water causes the cell membrane to BURST (lysis).'}
                  {solutionType === 'isotonic' && 'Equal osmotic pressure keeps blood cells in healthy biconcave equilibrium.'}
                  {solutionType === 'hypertonic' && 'Water leaves red blood cells by osmosis; cells SHRINK and shrivel (crenation).'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. ENZYMES LOCK & KEY */}
        {activeDiagram === 'enzymes' && (
          <div className="w-full flex flex-col items-center">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-gray-500 font-semibold">Enzyme State:</span>
              <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200 text-xs font-semibold">
                <button
                  onClick={() => setEnzymeState('normal')}
                  className={`px-2.5 py-1 rounded-md transition ${enzymeState === 'normal' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-gray-600'}`}
                >
                  1. Free Enzyme & Substrate
                </button>
                <button
                  onClick={() => setEnzymeState('complex')}
                  className={`px-2.5 py-1 rounded-md transition ${enzymeState === 'complex' ? 'bg-teal-600 text-white shadow-2xs' : 'text-gray-600'}`}
                >
                  2. Enzyme-Substrate Complex
                </button>
                <button
                  onClick={() => setEnzymeState('denatured')}
                  className={`px-2.5 py-1 rounded-md transition ${enzymeState === 'denatured' ? 'bg-red-600 text-white shadow-2xs' : 'text-gray-600'}`}
                >
                  3. Denatured (High Temp/pH)
                </button>
              </div>
            </div>

            <div className="relative w-full max-w-lg bg-gray-50 p-3 rounded-xl border border-gray-200 flex flex-col items-center">
              <svg viewBox="0 0 460 200" className="w-full h-40">
                {enzymeState === 'normal' && (
                  <g>
                    {/* Substrate */}
                    <g transform="translate(180, 20)">
                      <path d="M 0 0 L 40 0 L 40 20 L 20 40 L 0 20 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="2" />
                      <text x="20" y="15" fill="#0F172A" fontSize="10" fontWeight="bold" textAnchor="middle">Substrate</text>
                    </g>
                    <path d="M 200 45 L 200 70" stroke="#0284C7" strokeWidth="2" strokeDasharray="3,3" />

                    {/* Enzyme with Complementary Active Site */}
                    <path
                      d="M 60 170 L 340 170 C 340 170 360 100 300 90 L 240 90 L 220 130 L 180 130 L 160 90 L 100 90 C 40 100 60 170 60 170 Z"
                      fill="#A7F3D0"
                      stroke="#059669"
                      strokeWidth="3"
                    />
                    <text x="200" y="155" fill="#065F46" fontSize="14" fontWeight="bold" textAnchor="middle">Enzyme</text>
                    <text x="200" y="115" fill="#047857" fontSize="10" fontWeight="bold" textAnchor="middle">Complementary Active Site</text>
                  </g>
                )}

                {enzymeState === 'complex' && (
                  <g>
                    <path
                      d="M 60 170 L 340 170 C 340 170 360 100 300 90 L 240 90 L 220 130 L 180 130 L 160 90 L 100 90 C 40 100 60 170 60 170 Z"
                      fill="#A7F3D0"
                      stroke="#059669"
                      strokeWidth="3"
                    />
                    <g transform="translate(180, 90)">
                      <path d="M 0 0 L 40 0 L 40 20 L 20 40 L 0 20 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="2" />
                      <text x="20" y="15" fill="#0F172A" fontSize="9" fontWeight="bold" textAnchor="middle">Substrate</text>
                    </g>
                    <text x="200" y="160" fill="#065F46" fontSize="13" fontWeight="bold" textAnchor="middle">Enzyme-Substrate Complex</text>
                    <text x="200" y="25" fill="#059669" fontSize="12" fontWeight="bold" textAnchor="middle">✓ Perfect Lock & Key Fit</text>
                  </g>
                )}

                {enzymeState === 'denatured' && (
                  <g>
                    <g transform="translate(180, 20)">
                      <path d="M 0 0 L 40 0 L 40 20 L 20 40 L 0 20 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="2" />
                      <text x="20" y="15" fill="#0F172A" fontSize="10" fontWeight="bold" textAnchor="middle">Substrate</text>
                    </g>
                    <text x="200" y="65" fill="#DC2626" fontSize="11" fontWeight="bold" textAnchor="middle">❌ Cannot Fit!</text>

                    <path
                      d="M 60 170 L 340 170 C 350 140 370 110 320 80 L 260 105 L 210 85 L 180 100 L 140 85 C 50 80 50 150 60 170 Z"
                      fill="#FCA5A5"
                      stroke="#B91C1C"
                      strokeWidth="3"
                    />
                    <text x="200" y="150" fill="#7F1D1D" fontSize="13" fontWeight="bold" textAnchor="middle">DENATURED ENZYME</text>
                    <text x="200" y="125" fill="#991B1B" fontSize="10" textAnchor="middle">Active site shape permanently changed</text>
                  </g>
                )}
              </svg>

              <div className="mt-1 text-xs text-gray-700 text-center">
                {enzymeState === 'normal' && 'The active site has a specific 3D shape complementary to the substrate (Lock and Key model).'}
                {enzymeState === 'complex' && 'Substrate binds to complementary active site -> bonds broken/formed -> products released.'}
                {enzymeState === 'denatured' && '⚠️ Above optimum temp (>40°C) or extreme pH, bonds break. Active site changes shape permanently. Reaction rate drops to zero!'}
              </div>
            </div>
          </div>
        )}

        {/* 4. HEART */}
        {activeDiagram === 'heart' && (
          <div className="w-full flex flex-col items-center">
            <div className="relative w-full max-w-lg bg-gray-50 p-3 rounded-xl border border-gray-200 flex flex-col items-center">
              <div className="text-[11px] text-gray-500 mb-1 font-medium">Diagram is viewed looking at a patient (Left is on your right!).</div>
              <svg viewBox="0 0 440 240" className="w-full h-44">
                {/* Right Side (Blue) */}
                <path d="M 120 40 L 120 90 Q 70 100 80 190 Q 150 230 200 210 L 200 90 Z" fill="#DBEAFE" stroke="#2563EB" strokeWidth="3" />
                <text x="140" y="110" fill="#1E40AF" fontSize="11" fontWeight="bold">Right Atrium</text>
                <text x="130" y="170" fill="#1E3A8A" fontSize="12" fontWeight="bold">Right Ventricle</text>
                <text x="70" y="45" fill="#2563EB" fontSize="10" fontWeight="semibold">Vena Cava</text>

                {/* Left Side (Red) */}
                <path d="M 220 90 L 220 210 Q 270 230 340 190 Q 360 100 300 90 L 300 40 Z" fill="#FEE2E2" stroke="#E11D48" strokeWidth="4" />
                <path d="M 330 190 Q 355 100 295 90" stroke="#BE123C" strokeWidth="9" fill="none" opacity="0.6" />
                
                <text x="240" y="110" fill="#9F1239" fontSize="11" fontWeight="bold">Left Atrium</text>
                <text x="245" y="170" fill="#881337" fontSize="12" fontWeight="bold">Left Ventricle</text>
                <text x="310" y="45" fill="#E11D48" fontSize="10" fontWeight="semibold">Aorta (To Body)</text>
                <text x="350" y="160" fill="#BE123C" fontSize="9" fontWeight="bold">Thick Muscle Wall</text>

                {/* Septum */}
                <rect x="200" y="90" width="20" height="120" fill="#94A3B8" />
                <text x="210" y="150" fill="#334155" fontSize="9" fontWeight="bold" textAnchor="middle" transform="rotate(-90 210 150)">Septum</text>
              </svg>

              <div className="mt-1 p-2 bg-white rounded-lg border border-gray-200 text-xs text-gray-700 w-full">
                <span className="font-bold text-rose-800">Why is the Left Ventricle wall much thicker than the Right?</span>
                <p className="mt-0.5">The <span className="text-rose-700 font-semibold">Left Ventricle</span> must pump oxygenated blood at high pressure through the aorta to the <span className="text-gray-900 font-semibold">entire body</span>. The Right Ventricle only pumps deoxygenated blood a short distance to the lungs.</p>
              </div>
            </div>
          </div>
        )}

        {/* 5. PHOTOSYNTHESIS */}
        {activeDiagram === 'photosynthesis' && (
          <div className="w-full flex flex-col items-center">
            <div className="relative w-full max-w-lg bg-gray-50 p-3 rounded-xl border border-gray-200">
              <h4 className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-1 text-center">Photosynthesis Rate vs Light Intensity</h4>
              <svg viewBox="0 0 460 220" className="w-full h-40">
                <line x1="60" y1="180" x2="420" y2="180" stroke="#64748B" strokeWidth="2" />
                <line x1="60" y1="180" x2="60" y2="20" stroke="#64748B" strokeWidth="2" />
                
                <text x="240" y="210" fill="#475569" fontSize="11" fontWeight="bold" textAnchor="middle">Light Intensity</text>
                <text x="20" y="100" fill="#475569" fontSize="11" fontWeight="bold" textAnchor="middle" transform="rotate(-90 20 100)">Rate</text>

                <path d="M 60 180 Q 150 90 240 90 L 410 90" fill="none" stroke="#0284C7" strokeWidth="3" />
                <text x="320" y="80" fill="#0284C7" fontSize="11" fontWeight="bold">0.04% CO2 (Normal)</text>

                <path d="M 60 180 Q 160 50 280 45 L 410 45" fill="none" stroke="#10B981" strokeWidth="3" />
                <text x="320" y="38" fill="#059669" fontSize="11" fontWeight="bold">0.1% CO2 + 25°C (Optimum)</text>

                <line x1="150" y1="20" x2="150" y2="180" stroke="#94A3B8" strokeDasharray="3,3" strokeWidth="1" />
                <text x="105" y="150" fill="#B45309" fontSize="10" fontWeight="bold" textAnchor="middle">Zone A: Light is LIMITING</text>
                <text x="320" y="140" fill="#B91C1C" fontSize="10" fontWeight="bold" textAnchor="middle">Zone B: Curve plateaus (CO2/Temp limiting)</text>
              </svg>

              <div className="mt-1 p-2 bg-white rounded-lg border border-gray-200 text-xs text-gray-700">
                <p>💡 <span className="font-bold text-amber-800">Examiner Marking Rule:</span> When the curve is rising, light is the limiting factor. When it levels off, another factor (CO2 or temperature) is in short supply.</p>
              </div>
            </div>
          </div>
        )}

        {/* 6. REFLEX ARC */}
        {activeDiagram === 'reflex_arc' && (
          <div className="w-full flex flex-col items-center">
            <div className="relative w-full max-w-lg bg-gray-50 p-3 rounded-xl border border-gray-200">
              <h4 className="text-[11px] font-bold text-amber-800 uppercase tracking-wider mb-1 text-center">Reflex Arc: Rapid & Involuntary Pathway</h4>
              <svg viewBox="0 0 460 200" className="w-full h-36">
                <circle cx="50" cy="100" r="16" fill="#DC2626" />
                <text x="50" y="104" fill="#FFFFFF" fontSize="10" fontWeight="bold" textAnchor="middle">Pain</text>
                <text x="50" y="130" fill="#991B1B" fontSize="9" fontWeight="bold" textAnchor="middle">1. Receptor</text>

                <path d="M 66 100 Q 140 60 210 70" fill="none" stroke="#0284C7" strokeWidth="3" />
                <text x="130" y="55" fill="#0369A1" fontSize="9" fontWeight="bold">2. Sensory Neurone</text>

                <rect x="210" y="50" width="80" height="90" rx="15" fill="#EEF2FF" stroke="#6366F1" strokeWidth="2" />
                <text x="250" y="75" fill="#4338CA" fontSize="9" fontWeight="bold" textAnchor="middle">Spinal Cord (CNS)</text>
                <line x1="225" y1="85" x2="265" y2="105" stroke="#DB2777" strokeWidth="3" />
                <text x="250" y="125" fill="#9D174D" fontSize="9" fontWeight="bold" textAnchor="middle">3. Relay Neurone</text>

                <path d="M 270 120 Q 330 145 380 120" fill="none" stroke="#10B981" strokeWidth="3" />
                <text x="330" y="155" fill="#047857" fontSize="9" fontWeight="bold">4. Motor Neurone</text>

                <rect x="380" y="100" width="45" height="35" rx="8" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
                <text x="402" y="120" fill="#92400E" fontSize="9" fontWeight="bold" textAnchor="middle">Muscle</text>
                <text x="402" y="150" fill="#B45309" fontSize="9" fontWeight="bold" textAnchor="middle">5. Effector</text>
              </svg>

              <div className="mt-1 text-xs text-gray-700 p-2 bg-white rounded-lg border border-gray-200">
                <span className="font-bold text-amber-800">Why is a reflex arc so fast?</span>
                <p className="mt-0.5">The electrical impulse bypasses the brain; it passes directly through synapses in the spinal cord to trigger immediate muscle contraction and prevent tissue damage.</p>
              </div>
            </div>
          </div>
        )}

        {/* 7. PUNNETT CROSS */}
        {activeDiagram === 'genetic_cross' && (
          <div className="w-full flex flex-col items-center">
            <div className="flex items-center gap-3 mb-2 text-xs">
              <span className="text-gray-500 font-semibold">Parent 1:</span>
              <select
                value={crossParents.p1}
                onChange={(e) => setCrossParents({ ...crossParents, p1: e.target.value as any })}
                className="bg-white border border-gray-300 px-2 py-1 rounded-md text-emerald-800 font-semibold"
              >
                <option value="Cc">Cc (Carrier)</option>
                <option value="CC">CC (Unaffected)</option>
                <option value="cc">cc (Has Cystic Fibrosis)</option>
              </select>

              <span className="text-gray-500 font-semibold">Parent 2:</span>
              <select
                value={crossParents.p2}
                onChange={(e) => setCrossParents({ ...crossParents, p2: e.target.value as any })}
                className="bg-white border border-gray-300 px-2 py-1 rounded-md text-emerald-800 font-semibold"
              >
                <option value="Cc">Cc (Carrier)</option>
                <option value="cc">cc (Has Cystic Fibrosis)</option>
              </select>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 w-full max-w-sm">
              <div className="grid grid-cols-3 gap-2 text-center text-xs sm:text-sm font-bold">
                <div className="p-1.5 text-gray-400">Gametes</div>
                <div className="p-1.5 bg-gray-200 text-gray-800 rounded-lg">{crossParents.p1[0]}</div>
                <div className="p-1.5 bg-gray-200 text-gray-800 rounded-lg">{crossParents.p1[1]}</div>

                <div className="p-1.5 bg-gray-200 text-gray-800 rounded-lg flex items-center justify-center">{crossParents.p2[0]}</div>
                <div className={`p-2 rounded-lg border ${crossParents.p1[0] + crossParents.p2[0] === 'cc' ? 'bg-red-100 border-red-300 text-red-800' : 'bg-white border-gray-300 text-emerald-800'}`}>
                  {crossParents.p1[0] + crossParents.p2[0]}
                </div>
                <div className={`p-2 rounded-lg border ${crossParents.p1[1] + crossParents.p2[0] === 'cc' ? 'bg-red-100 border-red-300 text-red-800' : 'bg-white border-gray-300 text-emerald-800'}`}>
                  {crossParents.p1[1] + crossParents.p2[0]}
                </div>

                <div className="p-1.5 bg-gray-200 text-gray-800 rounded-lg flex items-center justify-center">{crossParents.p2[1]}</div>
                <div className={`p-2 rounded-lg border ${crossParents.p1[0] + crossParents.p2[1] === 'cc' ? 'bg-red-100 border-red-300 text-red-800' : 'bg-white border-gray-300 text-emerald-800'}`}>
                  {crossParents.p1[0] + crossParents.p2[1]}
                </div>
                <div className={`p-2 rounded-lg border ${crossParents.p1[1] + crossParents.p2[1] === 'cc' ? 'bg-red-100 border-red-300 text-red-800' : 'bg-white border-gray-300 text-emerald-800'}`}>
                  {crossParents.p1[1] + crossParents.p2[1]}
                </div>
              </div>

              <div className="mt-3 p-2 bg-white rounded-lg border border-gray-200 text-xs text-gray-700">
                <div className="flex justify-between py-0.5 border-b border-gray-100">
                  <span>Unaffected (CC):</span>
                  <span className="font-bold text-emerald-700">
                    {crossParents.p1 === 'Cc' && crossParents.p2 === 'Cc' ? '25% (1 in 4)' : '0%'}
                  </span>
                </div>
                <div className="flex justify-between py-0.5 border-b border-gray-100">
                  <span>Carrier (Cc):</span>
                  <span className="font-bold text-indigo-700">
                    {crossParents.p1 === 'Cc' && crossParents.p2 === 'Cc' ? '50% (2 in 4)' : '50%'}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span>Cystic Fibrosis (cc):</span>
                  <span className="font-bold text-red-700">
                    {crossParents.p1 === 'Cc' && crossParents.p2 === 'Cc' ? '25% (1 in 4 chance)' : '50%'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
