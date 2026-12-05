"""HomeGlow fireplace controls on the source ESPHome device."""

DOMAIN = "homeglow"
SOURCES = {
    "power": ("switch", "Power"),
    "target": ("number", "Target temperature"),
    "ambient": ("sensor", "Room temperature"),
    "heat": ("select", "Heat level"),
    "flame_color": ("select", "Flame color"),
    "flame_brightness": ("select", "Flame brightness"),
    "strip_color": ("select", "Strip color"),
    "strip_mode": ("select", "Strip mode"),
    "preset": ("select", "Preset"),
    "timer": ("select", "Shutoff timer"),
}
MODES = {key: name for key, (domain, name) in SOURCES.items() if domain == "select"}
MARKER = "homeglow_fireplace"
