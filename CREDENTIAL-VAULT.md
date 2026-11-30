# Key Chat encrypted credential vault

## Scope

This branch adds a browser-local encrypted vault for:
- Provider API keys in the main application state.
- Relay bearer token.
- Workspace GitHub token.
- Connector bearer tokens.
- Device-sync bearer token.

Chat history and other non-credential application data remain in the existing application store. The vault does not encrypt chat history.

## Cryptography and storage

- Credential payload encryption: AES-256-GCM.
- Key derivation: PBKDF2 with SHA-256, 310,000 iterations and a random 128-bit salt.
- Fresh random 96-bit IV per encryption operation.
- Web Crypto API; requires a secure context (HTTPS or localhost).
- Encrypted record stored in the existing `keychat` IndexedDB database under a separate key. A localStorage encrypted-record fallback is used only if IndexedDB cannot be opened.
- No server, remote key service, paid dependency, or network call is introduced by the vault.

## First-run migration

1. The vault script loads before the main application script.
2. Existing credentials are loaded from the app's current storage path.
3. When credentials exist and no vault exists, the user creates and confirms a password (minimum 12 characters).
4. The candidate payload is encrypted, decrypted for verification, written, read back and decrypted again.
5. Only after successful verification does the app redact credentials from the normal application and connector/sync localStorage records.
6. If creation, unlock, encryption, or read-back verification fails, the migration path aborts and does not intentionally clear the original credential stores.
7. Existing encrypted records are merged without replacing saved secrets with blank values during session-only credential mode.

## Normal use

- The vault is unlocked on app startup when an encrypted vault record exists.
- Credentials are restored into application memory after successful unlock.
- Normal persistence writes redacted credential fields to the pre-existing application stores.
- The Security settings page provides create, unlock, lock, encrypted backup export, and encrypted backup restore controls.
- Connector and sync credentials are restored before the premium tools UI mounts and are written back through the same vault.

## Backup and recovery

Export the encrypted vault backup from Settings → Security and store it somewhere private. The backup contains the encrypted record, not the plaintext credential payload. Restore requires the password used for that backup. A lost vault password cannot be recovered by the application; restore from a backup whose password is known or re-enter provider credentials.

## Security limitations

- This protects credentials at rest in browser storage. It does not protect credentials while the vault is unlocked.
- Malicious JavaScript executing in the app origin, browser extensions with sufficient access, compromised devices, or physical access to an unlocked session may access credentials.
- This is not end-to-end encryption for chats or sync traffic. HTTPS protects transport but does not make a remote sync endpoint trustworthy.
- The vault password is not a recovery key and is not sent to a server.
- Browser storage can be cleared by the user, browser, or device. Keep an encrypted backup.
- No claim of penetration-test certification or cross-browser runtime verification is made by this change.

## Verification status

Static source checks confirm the intended script order, credential redaction call sites, connector/sync migration call sites, service-worker precache entry, cryptographic parameters, and encrypted read-back checks. A browser/device runtime migration test is still required before production use.
