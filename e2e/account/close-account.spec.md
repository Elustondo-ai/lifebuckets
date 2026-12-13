# Close account

[Source: close-account.spec.ts](close-account.spec.ts) checks GUI page 30 and the UI model's DC-47 (page 21), for S012-AC13.

| Test | Shows |
| --- | --- |
| DC-47, a member | Cancel on either dialog and a wrong word (the button stays disabled) change nothing. "close", in any case, closes the account: "Your account is closed", the membership gone, and the simulated Drive's files and the tracker's cells exactly as before, the open day included. |
| DC-47, a local account | "Download my data" saves `LifeBuckets-<today>.xlsx`. A refused confirm keeps the account and its browser store; the retry closes it, and the store `lifebuckets-local.v1.fresh.*` is gone. |

The server side (recent sign-in, the challenge's expiry and replay, a refused revoke, another identity) is in `server/tests/test_account_close.py`.
