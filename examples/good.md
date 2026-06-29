# Batch job API

Long-running imports and exports run as asynchronous batch jobs. Creating a job returns `202 Accepted` with a `job_id` and `status_url`.

## Create job

```bash
curl -X POST https://api.example.com/v1/batch_jobs \
  -H 'Authorization: Bearer TOKEN' \
  -H 'Idempotency-Key: import-2026-06-29' \
  -H 'Content-Type: application/json' \
  -d '{"type":"customer_import","input_url":"https://example.com/customers.csv"}'
```

Response:

```json
{
  "job_id": "job_123",
  "status": "queued",
  "status_url": "/v1/batch_jobs/job_123"
}
```

## Status machine and polling

Poll `GET /v1/batch_jobs/{job_id}`. States are `queued`, `processing`, `completed`, `failed`, `canceled`, and `expired`.

```json
{
  "job_id": "job_123",
  "status": "processing",
  "progress": 72,
  "processed_count": 720,
  "total_count": 1000,
  "succeeded_count": 700,
  "failed_count": 20
}
```

## Cancel job

`DELETE /v1/batch_jobs/{job_id}` cancels jobs in `queued` or `processing`. Completed and failed jobs cannot be canceled.

## Retry and idempotency

Use `Idempotency-Key` when creating jobs. Retrying the same key returns the existing job instead of creating a duplicate. Poll with exponential backoff and respect `429` rate limits.

## Results and per-item errors

Completed jobs expose a signed `result_url` with JSONL or CSV output. Failed rows are available in `error_file_url` with row index, field, code, and message.

## Expiry and retention

Job metadata is kept for 30 days. Result and error files expire after 7 days and are served through signed URLs.

## Webhooks and limits

Subscribe to `job.completed` and `job.failed` webhooks for completion notifications. Accounts can run 5 jobs concurrently and create 100 jobs per hour. The `batch_jobs:write` scope is required.
