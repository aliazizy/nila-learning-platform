import { FC, useState } from 'react';
import { StudentModel, AppView } from '../types';
import { 
  LifeBuoy, 
  Flame, 
  ArrowRight, 
  Zap, 
  Calculator,
  Layers
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface RescueModeProps {
  student: StudentModel;
  onNavigate: (view: AppView, metadata?: any) => void;
  onUpdateStudent: (updated: StudentModel) => void;
}

export const RescueMode: FC<RescueModeProps> = ({ student, onNavigate }) => {
  const [paper, setPaper] = useState<1 | 2>(1);
  const [hoursLeft, setHoursLeft] = useState<number>(24);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateRescuePlan = async () => {
    setIsGenerating(true);
    try {
      await fetch('/api/tutor/rescue-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examBoard: student.examBoard,
          paper,
          tier: student.tier,
          hoursRemaining: hoursLeft,
          aiProvider: student.aiProvider || 'mistral',
          aiModel: student.aiModel || 'mistral-medium-3.5',
        }),
      });
      confetti({ particleCount: 40, spread: 50 });
    } catch (err) {
      console.error('Rescue plan error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Warning Banner */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-7 shadow-sm relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
              <LifeBuoy className="w-3.5 h-3.5 text-amber-600" />
              <span>24-Hour Emergency Triage Protocol</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              GCSE Biology Exam Rescue Mode
            </h1>
            <p className="text-gray-600 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Exam tomorrow? Stop panic-reading textbooks. This protocol isolates the highest-probability marks, guaranteed calculations, and examiner mark schemes to maximize your grade.
            </p>
          </div>

          {/* Quick Selectors */}
          <div className="flex flex-wrap items-center gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
            <div>
              <label className="text-[11px] font-semibold text-gray-500 block mb-1">Paper:</label>
              <select
                value={paper}
                onChange={(e) => setPaper(Number(e.target.value) as 1 | 2)}
                className="bg-white border border-gray-300 text-gray-900 rounded-lg px-2.5 py-1 text-xs font-bold focus:outline-none focus:border-emerald-500"
              >
                <option value={1}>Paper 1</option>
                <option value={2}>Paper 2</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-gray-500 block mb-1">Hours Left:</label>
              <select
                value={hoursLeft}
                onChange={(e) => setHoursLeft(Number(e.target.value))}
                className="bg-white border border-gray-300 text-gray-900 rounded-lg px-2.5 py-1 text-xs font-bold focus:outline-none focus:border-emerald-500"
              >
                <option value={24}>24 Hours</option>
                <option value={12}>12 Hours</option>
                <option value={6}>6 Hours (Intense)</option>
              </select>
            </div>

            <button
              onClick={handleGenerateRescuePlan}
              disabled={isGenerating}
              className="mt-4 sm:mt-0 py-2 px-3.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition"
            >
              <Zap className="w-3.5 h-3.5 fill-white text-white" />
              <span>{isGenerating ? 'Building...' : 'Build Triage Plan'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Rescue Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: High-Yield Topics (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-500" />
                <h3 className="font-extrabold text-sm sm:text-base text-gray-900">Top High-Yield Topics (Paper {paper})</h3>
              </div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Potential: +14-20 Marks
              </span>
            </div>

            {/* List of High-Yield Topics */}
            <div className="space-y-3">
              {[
                {
                  title: paper === 1 ? '1. Cell Transport & Potato Osmosis RP2' : '1. Homeostasis & Blood Glucose (Insulin / Glucagon)',
                  topicId: paper === 1 ? 'cell_biology' : 'homeostasis_response',
                  marks: '8-12 Marks',
                  mustKnow: paper === 1 ? ['osmosis', 'partially permeable membrane', 'active transport', 'energy from respiration'] : ['insulin', 'glucagon', 'glycogen', 'pancreas', 'negative feedback'],
                  trap: paper === 1 ? 'Saying sugar moves instead of water, or forgetting to state "against concentration gradient" for active transport.' : 'Confusing glucagon (the hormone) with glycogen (the storage molecule).',
                },
                {
                  title: paper === 1 ? '2. Enzyme Lock-and-Key & Denaturation' : '2. Genetic Crosses & Punnett Squares (3:1 / 1:1)',
                  topicId: paper === 1 ? 'organisation' : 'inheritance_evolution',
                  marks: '6-8 Marks',
                  mustKnow: paper === 1 ? ['active site', 'complementary', 'denatured', 'bonds break', 'substrate'] : ['heterozygous', 'homozygous', 'recessive allele', 'probability ratio'],
                  trap: paper === 1 ? 'Saying enzymes "die" or "melt" at high temperatures.' : 'Writing alleles without defining symbols or not stating phenotype percentages.',
                },
                {
                  title: paper === 1 ? '3. Photosynthesis & Inverse Square Law (1/d²)' : '3. Carbon Cycle & Decay in Ecosystems',
                  topicId: paper === 1 ? 'bioenergetics' : 'ecology',
                  marks: '6-9 Marks',
                  mustKnow: paper === 1 ? ['limiting factor', '1/d²', 'chlorophyll', 'endothermic', 'glucose'] : ['decomposers', 'microorganisms', 'respiration releases CO2', 'photosynthesis'],
                  trap: paper === 1 ? 'Saying distance x2 means intensity /2 (it is /4!).' : 'Forgetting that decomposers respire to release CO2.',
                },
              ].map((item, idx) => (
                <div key={idx} className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs sm:text-sm text-gray-900">{item.title}</h4>
                    <span className="text-xs font-bold text-emerald-700 font-mono">{item.marks}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {item.mustKnow.map((kw, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-white text-emerald-800 text-[11px] font-semibold border border-emerald-200">
                        {kw}
                      </span>
                    ))}
                  </div>

                  <div className="p-2.5 bg-red-50 rounded-lg border border-red-200 text-xs text-red-900">
                    <strong className="text-red-700">⚠️ Examiner Trap:</strong> {item.trap}
                  </div>

                  <button
                    onClick={() => onNavigate('exam', { topicId: item.topicId })}
                    className="w-full py-2 rounded-lg bg-white hover:bg-gray-900 hover:text-white border border-gray-200 text-gray-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <span>Practice High-Yield Exam Drill</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Guaranteed Calculations & 6-Mark Blueprint (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Guaranteed Calculation Formulas */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-teal-800 uppercase tracking-widest flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-teal-600" /> Guaranteed GCSE Biology Formulas
            </h4>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                <span className="text-amber-800 font-bold block">1. Magnification (I AM Formula)</span>
                <p className="text-gray-900 font-mono mt-0.5">Magnification = Image Size ÷ Actual Size</p>
                <p className="text-gray-600 text-[11px] mt-1">Rule: Always convert mm to µm (micrometres) by multiplying by <strong>1,000</strong>.</p>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                <span className="text-amber-800 font-bold block">2. Inverse Square Law (Photosynthesis)</span>
                <p className="text-gray-900 font-mono mt-0.5">Light Intensity ∝ 1 ÷ (distance)²</p>
                <p className="text-gray-600 text-[11px] mt-1">If distance doubles from 10cm to 20cm, intensity drops to 1/4 (25%).</p>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                <span className="text-amber-800 font-bold block">3. Percentage Change (Osmosis)</span>
                <p className="text-gray-900 font-mono mt-0.5">% Change = [(Final - Initial) ÷ Initial] × 100</p>
              </div>
            </div>
          </div>

          {/* 6-Mark Question Blueprint */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-purple-800 uppercase tracking-widest flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-purple-600" /> The 6-Marker Grade 9 Blueprint
            </h4>

            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-700 space-y-1.5 leading-relaxed">
              <p>To score <strong className="text-gray-900">Level 3 (5-6 marks)</strong> on GCSE 6-markers:</p>
              <ul className="list-disc pl-4 space-y-1 text-gray-700">
                <li><strong className="text-gray-900">Paragraph 1:</strong> Define the core biological principle and state the direct cause.</li>
                <li><strong className="text-gray-900">Paragraph 2:</strong> Explain the cellular mechanism (name specific organelles, enzymes, or transport types).</li>
                <li><strong className="text-gray-900">Paragraph 3:</strong> State the biological consequence (e.g. "increases aerobic respiration &rarr; releases more energy &rarr; more active transport").</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
