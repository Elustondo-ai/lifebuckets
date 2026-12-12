# Close account

[Source: CloseAccount.tsx](CloseAccount.tsx) draws GUI page 30: two deliberate confirmations, the second with a typed CLOSE, then the server revokes Google access and ends the membership. It changes nothing in Drive and never closes the day.

```text
Close your LifeBuckets account?
Account: Pat Doe
…what closes · what stays · Your open day isn't closed.
[ Continue ]  [ Cancel ]   →   Type CLOSE  [_____]  [ Close account ]
```

*Figure: MOCKUP, a text wireframe of the two confirmations (GUI page 30), not the live app.*

| Part | Contract |
| --- | --- |
| First | What closes; what stays in Drive, or for local work "will be deleted" with Download my data; changes waiting disable Continue, with Sync now; `recent_sign_in_needed` offers Sign in again. |
| Second | Type CLOSE in any case; Close account shows "Closing your account…". `challenge_expired` and `challenge_invalid` start again; `revoke_failed` tries again with the same challenge. |
| `AccountClosed` | "Your account is closed.", what stays, and the steps to remove LifeBuckets' share from a tracker linked before folders; `delete_failed` for local work. |
