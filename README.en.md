# MasaDeck

[Türkçe](README.md)

Turns an Android phone into a touch control panel for your Windows PC. Launch apps, arrange windows across monitors with one tap, control sound and music, and watch system stats.

![App keys](docs/uygulama.png)

- **166 widgets:** clock, weather, audio, media, system, notes, video editing tools and more. [Full list, in Turkish](WIDGETLAR.md)
- **Window layouts:** one key puts every app in its place and launches the ones that are closed.
- **Browser or app:** the panel runs in Chrome with nothing to install. The Android app adds waking the PC from your phone.
- **Local:** the phone talks directly to your PC over your own network. No account, no cloud, no npm dependencies.

> **Beta, and the interface is in Turkish only.** So far it has been tested on one Windows 11 PC and one Samsung phone. Please [report problems](https://github.com/oesfcelik/masadeck/issues).

![Layout editor](docs/ekranlar.png)

## Install

You need Windows 11, [Node.js](https://nodejs.org) 22 or newer, and Chrome on an Android phone on the same network.

1. Choose **Code → Download ZIP** on this page and extract it to a permanent folder.
2. Double-click `baslat.cmd`. The editor opens at http://127.0.0.1:8787. Windows may warn you because the files came from the internet, and the firewall will ask about Node.js the first time.
3. Click **Telefon ekle** (add phone) at the top right and scan the code with the phone's camera.
4. Chrome warns that the connection is not private, because your PC made its own certificate. You can compare the fingerprint shown in the editor, then choose **Advanced → Proceed**.

To start MasaDeck when you sign in, double-click `baslangica-ekle.cmd`. To undo that, use `baslangictan-cikar.cmd`.

## Wake the PC from your phone

Browsers cannot send wake-up packets, so this needs the Android app. Download [MasaDeck.apk](https://github.com/oesfcelik/masadeck/raw/main/uygulama/MasaDeck.apk) on the phone and install it, click **Telefon ekle** on the PC, pick the PC in the app and type the code. When the PC sleeps or shuts down, the app shows a **Bilgisayarı aç** (turn on) button.

- The phone must be on your home network, and the PC should be connected by cable.
- The **Telefonlar** section of the editor shows which wake settings are missing on your PC.
- Waking from a full shutdown may need "Wake on LAN" or "Power On By PCI-E" in the BIOS. The panel appears after you sign in to Windows.
- To build the app yourself: `node android/derle.mjs`

## Good to know

- GPU stats need an NVIDIA card. Radio, camera, video output and live screen widgets need ffmpeg on the PC.
- Windows does not let MasaDeck move windows that run as administrator.
- A paired phone can only do what the widgets on your panel allow. Commands, paths and window titles are not sent to it.
- Some widgets, such as weather and news, contact public services while they are on your panel.
- `data/` holds your settings, certificate key and paired phones. Do not share it.

## License

[MIT](LICENSE). No warranty.

Most widget ideas come from the [Phonebox](https://github.com/ersinkoc/phonebox) list; the code was written from scratch, together with [Claude](https://claude.com/claude-code). App names and icons in the screenshots belong to their owners, and MasaDeck is not affiliated with them.
