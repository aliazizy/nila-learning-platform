import { FC, useState } from 'react';
import { StudentModel } from '../types';
import { REQUIRED_PRACTICALS } from '../data/practicals';
import { 
  FlaskConical, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  Sliders, 
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface PracticalModeProps {
  student: StudentModel;
  onUpdateStudent: (updated: StudentModel) => void;
}

export const PracticalMode: FC<PracticalModeProps> = ({ student, onUpdateStudent }) => {
  const [activeRpId, setActiveRpId] = useState<string>(REQUIRED_PRACTICALS[1]?.id || REQUIRED_PRACTICALS[0].id); // Default to Osmosis
  
  // Osmosis simulation state
  const [sucroseConcentration, setSucroseConcentration] = useState<number>(0.4); // mol/dm³
  // Photosynthesis simulation state
  const [lampDistance, setLampDistance] = useState<number>(20); // cm

  const activeRp = REQUIRED_PRACTICALS.find((p) => p.id === activeRpId) || REQUIRED_PRACTICALS[0];

  // Osmosis mass change formula: % change = ((0.25 - conc) / 0.25) * 15%
  // Isotonic point is at 0.25 mol/dm³
  const initialMass = 3.5;
  const percentChange = ((0.25 - sucroseConcentration) / 0.25) * 14;
  const finalMass = Number((initialMass * (1 + percentChange / 100)).toFixed(2));

  // Photosynthesis bubble count using 1/d² inverse square law
  const bubblesPerMin = Math.round((10000 / (lampDistance * lampDistance)) * 2.5);

  const handleMarkMastered = () => {
    if (student.completedPracticals.includes(activeRp.id)) return;

    const updated = {
      ...student,
      completedPracticals: [...student.completedPracticals, activeRp.id],
      examSkills: {
        ...student.examSkills,
        requiredPracticals: Math.min(100, student.examSkills.requiredPracticals + 6),
      },
    };
    onUpdateStudent(updated);
    confetti({ particleCount: 50, spread: 60 });
  };

  const isMastered = student.completedPracticals.includes(activeRp.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
              <FlaskConical className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-extrabold text-gray-900">Practicals Lab: GCSE Required Practicals</h2>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Required practicals make up at least 15% of your final GCSE marks. Master variables, safety, and data analysis.
          </p>
        </div>

        {/* Mastered Counter */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-xs">
          <span className="text-gray-500 font-semibold">Mastery:</span>
          <span className="font-bold text-emerald-700">
            {student.completedPracticals.length} / {REQUIRED_PRACTICALS.length} Practicals
          </span>
        </div>
      </div>

      {/* Practical Carousel */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        {REQUIRED_PRACTICALS.map((rp) => {
          const done = student.completedPracticals.includes(rp.id);
          const active = activeRp.id === rp.id;
          return (
            <button
              key={rp.id}
              onClick={() => setActiveRpId(rp.id)}
              className={`px-3 py-2 rounded-xl border flex items-center gap-2 whitespace-nowrap font-bold transition ${
                active
                  ? 'bg-gray-900 border-gray-900 text-white shadow-xs'
                  : done
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-white border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {done ? (
                <CheckCircle2 className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-emerald-600'}`} />
              ) : (
                <FlaskConical className="w-3.5 h-3.5" />
              )}
              <span>RP{rp.number}: {rp.title}</span>
            </button>
          );
        })}
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left: Interactive Simulation Workbench (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <span className="text-[11px] font-mono text-teal-700 font-bold">RP{activeRp.number} • Paper {activeRp.paper}</span>
                <h3 className="text-base sm:text-lg font-bold text-gray-900 mt-0.5">{activeRp.title}</h3>
              </div>

              <button
                onClick={handleMarkMastered}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  isMastered
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-gray-900 hover:bg-gray-800 text-white shadow-xs'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isMastered ? 'Mastered' : 'Mark as Mastered'}</span>
              </button>
            </div>

            {/* Virtual Simulation View */}
            {activeRp.id === 'rp2_osmosis' && (
              <div className="space-y-4 bg-gray-50 p-5 rounded-xl border border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-teal-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-teal-700" /> Virtual Osmosis Water Potential Workbench
                  </span>
                  <span className="text-xs text-gray-500 font-mono">Potato Cylinder Tissue</span>
                </div>

                {/* Slider */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-700 font-semibold">Sucrose Solution Concentration (IV):</span>
                    <span className="font-extrabold text-teal-800 font-mono">{sucroseConcentration} mol/dm³</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="1.0"
                    step="0.1"
                    value={sucroseConcentration}
                    onChange={(e) => setSucroseConcentration(parseFloat(e.target.value))}
                    className="w-full accent-teal-600 h-2 bg-gray-200 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-gray-500 font-mono">
                    <span>0.0 (Pure Water)</span>
                    <span className="text-emerald-700 font-bold">0.25 (Isotonic Balance)</span>
                    <span>1.0 (Very Concentrated)</span>
                  </div>
                </div>

                {/* Live Data Output Display */}
                <div className="grid grid-cols-3 gap-3 pt-1 text-center text-xs">
                  <div className="p-3 bg-white rounded-xl border border-gray-200">
                    <span className="text-gray-500 block text-[11px]">Initial Mass</span>
                    <span className="text-sm sm:text-base font-bold text-gray-900 font-mono">{initialMass}0 g</span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-gray-200">
                    <span className="text-gray-500 block text-[11px]">Final Mass (24h)</span>
                    <span className="text-sm sm:text-base font-bold text-teal-800 font-mono">{finalMass} g</span>
                  </div>
                  <div className={`p-3 rounded-xl border ${percentChange >= 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}`}>
                    <span className="text-[11px] block font-medium">Change in Mass (%)</span>
                    <span className="text-sm sm:text-base font-extrabold font-mono">
                      {percentChange >= 0 ? `+${percentChange.toFixed(1)}%` : `${percentChange.toFixed(1)}%`}
                    </span>
                  </div>
                </div>

                {/* Dynamic Explanation */}
                <div className="p-3 bg-white rounded-xl border border-gray-200 text-xs text-gray-700">
                  <span className="font-bold text-teal-900 block mb-1">Observation & Mechanism:</span>
                  {percentChange > 0 ? (
                    <p>The solution is more dilute than the potato cell sap. Water moves <strong className="text-teal-800">INTO the potato cells by osmosis</strong> across the partially permeable membrane down a water potential gradient, causing mass to <strong className="text-teal-800">INCREASE</strong>.</p>
                  ) : percentChange < 0 ? (
                    <p>The solution has a higher solute concentration than the cell sap. Water moves <strong className="text-red-800">OUT of the potato cells by osmosis</strong> into the solution, causing the potato to <strong className="text-red-800">LOSE mass</strong> and become flaccid/plasmolysed.</p>
                  ) : (
                    <p><strong className="text-emerald-800">ISOTONIC POINT!</strong> At 0.25 mol/dm³, there is no net movement of water. The concentration of the sucrose solution matches the internal concentration of the potato cells.</p>
                  )}
                </div>
              </div>
            )}

            {activeRp.id === 'rp5_photosynthesis' && (
              <div className="space-y-4 bg-gray-50 p-5 rounded-xl border border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-emerald-700" /> Pondweed Photosynthesis & Inverse Square Law
                  </span>
                  <span className="text-xs text-gray-500 font-mono">Cabomba / Elodea</span>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-700 font-semibold">Lamp Distance from Pondweed (IV):</span>
                    <span className="font-extrabold text-emerald-800 font-mono">{lampDistance} cm</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="50"
                    step="5"
                    value={lampDistance}
                    onChange={(e) => setLampDistance(parseInt(e.target.value))}
                    className="w-full accent-emerald-600 h-2 bg-gray-200 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-gray-500 font-mono">
                    <span>10 cm (High Light)</span>
                    <span>30 cm</span>
                    <span>50 cm (Low Light)</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1 text-center text-xs">
                  <div className="p-3 bg-white rounded-xl border border-gray-200">
                    <span className="text-gray-500 block text-[11px]">Oxygen Bubbles Count (DV)</span>
                    <span className="text-xl sm:text-2xl font-black text-emerald-700 font-mono">{bubblesPerMin} / min</span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-gray-200">
                    <span className="text-gray-500 block text-[11px]">Relative Light Intensity (1/d²)</span>
                    <span className="text-base sm:text-lg font-bold text-teal-800 font-mono">
                      {(1 / ((lampDistance / 10) * (lampDistance / 10))).toFixed(3)}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-white rounded-xl border border-gray-200 text-xs text-gray-700">
                  <span className="font-bold text-amber-800 block mb-0.5">⚠️ Top GCSE Math Mark:</span>
                  <p>When distance is doubled (e.g. 10cm to 20cm), light intensity drops by a factor of <strong>4 (1/2² = 1/4)</strong>. This is the <strong>Inverse Square Law</strong>.</p>
                </div>
              </div>
            )}

            {/* Standard Step-by-Step Method */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Method & Procedure:</h4>
              <div className="space-y-1.5">
                {activeRp.methodSteps.map((step, i) => (
                  <div key={i} className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-800 flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-[10px] font-bold text-gray-800 flex-shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Variables, Hazards, and Typical Exam Questions (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Variables Breakdown Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-teal-800 uppercase tracking-widest flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-teal-600" /> Core Variables Identification
            </h4>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold uppercase text-purple-700 block">Independent Variable (IV - What you change):</span>
                <span className="font-semibold text-gray-900">{activeRp.independentVariable}</span>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold uppercase text-teal-700 block">Dependent Variable (DV - What you measure):</span>
                <span className="font-semibold text-gray-900">{activeRp.dependentVariable}</span>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold uppercase text-amber-700 block">Control Variables (CV - What you keep constant):</span>
                <ul className="list-disc pl-4 mt-1 space-y-0.5 text-gray-700">
                  {activeRp.controlVariables.map((ctrl, i) => (
                    <li key={i}>{ctrl}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Hazards & Safety Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-red-800 uppercase tracking-widest flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-red-600" /> Hazard, Risk & Precaution Audit
            </h4>

            <div className="space-y-2 text-xs">
              {activeRp.hazards.map((item, i) => (
                <div key={i} className="p-3 bg-red-50/60 rounded-xl border border-red-200 space-y-1">
                  <div className="flex items-center justify-between text-red-900 font-bold">
                    <span>Hazard: {item.hazard}</span>
                    <span className="text-[10px] uppercase px-2 py-0.5 bg-white text-red-800 rounded border border-red-200">Risk</span>
                  </div>
                  <p className="text-gray-700">Risk: {item.risk}</p>
                  <p className="text-emerald-800 font-semibold">Precaution: {item.precaution}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Common Errors */}
          {activeRp.commonErrors && activeRp.commonErrors.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm text-xs text-gray-800 space-y-2">
              <div className="flex items-center gap-1.5 text-amber-800 font-bold">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Examiner Traps & Common Student Errors:</span>
              </div>
              <ul className="list-disc pl-4 space-y-1 text-gray-700">
                {activeRp.commonErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
