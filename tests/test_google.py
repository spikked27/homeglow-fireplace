"""Exercise real Core Google SYNC, QUERY and EXECUTE without a physical heater."""
import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch

import pytest
from homeassistant.components.google_assistant import helpers, trait
from homeassistant.core import Context, State

from custom_components.homeglow import bridge
from custom_components.homeglow.const import DOMAIN, MODES, SOURCES
from custom_components.homeglow.switch import Fireplace

OPTIONS = {
    "heat": ["Off", "Low", "High"], "flame_color": ["F1", "F2"],
    "flame_brightness": ["L1", "L2"], "strip_color": ["C1", "C2"],
    "strip_mode": ["LC0", "LC1"], "preset": ["Work", "Sleep"],
    "timer": ["Cancel", "1 h"],
}


@pytest.fixture
def installed():
    hass = Mock()
    hass.services.async_call = AsyncMock()
    device = Fireplace(SimpleNamespace(data={"device": "source"}, title="Fireplace"))
    device.entity_id = "switch.fireplace"
    device.hass = hass
    hass.data = {DOMAIN: {"source": device}}
    states = {}
    for key, (domain, _) in SOURCES.items():
        entity_id = domain + ".source_" + key
        device.bindings[key] = entity_id
        attrs = {}
        if key in OPTIONS:
            attrs = {"options": OPTIONS[key]}
            value = OPTIONS[key][0]
        elif key in ("target", "ambient"):
            attrs = {"unit_of_measurement": "°F", "min": 62, "max": 82, "step": 1}
            value = "64" if key == "target" else "69"
        else:
            value = "off"
        states[entity_id] = State(entity_id, value, attrs)
    hass.states.get.side_effect = states.get
    config = SimpleNamespace(entity_config={}, is_local_sdk_active=False, should_report_state=False)
    def google():
        state = State(device.entity_id, "off" if device.available else "unavailable",
                      device.extra_state_attributes)
        return helpers.GoogleEntity(hass, config, state)
    bridge.attach()
    try:
        yield device, states, google
    finally:
        bridge.detach()


def serialize(entity):
    with patch.object(helpers, "_get_registry_entries", return_value=(None, None, None)), \
         patch.object(helpers.intent, "async_get_entity_aliases", return_value=["Fireplace"]):
        return entity.sync_serialize("test", "instance")


def test_discovery_and_query(installed):
    device, states, google = installed
    payload = serialize(google())
    assert payload["type"] == "action.devices.types.FIREPLACE"
    assert payload["id"] == device.entity_id
    assert set(payload["traits"]) == {"action.devices.traits." + t for t in ("OnOff", "Modes", "TemperatureControl")}
    assert {m["name"] for m in payload["attributes"]["availableModes"]} == MODES.keys()
    query = google().query_serialize()
    assert query["on"] is False and query["online"]
    assert query["temperatureAmbientCelsius"] == pytest.approx(20.5556)
    assert query["currentModeSettings"]["heat"] == "Off"
    states[device.bindings["heat"]] = State(device.bindings["heat"], "High", {"options": ["Off", "High"]})
    assert google().query_serialize()["currentModeSettings"]["heat"] == "High"
    assert len(serialize(google())["attributes"]["availableModes"][0]["settings"]) == 2
    del states[device.bindings["power"]]
    assert google().query_serialize() == {"online": False}


def test_commands(installed):
    device, states, google = installed
    data = SimpleNamespace(context=Context())
    def send(command, params):
        asyncio.run(google().execute(data, {"command": "action.devices.commands." + command, "params": params}))
    for on, service in ((True, "turn_on"), (False, "turn_off")):
        send("OnOff", {"on": on})
        device.hass.services.async_call.assert_awaited_with(
            "switch", service, {"entity_id": device.entity_id}, blocking=True, context=data.context)
        device.async_set_context(data.context)
        asyncio.run(device.async_turn_on() if on else device.async_turn_off())
        device.hass.services.async_call.assert_awaited_with(
            "switch", service, {"entity_id": device.bindings["power"]},
            blocking=True, context=data.context)
    for mode, options in OPTIONS.items():
        send("SetModes", {"updateModeSettings": {mode: options[-1]}})
        device.hass.services.async_call.assert_awaited_with(
            "select", "select_option", {"option": options[-1], "entity_id": device.bindings[mode]},
            blocking=True, context=data.context)
    send("SetTemperature", {"temperature": 20})
    device.hass.services.async_call.assert_awaited_with(
        "number", "set_value", {"value": 68, "entity_id": device.bindings["target"]},
        blocking=True, context=data.context)
    device.hass.services.async_call.reset_mock()
    with pytest.raises(trait.SmartHomeError):
        send("SetTemperature", {"temperature": 90})
    with pytest.raises(trait.SmartHomeError):
        send("SetModes", {"updateModeSettings": {"heat": "High", "preset": "missing"}})
    device.hass.services.async_call.assert_not_called()
    states[device.bindings["heat"]] = State(device.bindings["heat"], "unavailable")
    with pytest.raises(trait.SmartHomeError):
        send("SetModes", {"updateModeSettings": {"heat": "High"}})


def test_isolation_and_unload(installed):
    registered = tuple(trait.TRAITS)
    bridge.attach()
    assert tuple(trait.TRAITS) == registered
    ordinary = State("switch.kitchen", "on")
    ordinary_traits = helpers.supported_traits_for_state(ordinary)
    assert bridge.FireplaceModes not in ordinary_traits
    assert bridge.FireplaceTemperature not in ordinary_traits
    bridge.detach()
    assert all(cls not in trait.TRAITS for cls in (bridge.FireplaceModes, bridge.FireplaceTemperature))
    assert tuple(helpers.supported_traits_for_state(ordinary)) == tuple(ordinary_traits)
