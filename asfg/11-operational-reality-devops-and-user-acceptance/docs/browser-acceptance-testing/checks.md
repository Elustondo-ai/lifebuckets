# Browser acceptance testing: what to check and record

Part of [browser acceptance testing](README.md), which explains the setup, the questions and the agent's rules.

## What fits and what doesn't

| Kind of check | Agent through Chrome | Owner |
| --- | --- | --- |
| Page loads, correct content, labels, empty and error states | ✅ | |
| Privacy checks: no email or ID in text, titles, labels or menus | ✅ | |
| Feature visible only to some users (owner-only links, roles) | ✅ | |
| One real write that proves the whole path | with the owner's go-ahead | confirm where it was stored |
| Reload or update across tabs after a new release | ✅ | |
| Offline behaviour (Wi-Fi off) | ❌ | ✅ |
| Sign-in, passkeys, fingerprint, 2FA | ❌ never | ✅ |
| Phone-specific behaviour | ❌ | ✅ |

## Reusable read-only check script

```js
for (let i = 0; i < 20 && /Loading/i.test(document.body.innerText); i++) await new Promise(r => setTimeout(r, 1000));
const txt = document.body.innerText, emailRe = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g;
const attrs = [...document.querySelectorAll('*')].flatMap(e => ['title', 'aria-label', 'alt'].map(a => e.getAttribute(a)).filter(Boolean));
({
  emailsInText: (txt.match(emailRe) || []).filter(e => !e.endsWith('gserviceaccount.com')).length,
  emailsInAttrs: attrs.filter(a => emailRe.test(a)).length,
  online: navigator.onLine,
})
```

Add app-specific checks, such as whether a given link is present. Exclude addresses that are meant to be shown, such as a service account to share with.

## What to record

- Date, environment, release, and the paired browser (described generally, for example "owner's Chrome on macOS").
- Each criterion: PASS, FAIL or UNVERIFIED; how it was checked (agent or owner); short evidence (counts, labels).
- What the owner still has to do, as a short list they can do in a minute.

## Turning it off

Sign out from the extension icon, or disable it at `chrome://extensions`. Nothing in the project depends on it.
