"""Generate original, seamless ambient loops for M34 using only Python's stdlib."""
from __future__ import annotations

import math
import random
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RATE = 22050
SECONDS = 6
PROFILES = {
    "forest": (88.0, 0.035, 0.09),
    "wetland": (54.0, 0.055, 0.08),
    "coast": (72.0, 0.045, 0.12),
    "volcanic": (43.0, 0.06, 0.06),
    "ice_crystal": (260.0, 0.018, 0.045),
    "ruins_bones": (118.0, 0.028, 0.045),
    "rift": (37.0, 0.075, 0.035),
    "settlement": (146.0, 0.018, 0.045),
}


def render(name: str, base: float, depth: float, air: float) -> bytes:
    rng = random.Random("primalbound-m34-" + name)
    partials = [(rng.randint(1, 22), rng.uniform(-math.pi, math.pi), rng.uniform(0.15, 1.0)) for _ in range(16)]
    samples = RATE * SECONDS
    output = bytearray(samples * 2)
    for index in range(samples):
        t = index / RATE
        tone = sum(math.sin(math.tau * (round(base * harmonic / 5.0 * SECONDS) / SECONDS) * t + phase) * amplitude / harmonic
                   for harmonic, phase, amplitude in partials)
        slow = math.sin(math.tau * (1.0 / SECONDS) * t)
        detail_frequency = round(base * 2.0 * SECONDS) / SECONDS
        detail = math.sin(math.tau * detail_frequency * t) * air
        value = depth * tone / 5.2 + detail + 0.035 * slow
        value = max(-0.85, min(0.85, value))
        struct.pack_into("<h", output, index * 2, round(value * 32767))
    return bytes(output)


def main() -> None:
    out = ROOT / "assets" / "ambience"
    out.mkdir(parents=True, exist_ok=True)
    for name, profile in PROFILES.items():
        path = out / f"m34_{name}.wav"
        with wave.open(str(path), "wb") as file:
            file.setnchannels(1)
            file.setsampwidth(2)
            file.setframerate(RATE)
            file.writeframes(render(name, *profile))
        print(f"Generated {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
