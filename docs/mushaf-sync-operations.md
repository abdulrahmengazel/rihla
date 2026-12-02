# Content Sync worker operations

Run a single long-lived Node.js 22 worker on a host with a private persistent volume. GitHub Pages and Netlify ephemeral function storage are not suitable for this filesystem adapter.

## Configuration
Inject QF_CLIENT_ID and QF_CLIENT_SECRET using the host secret manager. Set QF_SYNC_STORAGE_PATH to an absolute filename on the persistent volume, outside the web root and repository. Do not commit snapshots, tokens or credentials. Run as an unprivileged user with exclusive write access to the volume.

Start from the repository root:
```sh
node app/server/qf-sync-worker.mjs
```

The worker runs immediately, then hourly after success. Failure retries start at 30 seconds and cap at 15 minutes. Logs contain only outcome metadata. SIGTERM stops scheduling and waits for the active sync.

## Release gates
- Confirm provider terms permit the intended private storage and in-app presentation.
- Verify all unit and integration tests, then perform a live bootstrap and delta on a private volume.
- Restart the worker and verify checkpoint reuse. Test failed refresh and recovery.
- Confirm adequate request timeout and memory for the full official snapshot.
- Validate actual snapshot records and rendering against the existing reader; the store is not yet wired to the public page gateway.
- Use one worker per volume; the in-process lock is not distributed.
- Verify backup/restore and volume permissions. Atomic rename protects against partial writes, but directory fsync and power-loss durability are not yet guaranteed.
- No public raw snapshot endpoint, no public tokens, no production release before the existing release gates pass.

The worker is a deployment candidate, not an activated production service. Hosting selection and provisioning remain pending.
