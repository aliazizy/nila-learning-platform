import { FC, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { KnowledgeSearchResult, KnowledgeSource } from '../../types/knowledgeManagement';
import { KnowledgePassage } from '../../types/knowledgeManagement';

interface Props { sessionToken: string | null }

async function readApiResponse(response: Response, fallbackMessage: string): Promise<any> {
  const contentType = response.headers.get('content-type') || '';
  const body = await response.text();
  if (!body.trim()) {
    throw new Error(`${fallbackMessage} (server returned an empty ${response.status} response)`);
  }
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new Error(
      response.url.includes('/api/v1/knowledge/')
        ? 'The trusted-sources API is not active on the current server. Restart the Nila backend and try again.'
        : `${fallbackMessage} (server returned ${contentType || 'an unknown content type'})`,
    );
  }
  try {
    return JSON.parse(body);
  } catch {
    throw new Error(`${fallbackMessage} (server returned malformed JSON)`);
  }
}

const AQA_PRESETS = [
  {
    label: 'AQA GCSE Biology 8461 Specification',
    title: 'GCSE Biology (8461) Specification',
    publisher: 'AQA', examBoard: 'AQA', qualificationCode: '8461', documentVersion: '1.0 - 21 April 2016',
    sourceUrl: 'https://filestore.aqa.org.uk/resources/biology/specifications/AQA-8461-SP-2016.PDF',
    courseIds: 'aqa-bio-higher,aqa-bio-foundation', tiers: 'Higher,Foundation', contentType: 'specification',
  },
  {
    label: 'AQA GCSE Biology 8461 Practical Handbook',
    title: 'GCSE Biology (8461) Required Practical Handbook',
    publisher: 'AQA', examBoard: 'AQA', qualificationCode: '8461', documentVersion: 'Current verified download',
    sourceUrl: 'https://filestore.aqa.org.uk/resources/biology/AQA-8461-PRACTICALS-HB.PDF',
    courseIds: 'aqa-bio-higher,aqa-bio-foundation', tiers: 'Higher,Foundation', contentType: 'practical',
  },
  {
    label: 'AQA Combined Science Trilogy 8464 Specification',
    title: 'GCSE Combined Science: Trilogy (8464) Specification',
    publisher: 'AQA', examBoard: 'AQA', qualificationCode: '8464', documentVersion: '1.0 - 21 April 2016',
    sourceUrl: 'https://filestore.aqa.org.uk/resources/science/specifications/AQA-8464-SP-2016.PDF',
    courseIds: 'aqa-combined-higher,aqa-combined-foundation', tiers: 'Higher,Foundation', contentType: 'specification',
  },
  {
    label: 'AQA Combined Science 8464/8465 Practical Handbook',
    title: 'GCSE Combined Science: Trilogy and Synergy Required Practical Handbook',
    publisher: 'AQA', examBoard: 'AQA', qualificationCode: '8464/8465', documentVersion: 'Current verified download',
    sourceUrl: 'https://filestore.aqa.org.uk/resources/science/AQA-8464-8465-PRACTICALS-HB.PDF',
    courseIds: 'aqa-combined-higher,aqa-combined-foundation', tiers: 'Higher,Foundation', contentType: 'practical',
  },
] as const;

const emptyForm = {
  title: '', publisher: '', examBoard: 'AQA', qualificationCode: '', documentVersion: '', sourceUrl: '',
  courseIds: 'aqa-bio-higher', tiers: 'Higher', topicIds: 'cell_biology', specificationPoints: '',
  contentType: 'specification', reviewDueAt: '',
};

export const AdminKnowledgeSourcesTab: FC<Props> = ({ sessionToken }) => {
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [file, setFile] = useState<File | null>(null);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [previewSourceId, setPreviewSourceId] = useState<string | null>(null);
  const [previewPassages, setPreviewPassages] = useState<KnowledgePassage[]>([]);
  const [previewTotal, setPreviewTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [retrievalQuery, setRetrievalQuery] = useState('Explain osmosis through a partially permeable membrane');
  const [retrievalTopicId, setRetrievalTopicId] = useState('cell_biology');
  const [retrievalResults, setRetrievalResults] = useState<KnowledgeSearchResult[]>([]);
  const [retrievalGrounded, setRetrievalGrounded] = useState<boolean | null>(null);
  const [evaluationSummary, setEvaluationSummary] = useState<{ probes: number; passed: number; passRate: number; groundedRate: number } | null>(null);
  const [retrievalLoading, setRetrievalLoading] = useState(false);
  const [licensingSourceId, setLicensingSourceId] = useState<string | null>(null);
  const [licenceStatus, setLicenceStatus] = useState<'licensed' | 'owned' | 'public_link_only' | 'restricted' | 'unknown'>('unknown');
  const [licenceNotes, setLicenceNotes] = useState('');
  const [licenceConfirmed, setLicenceConfirmed] = useState(false);
  const [licenceReviewDue, setLicenceReviewDue] = useState('');

  const headers = useMemo(() => ({ Authorization: `Bearer ${sessionToken}` }), [sessionToken]);

  const loadSources = async () => {
    if (!sessionToken) return;
    setLoading(true);
    try {
      const response = await fetch('/api/v1/knowledge/sources', { headers });
      const data = await readApiResponse(response, 'Unable to load source library');
      if (!response.ok) throw new Error(data.error || 'Unable to load source library');
      setSources(data.sources || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadSources(); }, [sessionToken]);

  const applyPreset = (index: number) => {
    const preset = AQA_PRESETS[index];
    if (!preset) return;
    setForm((current) => ({ ...current, ...preset }));
  };

  const createAndIngest = async (event: FormEvent) => {
    event.preventDefault();
    if (!file || !rightsConfirmed) {
      setError('Select a PDF and confirm that Nila has permission to ingest and display controlled excerpts.');
      return;
    }
    setLoading(true); setError(null); setMessage(null);
    try {
      const createResponse = await fetch('/api/v1/knowledge/sources', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          authority: form.publisher.toLowerCase() === 'aqa' ? 'official_exam_board' : 'educator_reviewed',
          licenceStatus: 'licensed',
          courseIds: form.courseIds.split(',').map((value) => value.trim()).filter(Boolean),
          tiers: form.tiers.split(',').map((value) => value.trim()).filter(Boolean),
          topicIds: form.topicIds.split(',').map((value) => value.trim()).filter(Boolean),
          specificationPoints: form.specificationPoints.split(',').map((value) => value.trim()).filter(Boolean),
          reviewDueAt: form.reviewDueAt ? new Date(`${form.reviewDueAt}T23:59:59Z`).toISOString() : undefined,
          checksumMaterial: `${file.name}:${file.size}:${file.lastModified}`,
        }),
      });
      const createData = await readApiResponse(createResponse, 'Unable to create source record');
      if (!createResponse.ok) throw new Error(createData.error || 'Unable to create source record');

      const uploadResponse = await fetch(
        `/api/v1/knowledge/sources/${createData.source.id}/pdf?contentType=${encodeURIComponent(form.contentType)}`,
        { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/pdf', 'X-File-Name': file.name }, body: file },
      );
      const uploadData = await readApiResponse(uploadResponse, 'PDF extraction failed');
      if (!uploadResponse.ok) throw new Error(uploadData.error || 'PDF extraction failed');
      setMessage(`Draft ingested: ${uploadData.extraction.pageCount} pages and ${uploadData.extraction.passageCount} passages. Review it before approval.`);
      setForm({ ...emptyForm }); setFile(null); setRightsConfirmed(false); setShowCreate(false);
      await loadSources();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const setStatus = async (sourceId: string, status: 'approved' | 'retired') => {
    setLoading(true); setError(null); setMessage(null);
    try {
      const response = await fetch(`/api/v1/knowledge/sources/${sourceId}/status`, {
        method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
      });
      const data = await readApiResponse(response, `Unable to mark source ${status}`);
      if (!response.ok) throw new Error(data.error || `Unable to mark source ${status}`);
      setMessage(status === 'approved' ? 'Source approved for grounded pupil retrieval.' : 'Source retired and immediately removed from retrieval.');
      await loadSources();
    } catch (err: any) {
      setError(err.message);
    } finally { setLoading(false); }
  };

  const saveLicensingReview = async (sourceId: string) => {
    setLoading(true); setError(null); setMessage(null);
    try {
      const response = await fetch(`/api/v1/knowledge/sources/${sourceId}/licensing`, {
        method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          licenceStatus,
          usageNotes: licenceNotes,
          rightsConfirmed: licenceConfirmed,
          reviewDueAt: licenceReviewDue ? new Date(`${licenceReviewDue}T23:59:59Z`).toISOString() : undefined,
        }),
      });
      const data = await readApiResponse(response, 'Unable to save licensing review');
      if (!response.ok) throw new Error(data.error || 'Unable to save licensing review');
      setMessage('Licensing review saved. Review every extracted passage before approval.');
      setLicensingSourceId(null); setLicenceNotes(''); setLicenceConfirmed(false); setLicenceReviewDue('');
      await loadSources();
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  };

  const togglePreview = async (sourceId: string) => {
    if (previewSourceId === sourceId) {
      setPreviewSourceId(null); setPreviewPassages([]); setPreviewTotal(0); return;
    }
    setLoading(true); setError(null);
    try {
      const response = await fetch(`/api/v1/knowledge/sources/${sourceId}/passages?limit=12`, { headers });
      const data = await readApiResponse(response, 'Unable to preview extracted passages');
      if (!response.ok) throw new Error(data.error || 'Unable to preview extracted passages');
      setPreviewSourceId(sourceId); setPreviewPassages(data.passages || []); setPreviewTotal(data.total || 0);
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  };

  const loadMorePassages = async () => {
    if (!previewSourceId || loadingMore || previewPassages.length >= previewTotal) return;
    setLoadingMore(true); setError(null);
    try {
      const response = await fetch(
        `/api/v1/knowledge/sources/${previewSourceId}/passages?limit=12&offset=${previewPassages.length}`,
        { headers },
      );
      const data = await readApiResponse(response, 'Unable to load more extracted passages');
      if (!response.ok) throw new Error(data.error || 'Unable to load more extracted passages');
      setPreviewPassages((current) => {
        const knownIds = new Set(current.map((passage) => passage.id));
        return [...current, ...(data.passages || []).filter((passage: KnowledgePassage) => !knownIds.has(passage.id))];
      });
      setPreviewTotal(data.total || 0);
    } catch (err: any) { setError(err.message); } finally { setLoadingMore(false); }
  };

  const loadAllRemainingPassages = async () => {
    if (!previewSourceId || loadingMore || previewPassages.length >= previewTotal) return;
    setLoadingMore(true); setError(null);
    try {
      let accumulated = [...previewPassages];
      while (accumulated.length < previewTotal) {
        const response = await fetch(
          `/api/v1/knowledge/sources/${previewSourceId}/passages?limit=100&offset=${accumulated.length}`,
          { headers },
        );
        const data = await readApiResponse(response, 'Unable to load all extracted passages');
        if (!response.ok) throw new Error(data.error || 'Unable to load all extracted passages');
        const knownIds = new Set(accumulated.map((passage) => passage.id));
        const newPassages = (data.passages || []).filter((passage: KnowledgePassage) => !knownIds.has(passage.id));
        if (newPassages.length === 0) break;
        accumulated = [...accumulated, ...newPassages];
      }
      setPreviewPassages(accumulated);
    } catch (err: any) { setError(err.message); } finally { setLoadingMore(false); }
  };

  const libraryStatistics = useMemo(() => {
    const now = Date.now();
    const reviewWindow = now + (30 * 24 * 60 * 60 * 1000);
    return {
      total: sources.length,
      approved: sources.filter((source) => source.status === 'approved').length,
      drafts: sources.filter((source) => source.status === 'draft').length,
      pages: sources.reduce((sum, source) => sum + (source.ingestion?.pageCount || 0), 0),
      passages: sources.reduce((sum, source) => sum + (source.ingestion?.passageCount || 0), 0),
      licensingReady: sources.filter((source) => ['owned', 'licensed'].includes(source.licenceStatus) && source.licensingReview?.rightsConfirmed).length,
      reviewAlerts: sources.filter((source) => {
        if (source.status !== 'approved' || !source.reviewDueAt) return false;
        return new Date(source.reviewDueAt).getTime() <= reviewWindow;
      }).length,
    };
  }, [sources]);

  const filtered = sources.filter((source) => `${source.title} ${source.publisher} ${source.qualificationCode}`.toLowerCase().includes(query.toLowerCase()));

  const testRetrieval = async () => {
    if (retrievalQuery.trim().length < 3) return;
    setRetrievalLoading(true); setError(null);
    try {
      const response = await fetch('/api/v1/knowledge/retrieval/test', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: retrievalQuery, examBoard: 'AQA', topicId: retrievalTopicId || undefined, limit: 8 }),
      });
      const data = await readApiResponse(response, 'Unable to test trusted retrieval');
      if (!response.ok) throw new Error(data.error || 'Unable to test trusted retrieval');
      setRetrievalResults(data.results || []); setRetrievalGrounded(Boolean(data.grounded));
    } catch (err: any) { setError(err.message); } finally { setRetrievalLoading(false); }
  };

  const runEvaluation = async () => {
    setRetrievalLoading(true); setError(null);
    try {
      const response = await fetch('/api/v1/knowledge/retrieval/evaluate', { method: 'POST', headers });
      const data = await readApiResponse(response, 'Unable to run retrieval evaluation');
      if (!response.ok) throw new Error(data.error || 'Unable to run retrieval evaluation');
      setEvaluationSummary(data.summary);
    } catch (err: any) { setError(err.message); } finally { setRetrievalLoading(false); }
  };

  return <div className="space-y-5">
    <div className="bg-white border border-gray-200 rounded-3xl p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-black text-gray-900 flex items-center gap-2"><Database className="w-5 h-5 text-indigo-600" /> Trusted Knowledge Sources</h2>
          <p className="text-xs text-gray-500 mt-1">Only licensed, administrator-approved and in-review documents can ground pupil answers.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => void loadSources()} className="p-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50" title="Refresh"><RefreshCw className="w-4 h-4" /></button>
          <button onClick={() => setShowCreate((value) => !value)} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs flex items-center gap-2"><Plus className="w-4 h-4" /> Add PDF Source</button>
        </div>
      </div>
    </div>

    {error && <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex gap-2"><XCircle className="w-4 h-4 shrink-0" />{error}</div>}
    {message && <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" />{message}</div>}

    <section className="bg-white border border-gray-200 rounded-3xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><h3 className="font-black text-gray-900">Retrieval quality test</h3><p className="text-xs text-gray-500 mt-1">Inspect exactly which approved passages would ground a tutor response and why they ranked.</p></div><button type="button" disabled={retrievalLoading} onClick={() => void runEvaluation()} className="px-3 py-2 rounded-xl border border-indigo-200 text-indigo-700 text-xs font-extrabold disabled:opacity-50">Run evaluation probes</button></div>
      <div className="grid sm:grid-cols-[1fr_220px_auto] gap-2"><input value={retrievalQuery} onChange={(event) => setRetrievalQuery(event.target.value)} placeholder="Enter a diagnostic retrieval question" className="p-2.5 rounded-xl border border-gray-200 text-sm" /><select value={retrievalTopicId} onChange={(event) => setRetrievalTopicId(event.target.value)} className="p-2.5 rounded-xl border border-gray-200 text-sm"><option value="">All Biology topics</option><option value="cell_biology">Cell Biology</option><option value="organisation">Organisation</option><option value="infection_and_response">Infection and Response</option><option value="bioenergetics">Bioenergetics</option><option value="homeostasis_and_response">Homeostasis and Response</option><option value="inheritance_variation_evolution">Inheritance, Variation and Evolution</option><option value="ecology">Ecology</option></select><button type="button" disabled={retrievalLoading || retrievalQuery.trim().length < 3} onClick={() => void testRetrieval()} className="px-4 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-extrabold disabled:opacity-50">Test retrieval</button></div>
      {evaluationSummary && <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[['Probes', evaluationSummary.probes], ['Passed', evaluationSummary.passed], ['Pass rate', `${Math.round(evaluationSummary.passRate * 100)}%`], ['Grounded', `${Math.round(evaluationSummary.groundedRate * 100)}%`]].map(([label, value]) => <div key={String(label)} className="p-3 rounded-xl bg-indigo-50 border border-indigo-100"><div className="text-[10px] font-bold text-indigo-500 uppercase">{label}</div><div className="font-black text-indigo-900">{value}</div></div>)}</div>}
      {retrievalGrounded !== null && <div className={`text-xs font-bold ${retrievalGrounded ? 'text-emerald-700' : 'text-amber-700'}`}>{retrievalGrounded ? `${retrievalResults.length} approved evidence passages retrieved.` : 'No sufficiently relevant approved evidence was found; the tutor should refuse unsupported factual claims.'}</div>}
      {retrievalResults.length > 0 && <div className="space-y-2 max-h-[36rem] overflow-y-auto">{retrievalResults.map((result, index) => <article key={result.passageId} className="p-3 rounded-xl bg-gray-50 border border-gray-200"><div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold"><span className="text-indigo-700">#{index + 1} · {result.citationId} · score {result.score}</span><span className="text-gray-500">{result.title}{result.pageNumber ? ` · page ${result.pageNumber}` : ''}</span></div>{result.rankingSignals && <p className="mt-1 text-[10px] text-gray-500">Lexical {result.rankingSignals.lexicalScore} · authority ×{result.rankingSignals.authorityWeight} · content intent ×{result.rankingSignals.contentTypeWeight} · mapping ×{result.rankingSignals.mappingWeight}</p>}<p className="mt-2 text-xs text-gray-700">{result.passage}</p></article>)}</div>}
    </section>

    {showCreate && <form onSubmit={createAndIngest} className="bg-white border border-indigo-200 rounded-3xl p-5 shadow-sm space-y-4">
      <div><label className="text-xs font-bold text-gray-700">Verified AQA preset</label><select onChange={(event) => event.target.value && applyPreset(Number(event.target.value))} className="mt-1 w-full p-2.5 rounded-xl border border-gray-200 text-sm"><option value="">Custom source</option>{AQA_PRESETS.map((preset, index) => <option key={preset.label} value={index}>{preset.label}</option>)}</select></div>
      <div className="grid sm:grid-cols-2 gap-3">
        {(['title','publisher','examBoard','qualificationCode','documentVersion','sourceUrl'] as const).map((field) => <label key={field} className={field === 'title' || field === 'sourceUrl' ? 'sm:col-span-2' : ''}><span className="text-xs font-bold text-gray-700">{field.replace(/([A-Z])/g, ' $1')}</span><input required={field !== 'sourceUrl'} value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} className="mt-1 w-full p-2.5 rounded-xl border border-gray-200 text-sm" /></label>)}
        {(['courseIds','tiers','topicIds','specificationPoints'] as const).map((field) => <label key={field}><span className="text-xs font-bold text-gray-700">{field.replace(/([A-Z])/g, ' $1')} <span className="font-normal text-gray-400">(comma-separated)</span></span><input value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} className="mt-1 w-full p-2.5 rounded-xl border border-gray-200 text-sm" /></label>)}
        <label><span className="text-xs font-bold text-gray-700">Content type</span><select value={form.contentType} onChange={(event) => setForm({ ...form, contentType: event.target.value })} className="mt-1 w-full p-2.5 rounded-xl border border-gray-200 text-sm"><option value="specification">Specification</option><option value="practical">Practical handbook</option><option value="mark_scheme">Mark scheme</option><option value="examiner_report">Examiner report</option><option value="lesson_note">Reviewed lesson note</option><option value="other">Other</option></select></label>
        <label><span className="text-xs font-bold text-gray-700">Review due date</span><input required type="date" value={form.reviewDueAt} onChange={(event) => setForm({ ...form, reviewDueAt: event.target.value })} className="mt-1 w-full p-2.5 rounded-xl border border-gray-200 text-sm" /></label>
      </div>
      <label className="block border-2 border-dashed border-gray-200 rounded-2xl p-5 text-center cursor-pointer hover:border-indigo-300"><Upload className="w-6 h-6 mx-auto text-indigo-500 mb-2" /><span className="text-sm font-bold text-gray-800">{file?.name || 'Select text-based PDF (maximum 25 MB)'}</span><input className="hidden" type="file" accept="application/pdf,.pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label>
      <label className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900"><input type="checkbox" checked={rightsConfirmed} onChange={(event) => setRightsConfirmed(event.target.checked)} className="mt-0.5" /><span><strong>Rights confirmation:</strong> Nila has permission to process this file and show controlled excerpts to authorised pupils. A public download link alone is not proof of reuse permission.</span></label>
      <button disabled={loading} className="w-full py-3 rounded-xl bg-gray-900 text-white font-bold text-sm disabled:opacity-50 flex justify-center items-center gap-2">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />} Create draft and extract PDF</button>
    </form>}

    <div className="relative"><Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search sources..." className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm" /></div>

    <section aria-label="Trusted source library statistics" className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-2.5">
      {[
        { label: 'Total sources', value: libraryStatistics.total, tone: 'text-slate-900', surface: 'bg-white border-gray-200' },
        { label: 'Approved', value: libraryStatistics.approved, tone: 'text-emerald-700', surface: 'bg-emerald-50 border-emerald-200' },
        { label: 'Drafts', value: libraryStatistics.drafts, tone: 'text-amber-700', surface: 'bg-amber-50 border-amber-200' },
        { label: 'Extracted pages', value: libraryStatistics.pages.toLocaleString(), tone: 'text-indigo-700', surface: 'bg-indigo-50 border-indigo-200' },
        { label: 'Passages', value: libraryStatistics.passages.toLocaleString(), tone: 'text-violet-700', surface: 'bg-violet-50 border-violet-200' },
        { label: 'Licensing ready', value: libraryStatistics.licensingReady, tone: 'text-sky-700', surface: 'bg-sky-50 border-sky-200' },
        { label: 'Review alerts', value: libraryStatistics.reviewAlerts, tone: libraryStatistics.reviewAlerts ? 'text-rose-700' : 'text-gray-600', surface: libraryStatistics.reviewAlerts ? 'bg-rose-50 border-rose-200' : 'bg-white border-gray-200' },
      ].map((statistic) => (
        <article key={statistic.label} className={`rounded-2xl border p-3.5 shadow-xs ${statistic.surface}`}>
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-gray-500">{statistic.label}</p>
          <p className={`mt-1 text-2xl font-black leading-none ${statistic.tone}`}>{statistic.value}</p>
        </article>
      ))}
    </section>

    <div className="grid gap-3">
      {loading && sources.length === 0 && <div className="p-8 text-center text-sm text-gray-500"><Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />Loading sources...</div>}
      {!loading && filtered.length === 0 && <div className="p-8 text-center bg-white border border-gray-200 rounded-3xl text-sm text-gray-500">No trusted sources have been added yet.</div>}
      {filtered.map((source) => <article key={source.id} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0"><div className="flex items-center gap-2"><FileText className="w-4 h-4 text-indigo-600" /><h3 className="font-extrabold text-gray-900 truncate">{source.title}</h3><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${source.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : source.status === 'retired' ? 'bg-gray-200 text-gray-600' : 'bg-amber-100 text-amber-800'}`}>{source.status}</span></div>
            <p className="text-xs text-gray-500 mt-1">{source.publisher} · {source.qualificationCode} · {source.documentVersion} · {source.tiers.join(', ')}</p>
            <p className="text-[11px] text-gray-400 mt-1">{source.ingestion ? `${source.ingestion.pageCount} pages · ${source.ingestion.passageCount} passages · ${(source.ingestion.fileSizeBytes / 1024 / 1024).toFixed(1)} MB` : 'No PDF ingested'}</p>
            {source.ingestion?.warnings.map((warning) => <p key={warning} className="mt-1 text-[11px] text-amber-700 flex gap-1"><AlertTriangle className="w-3 h-3 shrink-0" />{warning}</p>)}
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0"><div className="flex items-center gap-2"><button disabled={loading || !source.ingestion} onClick={() => void togglePreview(source.id)} className="px-3 py-2 rounded-lg border border-gray-200 text-gray-700 font-bold text-xs disabled:opacity-40">{previewSourceId === source.id ? 'Hide' : 'Review extracts'}</button>{source.status === 'draft' && <button onClick={() => { setLicensingSourceId(source.id); setLicenceStatus(source.licenceStatus); setLicenceNotes(source.usageNotes || ''); setLicenceConfirmed(Boolean(source.licensingReview?.rightsConfirmed)); setLicenceReviewDue(source.reviewDueAt ? source.reviewDueAt.slice(0, 10) : ''); }} className="px-3 py-2 rounded-lg border border-amber-300 text-amber-800 font-bold text-xs">Licensing</button>}{source.sourceUrl && <a href={source.sourceUrl} target="_blank" rel="noreferrer" className="p-2 rounded-lg border border-gray-200 text-gray-500" title="Open publisher source"><ExternalLink className="w-4 h-4" /></a>}{source.status === 'draft' && <button disabled={loading || !source.licensingReview?.rightsConfirmed || !source.reviewDueAt || new Date(source.reviewDueAt).getTime() <= Date.now() || previewSourceId !== source.id || previewTotal === 0 || previewPassages.length < previewTotal} title={!source.licensingReview?.rightsConfirmed ? 'Complete the licensing review before approval' : !source.reviewDueAt || new Date(source.reviewDueAt).getTime() <= Date.now() ? 'Set a future licensing review date' : previewSourceId !== source.id ? 'Review extracted passages before approval' : previewPassages.length < previewTotal ? 'Load all extracted passages before approval' : 'Approve source'} onClick={() => void setStatus(source.id, 'approved')} className="px-3 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs disabled:opacity-40">Approve</button>}{source.status === 'approved' && <button disabled={loading} onClick={() => void setStatus(source.id, 'retired')} className="px-3 py-2 rounded-lg bg-gray-800 text-white font-bold text-xs">Retire</button>}</div><span className="text-[10px] text-gray-400">Licence: {source.licenceStatus}{source.licensingReview?.rightsConfirmed ? ' · reviewed' : ' · review required'}{source.reviewDueAt ? ` · due ${new Date(source.reviewDueAt).toLocaleDateString()}` : ' · no review date'}</span>{source.status === 'draft' && previewSourceId !== source.id && <span className="text-[10px] text-gray-400">Open Review extracts to enable approval</span>}{source.status === 'draft' && previewSourceId === source.id && previewPassages.length < previewTotal && <span className="text-[10px] text-amber-700">Load all {previewTotal} passages to enable approval</span>}</div>
        </div>
        {licensingSourceId === source.id && <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3"><h4 className="text-xs font-extrabold text-amber-950">Licensing review</h4><p className="text-[11px] text-amber-900">Choose Licensed or Owned only when Nila has documented permission for pupil-facing controlled excerpts. A public download is not sufficient.</p><div className="grid sm:grid-cols-[180px_1fr_190px] gap-2"><select value={licenceStatus} onChange={(event) => { setLicenceStatus(event.target.value as typeof licenceStatus); setLicenceConfirmed(false); }} className="p-2.5 rounded-xl border border-amber-200 text-sm"><option value="unknown">Unknown</option><option value="public_link_only">Public link only</option><option value="restricted">Restricted</option><option value="licensed">Licensed</option><option value="owned">Owned</option></select><input value={licenceNotes} onChange={(event) => setLicenceNotes(event.target.value)} placeholder="Licence, written permission, contract, or usage basis" className="p-2.5 rounded-xl border border-amber-200 text-sm" /><label><span className="sr-only">Review due date</span><input type="date" value={licenceReviewDue} min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} onChange={(event) => setLicenceReviewDue(event.target.value)} className="w-full p-2.5 rounded-xl border border-amber-200 text-sm" title="Licensing review due date" /></label></div>{['licensed','owned'].includes(licenceStatus) && <label className="flex items-start gap-2 text-xs text-amber-950"><input type="checkbox" checked={licenceConfirmed} onChange={(event) => setLicenceConfirmed(event.target.checked)} className="mt-0.5" />I confirm Nila has permission for controlled pupil-facing use under the recorded basis.</label>}<div className="flex justify-end gap-2"><button type="button" onClick={() => setLicensingSourceId(null)} className="px-3 py-2 rounded-lg border border-gray-300 text-xs font-bold">Cancel</button><button type="button" disabled={loading || (['licensed','owned'].includes(licenceStatus) && (!licenceConfirmed || licenceNotes.trim().length < 10 || !licenceReviewDue))} onClick={() => void saveLicensingReview(source.id)} className="px-3 py-2 rounded-lg bg-amber-700 text-white text-xs font-bold disabled:opacity-40">Save licensing review</button></div></div>}
        {previewSourceId === source.id && <div className="mt-4 border-t border-gray-100 pt-4 space-y-2"><div className="flex items-center justify-between"><h4 className="text-xs font-extrabold text-gray-800">Extracted passage review</h4><span className="text-[10px] text-gray-500">Showing {previewPassages.length} of {previewTotal} passages</span></div>{previewPassages.map((passage) => <div key={passage.id} className="p-3 rounded-xl bg-gray-50 border border-gray-200"><div className="flex items-center justify-between text-[10px] font-bold text-indigo-700 mb-1"><span>{passage.id}</span><span>{passage.pageNumber ? `Page ${passage.pageNumber}` : 'No page'} · {passage.contentType}</span></div><p className="text-xs text-gray-700 whitespace-pre-wrap max-h-32 overflow-y-auto">{passage.text}</p></div>)}{previewPassages.length < previewTotal && <div className="grid sm:grid-cols-2 gap-2 mt-3"><button type="button" disabled={loadingMore} onClick={() => void loadMorePassages()} className="py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-extrabold hover:bg-indigo-100 disabled:opacity-50">Load next 12</button><button type="button" disabled={loadingMore} onClick={() => void loadAllRemainingPassages()} className="py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2">{loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}Load all remaining ({previewTotal - previewPassages.length})</button></div>}{previewTotal > 0 && previewPassages.length >= previewTotal && <p className="text-center text-[11px] font-semibold text-emerald-700 pt-2">All {previewTotal} extracted passages are displayed. Approval is now enabled.</p>}</div>}
      </article>)}
    </div>
  </div>;
};
