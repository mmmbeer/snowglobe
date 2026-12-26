# Hollywick

Build a miniature porcelain Christmas village in your browser. Place a cottage, draw a frozen stream and watch villagers follow the streets to visit their neighbors.

[Play Hollywick](https://snowglobe.fairway3games.com) · [Explore the code map](CODE_MAP.md) · [Set up optional audio](#optional-audio)

![Hollywick village editor with a lit Christmas tree, shops, a skating pond and the building shelf](docs/village.jpg)

## Build a village

- Start with the sample, generate a village around a commons or choose **Village menu → Start empty village**.
- Choose from 90 buildings and add trees, ornaments and people. Select a piece to move, turn or customize it. The base grows and shrinks around your layout.
- Draw paths, streams and fences. Automatic routing connects doors, bridges and gatehouses. Turn off generated details for manual control.
- Drag the view to orbit. Use the wheel or pinch to zoom. Press **R** to rotate, **Shift+R** to turn back and **Esc** to cancel.
- Choose **Weather → Shake the globe** to lift snow around the buildings. On supported phones, enable shake detection in Weather and grant motion access if prompted.
- Use **Village menu → Save village** to keep named versions. Autosaves and named villages stay in the current browser and site origin. A local copy has separate storage from the hosted game.

## Make a Christmas card

Frame the village with the game camera, then select the envelope. Choose from 20 portrait and 20 landscape designs. Edit the wording, change fonts, and pan or zoom photos inside their frames. **Save PNG** exports a 5 × 7 inch card at 300 dpi, either 1,500 × 2,100 pixels or the reverse.

![The Christmas card editor showing the Midnight Star design, village framing and template gallery](docs/card.jpg)

## Run locally

The [dist](dist/) directory is the editable application source. The browser loads ES modules, Three.js, icons and fonts directly. No bundler or package installation is required to play.

```sh
git clone https://github.com/mmmbeer/snowglobe.git
cd snowglobe
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000/) in a browser with WebGL 2 enabled. Use HTTP for local development so modules and the layout worker can load. To deploy, serve the contents of `dist/` over HTTPS, preserve the directory structure and serve JavaScript with a JavaScript MIME type. Use HTTPS for device motion on a phone.

## Optional audio

This checkout runs silently. It contains the playback logic and cue timings. The hosted edition uses separately installed recordings.

1. Use recordings you have permission to distribute with your deployment. Place either or both MP3s in [dist/audio](dist/audio/). Keep them out of Git.
2. Configure the relevant channel using the table below.
3. In [config.js](dist/audio/config.js), set `music` or `effects` to `true` only for installed channels. Add any required attribution strings to `credits`.
4. Reload and click or tap once to unlock Web Audio. Open **Village menu → Music & sound** to set levels. Place a cottage and a snowman to check two different cues.

| Local file | How to connect it |
| --- | --- |
| `dist/audio/winter.mp3` | Background track. Set `song.loopStart` and `song.loopEnd` in [sound.js](dist/audio/sound.js) to seamless points within your track, in seconds. The existing values are 10.78 and 22.78. For a whole-track loop, use 0 and `buffer.duration`. |
| `dist/audio/pieces.mp3` | One file with individual effects arranged in sequence. In [clips.js](dist/audio/clips.js), map each cue name to `[startSeconds, durationSeconds]`. Keep every referenced cue inside the decoded recording. |

[layers.js](dist/audio/layers.js) assigns effects to pieces. Each layer uses `[cueName, gain, delaySeconds, playbackRate]`. Delay defaults to 0 and rate to 1. Update the mapping if you change the cue names. Deploy private recordings separately and keep the repository defaults disabled.

## Check a change

Use Node.js 24 from the repository root. The test suite uses built-in Node modules and mocked browser APIs. The repository check uses Node's experimental VM module linker and may print an experimental feature warning.

```sh
node --test tests/*.mjs
node --experimental-vm-modules scripts/check-repo.mjs
node scripts/benchmark-layout.mjs
```

The repository check flags scripts of 500 lines or more, missing or stale map links, circular static imports and common audio files. The benchmark reports CPU layout timings. For visual changes, also check the live canvas, rotate the camera, move a piece and open both card orientations.

See the [code map](CODE_MAP.md) for the edit and snow pipelines and a directory of every script.

## Assets and tools

The models are built in JavaScript. The checkout includes baked motion channels for the village rig. Raw animation packs are excluded. Only maintainers rebaking motion need the optional tools. [retarget.mjs](scripts/retarget.mjs) uses the `three` package and a local folder containing `walk.fbx` and `idle.fbx`. [retarget-visits.py](scripts/retarget-visits.py) runs in Blender and lists its expected clip names.

See the [runtime and UI notices](dist/vendor/licenses.txt) and [card font licenses](dist/cards/fonts/licenses.txt) for third-party terms.
