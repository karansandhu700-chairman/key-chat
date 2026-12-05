# KC customers: one-time setup (about 10 minutes)

Everything runs in your own Google account: your Google Sheet is the customer list, and Apps Script is the server. No other company, no cost.

## 1. The sheet and the server
1. Open sheets.google.com and create a blank sheet named **KC customers**.
2. Menu **Extensions > Apps Script**. Delete what is there and paste the whole of `server/kc-customers.gs` from this repo. Save.
3. Left bar **Project Settings** (gear) > **Script properties** > add:
   - `OWNER_EMAIL`: your Gmail address (only this account can see customers and the PDF).
   - `GOOGLE_CLIENT_ID`: fill in after step 2 below.
4. Back in the editor, choose the function `setup` and press **Run**. Allow the permissions (Sheets, send email, external requests). It creates the header row and the daily 8 am PDF email.
5. **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and copy the **Web app URL** (ends in `/exec`).

## 2. Google sign-in button
1. Open console.cloud.google.com, create a project named **KC**.
2. **APIs & Services > OAuth consent screen**: External, app name KC, your email, Publish.
3. **Credentials > Create credentials > OAuth client ID** > Web application.
   Authorized JavaScript origins: `https://karansandhu700-chairman.github.io`
4. Copy the **Client ID** (ends in `.apps.googleusercontent.com`) and put it in the `GOOGLE_CLIENT_ID` script property.

## 3. Switch it on
Send the Web app URL and the Client ID to Claude. They go into `CFG` at the top of `account.js`. From then on:
- every user signs in (Google, or a 6-digit code by email) before using KC;
- each sign-in adds or updates a row: email, name, country, language, time zone, signed up, last active, plan, Pro until;
- in KC's menu, **Customers** (your account only) shows the list and **Download PDF**;
- every morning you get an email with the PDF of all customers.

Email codes are limited to about 100 a day on a normal Gmail account; Google sign-in has no limit.
If you change the script later, use **Deploy > Manage deployments > Edit > New version** so the URL stays the same.
