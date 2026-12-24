#!/usr/bin/env python3
"""Cut the clips for Stems: 8 seconds in four files: drums, then with bass, then with the melody, then everything.

  python tools/build_game_audio.py <folder of full songs> [--count 60] [--root <folder>]

The full songs come from `node tools/build_audio.mjs --force --keep <folder>` and can be deleted afterwards.
Needs ffmpeg and `pip install demucs soundfile numpy` (demucs splits songs into drums, bass, vocals and the rest).

Output: public/audio/<hash>.m4a (not in git) and "stems" in src/settings/game-audio.json: [{ id, files: [4 names] }]
The same file holds the drops (tools/build_drops.py) and the mashups (tools/build_mashups.py).
"""
import argparse, hashlib, json, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
RATE, HOP = 44100, 512
read = lambda p: json.loads((ROOT / p).read_text())


def decode(path, rate=RATE, channels=2):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', str(channels), '-ar', str(rate), '-f', 'f32le', '-'],
                         stdin=subprocess.DEVNULL, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, channels).T.copy()


def save(x, name, root, fade_out=.12, fade_in=.01):
    """Write one mono clip at an even loudness."""
    x = x.mean(0) if x.ndim > 1 else x
    x = x * min(.13 / (np.sqrt(np.mean(x ** 2)) + 1e-9), .95 / (np.abs(x).max() + 1e-9))
    for n, end in ((int(fade_in * RATE), False), (int(fade_out * RATE), True)):
        ramp = np.linspace(0, 1, n)
        if end: x[-n:] *= ramp[::-1]
        else: x[:n] *= ramp
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        sf.write(t.name, x, RATE)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t.name, '-c:a', 'aac_at', '-profile:a', '4', '-b:a', '40k', '-map_metadata', '-1',
                        '-movflags', '+faststart', str(root / 'public/audio' / f'{name}.m4a')], stdin=subprocess.DEVNULL, check=True)


def spectrum(mono, n=2048):
    """Loudness over time, and how much is starting at each moment."""
    frames = np.lib.stride_tricks.sliding_window_view(mono, n)[::HOP] * np.hanning(n)
    mag = np.concatenate([np.abs(np.fft.rfft(f, axis=1)) for f in np.array_split(frames, max(1, len(frames) // 4000))])
    onset = np.maximum(0, np.diff(np.log1p(mag), axis=0, prepend=np.log1p(mag[:1]))).sum(1)
    return (mag ** 2).sum(1), onset


def tempo(onset):
    """Beats a minute, 80 to 160, and where the first beat is, in seconds."""
    o = onset - np.convolve(onset, np.ones(43) / 43, 'same')
    fps, best = RATE / HOP, (0, 120, 0)
    ac = np.correlate(o[:12000], o[:12000], 'full')[len(o[:12000]) - 1:]
    for bpm in np.arange(80, 160, .25):
        lag = 60 / bpm * fps
        score = sum(np.interp(lag * k, np.arange(len(ac)), ac) for k in (1, 2, 4, 8))
        if score > best[0]: best = (score, bpm, lag)
    _, bpm, lag = best
    steps = np.arange(0, len(o) - lag, lag)
    phase = max(np.arange(0, lag, 1), key=lambda p: np.interp(steps + p, np.arange(len(o)), o).sum())
    return float(bpm), float(phase / fps)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('folder', type=Path)
    ap.add_argument('--count', type=int, default=60)
    ap.add_argument('--root', type=Path, default=ROOT, help='where the clips and the list go')
    a = ap.parse_args()
    music = read('src/settings/music.json')
    files = {p.stem: p for p in a.folder.iterdir() if p.suffix != '.log'}
    # Whole songs only: no interludes, and only the first version of a song.
    seen, songs = set(), []
    for s in sorted(music, key=lambda s: len(s['title'])):
        base = re.sub(r'\s*[(\[].*', '', s['title']).lower() or s['title'].lower()
        if base in seen or 'interlude' in s['title'].lower() or s['id'] not in files: continue
        seen.add(base); songs.append(s)

    import torch
    from demucs.apply import apply_model
    from demucs.pretrained import get_model
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    model = get_model('htdemucs').to(dev).eval()

    found = []
    for i, s in enumerate(songs):
        x = decode(files[s['id']]); mono = x.mean(0); seconds = len(mono) / RATE
        if seconds < 70: continue
        full, onset = spectrum(mono)
        bpm, first = tempo(onset)
        fps = RATE / HOP
        loud = [full[int(t * fps):int((t + 12) * fps)].mean() for t in range(15, int(seconds) - 20)]
        # Start on a beat, in a full part of the song: a late one is likelier to have the voice in it.
        t0 = 15 + int(np.argmax(np.array(loud) > np.quantile(loud, .85))) if loud else 30
        t0 = first + round((t0 - first) * bpm / 60) * 60 / bpm
        part = torch.tensor(x[:, int(t0 * RATE):int((t0 + 13) * RATE)])
        ref = part.mean(0); norm = (part - ref.mean()) / (ref.std() + 1e-8)
        with torch.no_grad(): out = apply_model(model, norm[None].to(dev), split=True, overlap=.25)[0].cpu().numpy() * float(ref.std())
        stem = dict(zip(model.sources, out))
        rms = {k: float(np.sqrt(np.mean(v[:, :8 * RATE] ** 2))) for k, v in stem.items()}
        found.append(dict(id=s['id'], stem=stem, rms=rms))
        if (i + 1) % 20 == 0: print(f'  ... {i + 1}/{len(songs)}', flush=True)

    out, tag = [], lambda *k: hashlib.sha1('|'.join(['g1', *k]).encode()).hexdigest()[:12]
    # Stems: every layer has to add something you can hear.
    clear = lambda f: min(f['rms'][k] for k in ('drums', 'bass', 'other')) / max(f['rms'].values())
    good = sorted((f for f in found if clear(f) > .12), key=clear, reverse=True)[:a.count]
    for f in good:
        mix, files_ = 0, []
        for n, layer in enumerate((['drums'], ['bass'], ['other'], ['vocals'])):
            mix = mix + sum(f['stem'][k][:, :8 * RATE] for k in layer); name = tag('stem', f['id'], str(n)); save(mix.copy(), name, a.root); files_.append(name)
        out.append(dict(id=f['id'], files=files_))
    held = a.root / 'src/settings/game-audio.json'
    held.write_text(json.dumps({**json.loads(held.read_text()), 'stems': out}, indent=1) + '\n')
    print(len(out), f'from {len(found)} songs')


if __name__ == '__main__':
    main()
