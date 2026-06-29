const CHECKS = [
  { id: 'job-creation', points: 9, message: 'Documents job creation endpoint and 202 response.', test: t => /(POST\s+\/|create job|job creation|202 Accepted|job_id|operation_id)/i.test(t) },
  { id: 'status-endpoint', points: 9, message: 'Documents status polling endpoint.', test: t => /(GET\s+.*job|status endpoint|poll|polling|job status|status_url)/i.test(t) },
  { id: 'status-machine', points: 10, message: 'Explains job status state machine.', test: t => /(queued|pending|running|processing|succeeded|completed|failed|canceled|cancelled|expired)/i.test(t) && /(status|state)/i.test(t) },
  { id: 'progress', points: 7, message: 'Shows progress fields.', test: t => /(progress|percent|processed_count|total_count|succeeded_count|failed_count|estimate|ETA)/i.test(t) },
  { id: 'cancel', points: 8, message: 'Documents cancellation/abort behavior.', test: t => /(cancel|cancellation|abort|DELETE\s+.*job|cancel endpoint|cannot cancel)/i.test(t) },
  { id: 'retry-idempotency', points: 8, message: 'Explains retry/idempotency behavior.', test: t => /(retry|idempotency|Idempotency-Key|duplicate|retry safe|dedupe|backoff)/i.test(t) },
  { id: 'result-download', points: 8, message: 'Documents result output/download.', test: t => /(result|download|output|result_url|artifact|CSV|JSONL|expires|signed URL)/i.test(t) },
  { id: 'per-item-errors', points: 8, message: 'Shows per-item errors/failures.', test: t => /(per-item|row|line|index|failed_items|errors|failure details|error file)/i.test(t) },
  { id: 'expiry-retention', points: 7, message: 'States retention/expiry for jobs/results.', test: t => /(expires|expiry|retention|kept for|\d+ days|deleted after|TTL)/i.test(t) },
  { id: 'webhooks', points: 7, message: 'Mentions completion webhooks/events.', test: t => /(webhook|event|callback|job.completed|job.failed|notification)/i.test(t) },
  { id: 'limits-rate', points: 7, message: 'Documents limits, concurrency, and rate limits.', test: t => /(limit|maximum|max\b|concurrency|parallel|rate limit|429|quota)/i.test(t) },
  { id: 'examples', points: 9, message: 'Includes concrete request/response examples.', test: t => /(curl|POST\s+\/|GET\s+\/|```json|```http|```bash)/i.test(t) && /(job_id|status|result|queued|completed)/i.test(t) },
  { id: 'auth-permissions', points: 3, message: 'Mentions auth/permissions.', test: t => /(Authorization|Bearer|permission|scope|role|auth)/i.test(t) }
];

export function parseArgs(argv) {
  const options = { file: '', minScore: 80, json: false, help: false, expectFail: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--expect-fail') options.expectFail = true;
    else if (arg === '--min-score') {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('--min-score must be 0-100');
      options.minScore = n;
    } else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

export function auditBatchJobDocs(documentText, options = {}) {
  const text = String(documentText || '');
  const checks = CHECKS.map(c => ({ id: c.id, points: c.points, passed: c.test(text), message: c.message }));
  const earned = checks.filter(c => c.passed).reduce((s, c) => s + c.points, 0);
  const possible = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / possible) * 100);
  const warnings = buildWarnings(text);
  return {
    score,
    minScore: options.minScore ?? 80,
    passed: score >= (options.minScore ?? 80),
    earned,
    possible,
    checks,
    warnings,
    recommendations: checks.filter(c => !c.passed).map(c => recommendationFor(c.id))
  };
}

function buildWarnings(text) {
  const warnings = [];
  if (/(job|batch|async)/i.test(text) && !/(status endpoint|poll|webhook|callback)/i.test(text)) warnings.push('Async job docs should document polling or webhook completion.');
  if (/(retry|re-submit|resubmit)/i.test(text) && !/(idempotency|duplicate|dedupe)/i.test(text)) warnings.push('Retrying job creation needs idempotency/duplicate behavior.');
  if (/(result|download|artifact)/i.test(text) && !/(expires|retention|signed URL|TTL)/i.test(text)) warnings.push('Result download docs should state expiry/retention.');
  return warnings;
}

function recommendationFor(id) {
  return {
    'job-creation': 'Document job creation endpoint and 202/job_id response.',
    'status-endpoint': 'Document status polling endpoint and status_url.',
    'status-machine': 'List states such as queued, processing, completed, failed, canceled, expired.',
    progress: 'Show progress fields like processed_count, total_count, percent, and failed_count.',
    cancel: 'Explain cancel/abort endpoint and which states are cancelable.',
    'retry-idempotency': 'Explain retries, backoff, Idempotency-Key, and duplicate job behavior.',
    'result-download': 'Document result files, result_url, artifacts, and formats.',
    'per-item-errors': 'Show per-row/per-item error details and error files.',
    'expiry-retention': 'State job/result retention and expiry windows.',
    webhooks: 'Mention job.completed/job.failed webhooks or events.',
    'limits-rate': 'Publish max jobs, concurrency, payload size, quotas, and 429 behavior.',
    examples: 'Add curl/JSON examples for create, poll, cancel, and results.',
    'auth-permissions': 'Mention scopes/permissions required for jobs.'
  }[id] || `Improve ${id}.`;
}

export function formatReport(report) {
  const lines = [`${report.passed ? '✅' : '❌'} api-batch-job-doctor score: ${report.score}/100 (minimum ${report.minScore})`, ''];
  for (const c of report.checks) lines.push(`${c.passed ? '✅' : '❌'} ${c.id} (+${c.points}) — ${c.message}`);
  if (report.warnings.length) lines.push('', 'Warnings:', ...report.warnings.map(w => `- ${w}`));
  if (report.recommendations.length) lines.push('', 'Recommendations:', ...report.recommendations.map(r => `- ${r}`));
  return lines.join('\n');
}
