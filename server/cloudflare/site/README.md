# KC at https://kc-app.pages.dev

Cloudflare Pages project `kc-app` holding only `_worker.js`. It serves KC at the root of
kc-app.pages.dev by reading the GitHub Pages copy, so every merge to main is live here
with no redeploy. It also serves `/.well-known/assetlinks.json` for the Android app
(package com.keychat.kc), so the app opens full screen.

Redeploy only when `_worker.js` changes (the token needs Cloudflare Pages Edit):

    curl -X POST "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT/pages/projects/kc-app/deployments" \
      -F "manifest={}" -F "branch=main" -F "_worker.js=@_worker.js;filename=_worker.js;type=application/javascript+module"
