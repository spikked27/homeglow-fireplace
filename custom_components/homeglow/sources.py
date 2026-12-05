"""Bind controls using ESPHome's original entity names and HA device registry."""

from homeassistant.helpers import entity_registry as er

from .const import SOURCES


def controls(hass, device_id):
    registry = er.async_get(hass)
    entries = er.async_entries_for_device(registry, device_id)
    found = {}
    for key, (domain, name) in SOURCES.items():
        matches = [entry.entity_id for entry in entries
                   if entry.platform == "esphome" and entry.domain == domain
                   and not entry.disabled_by and entry.original_name == name]
        if len(matches) == 1:
            found[key] = matches[0]
    return found
