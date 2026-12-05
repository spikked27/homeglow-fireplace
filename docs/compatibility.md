# Fireplace compatibility

| Fireplace or listing | Evidence | Status |
| --- | --- | --- |
| Brayden Studio Hanniel Simple Surround, insert label **EF05-36B**, DK-WIFI02-C originally fitted with WBR3 | The ESP8266 replacement received all ten dashboard values from the installed controller at 9600 baud. Home Assistant recorded power and heat-level changes. | ESP8266 state reporting verified on one fireplace. WBR3 replacement firmware has compile coverage only. |
| Hanniel Simple Surround, Wayfair US **W112457237** or Canadian listing **C112430277**; finishes **Marble**, **White+Grey Marble**, **White+Marble** | The retailer groups these mantel finishes under the Hanniel listing. Their listing describes the 36-inch insert and surround lighting. The finish does not identify the electronics revision. | Likely candidates **when the insert and controller identifiers match**. No separate test for each finish or market. |

[Wayfair US model family and finishes](https://www.wayfair.com/furniture/pdp/brayden-studio-hanniel-simple-surround-electric-fireplace-w112457237.html) · [Wayfair Canada listing](https://www.wayfair.ca/fr/home/pdp/brayden-studio-foyer-electrique-simple-hanniel-c112430277.html)

### Checking another fireplace

Check the insert label, the carrier marking **DK-WIFI02-C**, the **WBR3** marking and the connector voltage. The reference unit advertises Tuya product ID `qjxbi02uhrejfkzc`. A matching PID and a controller whose reports match the [datapoint map](protocol.md) make a stronger case than the Wi-Fi chip or app alone. A different brand can use a WBR3 with an entirely different datapoint assignment.

Other named brands and EF-series sizes currently lack device-level evidence tying them to this controller. Report the insert, carrier revision, PID and a checksum-valid capture to add another model.
