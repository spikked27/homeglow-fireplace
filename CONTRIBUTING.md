# Contributing

For a compatibility report, include the insert model, carrier marking, module type, controls observed and whether the test used the stock bridge, a replacement bridge or the physical appliance. Photograph both sides if accessible. Remove serial numbers, QR codes, local keys and Wi-Fi details from submissions.

For card changes, run `npm ci`, `npx playwright install chromium` and `npm test`. The browser test covers mobile layout, discovery, settings, unavailable entities, renames, removals, additions and focus preservation. Set `RENDER_CARD=1` to regenerate the sample screenshots. Validate both firmware targets with ESPHome after changes to shared controls.
