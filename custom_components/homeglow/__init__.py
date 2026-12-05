"""One fireplace entity for Home Assistant and Google Home."""

from homeassistant.const import Platform

from . import bridge
from .const import DOMAIN


async def async_setup_entry(hass, entry):
    hass.data.setdefault(DOMAIN, {})
    bridge.attach()
    try:
        await hass.config_entries.async_forward_entry_setups(entry, [Platform.SWITCH])
    except BaseException:
        if not hass.data[DOMAIN]:
            bridge.detach()
        raise
    return True


async def async_unload_entry(hass, entry):
    if not await hass.config_entries.async_unload_platforms(entry, [Platform.SWITCH]):
        return False
    if not hass.data[DOMAIN]:
        bridge.detach()
    return True
