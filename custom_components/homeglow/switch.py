"""Aggregate the selected fireplace without changing its physical controls."""
from homeassistant.components.switch import SwitchEntity
from homeassistant.const import STATE_ON, STATE_OFF
from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.event import async_track_state_change_event

from .const import DOMAIN, MARKER, MODES
from .sources import controls


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([Fireplace(entry)])


class Fireplace(SwitchEntity):
    _attr_should_poll = False
    _attr_has_entity_name = True
    _attr_name = None
    _attr_icon = "mdi:fireplace"

    def __init__(self, entry):
        self.source_device = entry.data["device"]
        self._attr_unique_id = self.source_device
        self._attr_device_info = dr.DeviceInfo(
            identifiers={(DOMAIN, self.source_device)}, name=entry.title,
            manufacturer="HomeGlow", model="Fireplace bridge",
        )
        self.bindings = {}
        self._unsubscribe = None

    async def async_added_to_hass(self):
        self.hass.data[DOMAIN][self.source_device] = self
        self.async_on_remove(self.hass.bus.async_listen(
            er.EVENT_ENTITY_REGISTRY_UPDATED, self._rebind))
        self._rebind()

    async def async_will_remove_from_hass(self):
        self.hass.data[DOMAIN].pop(self.source_device, None)
        if self._unsubscribe:
            self._unsubscribe()

    @callback
    def _rebind(self, event=None):
        found = controls(self.hass, self.source_device)
        if found == self.bindings and event is not None:
            return
        if self._unsubscribe:
            self._unsubscribe()
        self.bindings = found
        self._unsubscribe = async_track_state_change_event(
            self.hass, list(found.values()), self._changed) if found else None
        if event is not None:
            self.async_write_ha_state()

    @callback
    def _changed(self, event):
        self.async_write_ha_state()

    def source(self, key):
        entity_id = self.bindings.get(key)
        return self.hass.states.get(entity_id) if entity_id else None

    @property
    def available(self):
        power = self.source("power")
        return power is not None and power.state in (STATE_ON, STATE_OFF)

    @property
    def is_on(self):
        power = self.source("power")
        return power is not None and power.state == STATE_ON

    @property
    def extra_state_attributes(self):
        modes = {}
        for key in MODES:
            if state := self.source(key):
                modes[key] = {"options": list(state.attributes.get("options", [])), "value": state.state}
        result = {MARKER: True, "fireplace_modes": modes}
        for key in ("target", "ambient"):
            if state := self.source(key):
                result[key] = {field: state.attributes.get(field)
                               for field in ("unit_of_measurement", "min", "max", "step")}
                result[key]["value"] = state.state
        return result

    async def command(self, key, service, values, context):
        state = self.source(key)
        if not self.available or state is None or state.state in ("unknown", "unavailable"):
            raise HomeAssistantError("Fireplace control is unavailable")
        await self.hass.services.async_call(
            state.domain, service, {**values, "entity_id": state.entity_id},
            blocking=True, context=context)

    async def async_turn_on(self, **kwargs):
        await self.command("power", "turn_on", {}, self._context)

    async def async_turn_off(self, **kwargs):
        await self.command("power", "turn_off", {}, self._context)
