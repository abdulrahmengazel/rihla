-- Apply explicitly using the private database owner; never from public requests.
CREATE TABLE IF NOT EXISTS rihla_push_enrollment (
 hash bytea PRIMARY KEY,
 expires bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS rihla_push_devices (
 id text PRIMARY KEY,
 token_hash bytea NOT NULL,
 endpoint_hash bytea UNIQUE NOT NULL,
 subscription jsonb NOT NULL,
 expires bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS rihla_push_events (
 device text NOT NULL REFERENCES rihla_push_devices(id) ON DELETE CASCADE,
 id text NOT NULL,
 at bigint NOT NULL,
 expires bigint NOT NULL,
 payload jsonb NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','claimed','sent','failed')),
 PRIMARY KEY(device,id),
 CHECK (expires>at)
);
CREATE INDEX IF NOT EXISTS rihla_push_events_due ON rihla_push_events(at) WHERE status='pending';
CREATE INDEX IF NOT EXISTS rihla_push_devices_expiry ON rihla_push_devices(expires);
CREATE INDEX IF NOT EXISTS rihla_push_enrollment_expiry ON rihla_push_enrollment(expires);

-- Additive migration; legacy invitations and device credentials remain valid.
CREATE TABLE IF NOT EXISTS rihla_push_challenges (
 id text PRIMARY KEY,
 endpoint_hash bytea NOT NULL,
 subscription_hash bytea NOT NULL,
 proof_hash bytea NOT NULL,
 created bigint NOT NULL,
 used boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS rihla_push_challenges_created ON rihla_push_challenges(created);
CREATE INDEX IF NOT EXISTS rihla_push_challenges_endpoint ON rihla_push_challenges(endpoint_hash,created);

-- Self-enrolled devices have a durable per-device dispatch budget.
ALTER TABLE rihla_push_devices ADD COLUMN IF NOT EXISTS self_enrolled boolean NOT NULL DEFAULT false;
ALTER TABLE rihla_push_devices ADD COLUMN IF NOT EXISTS last_claim bigint;
