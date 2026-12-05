# Appliance protocol

The WBR3 and the fireplace controller exchange binary Tuya MCU frames at **9600 8N1**. The length is big-endian and the checksum is the low byte of the sum of every preceding byte.

| Wi-Fi board transmits | Emulated controller transmits | Meaning |
| --- | --- | --- |
| `55 AA 00 00 00 00 FF` | `55 AA 03 00 00 01 00 03` on startup | Heartbeat |
| `55 AA 00 01 00 00 00` | Command 01, product JSON | The reference board accepted the observed product ID, emulated MCU version 1.0.0 and passive pairing mode 1. |
| `55 AA 00 02 00 00 01` | `55 AA 03 02 00 00 04` | Appliance controller manages Wi-Fi indication and pairing input. |
| `55 AA 00 03 00 01 04 07` | `55 AA 03 03 00 00 05` | Cloud-connected network status and acknowledgement. |
| `55 AA 00 08 00 00 07` | Physical controller reports current datapoints with command 07. | Query current state. |

| DP | Type | Meaning |
| ---: | --- | --- |
| 1 | Boolean | Power 0/1 |
| 4 | Enum | 0 Off, 1 Low (LL), 2 High (HH) |
| 5 | Enum | 0–15 correspond to F1–F16 |
| 14 | Integer | Fahrenheit setpoint, four-byte big-endian. Samples at 62, 63, 68 and 82 °F were captured. Physical limits still need confirmation. |
| 15 | Read-only integer | Room temperature in °F. The installed controller reported 69, and Home Assistant displayed 69 °F. |
| 19 | Enum | 0 Cancel; 1–8 correspond to hours. Inputs 30m and 9h mapped to 0 during bench testing. |
| 101 | Enum | 0–4 correspond to L1–L5 brightness |
| 102 | Enum | 0–15 correspond to C1–C16 strip colors |
| 103 | Enum | 0–5 correspond to LC0–LC5 strip modes |
| 104 | Enum | 0 Work, 1 Sleep, 2 Recreation |
| 21 | Bitmask | The installed controller reported 0. Meaning unknown. Disabled by default. |

On the bench, the stock board translated a LAN flame setting of F2 to `55 AA 00 06 00 05 05 04 00 01 01 15`. See the [captured stock commands](bench-controls.json).

The installed EF05-36B controller identified itself as `{"p":"qjxbi02uhrejfkzc","v":"1.0.0","m":0}`. The ESP8266 completed initialization and received every datapoint in the table. Home Assistant also recorded power changes and a heat-level change from Off to Low and back to Off. The owner confirmed the installed fireplace operates as expected.

[Tuya MCU serial protocol](https://developer.tuya.com/en/docs/iot/tuya-cloud-universal-serial-port-access-protocol?id=K9hhi0xxtn9cb) · [Tuya WBR3 specifications](https://developer.tuya.com/en/docs/iot/wbr3-module-datasheet?id=K9dujs2k5nriy)

## Repeating the detached-board capture

Install pySerial with `python -m pip install pyserial`. Connect a CP210x to the detached carrier's appliance UART, then run `python tools/controller_bench.py --port COM8 --seconds 20` with your adapter's port. This covers the ESP8266 firmware's 15-second heartbeat interval. The program replies to startup and network-status frames and records both directions in a local JSONL file. The emulator leaves the state query unanswered because the physical controller supplies that data. Keep raw captures private.
