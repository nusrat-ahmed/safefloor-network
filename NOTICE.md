# Third-party notices

The MIT license in `LICENSE` covers the code written for SafeFloor Network. These parts come from others and keep their own licenses:

| Part | Where it is used | Source | License |
|---|---|---|---|
| Agentic website runtime and `agentify-website` skill | `build/make.mjs` copies it into each site; the live sites load it from jsDelivr | [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) | Apache-2.0 |
| `runtime-patch/llm.js` | A modified copy of the runtime's `llm.js` (OpenRouter free-model fallback and retry on HTTP 429, Google AI Studio busy fallback) | Same as above | Apache-2.0, changes marked in the file |
| CCTV clips `store-aisle-detection.mp4` and `worker-zone-detection.mp4` | Demo footage on the factory sites | [intel-iot-devkit/sample-videos](https://github.com/intel-iot-devkit/sample-videos) | CC BY 4.0 |
| Astryx neutral theme (`theme.css`) | `sites/shared/astryx/`, copied into each site; the live sites load it from the npm package on jsDelivr | [meta/astryx](https://github.com/meta/astryx), `@astryxdesign/theme-neutral` 0.7.34 | MIT |
| Figtree font (Latin faces) | `sites/shared/astryx/fonts/` | Shipped with `@astryxdesign/theme-neutral` | SIL Open Font License 1.1 |
| YOLOv8n model and the `ultralytics` package | `detection/detect.py` (run offline; not included in this repo) | [Ultralytics](https://github.com/ultralytics/ultralytics) | AGPL-3.0 |

The footage shows a shop aisle and a workshop, not garment factories. The sites use it as staged demo footage and say so on every page.
