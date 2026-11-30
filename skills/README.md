# KEY CHAT Skills & Resources Centre

## Purpose

This release adds a local discovery catalogue for selected skills.sh and FMHY resources. It is a curated index, not a third-party package installer.

## What it does

- Searches and filters a checked-in JSON catalogue.
- Displays provenance, source repository, category and review status.
- Opens external sources only after a user click.
- Saves and removes resource references in this browser's localStorage.
- Keeps catalogue JSON in the service-worker precache for offline browsing.

## What it does not do

- It does not fetch third-party skill files.
- It does not install npm packages, binaries, models or browser extensions.
- It does not run shell commands, scripts, MCP servers or agents.
- It does not grant filesystem, process, credential or network permissions.
- It does not claim a resource is safe because it appears in a directory.

## Approval and security

See [policy.json](policy.json). All entries are references only. A saved entry is metadata in local browser storage, not an installed skill. Actual import and execution require a separate implementation with licence review, source pinning, dependency scanning, permission manifests, sandboxing, tests and explicit owner approval.

## Data handling

The catalogue is served from this repository and cached by the existing service worker. Saved references remain in the current browser profile under `keychat.skills-resource-centre.v1`. No chat content, provider keys or credentials are read or transmitted by this feature.

## Updating the catalogue

Edit `catalog.json`, validate unique IDs and HTTPS source links with:

```sh
node .github/kc-tools-test.cjs
```

Do not add executable payloads to this catalogue.
