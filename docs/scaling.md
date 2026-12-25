# Image processing capacity and admission

All ten image POST routes acquire a shared, per-process FIFO slot before parsing
the upload. The default is 2 active requests, 8 waiting, and 15 seconds maximum
queue wait. Each browser batch still sends at most 25 files per chunk sequentially.
The queue releases the slot only after the handler finishes; pending client
cancellations are removed. It bounds processing concurrency, not total platform
network buffers or the memory of individual very large images.

## HTTP contract

Successful responses, upload fields and download formats are unchanged. When
the processing queue is full or an upload cannot be admitted before the waiting
deadline, the API returns HTTP 503, `Retry-After: 3`, and the ordinary JSON
error envelope with code `QUEUE_FULL` or `QUEUE_TIMEOUT`. A request cancelled
before admission returns 408 if the connection remains open. Retry is user
controlled; there is no automatic replay of potentially expensive uploads.

## Self-hosting

The default Docker Compose file remains single instance. The optional
`docker compose -f docker-compose.scaled.yml up --build -d` starts two
independent workers behind an NGINX least-connections reverse proxy, bound
to localhost by default. Pick a different host port if 3000 is in use.
Configure a public TLS reverse proxy separately when deploying remotely.
The sample uses 2 GB per worker; tune input size and concurrency against
representative image sizes and memory measurements before a public release.
The proxy limit (70 MiB total multipart payload) must agree with your upload
policy; it does not guarantee two 64 MiB files fit in one request.

Vercel handles routing and autoscaling itself; the Compose gateway is for
self-hosting only. Its function payload and duration constraints still apply.

## Durable background jobs (separate architecture)

This queue is in-memory and synchronous; it does not survive a process restart
or guarantee completion when the browser closes. Redis alone does not solve
large uploads: a durable asynchronous system needs private temporary object
storage for source/results, scoped job ownership, expiration/deletion, a
persistent Redis or managed queue, idempotent job IDs, worker leases, bounded
retry, and a polling/download API. Do not enqueue raw image bytes in Redis.
Implementing that mode changes the current no-permanent-image-storage privacy
model; provision isolated infrastructure and agree on retention before enabling
it. No external service, paid instance or durable data store is enabled by this
change.
