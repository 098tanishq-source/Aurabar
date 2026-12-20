# AuraBar

AuraBar is a desktop media console and macro deck combining a universal 5-inch (`800×480`) HDMI capacitive touchscreen with 5 mechanical media keys and a push-button EC11 rotary encoder driven by a Waveshare RP2040-Zero.

## Overview

AuraBar puts dedicated touch widgets and physical media controls below a primary monitor so track skipping, volume adjustment, muting, and app shortcuts work without alt-tabbing out of full-screen apps or games.

- **Universal 5-Inch Touch Display:** Compatible with any standard `800×480` HDMI + USB capacitive touch panel (Elecrow `DIS05490T`, `121 × 78 mm` PCB footprint, `112 × 68 mm` active window) with driver-free OS touch support.
- **Physical Media Controls:** 5 MX-compatible mechanical keys (`Prev`, `Play/Pause`, `Next`, `Mute`, `Macro`) and a clickable EC11 rotary encoder for volume control.
- **Companion Desktop App:** Electron interface with a Dynamic Notch Island, Open-Meteo live weather, active-window profiles, and embedded Spotify / YouTube Music views.
- **Parametric 2-Part Enclosure:** `250 × 90 × 95 mm` angled wedge housing (`10°` front tilt) modeled natively in Onshape with a `2 mm` removable bottom cover plate.

## 3D Enclosure

- **Onshape CAD:** [AuraBar-5inch-Enclosure](https://cad.onshape.com/documents/1f366e112a7fa7ce5d8cfe9a/w/10bc69051749619c642c2fc5/e/c58a28332c409c6cddeef7a7?renderMode=0&uiState=6b202449b8abb379916212ed)

![AuraBar 3D Enclosure](images/3d-model.png)
![AuraBar 3D Enclosure Front](images/3d-model-front.png)

![AuraBar Hand-Wiring Diagram](images/wiring.jpg)
*All switch and encoder inputs use internal pull-ups (`INPUT_PULLUP`, active-low to `GND`).*

## Dashboard & UI Preview

![AuraBar Home Screen](images/home-screen.png)

### Dynamic Island
![Dynamic Island](images/Dynamic%20Island/notch.png)
![Control Hub](images/Dynamic%20Island/Control-hub.png)
![Shortcuts](images/Dynamic%20Island/Shortcuts.png)
![Notifications](images/Dynamic%20Island/notification.png)
![Clipboard](images/Dynamic%20Island/Clipboard.png)
![Camera](images/Dynamic%20Island/Cam.png)
![Notch Widgets](images/Dynamic%20Island/Notch-widgets.png)
![Notch Settings](images/Dynamic%20Island/Notch-settings.png)
![Add-on Apps](images/Dynamic%20Island/Add-on-apps.png)

### Settings & Customization
![Appearance Settings](images/settings/Appearance.png)
![Dock Settings](images/settings/Dock.png)
![Widgets](images/settings/Widgets.png)
![Wallpaper](images/settings/wall.png)
![YouTube Music](images/app/yt-music.png)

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

The display connects directly to the host PC over HDMI and USB-A to Type-C. The RP2040-Zero runs independently as a USB HID keyboard/media device using internal pull-ups (`INPUT_PULLUP`, active-low to `GND`).

![AuraBar Hand-Wiring Diagram](images/wiring.jpg)
*All switch and encoder inputs use internal pull-ups (`INPUT_PULLUP`, active-low to `GND`).*

| Control | Action | RP2040-Zero Pin | Ground |
| :--- | :--- | :--- | :--- |
| `SW1` | Previous Track | `GP0` | `GND` |
| `SW2` | Play / Pause | `GP1` | `GND` |
| `SW3` | Next Track | `GP2` | `GND` |
| `SW4` | Mute Audio | `GP3` | `GND` |
| `SW5` | Custom Macro (`Ctrl+Shift+M`) | `GP4` | `GND` |
| `EC11 CLK (A)` | Rotary Phase A | `GP5` | `GND` |
| `EC11 DT (B)` | Rotary Phase B | `GP6` | `GND` |
| `EC11 SW` | Encoder Press Mute | `GP7` | `GND` |

## Build & Setup

1. **Print Enclosure:** Print `cad/Aurabar-.stl` (or import `cad/Aurabar-3d-enclouser.step`) in PLA at `0.2 mm` layer height (`15–20%` infill).
2. **Assemble Controls:** Snap the 5 MX switches into the front `14 × 14 mm` cutouts, fasten the EC11 encoder in the `7.2 mm` bore, and hand-wire `GP0`–`GP7` plus `GND` directly to the RP2040-Zero.
3. **Mount Display & Route Cables:** Seat the 5-inch HDMI touch panel behind the `112 × 68 mm` bezel, route the HDMI and display USB cables through the `35 × 12 mm` rear slot, route the RP2040-Zero USB-C cable through the `14 × 8 mm` rear slot, and close the bottom plate.
4. **Flash Firmware:** Open `firmware/aurabar_controller.ino` in Arduino IDE, select **Waveshare RP2040-Zero**, and upload.

## Running the App

Requires **Node 18+** on **Windows 10/11**:

```bash
# Clone the repository
git clone https://github.com/098tanishq-source/Aurabar.git

# Navigate into the repository folder
cd Aurabar

# Install dependencies
npm install

# Launch the Electron app
npm start