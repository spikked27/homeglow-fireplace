# Changelog

## 0.2.0

- Added a HACS integration that groups the ESPHome controls into one entity for the existing Google link. Google receives the Fireplace device type with OnOff, Modes and TemperatureControl.

- ESPHome WBR3 and 4 MiB ESP8266 configurations with nine writable controls and temperature feedback. The ESP8266 defaults to the UART0 module pads. The earlier external GPIO5/GPIO4 wiring is supported through substitutions.
- HomeGlow Fireplace dashboard card with a device picker, dynamic entity discovery, live options and light/dark themes.
- Component-side board photo, protocol captures, compatibility evidence and recovery instructions.
- Verified controller state reporting on the Hanniel EF05-36B with the ESP8266 installed. The owner confirmed the fireplace controls operate as expected.
