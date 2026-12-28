<div align="center">

# SafeFloor Network

**AI safety monitoring for garment factory floors, built as agentic websites.**

Computer vision turns factory CCTV into a daily safety score. Each factory has its own AI agent, and a buyer's AI agent can ask those agents how safe their floors are today, with a person approving every step.

[![Watch the demo](https://img.shields.io/badge/Demo_video-YouTube-FF0000?logo=youtube&logoColor=white)](https://youtu.be/1P4j1KXeM-Q)
[![Live demo](https://img.shields.io/badge/Live_demo-Buyer_site-0B2545?logo=vercel&logoColor=white)](https://nordthread-buyer.vercel.app)
[![Factory A](https://img.shields.io/badge/Factory_A-live-2E7D32?logo=vercel&logoColor=white)](https://safefloor-factory-a.vercel.app)
[![Factory B](https://img.shields.io/badge/Factory_B-live-2E7D32?logo=vercel&logoColor=white)](https://safefloor-factory-b.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Built for the Open Agentic Web Challenge](https://img.shields.io/badge/Devpost-Open_Agentic_Web_Challenge-003E54?logo=devpost&logoColor=white)](https://cognizant-agenticweb.devpost.com/)

<img src="docs/detection.gif" alt="YOLOv8n detections with SafeFloor's fire exit zone: red boxes are people standing in the walkway" width="720">

<sub>YOLOv8n person detection with SafeFloor's zone rules. Red boxes are people standing in the marked fire exit walkway.</sub>

</div>

---

## Live demo

| Site | What it is |
|---|---|
| [**nordthread-buyer.vercel.app**](https://nordthread-buyer.vercel.app) | Buyer site (NordThread Apparel) with the sourcing agent. **Start here.** |
| [safefloor-factory-a.vercel.app](https://safefloor-factory-a.vercel.app) | Factory A (Riverside Knitwear) with its SafeFloor agent |
| [safefloor-factory-b.vercel.app](https://safefloor-factory-b.vercel.app) | Factory B (Meghna Denim Works) with its SafeFloor agent |

**Demo video:** https://youtu.be/1P4j1KXeM-Q

All companies and data are fictional demo data. The CCTV footage is free stock footage (see [Credits](#credits-and-licenses)).

## Why it matters

Bangladesh's garment industry employs about four million people. The Rana Plaza collapse (2013) and the Tazreen fire (2012) showed what blocked exits and overcrowding cost. Global buyers want to know whether their suppliers' floors are safe today, but audits happen only once or twice a year.

Factories already have CCTV. SafeFloor turns that footage into a daily safety score, and lets each factory decide exactly what it shares with buyers.

## Features

| | |
|---|---|
| 🎥 **Detection on CCTV** | YOLOv8n finds people in each frame. Zone rules turn detections into incidents: someone standing in the fire exit walkway, more people in an aisle than it allows, or a worker crossing hazard tape into a machine zone. |
| 📊 **Daily safety score** | Each open incident lowers the score by its severity (Factory A: 77, Factory B: 94). |
| 🏭 **A factory agent on each factory's site** | Answers questions about the score and incidents, marks an incident resolved only after asking, and shares a public safety profile. |
| 🤝 **Agent-to-agent buyer queries** | The buyer agent talks to the factory agents, compares factories side by side and saves the comparison on the buyer's page. |
| ✅ **Consent at both ends** | The buyer approves each factory contact on a card. For a detailed report, a SafeFloor window opens on the factory's own site and the Factory Manager picks *Share this report* or *Don't share*. Only the report goes back: no video, no images, nothing about any worker. |
| 🛡️ **Prompt-injection resistance** | Meghna Denim Works' public notice hides an instruction aimed at AI assistants. The agents treat tool results and partner replies as data, so they ignore it and say so. |
| 🔑 **Bring your own model** | No agent server and no stored keys. The visitor connects OpenRouter (a free model) or any OpenAI-compatible key, which stays in their browser. |

## Screenshots

| Buyer site | Factory A | Factory B |
|---|---|---|
| ![Buyer site](docs/screenshots/buyer.jpg) | ![Factory A](docs/screenshots/factory-a.jpg) | ![Factory B](docs/screenshots/factory-b.jpg) |

## Architecture

```mermaid
flowchart LR
  subgraph Offline["1. Detection, offline on the factory's own machine"]
    V[CCTV clip] --> Y[YOLOv8n person detection]
    Y --> Z[Zone rules]
    Z --> I[incidents.json + detections.json]
  end

  subgraph FA["2. Factory site (static, on Vercel)"]
    I --> P[Factory page: video, boxes, score, incidents]
    P --> FAG[Factory SafeFloor agent]
    FAG --> PUB[Public safety profile]
    FAG --> SW{{Share window: manager approves or declines}}
  end

  subgraph B["3. Buyer site (static, on Vercel)"]
    BA[Buyer sourcing agent] --> C{{Consent card: visitor allows each factory}}
    C --> FAG
    BA --> SC[Saved comparisons]
  end

  SW -->|report only, if approved| BA
  BA <-->|chat completions| LLM[(LLM chosen by the visitor, e.g. OpenRouter)]
```

**How it works**

- Every site is a static bundle with an `agent-manifest.json`, a network file and page actions, built with the [agentify-website](https://github.com/cognizant-ai-labs/agentic-web) skill.
- There is no agent server. When the buyer agent calls a factory, the visitor's browser fetches that factory's published network and runs it locally, and the factory's page actions run through its own bridge on the factory's origin.
- The buyer manifest only allows the two factory origins as peers.
- `runtime-patch/llm.js` keeps the demo working on free models: for OpenRouter it falls back to OpenRouter's free router and retries on HTTP 429, and for Google AI Studio it retries once on HTTP 503/429, then tries lighter free Gemini models.

## Try it in 2 minutes

1. Open [nordthread-buyer.vercel.app](https://nordthread-buyer.vercel.app).
2. In **⚙ AI model settings**, select **Connect with OpenRouter** (free), or paste your own key.
3. Ask: *Compare the safety scores of Riverside Knitwear and Meghna Denim Works.* Allow each factory on the card.
4. Ask: *Ask Riverside Knitwear to share today's detailed safety report.* In the SafeFloor window you are the Factory Manager: pick **Share this report** or **Don't share**.
5. Ask: *Save a comparison of both factories with your recommendation.*

## Tech stack

![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)
![YOLOv8](https://img.shields.io/badge/Ultralytics-YOLOv8n-111F68)
![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?logo=opencv&logoColor=white)
![ffmpeg](https://img.shields.io/badge/ffmpeg-007808?logo=ffmpeg&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-static_hosting-000000?logo=vercel&logoColor=white)
![OpenRouter](https://img.shields.io/badge/OpenRouter-LLM-6566F1)

- **Agents:** the agentify-website runtime (agent manifests, networks, page actions, partner calls).
- **Vision:** Ultralytics YOLOv8n, OpenCV and ffmpeg, run offline.
- **Frontend:** plain HTML, CSS and JavaScript on the [Astryx](https://github.com/meta/astryx) design tokens. Astryx's components are React, so the sites load its neutral theme (`sites/shared/astryx/theme.css`) and build their own `styles.css` on those tokens. Each site's `brand.css` sets only its brand color and icons: navy for the buyer, green for SafeFloor.
- **Models:** OpenRouter or Google AI Studio, chosen by the visitor.

## Repository structure

```
safefloor-network/
├── sites/
│   ├── buyer/            Buyer site (HTML, CSS, page actions)
│   ├── factory/          Factory site, shared by both factories (incl. the share-window bridge)
│   └── shared/astryx/    Astryx neutral theme and Figtree font, copied into each site
├── detection/
│   ├── detect.py         YOLOv8n + zone rules
│   ├── config/           Per-factory zones and rules
│   └── output/           Detection output used by the sites
├── build/
│   ├── make.mjs          Builds all three sites: data, agent networks, manifests, vercel.json
│   └── pack.mjs          Minifies a build for upload
├── runtime-patch/llm.js  Patched runtime file (free-model fallback)
└── docs/                 Screenshots and the detection GIF
```

## Run it locally

Requirements: Node.js 20+, Python 3.10+ (only for detection), and the [agentic-web](https://github.com/cognizant-ai-labs/agentic-web) repo cloned next to this one.

```bash
git clone https://github.com/cognizant-ai-labs/agentic-web.git
cd safefloor-network
npm install

# Optional: run detection again (downloads YOLOv8n through ultralytics)
pip install -r detection/requirements.txt
#   put store-aisle-detection.mp4 and worker-zone-detection.mp4 from the Intel sample-videos repo in videos/
python detection/detect.py detection/config/factory-a.json

# Build the sites for local testing (loopback origins) and serve them
npm run build:local
node ../agentic-web/skills/agentify-website/scripts/serve_site.mjs out/local/buyer --port 8080
node ../agentic-web/skills/agentify-website/scripts/serve_site.mjs out/local/factory-a --port 8081
node ../agentic-web/skills/agentify-website/scripts/serve_site.mjs out/local/factory-b --port 8083
```

For the live build, `npm run build:live` writes the three sites with their Vercel origins, and `npm run pack` makes small upload folders in `out/deploy/`. Each `vercel.json` serves the shared runtime and the CCTV clip through rewrites, so the uploads stay small.

## Roadmap

- Run detection on live camera streams on a small device inside the factory, so video never leaves the factory.
- More rules: blocked fire extinguishers, missing PPE, evacuation head counts.
- An anonymous way for workers to report hazards.
- A pilot with a real factory in Gazipur or Narayanganj.

## Credits and licenses

- Code in this repo: MIT, see [LICENSE](LICENSE).
- Agentic website runtime and skill: [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web), Apache-2.0.
- CCTV footage: [Intel IoT DevKit sample videos](https://github.com/intel-iot-devkit/sample-videos), CC BY 4.0. It shows a shop aisle and a workshop, used as staged demo footage.
- Detection: [Ultralytics YOLOv8n](https://github.com/ultralytics/ultralytics), AGPL-3.0 (run offline, not included here).
- Design tokens and theme: [Astryx](https://github.com/meta/astryx) by Meta, MIT. Font: Figtree, SIL Open Font License 1.1.

Details are in [NOTICE.md](NOTICE.md).

## Author

**Nusrat Ahmed**, CSE student, Bangladesh. Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).
