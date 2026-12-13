# Register and Log in

[Source: register.spec.ts](register.spec.ts) checks GUI page 26's Register and Log in, and the UI model's DC-32, DC-33, DC-35 and DC-36 (page 21), for S012-AC01, AC02 and AC13.

```mermaid
flowchart LR
    s["Signed out"] -->|"Log in, no account"| n["no-account:<br/>Register, another account, Cancel"]
    s -->|"Register"| l["Local mode, from the starter"]
    s -->|"Register as a member"| m["Logged in, one line, nothing changed"]
    l -->|"Close account"| s
```

*Figure: Only Register creates an account; Log in never does.*

| Test | Shows |
| --- | --- |
| DC-32 | Log in for an account with no membership offers Register, Use another Google account and Cancel, and no membership exists before or after Cancel. |
| DC-33 | A double tap on Register makes one local membership, kept after a reload with the same regId. A member who taps Register is logged in with "You already have an account…", and its membership is unchanged. |
| DC-36 | Signing out of a local account says the buckets stay in this browser; logging in again reopens it with today still open. |
| DC-35 | After Close account, Register again gives a new regId and opens New day from the starter. |

Setup: `resetLinks()` makes owner, other and matrix members who took the folder step, and leaves `fresh` with no membership, on the allowlist. `member(uid)` reads the emulator's `members` record.
