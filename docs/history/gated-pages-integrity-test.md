# Gated pages integrity test (GO-WDF BidRadar follow-up)

Branch: labs/gowdf-bidradar-gate-guard. Baseline: 0f556c9e0ec62294e5c00296f6fa9617208d49ab.
Division: infrastructure-construction. Product: GO-WDF BidRadar (/gowdf/bidradar); the check also reads the other GO-W gate pages read-only. Lifecycle: active lab. Visibility: noindex review (public URL behind a client-side gate). Data mode: none (test reads public files only; no password, no decryption). Change type: shared capability (test only).

Why: BidRadar PRs #526-#540 shipped as one-line ciphertext changes. Their verification (crypto roundtrip, jsdom harness, plaintext grep, private-content scan) ran outside the repo, so a non-author reviewer could not reproduce any of it. This test is the part that can run in CI on the public file alone.

What it checks, on every page under public/ with a GO-W payload (16 today): envelope v1, PBKDF2 >= 310,000 iterations, 16-byte salt, 12-byte IV, non-empty GCM ciphertext, PBKDF2-SHA-256 + AES-GCM in the unlock script, noindex/nofollow; no salt or IV reused across pages; and on the generic "Restricted" gate screens, a readable shell under 8 KB with no dollar figures, EPIN-shaped numbers, C547B, PASSPort, WDF or "pursuit" text outside the ciphertext.

CI: the Governance Check workflow runs `npx vitest run tests/unit/gate` (gate tests only; the full suite has known baseline failures, so it is not run).

Verification: vitest 33/33 on the current tree; mutation check (dollar figure and C547B put into the BidRadar gate's readable text) fails the leak test as expected; file restored.

Known risks this test cannot cover: the gate is client-side only and takes a short numeric PIN, so the ciphertext in this public repo (including earlier versions in git history) is open to offline guessing; the app inside the ciphertext stays unreviewable without the build source and harness in the repo.

Next recommended task: owner decision on containment for gated content in this public repo; move the BidRadar build script and harness into the repo (minus secrets) so CI can rebuild and test it.
