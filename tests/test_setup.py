"""Load the installed component through Core's config flow and entity platform."""
import asyncio
from pathlib import Path
from shutil import copytree
from types import MappingProxyType

from homeassistant import config_entries, loader
from homeassistant.core import HomeAssistant
from homeassistant.helpers import area_registry, device_registry, entity_registry, frame
from homeassistant.setup import async_setup_component

from custom_components.homeglow.const import SOURCES


def test_config_flow_and_state_updates(tmp_path):
    async def run():
        component = Path(__file__).resolve().parents[1] / "custom_components" / "homeglow"
        copytree(component, tmp_path / "custom_components" / "homeglow")
        hass = HomeAssistant(str(tmp_path))
        loader.async_setup(hass)
        frame.async_setup(hass)
        hass.config.skip_pip = True
        hass.config_entries = config_entries.ConfigEntries(hass, {})
        await hass.config_entries.async_initialize()
        device_registry.async_setup(hass)
        await asyncio.gather(area_registry.async_load(hass), device_registry.async_load(hass),
                             entity_registry.async_load(hass))
        entry = config_entries.ConfigEntry(
            domain="esphome", title="Test fireplace", unique_id="test-esp", version=1,
            minor_version=1, data={}, source="user", options={}, subentries_data=(),
            discovery_keys=MappingProxyType({}))
        hass.config_entries._entries[entry.entry_id] = entry
        dev = device_registry.async_get(hass).async_get_or_create(
            config_entry_id=entry.entry_id, connections={("mac", "02:00:00:00:00:01")},
            name="Bench unit")
        registry = entity_registry.async_get(hass)
        ids = {}
        for key, (domain, name) in SOURCES.items():
            source = registry.async_get_or_create(domain, "esphome", key, device_id=dev.id,
                                                  original_name=name, suggested_object_id="test_" + key)
            ids[key] = source.entity_id
            hass.states.async_set(source.entity_id, "off" if key == "power" else "0")
        assert await async_setup_component(hass, "homeglow", {})
        flow = await hass.config_entries.flow.async_init("homeglow", context={"source": "user"})
        assert flow["type"] == "form"
        result = await hass.config_entries.flow.async_configure(
            flow["flow_id"], {"device": dev.id, "name": "Fireplace"})
        assert result["type"] == "create_entry"
        await hass.async_block_till_done()
        wrapper_id = registry.async_get_entity_id("switch", "homeglow", dev.id)
        assert wrapper_id and hass.states.get(wrapper_id).state == "off"
        registry.async_update_entity(ids["power"], new_entity_id="switch.renamed_fire")
        hass.states.async_set("switch.renamed_fire", "on")
        await hass.async_block_till_done()
        assert hass.states.get(wrapper_id).state == "on"
        hass.states.async_set("switch.renamed_fire", "unavailable")
        await hass.async_block_till_done()
        assert hass.states.get(wrapper_id).state == "unavailable"
        assert await hass.config_entries.async_unload(result["result"].entry_id)
        await hass.async_block_till_done()
    asyncio.run(run())
