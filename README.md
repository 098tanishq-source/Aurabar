# AuraBar

AuraBar is a desktop media console and macro deck combining a universal 5-inch (`800×480`) HDMI capacitive touchscreen with 5 mechanical media keys and a push-button EC11 rotary encoder driven by a Waveshare RP2040-Zero.

## Overview

AuraBar puts dedicated touch widgets and physical media controls below a primary monitor so track skipping, volume adjustment, muting, and app shortcuts work without alt-tabbing out of full-screen apps or games.

- **Universal 5-Inch Touch Display:** Compatible with any standard `800×480` HDMI + USB capacitive touch panel (`121 × 78 mm` PCB footprint, `112 × 68 mm` active window) with driver-free OS touch support.
- **Physical Media Controls:** 5 MX-compatible mechanical keys (`Prev`, `Play/Pause`, `Next`, `Mute`, `Macro`) and a clickable EC11 rotary encoder for volume control.
- **Companion Desktop App:** Electron interface with a Dynamic Notch Island, Open-Meteo live weather, active-window profiles, and embedded Spotify / YouTube Music views.
- **Parametric 2-Part Enclosure:** `250 × 90 × 95 mm` angled wedge housing (`10°` front tilt) modeled natively in Onshape with a `2 mm` removable bottom cover plate.

## CAD & Design Links

- **3D Enclosure (Onshape):** [AuraBar-5inch-Enclosure](https://cad.onshape.com/documents/1f366e112a7fa7ce5d8cfe9a/w/10bc69051749619c642c2fc5/e/c58a28332c409c6cddeef7a7?renderMode=0&uiState=6b202449b8abb379916212ed)
- **Enclosure Assembly Render:** `docs/enclosure-assembly.png`
- **PCB Schematic & Layout:** `docs/schematic.png` | `docs/pcb.png`

## Enclosure Specifications

| Parameter | Dimension | Notes |
| :--- | :--- | :--- |
| Overall Footprint | `250 × 90 × 95 mm` | `2.5 mm` shell wall thickness, `10°` front slope |
| Display Window | `112 × 68 mm` | Fits universal 5-inch `800×480` capacitive touch screen |
| Switch Cutouts (×5) | `14 × 14 mm` | Horizontal row spaced `19.05 mm` center-to-center |
| Rotary Encoder Bore | `7.2 mm` diameter | Panel-mount EC11 shaft hole centered above `SW3` |
| Rear Display Cable Port | `35 × 12 mm` | Fits HDMI + display USB-C cables side-by-side |
| Rear Controller Port | `14 × 8 mm` | Fits RP2040-Zero USB-C cable |
| Bottom Cover Plate | `250 × 95 × 2 mm` | Separate printable base lid (`Part 2`) |

## Electronics & Pinout

The display connects directly to the host PC over HDMI and USB. The RP2040-Zero runs independently as a USB HID keyboard/media device using internal pull-ups (`INPUT_PULLUP`):

| Control | Action | RP2040-Zero Pin | Ground |
| :--- | :--- | :--- | :--- |
| `SW1` | Previous Track | `GP0` | `GND` |
| `SW2` | Play / Pause | `GP1` | `GND` |
| `SW3` | Next Track | `GP2` | `GND` |
| `SW4` | Mute Audio | `GP3` | `GND` |
| `SW5` | Custom Macro / Layer | `GP4` | `GND` |
| `EC11 CLK (A)` | Rotary Phase A | `GP5` | `GND` |
| `EC11 DT (B)` | Rotary Phase B | `GP6` | `GND` |
| `EC11 SW` | Encoder Press Mute | `GP7` | `GND` |

## Repository Structure

    Aurabar/
    ├── cad/
    │   ├── AuraBar-Enclosure.step     # 2-part Onshape STEP assembly
    │   ├── AuraBar-Body.stl           # Main 10° angled housing (Part 1)
    │   └── AuraBar-Bottom-Cover.stl   # 2 mm bottom cover plate (Part 2)
    ├── pcb/                           # KiCad / EasyEDA source files + gerbers.zip
    ├── firmware/                      # RP2040-Zero USB HID firmware
    ├── software/                      # Electron companion app
    ├── docs/                          # Enclosure, schematic, and PCB screenshots
    ├── BOM.csv                        # Bill of Materials
    └── README.md

## Build & Setup

1. **Print Enclosure:** Print `cad/AuraBar-Body.stl` and `cad/AuraBar-Bottom-Cover.stl` in PLA at `0.2 mm` layer height (`15–20%` infill).
2. **Assemble Controls:** Snap the 5 MX switches into the front `14 × 14 mm` cutouts, fasten the EC11 encoder in the `7.2 mm` bore, and solder them to the PCB / RP2040-Zero (`GP0`–`GP7` and `GND`).
3. **Mount Display & Route Cables:** Seat the 5-inch HDMI touch panel behind the `112 × 68 mm` bezel, route the HDMI and display USB cables through the `35 × 12 mm` rear slot, route the RP2040-Zero USB-C cable through the `14 × 8 mm` rear slot, and close the bottom plate.
4. **Flash Firmware & Launch UI:** Flash the HID firmware from `firmware/` onto the RP2040-Zero and run the companion app from `software/`.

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