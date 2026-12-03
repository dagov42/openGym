# Machine codes, mTLS and custom Coach headers

Status: agreed 2026-12-03 for the second upstream port echelon. Not implemented.
Upstream: PR #1523, issues #1686 and #1292.

## A. Link an exercise to a machine's QR/NFC code

- A user can link a code (QR or NFC) to an exercise in their own equipment/gym context.
- Scanning in a workout opens the linked exercise or the correct machine setup, never a public
  redirect; a code with no link explains that and offers to link it.
- Links are device/account data, optional, and can be removed. No scanning of third-party APIs.
- Existing NFC tag support and camera permissions are reused; denials fail with a clear message.

Corner cases: duplicate code, code for deleted exercise, multiple gyms, same machine at two gyms,
camera not available, NFC disabled, malformed URL, privacy (no upload of code content).

## B. mTLS / client certificate on Android

- Optional client certificate for a self-hosted server, configured in the same place as the
  server URL; Android WebView/network stack uses it for API and page requests.
- Certificate failures say which check failed; no bypass on failure.
- Smartphone-only; server config is not changed; no telemetry.

Corner cases: wrong alias/password, expired cert, server cert chain, PIN change, WebView vs
native fetch, app update, backup/restore (secrets never exported), revoke.

## C. Custom HTTP headers for OpenAI-compatible Coach endpoints

- Optional headers (name/value) for a custom Coach endpoint, stored locally/sealed like the API
  key, never in logs or sync.
- Applied only to Coach requests to that endpoint; no headers on arbitrary URLs.
- Empty/duplicate names, forbidden headers (Host/Content-Length), proxy/Self-host base URL.
- Failure to apply is visible; no fallback to an unauthenticated request.

Corner cases: header secret redaction, network error, endpoint change, backup/export, two devices,
header values with newlines, token rotation, self-host proxy.

## Impact and tests

- Native Android certificate/WebView config, server URL UI, NFC/QR plugin, Coach config and request
  builder, backup exclusion.
- Tests: code mapping/removal, malformed input, cert success/failure, header redaction/application,
  no secret in logs/backups.
