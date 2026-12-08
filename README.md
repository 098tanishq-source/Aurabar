# AuraBar

A low-profile 8.8" ultrawide companion console and tactile control pod that sits under your main monitor. It brings the convenience of a MacBook Touch Bar and the tactile switches of a Stream Deck to a Windows desktop, eliminating the need to alt-tab out of games or code just to control music, launch utilities, or check system load.



## Why We Built This

This project is our team's first time participating in a hardware event. We wanted to tackle an approachable, intermediate build that solves an annoying everyday problem and stays permanently on our desk setups.

* **Tablets on desk stands look clunky:** Propping up a tablet or phone under a monitor looks out of place, requires separate charging cables, and cannot interact natively with Windows processes, system volume, or local `.exe` paths.
* **Stream Decks are too rigid:** Commercial stream decks cost $150+, lock you into proprietary software, and consist of small grid buttons without an ultrawide canvas for full-bleed music playback, live lyrics, or companion split-screens.
* **Existing desk bars are either overpriced or underpowered:** Standalone USB media bars on the market only handle basic play/pause without app-launching capabilities, while commercial secondary touchbars are either prohibitively expensive or use low-resolution, laggy panels.
* **Why not just a generic small OLED?** The reviewer asked if this whole build could be cut down to a standard 0.96" OLED. The hobby market is already flooded with identical tiny OLED macropads. A 128×64 monochrome screen cannot show Spotify lyrics, launch PC apps, or provide an interactive touch dock. We built the software specifically around an 8.8" 1920×480 screen to function like an in-car infotainment display dedicated to your desktop.


## Core Features

* **Infotainment-Style Music HUD:** Reads audio metadata directly from Windows System Media Transport Controls (SMTC). Displays live track titles, artists, album art, and progress bars without requiring Spotify API keys, web logins, or expiring OAuth tokens.
* **Smart Target Screen Routing:** Built-in App Manager lets you configure where shortcuts launch:
* `[On AuraBar]`: Keeps utilities, music players, and chat windows running directly on the ultrawide deck.
* `[Main Screen]`: Launches heavy games and workflows (Valorant, Steam, VS Code) straight to your primary monitor without disturbing your companion dashboard.


* **Tactile Media Control Pod:** Powered by an RP2040-Zero running native USB HID firmware. Rotating the EC11 knob adjusts Windows master volume, pressing the knob toggles mute, and the 3 mechanical switches send global media keypresses that work even while gaming in full screen.
* **15° Angled Wedge Chassis:** Angled face tilts the screen directly toward your eye line from a standard seated desk position, avoiding reflections from overhead room lights.



## Hardware Pinout (RP2040-Zero)

The firmware is located in `firmware/aurabar_controller.ino` and uses the `arduino-pico` core.

| Component | Signal | RP2040 Pin | Function |
| --- | --- | --- | --- |
| **EC11 Rotary Encoder** | Channel A / B | `GP2` / `GP3` | Quadrature volume up / down |
| **EC11 Push Switch** | Switch | `GP4` | Master mute toggle (`INPUT_PULLUP`) |
| **Cherry MX Key 1** | Switch | `GP5` | Media Play / Pause (`INPUT_PULLUP`) |
| **Cherry MX Key 2** | Switch | `GP6` | Next Track (`INPUT_PULLUP`) |
| **Cherry MX Key 3** | Switch | `GP7` | Previous Track (`INPUT_PULLUP`) |

*Firmware logic can be tested in simulation using `firmware/diagram.json` in Wokwi.*



## Project Status

**Working Right Now:**

* [x] Fullscreen borderless Electron dashboard running at 1920×480 with Windows DPI scaling compensation.
* [x] Windows SMTC media integration (reading live track names, play/pause state, and timeline scrub).
* [x] App manager with target screen routing (AuraBar vs. primary monitor).
* [x] Non-blocking rotary encoder and mechanical switch debounce engine sending native USB HID media keys.
* [x] 3D-printable 15° angled wedge chassis CAD files (`cad/`) and custom 88×46 mm control pod PCB layout (`hardware/`).

**In Progress / Grant Roadmap:**

* [ ] Ordering final hardware components (Waveshare 8.8" display, PCB fabrication at JLCPCB).
* [ ] 3D printing the final enclosure parts in PLA with M2.5 heat-set brass threaded inserts.
* [ ] YouTube Music queue scraping bridge (Windows SMTC exposes current tracks, but requires an extension bridge for upcoming queue data).



## Repository Structure

```text
aurabar-dashboard/
├── cad/          # Chassis generator (Replicad JS), STL prints, and STEP solids
├── firmware/     # RP2040 Arduino sketch (.ino), compiled .uf2, and Wokwi setup
├── hardware/     # Control pod PCB source (tscircuit TSX and exported Gerbers)
├── src/          # React dashboard (views, widgets, and app launcher)
├── electron.cjs  # Electron main process (SMTC bridge, child process monitors)
├── preload.cjs   # IPC bridge between Electron and React
└── BOM.csv       # Bill of materials and cost breakdown ($112.50 total)

```



## Setup & Running Locally

Requires **Node 18+** on **Windows 10/11**:

```bash
git clone https://github.com/098tanishq-source/Aurabar.git
cd Aurabar
npm install
npm start

```

*Note: `npm run dev` starts the Vite dev server for browser UI styling. Running `npm start` launches the full Electron container required for Windows media integration and system telemetry.*



## License

MIT
