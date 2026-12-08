<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.png">
  <img src="brand/logo.png" alt="HomeGlow Fireplace" width="410">
</picture>

# HomeGlow Fireplace

Control a compatible electric fireplace from Home Assistant. The ESPHome firmware replaces the stock Wi-Fi bridge and talks to the appliance's original controller. The dashboard card brings power, heat, temperature, flame, strip lighting, presets and the shutoff timer into one place.

**Verified on a Hanniel EF05-36B with the ESP8266 installed.** The fireplace reported all ten dashboard values through ESPHome, including room temperature and changes in power and heat level. All 58 selector options were checked against the stock module's serial output on the bench. Both firmware targets compile with ESPHome 2026.11.2. The WBR3 firmware still awaits an installed-appliance test.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/card-dark.png">
  <img src="docs/card-light.png" width="390" alt="HomeGlow card with temperatures, heat, flame, strip lighting, preset and timer controls">
</picture>

*Card preview with sample states.*

## Choose a setup

**We recommend backing up and flashing the original WBR3** if you can reach its programming pads with the module installed. The DK-WIFI02-C carrier covers two of those pads. Check access on your board before starting. The WBR3 firmware builds successfully. So far, the ESP8266 is the version tested in a working fireplace. [WBR3 backup and pad locations](docs/hardware.md#back-up-the-wbr3)

> [!WARNING]
> **Swapping in an ESP8266? Keep hot air away from the large electrolytic capacitor beside the WBR3.** It can burst and blow nearby components off the board. Ask me how I know. [Carrier photo and ESP8266 swap guidance](docs/hardware.md#using-an-esp8266)

For a solder-in ESP8266 swap on the **DK-WIFI02-C V1** carrier, move the resistor under that capacitor **from R2 to R1**. This changes the ESP8266 enable pin (EN) from a pull-down to a 3.3 V pull-up so the module can boot.

| Hardware | Configuration | Appliance UART |
| --- | --- | --- |
| Original Tuya WBR3 on the DK-WIFI02-C carrier | [WBR3 firmware](firmware/homeglow-fireplace.yaml) | TX PA14, RX PA13 |
| 4 MiB ESP8266, ESP-12-style module or wired D1 mini | [ESP8266 firmware](firmware/homeglow-esp8266.yaml) | TX GPIO1 (TX), RX GPIO3 (RX) |

Both use 9600 baud, 8 data bits, no parity and one stop bit. The ESP8266 uses its hardware UART by default. Check the module pinout and boot-pin levels before a transplant. For an external board already wired to D1/D2, set `fireplace_tx: GPIO5` and `fireplace_rx: GPIO4` before building. [Hardware identification and backup](docs/hardware.md) · [Compatible models and evidence](docs/compatibility.md)

## Install the firmware

1. Back up the original module before writing it. The WBR3 programming UART and the four-pin appliance connector serve different purposes. See the [backup guide](docs/hardware.md).
2. Copy the selected target and [fireplace-controls.yaml](firmware/fireplace-controls.yaml) to the same ESPHome configuration directory. Set the four values listed in [secrets.example.yaml](firmware/secrets.example.yaml) in your private ESPHome secrets file. Choose a unique base64-encoded 32-byte API key and a private OTA password.
3. Validate and compile the selected target in **ESPHome Device Builder**. Use its manual download to obtain a WBR3 UF2 for ltchiptool. The external ESP8266 can be programmed over its own USB port before connecting to the fireplace.
4. Add the discovered device in **Settings → Devices & services → ESPHome**. The device is named **HomeGlow Fireplace**. If needed, add the ESPHome integration by IP address and supply the configured API key. Existing Tuya Local entities retain their own identifiers. Check automations when migrating. [Home Assistant ESPHome setup](https://www.home-assistant.io/integrations/esphome/)
5. With heat off, change a flame setting using the remote and confirm HA reflects it. Change it back in HA and check the physical response. Verify the temperature reading, timer and heat levels with the appliance attended.

## Share one fireplace with Google Home

With an existing Google Home link in Home Assistant, HomeGlow can share one Fireplace device with power, heat level, target and room temperature, flame and strip settings, presets, and the shutoff timer. The fireplace controller continues to regulate the heat.

1. In HACS, add `https://github.com/spikked27/homeglow-fireplace` as a custom repository of type **Integration**. Download **HomeGlow Fireplace** and restart Home Assistant if HACS requests it. For manual installation, copy `custom_components/homeglow` into the HA configuration's `custom_components` directory.
2. In **Settings → Devices & services → Add integration**, choose **HomeGlow Fireplace**. Select the ESPHome device running the HomeGlow firmware and name the new device **Fireplace**. Its ten source entities must be enabled during setup.
3. Share only the **HomeGlow Fireplace** entity (usually `switch.fireplace`) using either method below. If you previously shared its individual ESPHome controls, unshare those to remove duplicate tiles.
   - **Home Share** gives you a sidebar panel for your existing manual Google Assistant connection. Open **Home Share**, search for `switch.fireplace`, turn on sharing, then select **Review changes → Apply & sync**. [Get Home Share and see setup requirements](https://github.com/spikked27/home-share-ha#requirements)
   - In your usual Google exposure settings, select the same Fireplace entity, save, and sync devices with Google.
4. In Google Home, try “turn on Fireplace” or “set Fireplace heat level to Low.” Google selects which controls its app displays. The HomeGlow dashboard card continues to provide direct access to all controls.

HomeGlow uses the installed HA Google bridge for account linking, exposure, fulfillment, and state reporting. Its adapter registers extra traits for the HomeGlow aggregate switch while an integration entry is loaded. This uses an internal interface tested with **Core 2026.12.0**. Re-test after Core updates. Remove the HomeGlow entry and sync Google to remove the aggregate. The ESPHome source controls remain available.

## Add the dashboard card

Choose **Card size** in the visual editor, or set `size` in YAML. **Compact** shows power and a live summary on one row. Tap the chevron for all controls. **Medium** keeps temperature and heat controls visible, with lighting, presets, and the timer under **More controls**. **Full** shows all available controls and remains the default for existing cards.

The HACS integration and the dashboard card serve different purposes. The integration shares a single fireplace with Google. For the dashboard card, install the JavaScript resource described below.

Open **Edit dashboard → Add card → By card** and search for **HomeGlow Fireplace**. Use **Automatic** for one fireplace or choose a device in the visual editor. The card shows the controls exposed by that device and follows the options reported by Home Assistant. Unavailable controls are disabled. For example, a stock Tuya Local setup exposing only Power and Mode shows those two controls. The ESPHome configuration exposes the full set described below.

Copy [homeglow-fireplace-card.js](homeglow-fireplace-card.js) to `/config/www/`. Add `/local/homeglow-fireplace-card.js` as a **JavaScript module** under **Settings → Dashboards → Resources**, then refresh the browser.

```yaml
type: custom:homeglow-fireplace-card
```

## What the fireplace supports

| Control | Options |
| --- | --- |
| Power and heater | Power on/off. Heat Off, Low or High. |
| Temperature | Target 62–82 °F in one-degree steps. Room temperature is read-only. |
| Flame | 16 colors and 5 brightness levels. |
| Strip lighting | 16 colors and 6 modes, including LC0 for off. |
| Preset | Work, Sleep or Recreation. |
| Shutoff timer | Cancel or 1–8 hours. |

[Datapoint map and captured handshake](docs/protocol.md) · [Contributing and reporting another model](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

Independent community project. The software is licensed under [MIT](LICENSE).
