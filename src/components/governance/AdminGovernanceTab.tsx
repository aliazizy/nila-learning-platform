import { FC, useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BarChart3, BookCheck, Coins, RefreshCw, ShieldAlert } from 'lucide-react';

export const AdminGovernanceTab: FC<{ sessionToken: string | null }> = ({ sessionToken }) => {
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [dailyBudget, setDailyBudget] = useState('10');
  const [maxRequest, setMaxRequest] = useState('0.25');
  const load = useCallback(async () => {
    if (!sessionToken) return;
    const response = await fetch('/api/v1/governance/dashboard', { headers: { Authorization: `Bearer ${sessionToken}` } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return setError(data.error || 'Unable to load governance dashboard.');
    setReport(data); setDailyBudget(String(data.aiCosts.budget.dailyBudgetUsd)); setMaxRequest(String(data.aiCosts.budget.maxRequestUsd)); setError(null);
  }, [sessionToken]);
  useEffect(() => { void load(); }, [load]);
  const saveBudget = async () => {
    if (!sessionToken) return;
    const response = await fetch('/api/v1/governance/ai-budget', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken}` }, body: JSON.stringify({ dailyBudgetUsd: Number(dailyBudget), maxRequestUsd: Number(maxRequest), enabled: true }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return setError(data.error || 'Unable to save AI budget.');
    await load();
  };
  if (error) return <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">{error}</div>;
  if (!report) return <div className="p-10 text-center text-gray-500">Loading governance metrics…</div>;
  return <div className="space-y-6">
    <div className="flex justify-between"><div><h2 className="text-xl font-black">AI Quality & Governance</h2><p className="text-xs text-gray-500">Live metrics calculated from approved sources and operational audit records.</p></div><button onClick={() => void load()} className="p-2 rounded-xl border bg-white"><RefreshCw className="w-4 h-4" /></button></div>
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {[
        ['Retrieval pass', `${Math.round(report.retrieval.summary.passRate * 100)}%`, BarChart3],
        ['Citation accuracy', `${Math.round(report.citations.passRate * 100)}%`, BookCheck],
        ['Curriculum coverage', `${report.coverage.percentage}%`, BookCheck],
        ['AI spend today', `$${report.aiCosts.todaySpendUsd.toFixed(4)}`, Coins],
        ['Open safeguarding', report.safeguarding.open, ShieldAlert],
      ].map(([label, value, Icon]: any) => <div key={label} className="p-4 rounded-2xl bg-white border border-gray-200"><Icon className="w-4 h-4 text-indigo-600" /><p className="text-[10px] uppercase font-bold text-gray-500 mt-3">{label}</p><p className="text-2xl font-black mt-1">{value}</p></div>)}
    </div>
    <section className="p-5 rounded-2xl bg-white border border-gray-200"><h3 className="font-black mb-3">Curriculum coverage</h3><div className="space-y-2">{report.coverage.topics.map((topic: any) => <div key={topic.topicId} className="flex items-center gap-3"><span className="w-44 text-xs font-bold">{topic.topicId.replaceAll('_', ' ')}</span><div className="h-2 flex-1 bg-gray-100 rounded"><div className={`h-2 rounded ${topic.covered ? 'bg-emerald-500' : 'bg-rose-400'}`} style={{ width: topic.covered ? '100%' : '2%' }} /></div><span className="w-28 text-right text-[10px] text-gray-500">{topic.sourceCount} sources · {topic.passageCount} passages</span></div>)}</div></section>
    <div className="grid lg:grid-cols-2 gap-5">
      <section className="p-5 rounded-2xl bg-white border border-gray-200"><h3 className="font-black flex gap-2"><AlertTriangle className="w-4 h-4 text-amber-500" />Source expiry alerts</h3><div className="mt-3 space-y-2">{report.expiryAlerts.length === 0 ? <p className="text-xs text-gray-500">No sources expire within 30 days.</p> : report.expiryAlerts.map((item: any) => <div key={item.id} className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs"><strong>{item.title}</strong><div>{item.expired ? 'Expired' : 'Due'}: {new Date(item.reviewDueAt).toLocaleDateString()}</div></div>)}</div></section>
      <section className="p-5 rounded-2xl bg-white border border-gray-200"><h3 className="font-black flex gap-2"><Coins className="w-4 h-4 text-emerald-600" />AI cost controls</h3><div className="mt-3 text-sm space-y-2"><p>Remaining today: <strong>${report.aiCosts.remainingTodayUsd}</strong> · Requests: <strong>{report.aiCosts.requestCountToday}</strong></p><div className="h-2 bg-gray-100 rounded"><div className="h-2 bg-emerald-500 rounded" style={{ width: `${Math.min(100, report.aiCosts.todaySpendUsd / report.aiCosts.budget.dailyBudgetUsd * 100)}%` }} /></div><div className="grid grid-cols-2 gap-2 pt-2"><label className="text-xs">Daily USD<input value={dailyBudget} onChange={(e) => setDailyBudget(e.target.value)} type="number" min="0.1" step="0.1" className="mt-1 w-full p-2 rounded-lg border" /></label><label className="text-xs">Per request USD<input value={maxRequest} onChange={(e) => setMaxRequest(e.target.value)} type="number" min="0.001" step="0.01" className="mt-1 w-full p-2 rounded-lg border" /></label></div><button onClick={() => void saveBudget()} className="px-3 py-2 rounded-lg bg-gray-900 text-white text-xs font-bold">Save enforceable limits</button></div></section>
    </div>
    <section className="p-5 rounded-2xl bg-white border border-gray-200"><h3 className="font-black flex gap-2"><ShieldAlert className="w-4 h-4 text-rose-600" />Safeguarding audit events</h3><p className="text-xs text-gray-500 mb-3">Only classification and a content hash are stored; raw pupil text is excluded.</p>{report.safeguarding.events.length === 0 ? <p className="text-xs text-gray-500">No safeguarding signals recorded.</p> : <div className="space-y-2">{report.safeguarding.events.map((event: any) => <div key={event.id} className="p-3 rounded-xl border border-gray-200 flex justify-between text-xs"><span><strong>{event.category.replace('_', ' ')}</strong> · {event.route}</span><span className={event.severity === 'urgent' ? 'text-rose-700 font-bold' : 'text-amber-700'}>{event.severity} · {event.status}</span></div>)}</div>}</section>
  </div>;
};
