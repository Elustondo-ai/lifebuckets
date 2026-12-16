# Accounts, local mode and Google Drive

This folder holds SPRINT-012's account screens (GUI pages 26 to 33). They cover Register and Log in, the local notice and its missing-copy screen, Connect Google Drive with its folder browser, "Drive needs approval", the account menu with its three exits, Close account, and the confirmation every consequential operation uses. The data side is in [app/data](../../data/README.md): registration, the local store, Drive and account.

- [Register](Register.md): the signed-out choice, and Log in finding no account.
- [Local notice](LocalNotice.md): where the work is saved, the missing or unreadable copy, and a full store.
- [Connect a shared folder](ConnectFolder.md), SPRINT-013's flow: share, paste the link, approve. Shown when the registration says `four_steps`.
- [Connect Google Drive](ConnectDrive.md) and its [folder browser](FolderBrowser.md); D3's folder step uses them too.
- [Drive needs approval](DriveApproval.md), with the earlier days' upload band.
- [The account menu](AccountMenu.md), with Disconnect Google; [Close account](CloseAccount.md); [Confirm](Confirm.md).

The unit tests are in [account.test.md](account.test.md); styles are in `account.css`.
