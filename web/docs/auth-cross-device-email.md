# Cross-device teacher/parent email confirmation and teacher recovery

## Current fix and limits
The preview QA account was successfully created and its confirmation milestone was recorded even though an iPhone opening the link could not exchange the PKCE code. The browser that requested signup owns the verifier cookie; another device cannot complete the exchange. A missing verifier does not prove that the address is verified, so WKE presents a conditional sign-in message rather than asserting success. Older PKCE links still work in their originating browser. Recovery failure separately tells the user to request a fresh link and open that email in the requesting browser. Supabase error text is never copied to callback redirect URLs. Existing invitation activation via direct /auth/confirm and the legacy implicit setup bridge remain compatible.

## Separate hosted configuration change (not applied)
Supabase supports email templates using TokenHash with verifyOtp to establish a session without the originating PKCE verifier ([official email template guide](https://supabase.com/docs/guides/auth/auth-email-templates), [password authentication](https://supabase.com/docs/guides/auth/passwords)). WKE routes all self-service signup and reset requests to the existing configured /auth/callback?next=... entry point; the local patch adds bounded token_hash and purpose validation, safe redirects, and server-side OTP exchange with cookie persistence. This permits signup confirmation (type=email) and recovery (type=recovery) on a different browser. No change to authorization, approval, entitlements, account events or password policy.

Deploy compatible code to BOTH production and preview before changing the shared Supabase project's email templates. Separately obtain approval for the template edit, export the current templates for rollback, and verify all consumers of the shared project use the WKE callback with a next query param. Do not substitute these snippets into emails sent by other apps or into unrelated magic-link, change-email, or invitation templates. Review the current email templates, redirect allowlist, SMTP delivery, and existing hosted origin before editing. Retain the existing branded copy and change only the anchor for the designated template:

Confirm signup:
```html
<a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=email">Confirm email address</a>
```

Reset password:
```html
<a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=recovery">Reset password</a>
```

These examples depend on WKE's existing exact callback URL, which already contains a URL-encoded next parameter. Inspect a rendered synthetic email before use; if a caller supplies a redirect without a query string or is from a different application, do not apply these global templates until the caller is reviewed. Supabase project configuration remains unchanged in this patch. Links already issued with ConfirmationURL remain PKCE/legacy links and cannot be converted after issuance.

## Release verification
1. On a permitted synthetic account in the QA cohort only, check signup from a fresh browser, then confirm the new email from a different browser/device. Verify the actual Auth account and conversion milestone, not merely the UI. Verify next path and role and absence of unexpected production funnel rows.
2. Test same browser confirmation too, plus expired/reused/invalid token links, parent invitation confirmation and teacher recovery/set-password; check that recovery cannot be misused as a signup link. Use a synthetic account only. Do not expose token or password in chat or logs.
3. The direct token-hash GET follows Supabase's documented SSR flow. Email-link scanners can consume single-use links; before template publication, verify the actual mail system's link prefetch behavior. If needed, introduce an explicit confirmation form/POST before consuming OTP, or use a user-entered OTP. Secure reverse-proxy access logs must not retain auth query strings. Callback responses use no-store/no-referrer and clean redirect URLs, but hosting/access logs require separate configuration.
4. If a rollout fails, restore the saved email templates first; leave compatibility code in place for already issued email tokens until they expire. Do not roll back code ahead of template restoration.

No hosted configuration, migrations, email delivery, account mutation, or production promotion was performed as part of this local change.
