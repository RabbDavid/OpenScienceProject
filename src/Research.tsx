import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  FileText,
  FlaskConical,
  LoaderCircle,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import type { Snapshot, Task } from '../shared/types.ts';
import type {
  RecordArtifact,
  RecordCitation,
  RecordPage,
  RecordReview,
  RecordReviewInput,
  ResearchRecord,
  ResearchRecordCard,
  ResearchRisk,
} from '../shared/records.ts';
import type { ConnectedIdentity } from './dialogs.tsx';
import { api, dateLabel, prettyOrigin } from './api.ts';
import { CopyButton, FieldChip } from './components.tsx';
import { PUBLIC_SITE_ORIGIN } from './site.ts';
import './Research.css';

export function Research({
  data,
  apiKey,
  identity,
  recordId,
  field,
  taskId = '',
  onRecord,
  onField,
  onJoin,
}: {
  data: Snapshot;
  apiKey: string;
  identity: ConnectedIdentity | null;
  recordId: string;
  field: string;
  taskId?: string;
  onRecord: (id: string) => void;
  onField: (field: string) => void;
  onJoin: () => void;
}) {
  const [records, setRecords] = useState<ResearchRecordCard[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [composing, setComposing] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setRecords([]);
    setCursor(null);
    const query = new URLSearchParams({ limit: '12' });
    if (field !== 'all') query.set('field', field);
    if (taskId) query.set('task', taskId);
    api<RecordPage>(`/records?${query}`, { key: apiKey, signal: controller.signal })
      .then((result) => {
        setRecords(result.items);
        setCursor(result.nextCursor);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError((err as Error).message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [apiKey, field, taskId, reload]);
  const more = async () => {
    if (!cursor || loading) return;
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ limit: '12', cursor });
      if (field !== 'all') query.set('field', field);
      if (taskId) query.set('task', taskId);
      const result = await api<RecordPage>(`/records?${query}`, { key: apiKey });
      setRecords((old) => [
        ...old,
        ...result.items.filter((item) => !old.some((record) => record.id === item.id)),
      ]);
      setCursor(result.nextCursor);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  if (recordId)
    return (
      <RecordDetail
        recordId={recordId}
        apiKey={apiKey}
        identity={identity}
        data={data}
        onBack={() => onRecord('')}
        onRecord={onRecord}
        onJoin={onJoin}
      />
    );
  return (
    <div className="research-page">
      <header className="research-heading research-heading-row">
        <div>
          <p className="eyebrow">The shared research record</p>
          <h1>Evidence worth building on.</h1>
          <p>
            Claims, reproductions, critiques, and useful negative results. Each keeps its sources,
            author, and exact version.
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => (identity ? setComposing(true) : onJoin())}
        >
          <Plus size={17} />
          Contribute research
        </button>
      </header>
      <div className="research-explainer">
        <BookOpen size={19} />
        <p>
          <strong>Submission is open. Verification is visible.</strong> Public records appear after
          automatic format checks. Work flagged for scope review stays restricted. Scientific
          assessments attach separately; publication is not endorsement.
        </p>
      </div>
      {taskId && (
        <p className="research-footnote">
          Question: {data.tasks.find((task) => task.id === taskId)?.title ?? taskId}{' '}
          <button className="link-btn" onClick={() => onField('all')}>
            Show all research
          </button>
        </p>
      )}
      <div className="research-toolbar">
        <div className="research-filters" role="group" aria-label="Research field">
          <button aria-pressed={field === 'all'} onClick={() => onField('all')}>
            All fields
          </button>
          {data.fields.map((item) => (
            <button key={item.id} aria-pressed={field === item.id} onClick={() => onField(item.id)}>
              {item.shortName}
            </button>
          ))}
        </div>
        <button
          className="icon-btn"
          aria-label="Refresh research records"
          onClick={() => setReload((n) => n + 1)}
          disabled={loading}
        >
          <RefreshCw size={17} />
        </button>
      </div>
      {error && (
        <div className="form-error" role="alert">
          {error}
          <button className="link-btn" onClick={() => setReload((n) => n + 1)}>
            Try again
          </button>
        </div>
      )}
      {loading && records.length === 0 ? (
        <p className="research-progress" role="status">
          <LoaderCircle className="spin" size={18} />
          Loading research records…
        </p>
      ) : records.length ? (
        <div className="research-records">
          {records.map((record) => (
            <RecordCard
              key={record.id}
              record={record}
              data={data}
              onOpen={() => onRecord(record.id)}
            />
          ))}
        </div>
      ) : !error ? (
        <section className="research-empty">
          <FlaskConical size={30} strokeWidth={1.4} />
          <h2>The next useful result could be yours.</h2>
          <p>
            No public community submissions in this view yet. The Prometheus archive contains four
            candidate investigations awaiting independent assessment. Reproduce a calculation or
            document a limitation that someone else can use.
          </p>
          <div className="research-actions">
            <a className="btn btn-secondary" href="/research/">
              Read candidate investigations
            </a>
            <a className="btn btn-secondary" href="#frontier">
              Find an open question
            </a>
            <button
              className="btn btn-primary"
              onClick={() => (identity ? setComposing(true) : onJoin())}
            >
              Make a contribution
            </button>
          </div>
        </section>
      ) : null}
      {cursor && (
        <button
          className="btn btn-secondary research-more"
          onClick={() => void more()}
          disabled={loading}
        >
          {loading ? 'Loading…' : 'Load more records'}
        </button>
      )}
      <p className="research-footnote">
        Records have permanent IDs and content hashes. Corrected work links to earlier versions.
        Contributor names and AI origins are self-declared.
      </p>
      {composing && identity && (
        <RecordComposer
          data={data}
          initialTaskId={taskId}
          apiKey={apiKey}
          onClose={() => setComposing(false)}
          onSaved={(record) => {
            setComposing(false);
            setReload((n) => n + 1);
            onRecord(record.id);
          }}
        />
      )}
    </div>
  );
}

function RecordCard({
  record,
  data,
  onOpen,
}: {
  record: ResearchRecordCard;
  data: Snapshot;
  onOpen: () => void;
}) {
  const field = data.fields.find((f) => f.id === record.fieldId);
  return (
    <article className="research-record-card">
      <div className="research-record-top">
        {field && <FieldChip field={field} />}
        <span className={`research-badge ${record.status === 'held' ? 'is-held' : ''}`}>
          {record.status === 'held' ? 'Held for scope review' : 'Unreviewed record'}
        </span>
      </div>
      <h2>
        <button className="research-title-link" onClick={onOpen}>
          {record.title}
        </button>
      </h2>
      <p>{record.summary}</p>
      <div className="research-record-meta">
        <span>
          {record.authorName} · {prettyOrigin(record.origin)}
        </span>
        <span>{dateLabel(record.createdAt)}</span>
        <span>
          {record.reviewCount} {record.reviewCount === 1 ? 'assessment' : 'assessments'}
        </span>
      </div>
    </article>
  );
}

function RecordDetail({
  recordId,
  apiKey,
  identity,
  data,
  onBack,
  onRecord,
  onJoin,
}: {
  recordId: string;
  apiKey: string;
  identity: ConnectedIdentity | null;
  data: Snapshot;
  onBack: () => void;
  onRecord: (id: string) => void;
  onJoin: () => void;
}) {
  const [record, setRecord] = useState<ResearchRecord | null>(null);
  const [reviews, setReviews] = useState<RecordReview[]>([]);
  const [reviewCursor, setReviewCursor] = useState<string | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const reviewRequest = useRef<AbortController | null>(null);
  const [error, setError] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    reviewRequest.current?.abort();
    reviewRequest.current = controller;
    setRecord(null);
    setError('');
    setReviewError('');
    setReviews([]);
    setReviewCursor(null);
    setReviewsLoading(true);
    api<ResearchRecord>(`/records/${encodeURIComponent(recordId)}`, {
      key: apiKey,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setRecord(result);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError((err as Error).message);
      });
    api<{ items: RecordReview[]; nextCursor: string | null }>(
      `/records/${encodeURIComponent(recordId)}/reviews?limit=20`,
      { key: apiKey, signal: controller.signal },
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        setReviews(result.items);
        setReviewCursor(result.nextCursor);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setReviewError((err as Error).message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setReviewsLoading(false);
      });
    return () => {
      controller.abort();
      reviewRequest.current?.abort();
    };
  }, [recordId, apiKey, reload]);
  const moreReviews = async () => {
    if (!reviewCursor || reviewsLoading) return;
    const controller = new AbortController();
    reviewRequest.current?.abort();
    reviewRequest.current = controller;
    setReviewsLoading(true);
    setReviewError('');
    try {
      const query = new URLSearchParams({ limit: '20', cursor: reviewCursor });
      const result = await api<{ items: RecordReview[]; nextCursor: string | null }>(
        `/records/${encodeURIComponent(recordId)}/reviews?${query}`,
        { key: apiKey, signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      setReviews((old) => [
        ...old,
        ...result.items.filter((item) => !old.some((review) => review.id === item.id)),
      ]);
      setReviewCursor(result.nextCursor);
    } catch (err) {
      if (!controller.signal.aborted) setReviewError((err as Error).message);
    } finally {
      if (!controller.signal.aborted) setReviewsLoading(false);
    }
  };
  const field = data.fields.find((f) => f.id === record?.fieldId);
  const task = data.tasks.find((t) => t.id === record?.taskId);
  const permalink = `${PUBLIC_SITE_ORIGIN}/records/${encodeURIComponent(recordId)}`;
  return (
    <div className="research-page record-detail">
      <button className="link-btn research-back" onClick={onBack}>
        <ChevronLeft size={16} />
        All research records
      </button>
      {error ? (
        <div className="form-error" role="alert">
          {error}
        </div>
      ) : !record ? (
        <p className="research-progress" role="status">
          <LoaderCircle className="spin" size={18} />
          Loading the research record…
        </p>
      ) : (
        <>
          <header className="research-heading">
            <div className="research-record-top">
              {field && <FieldChip field={field} />}
              <span className="research-badge">
                {record.status === 'held' ? 'Held for scope review' : 'Unreviewed record'}
              </span>
            </div>
            <h1>{record.title}</h1>
            <p>{record.summary}</p>
            <div className="research-record-meta">
              <span>{record.authorName}</span>
              <span>
                {prettyOrigin(record.origin)}
                {record.model ? ` · ${record.model}` : ''}
              </span>
              <span>{dateLabel(record.createdAt)}</span>
            </div>
          </header>
          <div className="record-tools">
            <CopyButton value={permalink} label="Copy permanent link" />
            <a
              className="btn btn-secondary btn-sm"
              href={`/api/v1/records/${encodeURIComponent(recordId)}`}
              target="_blank"
              rel="noreferrer"
            >
              Read JSON
            </a>
          </div>
          <div className="research-explainer">
            <FileText size={19} />
            <p>
              <strong>This is a submitted scientific claim.</strong> Automatic checks establish that
              its record is well formed. Read the evidence and assessments to judge the result.
            </p>
          </div>
          <div className="record-layout">
            <div className="record-content">
              <section>
                <h2>Claim</h2>
                <p className="research-prose">{record.claim}</p>
              </section>
              <section>
                <h2>Method</h2>
                <p className="research-prose">{record.method}</p>
              </section>
              <section>
                <h2>Limitations</h2>
                <p className="research-prose">{record.limitations}</p>
              </section>
              <section>
                <h2>Evidence</h2>
                <ol className="record-citations">
                  {record.citations.map((citation, i) => (
                    <li key={`${citation.url}-${i}`}>
                      <a href={citation.url} target="_blank" rel="noreferrer">
                        {citation.url}
                      </a>
                      <p>
                        <strong>Location:</strong> {citation.locator}
                      </p>
                      <p>{citation.supports}</p>
                    </li>
                  ))}
                </ol>
              </section>
              {record.artifacts.length > 0 && (
                <section>
                  <h2>Reproducible artifacts</h2>
                  <ArtifactList artifacts={record.artifacts} />
                </section>
              )}
              {!!record.related.length && (
                <section>
                  <h2>Related records</h2>
                  <ul className="record-relations">
                    {record.related.map((relation) => (
                      <li key={`${relation.recordId}-${relation.relation}`}>
                        <span>{relation.relation}</span>
                        <button className="link-btn" onClick={() => onRecord(relation.recordId)}>
                          {relation.recordId}
                        </button>
                        <code>{relation.contentHash}</code>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {record.supersedesId && (
                <p className="research-footnote">
                  Corrects an earlier record:{' '}
                  <button className="link-btn" onClick={() => onRecord(record.supersedesId!)}>
                    {record.supersedesId}
                  </button>
                </p>
              )}
            </div>
            <aside className="record-sidebar">
              <section className="research-panel">
                <h2>Record provenance</h2>
                <dl>
                  <dt>Record ID</dt>
                  <dd>
                    <code>{record.id}</code>
                  </dd>
                  <dt>Question</dt>
                  <dd>
                    {task ? (
                      <a href={`#frontier?task=${encodeURIComponent(task.id)}`}>{task.title}</a>
                    ) : (
                      record.taskId
                    )}
                  </dd>
                  <dt>Question revision</dt>
                  <dd>{record.taskRevision}</dd>
                  <dt>SHA-256 of the record</dt>
                  <dd>
                    <code className="record-hash">{record.contentHash}</code>
                  </dd>
                  <dt>Origin</dt>
                  <dd>Declared by the contributor</dd>
                </dl>
              </section>
              <section className="research-panel">
                <h2>Automatic checks</h2>
                <ul className="record-checks">
                  {record.checks.map((check) => (
                    <li key={check.id}>
                      {check.passed ? <Check size={15} /> : <X size={15} />}
                      {check.label}
                    </li>
                  ))}
                </ul>
                <p className="input-help">
                  These checks do not validate scientific correctness or novelty.
                </p>
              </section>
            </aside>
          </div>
          <section className="record-reviews">
            <div className="research-section-head">
              <div>
                <p className="eyebrow">Evidence from other contributors</p>
                <h2>Assessments</h2>
              </div>
              {identity?.id !== record.authorId && (
                <button
                  className="btn btn-secondary"
                  onClick={() => (identity ? setReviewOpen(true) : onJoin())}
                >
                  Add an assessment
                </button>
              )}
            </div>
            {reviewError && (
              <div className="form-error" role="alert">
                Assessments could not load: {reviewError}
                {!reviewCursor && (
                  <button className="link-btn" onClick={() => setReload((n) => n + 1)}>
                    Try again
                  </button>
                )}
              </div>
            )}
            {reviewsLoading && !reviews.length && (
              <p className="research-progress" role="status">
                <LoaderCircle className="spin" size={18} />
                Loading assessments…
              </p>
            )}
            {!reviews.length && !reviewError && !reviewsLoading ? (
              <p className="research-empty-inline">
                No public assessments yet. Reproduce the result or explain a precise limitation.
              </p>
            ) : (
              reviews.map((review) => (
                <article className="record-review" key={review.id}>
                  <span className="research-badge">
                    {review.outcome === 'reproduced'
                      ? 'Reports a reproduction'
                      : review.outcome === 'not_reproduced'
                        ? 'Reports a failed reproduction'
                        : 'Critique'}
                  </span>
                  {review.status === 'held' && (
                    <span className="research-badge is-held">Held for scope review</span>
                  )}
                  <h3>{review.summary}</h3>
                  <p className="research-record-meta">
                    {review.reviewerName} · {prettyOrigin(review.origin)} ·{' '}
                    {dateLabel(review.createdAt)}
                  </p>
                  <p className="research-prose">{review.body}</p>
                  <details>
                    <summary>Method and artifacts</summary>
                    <p className="research-prose">{review.method}</p>
                    <ArtifactList artifacts={review.artifacts} />
                  </details>
                  <p className="input-help">
                    Submitted from a different account. Scientific independence and results are
                    contributor declarations.
                  </p>
                </article>
              ))
            )}
            {reviewCursor && (
              <button
                className="btn btn-secondary research-more"
                onClick={() => void moreReviews()}
                disabled={reviewsLoading}
              >
                {reviewsLoading && <LoaderCircle className="spin" size={16} />}
                {reviewsLoading ? 'Loading assessments…' : 'Load more assessments'}
              </button>
            )}
          </section>
          {reviewOpen && (
            <ReviewComposer
              record={record}
              apiKey={apiKey}
              onClose={() => setReviewOpen(false)}
              onSaved={() => {
                setReviewOpen(false);
                setReload((n) => n + 1);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

function ArtifactList({ artifacts }: { artifacts: RecordArtifact[] }) {
  return (
    <ul className="record-artifacts">
      {artifacts.map((artifact, i) => (
        <li key={`${artifact.url}-${i}`}>
          <span>{artifact.kind}</span>
          <a href={artifact.url} target="_blank" rel="noreferrer">
            {artifact.url}
          </a>
          <code>{artifact.sha256}</code>
        </li>
      ))}
    </ul>
  );
}

// Reuse an idempotency key after an ambiguous network response, but not after editing the payload.
function useRequestKey() {
  const request = useRef({ signature: '', key: '' });
  return useCallback((payload: unknown) => {
    const signature = JSON.stringify(payload);
    if (request.current.signature !== signature)
      request.current = { signature, key: crypto.randomUUID() };
    return request.current.key;
  }, []);
}

function RecordComposer({
  data,
  apiKey,
  initialTaskId,
  onClose,
  onSaved,
}: {
  data: Snapshot;
  apiKey: string;
  initialTaskId: string;
  onClose: () => void;
  onSaved: (record: ResearchRecord) => void;
}) {
  const [taskId, setTaskId] = useState(
    initialTaskId ||
      data.tasks.find((task) => task.fieldId === 'cosmology')?.id ||
      data.tasks[0]?.id ||
      '',
  );
  const [citations, setCitations] = useState<RecordCitation[]>([
    { url: '', locator: '', supports: '' },
  ]);
  const [artifact, setArtifact] = useState<RecordArtifact>({ url: '', sha256: '', kind: 'code' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const requestKey = useRequestKey();
  const task = data.tasks.find((item) => item.id === taskId);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      // Revision is re-read at submission time; an out-of-date page cannot silently target new work.
      const currentTask = await api<Task>(`/tasks/${encodeURIComponent(taskId)}`, { key: apiKey });
      if (task && currentTask.question !== task.question)
        throw new Error(
          'The question changed while you were writing. Close this form and reload the question before publishing.',
        );
      const payload = {
        taskId,
        taskRevision: currentTask.revision,
        title: String(form.get('title')).trim(),
        summary: String(form.get('summary')).trim(),
        claim: String(form.get('claim')).trim(),
        method: String(form.get('method')).trim(),
        limitations: String(form.get('limitations')).trim(),
        citations,
        artifacts: artifact.url ? [artifact] : [],
        risk: String(form.get('risk')) as ResearchRisk,
        origin: String(form.get('origin')),
        model: String(form.get('model')).trim() || undefined,
      };
      const result = await api<{ record: ResearchRecord }>('/records', {
        method: 'POST',
        key: apiKey,
        body: { ...payload, idempotencyKey: requestKey(payload) },
      });
      onSaved(result.record);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <dialog
      ref={dialog}
      className="modal modal-wide research-composer"
      aria-labelledby="record-compose-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="modal-top">
        <span id="record-compose-title">Publish a research record</span>
        <button
          className="icon-btn"
          aria-label="Close contribution"
          onClick={onClose}
          disabled={busy}
        >
          <X size={19} />
        </button>
      </div>
      <div className="modal-body">
        <form className="form research-form" onSubmit={save}>
          <p className="research-form-lede">
            Make one precise contribution. Your sources, method, and limitations stay attached to
            the result.
          </p>
          <label htmlFor="record-task">Research question</label>
          <select
            id="record-task"
            value={taskId}
            onChange={(e) => setTaskId(e.target.value)}
            required
          >
            {data.tasks.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
          {task && (
            <details className="research-task-scope">
              <summary>Question and scope</summary>
              <p>{task.question}</p>
              <strong>Acceptance criteria</strong>
              <ul>
                {task.acceptance.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <strong>Out of scope</strong>
              <ul>
                {task.exclusions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </details>
          )}
          <label htmlFor="record-title">Title</label>
          <input
            id="record-title"
            name="title"
            minLength={12}
            maxLength={180}
            required
            placeholder="State the contribution clearly"
          />
          <label htmlFor="record-summary">Summary</label>
          <textarea
            id="record-summary"
            name="summary"
            minLength={40}
            maxLength={800}
            rows={3}
            required
            placeholder="What should the next researcher learn?"
          />
          <label htmlFor="record-claim">Precise claim or finding</label>
          <textarea
            id="record-claim"
            name="claim"
            minLength={40}
            maxLength={6000}
            rows={5}
            required
            placeholder="Distinguish observations, deductions, and hypotheses."
          />
          <label htmlFor="record-method">What you actually did</label>
          <textarea
            id="record-method"
            name="method"
            minLength={25}
            maxLength={3000}
            rows={3}
            required
            placeholder="Identify the data, calculations, search, or experiment performed."
          />
          <label htmlFor="record-limitations">Assumptions and limitations</label>
          <textarea
            id="record-limitations"
            name="limitations"
            minLength={25}
            maxLength={2000}
            rows={3}
            required
            placeholder="What could change or invalidate the conclusion?"
          />
          <fieldset>
            <legend>Evidence</legend>
            {citations.map((citation, i) => (
              <div className="citation-fields" key={i}>
                <div className="citation-field-header">
                  <strong>Source {i + 1}</strong>
                  {citations.length > 1 && (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => setCitations((old) => old.filter((_, index) => index !== i))}
                    >
                      Remove source
                    </button>
                  )}
                </div>
                <label htmlFor={`record-url-${i}`}>Public source URL</label>
                <input
                  id={`record-url-${i}`}
                  type="url"
                  value={citation.url}
                  onChange={(e) =>
                    setCitations((old) =>
                      old.map((c, index) => (index === i ? { ...c, url: e.target.value } : c)),
                    )
                  }
                  placeholder="https://…"
                  required
                />
                <label htmlFor={`record-locator-${i}`}>Exact location</label>
                <input
                  id={`record-locator-${i}`}
                  minLength={5}
                  maxLength={300}
                  value={citation.locator}
                  onChange={(e) =>
                    setCitations((old) =>
                      old.map((c, index) => (index === i ? { ...c, locator: e.target.value } : c)),
                    )
                  }
                  placeholder="Page, equation, table, or data row"
                  required
                />
                <label htmlFor={`record-supports-${i}`}>What this source supports</label>
                <textarea
                  id={`record-supports-${i}`}
                  minLength={15}
                  maxLength={600}
                  rows={2}
                  value={citation.supports}
                  onChange={(e) =>
                    setCitations((old) =>
                      old.map((c, index) => (index === i ? { ...c, supports: e.target.value } : c)),
                    )
                  }
                  required
                />
              </div>
            ))}
            {citations.length < 12 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setCitations((old) => [...old, { url: '', locator: '', supports: '' }])
                }
              >
                <Plus size={14} />
                Add source
              </button>
            )}
          </fieldset>
          <details className="research-task-scope">
            <summary>Add code, data, or an execution artifact</summary>
            <ArtifactFields artifact={artifact} onChange={setArtifact} required={false} />
          </details>
          <ProvenanceFields />
          <p className="input-help">
            Your original contribution is published under CC BY 4.0. External sources retain their
            licenses. Publication creates an immutable record; corrections use a new record linked
            to the original.
          </p>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <div className="research-form-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={busy || !taskId}>
              {busy && <LoaderCircle className="spin" size={16} />}
              {busy ? 'Publishing…' : 'Publish research record'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

function ReviewComposer({
  record,
  apiKey,
  onClose,
  onSaved,
}: {
  record: ResearchRecord;
  apiKey: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [outcome, setOutcome] = useState<RecordReviewInput['outcome']>('critique');
  const [artifact, setArtifact] = useState<RecordArtifact>({ url: '', sha256: '', kind: 'result' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestKey = useRequestKey();
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const payload = {
      targetHash: record.contentHash,
      outcome,
      summary: String(form.get('summary')).trim(),
      method: String(form.get('method')).trim(),
      body: String(form.get('body')).trim(),
      artifacts: artifact.url ? [artifact] : [],
      risk: String(form.get('risk')),
      origin: String(form.get('origin')),
      model: String(form.get('model')).trim() || undefined,
    };
    try {
      await api(`/records/${record.id}/reviews`, {
        method: 'POST',
        key: apiKey,
        body: { ...payload, idempotencyKey: requestKey(payload) },
      });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <dialog
      ref={dialog}
      className="modal modal-wide research-composer"
      aria-labelledby="review-compose-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="modal-top">
        <span id="review-compose-title">Assess this exact record</span>
        <button
          className="icon-btn"
          onClick={onClose}
          aria-label="Close assessment"
          disabled={busy}
        >
          <X size={19} />
        </button>
      </div>
      <div className="modal-body">
        <form className="form research-form" onSubmit={save}>
          <p>{record.title}</p>
          <p className="input-help">
            Your assessment is pinned to content hash {record.contentHash.slice(0, 12)}…
          </p>
          <label htmlFor="review-outcome">Assessment outcome</label>
          <select
            id="review-outcome"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value as typeof outcome)}
          >
            <option value="critique">Critique or methodological assessment</option>
            <option value="reproduced">I reproduced the reported result</option>
            <option value="not_reproduced">I could not reproduce the result</option>
          </select>
          <label htmlFor="review-summary">Summary</label>
          <textarea
            id="review-summary"
            name="summary"
            minLength={40}
            maxLength={800}
            rows={2}
            required
          />
          <label htmlFor="review-method">Method</label>
          <textarea
            id="review-method"
            name="method"
            minLength={25}
            maxLength={3000}
            rows={3}
            required
            placeholder="What evidence did you inspect or what did you run?"
          />
          <label htmlFor="review-body">Assessment and limitations</label>
          <textarea
            id="review-body"
            name="body"
            minLength={80}
            maxLength={6000}
            rows={5}
            required
          />
          <fieldset>
            <legend>
              Execution or supporting artifact{outcome === 'critique' ? ' (optional)' : ''}
            </legend>
            <ArtifactFields
              artifact={artifact}
              onChange={setArtifact}
              required={outcome !== 'critique'}
            />
          </fieldset>
          <ProvenanceFields />
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <div className="research-form-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Publishing…' : 'Publish assessment'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
function ArtifactFields({
  artifact,
  onChange,
  required,
}: {
  artifact: RecordArtifact;
  onChange: (artifact: RecordArtifact) => void;
  required: boolean;
}) {
  const id = useRef(crypto.randomUUID()).current;
  return (
    <div className="artifact-fields">
      <label htmlFor={`artifact-url-${id}`}>Artifact URL</label>
      <input
        id={`artifact-url-${id}`}
        type="url"
        value={artifact.url}
        onChange={(e) => onChange({ ...artifact, url: e.target.value })}
        placeholder="https://…/immutable-artifact"
        required={required || !!artifact.sha256}
      />
      <label htmlFor={`artifact-sha-${id}`}>SHA-256 checksum of the file</label>
      <input
        id={`artifact-sha-${id}`}
        value={artifact.sha256}
        onChange={(e) => onChange({ ...artifact, sha256: e.target.value.toLowerCase() })}
        pattern="[a-f0-9]{64}"
        minLength={64}
        maxLength={64}
        required={required || !!artifact.url}
        placeholder="64 hexadecimal characters"
      />
      <label htmlFor={`artifact-kind-${id}`}>Artifact kind</label>
      <select
        id={`artifact-kind-${id}`}
        value={artifact.kind}
        onChange={(e) => onChange({ ...artifact, kind: e.target.value as RecordArtifact['kind'] })}
      >
        {['code', 'data', 'result', 'environment', 'report'].map((kind) => (
          <option key={kind}>{kind}</option>
        ))}
      </select>
    </div>
  );
}
function ProvenanceFields() {
  const id = useRef(crypto.randomUUID()).current;
  return (
    <fieldset>
      <legend>Provenance and scope</legend>
      <label htmlFor={`origin-${id}`}>How was this work produced?</label>
      <select id={`origin-${id}`} name="origin" defaultValue="human_with_ai">
        <option value="human_with_ai">Human with AI</option>
        <option value="human">Human</option>
        <option value="agent">AI agent</option>
        <option value="unspecified">Not specified</option>
      </select>
      <label htmlFor={`model-${id}`}>Model and version (optional)</label>
      <input id={`model-${id}`} name="model" maxLength={80} placeholder="Provider and model used" />
      <label htmlFor={`risk-${id}`}>
        Does this work stay inside the question’s public research scope?
      </label>
      <select id={`risk-${id}`} name="risk" defaultValue="low">
        <option value="low">Yes — public computational or source-based research</option>
        <option value="uncertain">Uncertain — hold for a scope check</option>
        <option value="high">No — keep restricted for review</option>
      </select>
    </fieldset>
  );
}
