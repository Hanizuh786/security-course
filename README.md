# The 20-Day Offensive Security Course

An advanced, hands-on path from "I don't know security" to attacking and defending modern
web, API, payment, data and AI/LLM systems — built for a full-stack developer, with a
penetration-test report and portfolio pieces at the end.

Open **`index.html`** in a browser, or host the folder on GitHub Pages (see Day 20).

## Layout

```
security-course/
├── index.html        the course site (reads the day files below)
├── days/             day00–day20, Markdown
├── labs/             runnable labs (Python standard library + OpenSSL + Nmap)
│   ├── make_data.py  generates the invented breach evidence
│   ├── m02_target.py   practice scan target (localhost)
│   ├── m03_shop.py     vulnerable web app  (--fixed for the repaired build)
│   ├── m04_passwords.py / m11_totp.py  crypto & auth demos
│   ├── pay_shop.py     vulnerable payment checkout (--fixed)
│   ├── data_lab.py     secret scanning, tokenization, envelope encryption
│   ├── m05_intel.py m08_acl.py m10_prioritise.py m12_detect.py m13_timeline.py m14_risk.py
│   └── capstone/     grader + report template
└── README.md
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
