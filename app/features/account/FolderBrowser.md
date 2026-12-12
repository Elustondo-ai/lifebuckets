# Folder browser

[Source: FolderBrowser.tsx](FolderBrowser.tsx) draws GUI page 28's folder list: My Drive's folders by name, one level at a time, served by LifeBuckets' own server so no Google token reaches the browser.

```text
Choose your LifeBuckets folder
My Drive › Personal
  Projects                                   ›
  Life                                       ›
[ Choose this folder ]  [ Cancel ]
```

*Figure: MOCKUP, a text wireframe of the folder browser (GUI page 28), not the live app.*

| Prop | Contract |
| --- | --- |
| `list(parent?)` | client's `driveFolders`; no parent is the top of My Drive. The path is kept here. |
| `onChoose(folder, path)`, `onCancel` | Choose this folder picks the folder shown, disabled at the top; Cancel changes nothing. |
