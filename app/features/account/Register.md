# Register and Log in

[Source: Register.tsx](Register.tsx) draws GUI page 26: the choice a signed-out person makes, and what Log in says when there is no account. Both buttons sign in with Google first; only Register creates an account.

```text
LifeBuckets
Plan your day across your whole life.
[ Register  (dark, 52 px)        ]
[ Log in    (outlined, 52 px)    ]
Both use your Google account. Signing in with Google
alone doesn't create a LifeBuckets account.
```

*Figure: MOCKUP, a text wireframe of the signed-out choice (GUI page 26), not the live app.*

| Export | Contract |
| --- | --- |
| `RegisterChoice({onChoose, busy, offline, message, children})` | Register ("Register with your Google account", "Registering…") and Log in, disabled offline with "Connect to the internet to register or log in.". `children` holds a local build's email fields. |
| `NoAccount({account, formerLink, …})` | "There's no LifeBuckets account for this Google account." with Register, Use another Google account and Cancel; a former linked user adds "Your tracker in Google Sheets is untouched; LifeBuckets no longer opens it." |
| `ALREADY_REGISTERED`, `REGISTRATION_TEXT` | "You already have an account, so you're logged in. Nothing changed.", and the states' words: closed account, changed membership, a tracker too new, a failed sign-in. |
