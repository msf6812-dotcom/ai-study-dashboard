# PRESS PLAY: a fan-made Spotify motion concept (9:16, 32.4 s, 60 fps)
Original visuals, music and sound design, all generated from code. Not affiliated with Spotify.
- `film/audio/score.py`: tech-house track (126 BPM) + 160 beat-locked sound effects (`uv run film/audio/score.py`)
- `film/film.js`, `film/sets.js`: every scene as a pure function of time (canvas + three.js)
- Renders (`press-play.mp4`, `press-play-sfx-only.mp4`) are about 75 MB each and are not kept in git
Display type: Anybody (OFL). Small type: Instrument Sans (OFL).

## One Tap (`glass/`), the current version: 24 s, 9:16, 60 fps
Dark glass look, sound effects over a synthesized water ambience, no music. Fan-made concept, not affiliated with Spotify.
- `glass/audio/score.py`: all sound design (reuses helpers from `film/audio/score.py`)
- `glass/film.js`: the film. `glass/assets/logo.png` is the Spotify logo image supplied by the project owner (cropped only); Spotify owns that trademark
- `glass/assets/c0-c4.jpg`: Unsplash photos (Unsplash License), ids 1470229722913-7c0e2dbbafd3, 1604495772376-9657f0035eb5, 1514525253161-7a46d19cd819, 1502134249126-9f3755a50d78, 1519501025264-65ba15a82390. They are stand-ins, not official cover art
- Type: Figtree (OFL)

## Rush (`rush/`), the current version: 20.4 s, 9:16, 60 fps
Fast cut: one visible finger, one continuous camera. `beats.json` is the single clock that both `film.js` and `audio/score.py` read.
- Sound is built only from CC0 recordings in `rush/audio/rec/`, no synth tones or chimes: finger on a phone, underwater and water drops by Joseph Sardin (BigSoundBank.com), everything else from SFX Kit by Wyzowl
- Extra covers `c5-c13.jpg` are Unsplash photos (Unsplash License), stand-ins and not official cover art

## Drop (`drop/`), the current version: 25.85 s, 9:16, 60 fps
Full-screen interface (no device), colour floods per song, full end screen, timed to "Where You Are" at 126 BPM. The recording plays once, uncut; its drop is beat 36 (17.14 s). `beats.json` is the single clock.
- `drop/audio/song.wav` is the owner's own recording and is deliberately not in git (commercial music). `score.py` needs it to build the mix; it also writes `sfx_only.wav`
- Sound effects: CC0 recordings, same sources as `rush/`
- `drop/assets/covers/` holds the official album artwork and is not in git (rights belong to the labels); without it the film falls back to the stock photos in `drop/assets/`
