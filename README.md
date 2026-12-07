# AuraBar

A thin touchscreen that sits under my monitor and holds the stuff I'm always alt-tabbing for: music, app shortcuts, and a quick look at what my PC is doing. Next to the screen is a small control pod with a volume knob and three keys.

I built it because my main monitor is always full, and I got tired of switching windows just to skip a song or turn the volume down.

---

## What It Is

* **The screen:** An 8.8" 1920×480 capacitive touch display (Waveshare). It runs a fullscreen Electron app made with React, Vite, and Tailwind. Windows only for now.
* **The control pod:** A custom 88×46 mm PCB with a Waveshare RP2040-Zero, an EC11 rotary encoder, three mechanical switches, and a small SSD1306 OLED. It shows up on the PC as a standard USB keyboard and sends media keys.
* **The case:** A two-part 3D printed enclosure (~340 × 66 × 72 mm) with the screen angled up toward you. STL and STEP solids are in `cad/`.

---

## What It Does

* **Spotify player:** Shows the current track, artist, and album art with play/pause, next, previous, and a seek bar. It reads what's playing from the Windows media session, so there's nothing to log in to. Album art is fetched via the iTunes search API.
* **Home screen:** A dock of app shortcuts (Spotify, Valorant, Brave, Discord, VS Code, Steam, OBS, Terminal). Running apps are indicated with active dots. The wallpaper supports touch panning and zooming.
* **System stats:** Live CPU load, clock speed, and RAM utilization.
* **Hardware controls:**
  * **Knob:** Volume up / down
  * **Knob click:** Mute toggle
  * **Key 1:** Play / Pause
  * **Key 2:** Next track
  * **Key 3:** Previous track
  * **OLED:** Displays real-time feedback for the active control or keystroke.

---

## Current Status

**Working:**
* Electron desktop app
* Windows Media Session Spotify player & album art bridge
* Dock launcher and touch wallpaper
* CPU and RAM live hardware monitors
* Firmware USB HID media key implementation
* Enclosure CAD solids and control pod PCB layout

**Not done yet:**
* GPU and disk stats are placeholder values (only CPU and RAM are real).
* The weather widget is static.
* Dock apps only launch external processes; deeper integrations are in progress.
* Media control is currently scoped to Spotify sessions.
* Physical unit is waiting on Hack Club grant funding for component orders.

---

## Repo Layout

```text
aurabar-dashboard/
├── cad/          # Enclosure CAD generator, STL prints, and STEP solids
├── firmware/     # RP2040 Arduino sketch, .uf2 build, and Wokwi diagram
├── hardware/     # Custom control pod PCB (tscircuit TSX, KiCad source, Gerbers)
├── images/       # Hardware schematics, board layout proofs, and 3D renders
├── src/          # React frontend (home screen, Spotify player, widgets)
├── electron.cjs  # Electron main process (Windows media session bridge, stats, serial)
├── preload.cjs   # Context isolation bridge between Electron and React
└── BOM.csv       # Bill of materials and cost breakdown
```

---

## Hardware & Pinout

The sketch lives in `firmware/aurabar_controller.ino` using the `arduino-pico` core with Adafruit GFX and SSD1306 libraries.

| Peripheral | Signal | RP2040-Zero Pin |
| :--- | :--- | :--- |
| **0.96" OLED** | SDA / SCL | `GP0` / `GP1` |
| **EC11 Encoder** | A / B / Click | `GP2` / `GP3` / `GP4` |
| **Macro Switches** | SW1 / SW2 / SW3 | `GP5` / `GP6` / `GP7` |

To flash: hold `BOOT` on the RP2040-Zero while plugging in via USB-C, then drop `firmware/firmware.uf2` onto the mass-storage drive. You can also test the firmware virtually in Wokwi using `firmware/diagram.json`.
- **PCB Source:** Designed in **tscircuit** (`hardware/aurabar_circuit.tsx`) and exported to KiCad (`.kicad_pro`, `.kicad_sch`, `.kicad_pcb`) + manufacturing Gerbers (`hardware/aurabar_gerbers.zip`). *(No `.kicad_prl` file is included since the board was generated via tscircuit rather than KiCad's desktop editor.)*
- **CAD Source:** Designed in **Replicad** (`cad/aurabar_enclosure.js`) and exported to `.step` and `.stl` solids in `cad/`.

---

## Running the App

Requires **Node 18+** on **Windows 10/11**:

```bash
# Clone and enter repo
git clone [https://github.com/098tanishq-source/Aurabar.git](https://github.com/098tanishq-source/Aurabar.git)
cd Aurabar

# Install dependencies
npm install

# Start Electron dashboard
npm start
```

*Note: `npm run dev` starts only the Vite web dev server in your browser for UI styling, but hardware stats and the media bridge require the full Electron container (`npm start`).*

---

## License

MIT. See [LICENSE](./LICENSE) for details.