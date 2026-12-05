# Hardware and recovery

![Component side of the reference fireplace Wi-Fi carrier with the WBR3 shield, four-pin connector and 3.3 V regulator](wbr3-carrier.jpg)

The photo shows the antenna end marked **WBR3**, a four-pin appliance connector and an **AMS1117 3.3** regulator. The reference carrier input is labeled 5 V. The owner measured 3.3 V across WBR3 pins 8 and 9 with the carrier powered at 5 V. Use the markings on your board to establish pin order and confirm signal levels before connecting another module.

![Reverse of the DK-WIFI02-C V1 carrier with its four connector solder joints and unlabeled vias](wbr3-carrier-back.jpg)

The reverse is marked **DK-WIFI02-C, V1**. The four solder joints above the model number belong to the appliance connector. The green carrier covers the WBR3 programming pads. Neither photo identifies an accessible test point for **PA15** or **PA00**. A carrier schematic or electrical verification would be needed to assign either signal to a visible via.

## Back up the WBR3

1. Disconnect the carrier from the fireplace and its power. Use a 3.3 V logic USB-UART adapter and suitable regulated bench power. Keep mains-powered appliance wiring separate from the PC.
2. Following the [official WBR3 diagram](https://docs.libretiny.eu/boards/wbr3/#pinout), connect adapter TX to PA15/RX2, adapter RX to PA16/TX2, and common ground. PA15 and the boot strap PA00 are on the underside of the module. Verified accessible carrier test points for these pads have not been identified.
3. Hold PA00 at 3.3 V during reset or power-up. PA13 must be high or floating. In [ltchiptool](https://docs.libretiny.eu/docs/flashing/tools/ltchiptool/) select **Read flash**, **RTL8720C / AmebaZ2**, the adapter's port and the entire flash.
4. Save two independent reads to different private files. Each must be 2,097,152 bytes. Compare SHA-256 hashes (for example with PowerShell `Get-FileHash`). Keep the matching dumps privately before writing a UF2. Stock dumps can contain device credentials.
5. To restore, use ltchiptool's flash writer with the verified original full dump starting at offset zero. Release PA00 before normal boot. [Realtek wiring and download mode](https://docs.libretiny.eu/docs/platform/realtek-ambz2/)

The normal appliance UART is PA14/TX0 and PA13/RX0. The firmware on that interface exchanges Tuya frames. It does not provide the stock full-flash backup used above.

## Using an ESP8266

> [!WARNING]
> In the component-side photo above, the large cylindrical capacitor sits immediately to the left of the WBR3 shield. A hot-air rework station aimed at the module can heat that capacitor enough to make it burst and blow nearby surface-mount components off the carrier. Keep it out of the hot-air stream. If you cannot isolate it from the heat, use the external wired ESP8266 option below and leave the module soldered in place.

**Move the EN resistor from R2 to R1 for a solder-in ESP8266 swap on the DK-WIFI02-C V1.** Disconnect power and locate the two footprints under the large capacitor. With the white connector at the bottom as in the photo, R1 is directly below R2. Move the existing resistor down to R1, leaving R2 empty. R2 holds the ESP8266 enable pin (EN) low. R1 pulls EN up to 3.3 V so the module can boot. With the carrier on bench power, measure EN relative to GND and confirm it reads about 3.3 V before reconnecting it to the fireplace.

The 4 MiB ESP8266 firmware uses UART0 at 9600 8N1 on GPIO1 (TX) and GPIO3 (RX). ESPHome's serial logger is disabled. On a standard ESP-12E/F seen from the component side with the antenna at the top, the uppermost right pad is TX and the next pad down is RX. These correspond to the WBR3's appliance UART pads. The lower left side pad is 3.3 V and the lower right side pad is GND on both modules.

For a solder-in replacement, verify the module's orientation and pinout and check the reset-time logic levels on the assembled circuit. Normal ESP8266 flash boot requires EN and RST high, GPIO0 and GPIO2 high, and GPIO15 low. A matching pad layout alone does not establish those levels. The carrier's 5 V input feeds its regulator. Bare ESP modules use the regulated 3.3 V rail. The ESP8266 boot ROM also briefly transmits on GPIO1 at startup. The reference ESP8266 carrier reconnected to Home Assistant after a bench power cycle and subsequently received live controller reports when installed in the EF05-36B. [Installed datapoint observations](protocol.md) · [ESP8266 boot-mode selection](https://docs.espressif.com/projects/esptool/en/latest/esp8266/advanced-topics/boot-mode-selection.html) · [Ai-Thinker module specifications](https://docs.ai-thinker.com/en/esp8266/)

For an external bridge, connect ESP TX to controller RX, ESP RX to controller TX, and share ground. Verify the controller's signal levels before connecting 3.3 V GPIO. Disconnect the stock bridge from the signal pair. An existing D1 mini harness on D1/D2 can retain its original wiring by setting `fireplace_tx: GPIO5` and `fireplace_rx: GPIO4` before compiling.
