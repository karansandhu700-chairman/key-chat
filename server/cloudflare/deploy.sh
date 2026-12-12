#!/usr/bin/env bash
# Publishes KC accounts to the owner's Cloudflare account through the Cloudflare API.
# Needs an API token with Workers Scripts Edit + D1 Edit (sent by the environment's proxy,
# or set CF_TOKEN). Secrets come from the environment at run time and are never written to the repo:
#   OWNER_EMAIL=you@example.com ./deploy.sh
#   Optional: GOOGLE_CLIENT_ID=... STRIPE_SECRET=sk_... STRIPE_WEBHOOK=whsec_... LIC_PRIVATE_KEY='{"kty":...}'
set -euo pipefail
cd "$(dirname "$0")"
A="${CF_ACCOUNT:-e753ad62fe5d3cc739f72a71e5e71e6d}"
DB="${CF_D1:-e59b15c0-27d8-45b1-a944-7ee4fa576ef5}"
NAME="${CF_WORKER:-kc-accounts}"
ORIGINS="${ORIGINS:-https://kc-app.pages.dev,https://karansandhu700-chairman.github.io}"
API="https://api.cloudflare.com/client/v4/accounts/$A"
AUTH=(); [ -n "${CF_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer $CF_TOKEN")
: "${OWNER_EMAIL:?set OWNER_EMAIL}"
SECRET="${SECRET:-$(head -c 32 /dev/urandom | base64 | tr -d '=+/')}"
META=$(python3 - "$DB" "$ORIGINS" "${GOOGLE_CLIENT_ID:-}" <<'PY'
import json,sys
db,origins,cid=sys.argv[1:4]
print(json.dumps({"main_module":"worker.js","compatibility_date":"2026-11-01","keep_bindings":["secret_text"],
 "bindings":[{"type":"d1","name":"DB","id":db},{"type":"plain_text","name":"ORIGINS","text":origins},{"type":"plain_text","name":"GOOGLE_CLIENT_ID","text":cid},{"type":"ai","name":"AI"}]}))
PY
)
curl -fsS "${AUTH[@]}" -X PUT "$API/workers/scripts/$NAME" -F "metadata=$META;type=application/json" -F "worker.js=@worker.js;type=application/javascript+module" >/dev/null
SECRETS="SECRET:$SECRET OWNER_EMAIL:$OWNER_EMAIL"
[ -n "${STRIPE_SECRET:-}" ] && SECRETS="$SECRETS STRIPE_SECRET:$STRIPE_SECRET"
[ -n "${STRIPE_WEBHOOK:-}" ] && SECRETS="$SECRETS STRIPE_WEBHOOK:$STRIPE_WEBHOOK"
[ -n "${LIC_PRIVATE_KEY:-}" ] && SECRETS="$SECRETS LIC_PRIVATE_KEY:$LIC_PRIVATE_KEY"
EXISTING=$(curl -sS "${AUTH[@]}" "$API/workers/scripts/$NAME/secrets" 2>/dev/null || echo "")
for kv in $SECRETS; do
  k="${kv%%:*}"; v="${kv#*:}"
  if [ "$k" = SECRET ] && echo "$EXISTING" | grep -q '"SECRET"'; then continue; fi
  curl -fsS "${AUTH[@]}" -X PUT "$API/workers/scripts/$NAME/secrets" -H "Content-Type: application/json" \
    -d "$(python3 -c 'import json,sys;print(json.dumps({"name":sys.argv[1],"text":sys.argv[2],"type":"secret_text"}))' "$k" "$v")" >/dev/null
done
SUB=$(curl -sS "${AUTH[@]}" "$API/workers/subdomain" | python3 -c 'import json,sys;print((json.load(sys.stdin).get("result") or {}).get("subdomain") or "")')
if [ -z "$SUB" ]; then  # first Worker on this account: claim a workers.dev name
  SUB="kc-$(head -c 4 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  curl -fsS "${AUTH[@]}" -X PUT "$API/workers/subdomain" -H "Content-Type: application/json" -d "{\"subdomain\":\"$SUB\"}" >/dev/null
fi
curl -fsS "${AUTH[@]}" -X POST "$API/workers/scripts/$NAME/subdomain" -H "Content-Type: application/json" -d '{"enabled":true}' >/dev/null
echo "https://$NAME.$SUB.workers.dev"
