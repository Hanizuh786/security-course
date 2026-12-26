# The 20-Day Offensive Security Course

An advanced, hands-on path from "I don't know security" to attacking and defending modern
web, API, payment, data and AI/LLM systems — built for a full-stack developer, with a
penetration-test report and portfolio pieces at the end.

Open **`index.html`** in a browser, or host the folder on GitHub Pages (see Day 20).

Every day has a narrated cartoon, a plain-words summary, a live simulator, a real incident told
step by step, a hands-on lab, runnable Python and a quiz. New to code? Thirteen **Programming from
zero** lessons come first, and everything in them runs in the browser.

## Layout

```
security-course/
├── index.html        the course site
├── days/             day00-day20, Markdown
├── code/             lesson01-lesson13, programming for beginners
├── media/            25 cartoons (MP4 and WebM), captions (VTT), posters
├── sims.js           the 24 live simulators
├── runner.js, py-worker.js   the Python boxes ("Run", "Watch it run", "Look inside this line")
├── vendor/           marked (MIT) and Pyodide (MPL-2.0), kept here so no CDN is needed for code
├── tools/            the animation engine, video scripts and renderer
├── labs/             runnable labs (Python standard library + OpenSSL + Nmap)
└── README.md
```

To preview locally: `python3 -m http.server`, then open http://localhost:8000.

## Change a cartoon

Edit `tools/scenes.js`, then (needs Node with Playwright, ffmpeg, and `pip install kokoro-onnx soundfile`
plus the two free Kokoro model files from the kokoro-onnx GitHub releases):

```bash
cd tools
python3 voices.py MODEL_DIR WAV_DIR 0 1      # narration, made on your own computer
node render.js WAV_DIR ../media day06        # one video
```

## Run the labs

```bash
cd labs
python3 make_data.py         # once, to create the evidence files
python3 m02_target.py        # then follow Day 2; each day names its script
```

No pip packages, no API keys, no AI tokens, no paid services. Tested on macOS with
Python 3.13, OpenSSL 3.x and Nmap 7.9.

## Safety

The apps under `labs/` are **deliberately vulnerable** and bind to `127.0.0.1` only.
Never deploy them as running services or expose them to a network. Attack only systems you
own or are authorised in writing to test. The payment lab uses a provider's **test card**
and a local stub — no real money, no real gateway.

## Hosting

Static site. Push to GitHub and enable **Pages** (Settings → Pages → branch `main`, root).
Serve the site; keep the labs as source only.
