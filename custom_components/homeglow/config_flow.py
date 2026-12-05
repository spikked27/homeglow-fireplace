"""Select an installed HomeGlow ESPHome controller."""
import probatio as vol

from homeassistant import config_entries
from homeassistant.helpers import device_registry as dr, selector

from .const import DOMAIN, SOURCES
from .sources import controls


class HomeGlowFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        devices = dr.async_get(self.hass).devices
        candidates = {dev.id: dev.name_by_user or dev.name or "Fireplace"
                      for dev in devices if not dev.disabled_by
                      and set(controls(self.hass, dev.id)) == SOURCES.keys()}
        if user_input and user_input["device"] in candidates:
            device = user_input["device"]
            await self.async_set_unique_id(device)
            self._abort_if_unique_id_configured()
            return self.async_create_entry(title=user_input["name"], data=user_input)
        if not candidates:
            return self.async_abort(reason="no_devices")
        options = [{"value": key, "label": name} for key, name in candidates.items()]
        schema = vol.Schema({
            vol.Required("device"): selector.SelectSelector(
                selector.SelectSelectorConfig(options=options, mode="dropdown")),
            vol.Required("name", default="Fireplace"): str,
        })
        return self.async_show_form(step_id="user", data_schema=schema)
