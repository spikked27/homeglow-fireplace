"""HomeGlow's adapter for the Google bridge in Home Assistant Core 2026.12.

Use Core's existing account, authorization, exposure, OnOff and state reporting.
Additional traits match only the aggregate switch. Never replace the core module.
"""
import math

from homeassistant.components.google_assistant import helpers, trait
from homeassistant.exceptions import HomeAssistantError

from .const import DOMAIN, MARKER, MODES


def fault(code, message):
    return trait.SmartHomeError(code, message)


def as_number(value):
    try:
        result = float(value)
    except (ValueError, TypeError):
        return None
    return result if math.isfinite(result) else None


def celsius(value, unit):
    value = as_number(value)
    if value is None or unit not in ("°F", "°C"):
        return None
    return round((value - 32) * 5 / 9 if unit == "°F" else value, 4)


class FireplaceTrait(trait._Trait):
    @staticmethod
    def supported(domain, features, device_class, attributes):
        return domain == "switch" and attributes.get(MARKER) is True

    def fireplace(self):
        for device in self.hass.data.get(DOMAIN, {}).values():
            if device.entity_id == self.state.entity_id and device.available:
                return device
        raise fault("deviceOffline", "Fireplace unavailable")

    async def write(self, device, key, service, values, context):
        try:
            await device.command(key, service, values, context)
        except HomeAssistantError as err:
            raise fault("deviceNotReady", str(err)) from err


class FireplaceModes(FireplaceTrait):
    name = "action.devices.traits.Modes"
    commands = ["action.devices.commands.SetModes"]

    def sync_options(self):
        return {"type": "action.devices.types.FIREPLACE"}

    def sync_attributes(self):
        modes = []
        for key, mode in self.state.attributes["fireplace_modes"].items():
            if not mode["options"]:
                continue
            settings = [{"setting_name": value, "setting_values": [
                {"lang": "en", "setting_synonym": [value]}]} for value in mode["options"]]
            modes.append({"name": key, "name_values": [
                {"lang": "en", "name_synonym": [MODES[key]]}],
                "settings": settings, "ordered": key in ("heat", "flame_brightness", "timer")})
        return {"availableModes": modes}

    def query_attributes(self):
        return {"currentModeSettings": {
            key: mode["value"] for key, mode in self.state.attributes["fireplace_modes"].items()
            if mode["value"] in mode["options"]}}

    async def execute(self, command, data, params, challenge):
        device = self.fireplace()
        settings = params.get("updateModeSettings")
        if not isinstance(settings, dict) or not settings:
            raise fault("valueOutOfRange", "Missing fireplace settings")
        for key, value in settings.items():
            state = device.source(key) if key in MODES else None
            if state is None or state.state in ("unknown", "unavailable"):
                raise fault("functionNotSupported", "Fireplace mode unavailable")
            if value not in state.attributes.get("options", ()):
                raise fault("valueOutOfRange", "Unknown fireplace setting")
        for key, value in settings.items():
            await self.write(device, key, "select_option", {"option": value}, data.context)


class FireplaceTemperature(FireplaceTrait):
    name = "action.devices.traits.TemperatureControl"
    commands = ["action.devices.commands.SetTemperature"]

    @staticmethod
    def supported(domain, features, device_class, attributes):
        target = attributes.get("target", {})
        return (FireplaceTrait.supported(domain, features, device_class, attributes)
                and isinstance(target, dict)
                and target.get("unit_of_measurement") in ("°F", "°C")
                and all(as_number(target.get(key)) is not None for key in ("min", "max", "step"))
                and float(target["step"]) > 0)

    def sync_attributes(self):
        target = self.state.attributes["target"]
        unit = target["unit_of_measurement"]
        return {"temperatureRange": {"minThresholdCelsius": celsius(target["min"], unit),
                                     "maxThresholdCelsius": celsius(target["max"], unit)},
                "temperatureStepCelsius": float(target["step"]) * (5 / 9 if unit == "°F" else 1),
                "temperatureUnitForUX": unit[-1]}

    def query_attributes(self):
        result = {}
        for key, field in (("target", "temperatureSetpointCelsius"),
                           ("ambient", "temperatureAmbientCelsius")):
            reading = self.state.attributes.get(key, {})
            value = celsius(reading.get("value"), reading.get("unit_of_measurement"))
            if value is not None:
                result[field] = value
        return result

    async def execute(self, command, data, params, challenge):
        device = self.fireplace()
        target = device.source("target")
        if target is None or target.state in ("unknown", "unavailable"):
            raise fault("deviceNotReady", "Target temperature unavailable")
        value = as_number(params.get("temperature"))
        if value is None:
            raise fault("valueOutOfRange", "Invalid temperature")
        details = target.attributes
        if details["unit_of_measurement"] == "°F":
            value = value * 9 / 5 + 32
        low, high, step = (float(details[key]) for key in ("min", "max", "step"))
        if not low - 0.01 <= value <= high + 0.01:
            raise fault("valueOutOfRange", "Outside the supported temperature range")
        setting = min(high, max(low, low + round((value - low) / step) * step))
        await self.write(device, "target", "set_value", {"value": setting}, data.context)


def attach():
    for cls in (FireplaceModes, FireplaceTemperature):
        if cls not in trait.TRAITS:
            trait.register_trait(cls)
    helpers.supported_traits_for_state.cache_clear()


def detach():
    for cls in (FireplaceModes, FireplaceTemperature):
        if cls in trait.TRAITS:
            trait.TRAITS.remove(cls)
    helpers.supported_traits_for_state.cache_clear()
