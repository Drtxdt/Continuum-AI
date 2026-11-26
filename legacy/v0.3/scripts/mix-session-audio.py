"""Render a fictional, fixed 20-second archive recording. No microphone input."""
from pathlib import Path
from array import array
import math
import random
import wave

folder = Path(__file__).resolve().parent.parent / 'src/assets/session'
rate, duration = 16000, 20
rng = random.Random(4827)
samples = [0.0] * (rate * duration)
room = 0.0
for i in range(len(samples)):
    t = i / rate
    room = room * 0.94 + rng.uniform(-1, 1) * 0.06
    fade = min(1, t / 0.6, (duration - t) / 2.0)
    samples[i] = fade * (room * 0.018 + math.sin(2 * math.pi * 67 * t) * 0.0018)

def voice(index, offset, gain, cutoff=None):
    with wave.open(str(folder / f'voice-{index}.wav'), 'rb') as source:
        frames = array('h', source.readframes(source.getnframes()))
        source_rate = source.getframerate()
        channels = source.getnchannels()
    count = int(len(frames) / channels * rate / source_rate)
    if cutoff:
        count = min(count, int(cutoff * rate))
    start = int(offset * rate)
    for i in range(min(count, len(samples) - start)):
        position = min(len(frames) // channels - 1, int(i * source_rate / rate)) * channels
        envelope = min(1, i / 160, (count - i) / 220)
        samples[start + i] += frames[position] / 32768 * gain * envelope

voice(0, 0.45, 0.68)
voice(1, 4.5, 0.70)
voice(2, 8.5, 0.74, 1.85)
# Both contradictory lines use the exact same voice, pitch, and speaking rate.
voice(3, 9.2, 0.74)
for onset, length, gain in [(3.9, .3, .011), (7.2, .7, .016)]:
    for j in range(int(length * rate)):
        t = j / (length * rate)
        samples[int(onset * rate) + j] += rng.uniform(-1, 1) * math.sin(math.pi * t) * gain
pcm = array('h', (int(max(-.82, min(.82, value)) * 32767) for value in samples))
with wave.open(str(folder / 'interview.wav'), 'wb') as output:
    output.setnchannels(1)
    output.setsampwidth(2)
    output.setframerate(rate)
    output.writeframes(pcm.tobytes())
print('Rendered fictional archive audio: interview.wav (20 seconds).')
