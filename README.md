# AuraBar

basically what happens when you smash a mac/normal touch bar and a stream deck together for windows because propping your phone under your monitor looks ugly as hell and standard stream decks are overpriced button grids with zero screen space.

it sits right under your main monitor so you never have to alt-tab mid game (valorant/cs2) or while coding just to skip songs, tweak volume, or launch apps.



### why the 8.8" screen and not a cheap oled?

why we dont just cut this down to a $2 small oled lol.there are already 500 identical tiny oled macro pads on the internet. a 128x64 screen cant show spotify lyrics, cant run a dual split-screen browser, and cant give you an interactive app launcher.

we built our entire software around this 8.8" (1920x480) ultrawide display so it acts like a real car infotainment screen right on your desk. 




### what it actually does

* **music hud without login :** tried loading spotify web player inside electron webviews earlier and got wrecked by google 403 blocks and widevine drm errors. removed that dead end completely. now aurabar hooks directly into windows smtc. if music is playing on your pc, aurabar grabs track names, artist, and timeline straight from the os. zero logins, zero token expirations.
* **tactile control pod:** waveshare rp2040-zero wired to an ec11 rotary encoder and 3 cherry mx switches. sends native usb hid media keys (vol up/down, mute, prev, play/pause, next) directly to windows. zero electron lag.
* **live pc telemetry:** cpu load, clock speed, and ram usage sliding cards pulled straight from node child processes.



  

### hardware, CAD & pinout

 **3D Enclosure CAD (Top Shell):** [View Top Shell on Onshape](https://cad.onshape.com/documents/827c1b86f385590fbafd8608/w/819fc2b0f9671e1387875cf0/e/f01971e69e3eba3f9a73102e)
 **3D Enclosure CAD (Bottom Base):** [View Bottom Base on Onshape](https://cad.onshape.com/documents/dd9faa7e2c4b2ac2ee3dae50/w/7fe2afb370b30c9c72ed064f/e/34d481188ddcd89d72142833)


all firmware logic lives in `firmware/aurabar_controller.ino` (tested in wokwi + breadboard).

| Part | Pin (RP2040-Zero) | What it does |
| :--- | :--- | :--- |
| **OLED Display** | `GP0` (SDA) / `GP1` (SCL) | Hardware volume % & status feedback |
| **EC11 Knob (A/B)** | `GP2` / `GP3` | Volume up / down |
| **EC11 Push** | `GP4` | Mute toggle (`INPUT_PULLUP`) |
| **Key 1** | `GP5` | Play / Pause (`INPUT_PULLUP`) |
| **Key 2** | `GP6` | Next track (`INPUT_PULLUP`) |
| **Key 3** | `GP7` | Previous track (`INPUT_PULLUP`) |

case is a custom 15° tilted wedge modeled in replicad code-cad so the display actually points at your eyes instead of catching ceiling light glare.

### Hardware & CAD Previews

![3D Enclosure Model](images/aurabar_3d.png)
![Full Assembly Render](images/aurabar_assembly.png)
![Control Pod PCB](images/aurabar_pcb.png)
![RP2040 Pinout Diagram](images/aurabar_pinout.png)
![Circuit Schematic](images/aurabar_schematic.png)




### status: what works & what we need funding for

* **working right now:** the entire electron + react dashboard (1920x480), windows smtc media engine, touch wallpaper engine, app launcher routing, and native rp2040 usb hid firmware.
* **why we need the grant:** we already tested circuit pinouts in wokwi and breadboarded the switches, but we are broke high schoolers who need the cash to order the physical 8.8" waveshare panel, print the 3d chassis in pla, and fab the 88x46mm custom pcbs at jlcpcb.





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

````
## Setup & Running Locally

Requires **Node.js 18+** on **Windows 10/11**:

```bash

# Clone the repository
git clone [https://github.com/098tanishq-source/Aurabar.git](https://github.com/098tanishq-source/Aurabar.git)

# Navigate into the dashboard directory
cd Aurabar/aurabar-dashboard

# Install dependencies
npm install

# Launch the Electron app
npm start
