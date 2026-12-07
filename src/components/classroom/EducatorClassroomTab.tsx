import { FC, useCallback, useEffect, useState } from 'react';
import { Pause, Play, Square, RefreshCw, MonitorUp } from 'lucide-react';
import { ClassroomSession } from '../../types/classroomManagement';

export const EducatorClassroomTab: FC<{ sessionToken: string | null }> = ({ sessionToken }) => {
  const [sessions, setSessions] = useState<ClassroomSession[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!sessionToken) return;
    const response = await fetch('/api/v1/classroom/educator/sessions', { headers: { Authorization: `Bearer ${sessionToken}` } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return setError(data.error || 'Unable to load classroom sessions.');
    setSessions(data.sessions || []);
    setError(null);
  }, [sessionToken]);

  useEffect(() => { void load(); }, [load]);

  const control = async (sessionId: string, action: 'pause' | 'resume' | 'end' | 'set_step', stepIndex?: number) => {
    if (!sessionToken) return;
    const response = await fetch(`/api/v1/classroom/educator/sessions/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken}` },
      body: JSON.stringify({ action, stepIndex }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return setError(data.error || 'Classroom control failed.');
    setSessions((current) => current.map((item) => item.id === sessionId ? data.session : item));
  };

  return <div className="space-y-4">
    <div className="flex items-center justify-between">
      <div><h2 className="font-black text-gray-900 flex items-center gap-2"><MonitorUp className="w-5 h-5 text-purple-700" />Live Classroom Sessions</h2><p className="text-xs text-gray-500">Only sessions belonging to actively assigned learners are shown.</p></div>
      <button onClick={() => void load()} className="p-2 rounded-xl border border-gray-200 bg-white"><RefreshCw className="w-4 h-4" /></button>
    </div>
    {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">{error}</div>}
    {sessions.length === 0 && <div className="p-8 rounded-2xl border border-dashed border-gray-300 bg-white text-center text-sm text-gray-500">No classroom sessions for assigned learners yet.</div>}
    {sessions.map((session) => <article key={session.id} className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-3">
      <div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-bold text-gray-900">{session.title}</h3><p className="text-xs text-gray-500">Learner profile {session.learnerProfileId} · mastery {session.masteryBefore}% → {session.masteryAfter}%</p></div><span className="px-2 py-1 h-fit rounded-lg bg-purple-50 text-purple-800 border border-purple-200 text-xs font-bold">{session.status}</span></div>
      <div className="grid grid-cols-4 gap-2">{session.steps.map((step, index) => <button key={step.type} onClick={() => control(session.id, 'set_step', index)} className={`p-2 rounded-lg border text-[11px] font-bold ${index === session.currentStepIndex ? 'bg-purple-700 text-white border-purple-700' : 'bg-gray-50 border-gray-200'}`}>{index + 1}. {step.title}</button>)}</div>
      <div className="flex gap-2">
        {session.status === 'active' && <button onClick={() => control(session.id, 'pause')} className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex gap-1"><Pause className="w-3.5 h-3.5" />Pause</button>}
        {session.status === 'paused' && <button onClick={() => control(session.id, 'resume')} className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex gap-1"><Play className="w-3.5 h-3.5" />Resume</button>}
        {(session.status === 'active' || session.status === 'paused') && <button onClick={() => control(session.id, 'end')} className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold flex gap-1"><Square className="w-3.5 h-3.5" />End session</button>}
      </div>
    </article>)}
  </div>;
};

