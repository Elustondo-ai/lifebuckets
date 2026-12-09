# Browser testing with Claude in Chrome

**Advice from 11 Operations**: set this up once, as part of every new environment's setup (alongside [page 20](20-push-to-deploy-runbook.md)). Then an agent can run the owner's hosted checks in the owner's own signed-in browser, and the owner only does the steps a machine can't.
**Proven on**: LifeBuckets Dev, 8 December 2026. Through Pablo's Chrome, the agent checked S006-AC17 (the avatar shows "P", and no email appears in the page text, labels or account menu) and the hidden case of S006-AC18 (no Assistant link while the Assistant is closed).

## What it is

Claude in Chrome is Anthropic's Chrome extension. It lets a Claude session (Claude Code, or the desktop app) open tabs in **the person's own Chrome**, read pages, click and run small read-only scripts. Because it uses that Chrome, it uses the person's existing sign-ins. The agent never sees or types a password.

## One-time setup (the human, about 2 minutes)

1. Open Chrome on the computer you'll test from.
2. Install the extension from the Chrome Web Store: https://chromewebstore.google.com/detail/fcoeoabgfenejglbffodgkkbkcdhcgfn
   - **Check that the publisher is Anthropic.** Lookalikes exist: on 8 December an "AI Sidebar — ChatGPT, Claude, Gemini" extension was installed by mistake. It is not Claude's and cannot connect.
3. Pin it: open the puzzle-piece Extensions menu and pin **Claude**. The icon is an orange asterisk.
4. Click the icon and sign in with **the same Claude account** as the session that will test.
5. Tell the agent "done". The agent runs `list_connected_browsers`, and should see one browser marked `inUse`.
6. Sign in to the app under test yourself, in that same Chrome (for example https://lifebuckets-dev.web.app with Google). The agent then works inside that signed-in session.

If the extension signs out after Chrome restarts, click its icon and sign in again.

## How the agent should use it

- Use the **Chrome tools** only when the person's own sign-in is needed. For public pages, the built-in browser or `curl` is enough.
- Work in **its own new tab**. Don't touch the person's other tabs, and **close the tab** when finished.
- **Never enter a password**, one-time code or key, and never pass a CAPTCHA. If a sign-in page appears, ask the human to sign in, then continue.
- Prefer **reading** over clicking: page text, accessibility labels, and a small script that counts things. For example, "emails in text: 0". Use screenshots only to show the human.
- Never change data unless the human asked for that exact change. Opening and closing a menu is fine. Changing a color, linking a tracker or "Close day" needs the human's go-ahead.
- Report results with masked identifiers. Don't copy emails, user IDs or sheet IDs into documents.

## What it can and can't check (LifeBuckets)

| Check | Agent through Chrome | Human |
| --- | --- | --- |
| The page loads, the map shows, the open day is right | ✅ | |
| Avatar initial; no email in text, titles, labels or menus (S006-AC17) | ✅ | |
| Assistant link hidden or shown for this user (S006-AC18) | ✅ | |
| Link screen: numbered steps, share address shown once (S006-AC16) | ✅ (first visit) | refused-link case only if they agree to try a bad link |
| Change a color and see it in the sheet (S007-AC07) | only with the human's go-ahead | look at the sheet |
| Offline: turn Wi-Fi off, reload, map opens; Assistant link hides | ❌ can't turn off Wi-Fi | ✅ |
| Update: reload one tab while another stays open (S006-AC19) | ✅ after a new release | |
| Google sign-in, fingerprint, passkeys | ❌ never | ✅ |

## A reusable check script

The agent can run this script in the app's tab. It only reads the page.

```js
for (let i = 0; i < 20 && /Loading/.test(document.body.innerText); i++) await new Promise(r => setTimeout(r, 1000));
const txt = document.body.innerText, emailRe = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g;
const attrs = [...document.querySelectorAll('*')].flatMap(e => ['title', 'aria-label', 'alt'].map(a => e.getAttribute(a)).filter(Boolean));
({
  assistantLink: [...document.querySelectorAll('a')].some(a => /assistant/i.test(a.href + a.innerText)),
  emailsInText: (txt.match(emailRe) || []).filter(e => !e.endsWith('gserviceaccount.com')).length,
  emailsInAttrs: attrs.filter(a => emailRe.test(a)).length,
  online: navigator.onLine,
})
```

The share address on the link screen is a service account, not a person, so it is excluded from the count.

## Turning it off

Click the extension icon and sign out, or disable it at `chrome://extensions`. Nothing in the project depends on it.

## Record for LifeBuckets (8 December 2026)

| Item | Result |
| --- | --- |
| Paired browser | Pablo's Chrome on macOS, one browser, `inUse` |
| S006-AC17 | PASS on dev: avatar "P" (label "Account"); 0 emails in text, labels or the account menu |
| S006-AC18, hidden case | PASS on dev: no Assistant link while the Assistant is closed |
| Still open | offline reload and the Assistant link hiding (Pablo); the Assistant link showing after the owner step; S006-AC19 after the next push to `dev` |
