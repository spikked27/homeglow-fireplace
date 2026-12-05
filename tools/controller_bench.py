"""Emulate the HomeGlow controller on the detached Wi-Fi carrier and record frames."""

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from time import monotonic

import serial
from serial.tools import list_ports


def make_frame(cmd, data=b""):
    body = b"\x55\xaa\x03" + bytes([cmd]) + len(data).to_bytes(2, "big") + data
    return body + bytes([sum(body) & 255])


def take_frames(buf):
    while len(buf) >= 7:
        if buf[:2] != b"\x55\xaa":
            del buf[0]
            continue
        size = 7 + int.from_bytes(buf[4:6], "big")
        if size > 8192:
            del buf[0]
            continue
        if len(buf) < size:
            return
        if sum(buf[:size - 1]) & 255 != buf[size - 1]:
            del buf[0]
            continue
        frame = bytes(buf[:size])
        del buf[:size]
        yield frame


def run(port, seconds, on_frame=None, stop=None):
    if not any(p.device.upper() == port.upper() and (p.vid, p.pid) == (0x10C4, 0xEA60)
               for p in list_ports.comports()):
        raise SystemExit(f"CP210x is unavailable on {port}")
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    path = Path(__file__).with_name(f"controller-{stamp}.jsonl")
    uart = serial.Serial(port=None, baudrate=9600, timeout=0.05, write_timeout=1)
    uart.dtr = uart.rts = False
    uart.port = port
    first_heartbeat = True
    buf = bytearray()
    identity = b'{"p":"qjxbi02uhrejfkzc","v":"1.0.0","m":1}'
    with path.open("x", encoding="utf-8", buffering=1) as log, uart:
        print(f"Recording {port} at 9600 8N1 to {path.name}", flush=True)
        def record(direction, frame):
            row = {"utc": datetime.now(timezone.utc).isoformat(), "direction": direction,
                   "hex": frame.hex(" "), "cmd": frame[3]}
            log.write(json.dumps(row) + "\n")
            print(direction, row["hex"], flush=True)
        end = monotonic() + seconds
        while monotonic() < end and (stop is None or not stop.is_set()):
            buf.extend(uart.read(max(1, uart.in_waiting)))
            for frame in take_frames(buf):
                record("rx", frame)
                if on_frame:
                    on_frame(frame)
                if frame[2] != 0:
                    continue
                cmd, payload = frame[3], frame[6:-1]
                if cmd == 0 and not payload:
                    answer = bytes([0 if first_heartbeat else 1])
                    first_heartbeat = False
                elif cmd == 1 and not payload:
                    answer = identity
                elif cmd == 2 and not payload:
                    answer = b""
                elif cmd == 3 and len(payload) == 1:
                    answer = b""
                else:
                    # Only the real fireplace can report its actual datapoint state.
                    continue
                reply = make_frame(cmd, answer)
                uart.write(reply)
                record("tx", reply)


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--port", required=True, help="Serial port of the attached CP210x")
    args.add_argument("--seconds", type=int, default=20)
    options = args.parse_args()
    run(options.port, options.seconds)
