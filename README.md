# api-batch-job-doctor

A zero-dependency CLI that audits asynchronous batch job API documentation.

It catches gaps around job creation, `202 Accepted`, status polling, state machines, progress fields, cancellation, retries, idempotency, result downloads, per-item errors, retention/expiry, webhooks, limits, examples, and permissions.

## Quickstart

```bash
npx api-batch-job-doctor docs/jobs.md
```

## Usage

```text
api-batch-job-doctor <file.md|openapi.yaml> [--min-score 80] [--json] [--expect-fail]
```

## Checks

- job creation endpoint and 202 response
- status polling endpoint
- job state machine
- progress fields
- cancellation behavior
- retry/idempotency behavior
- result download/output
- per-item errors
- expiry/retention
- webhooks/events
- limits/concurrency/rate limits
- concrete examples
- auth/permissions

## CI usage

```yaml
- name: Audit batch job docs
  run: npx api-batch-job-doctor docs/jobs.md --min-score 85
```

## Examples

```bash
node bin/api-batch-job-doctor.js examples/good.md --min-score 90
node bin/api-batch-job-doctor.js examples/bad.md --min-score 90 --expect-fail
```

## Exit codes

| Code | Meaning |
|---:|---|
| 0 | Score met the threshold. |
| 1 | Score was below the threshold. |
| 2 | Missing file, invalid option, or unreadable file. |

## Development

```bash
npm test
npm run check
```

## License

MIT
