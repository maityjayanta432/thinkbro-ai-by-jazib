# ThinkBro for Hatchable

ThinkBro is an original AI workspace made for Jazib. Its new Auto route gives a few deterministic short answers immediately, shows cited Wikipedia previews for simple factual questions, then offers cloud inference through Puter.js with a visitor sign-in if no local model is ready. It selects only catalog entries advertised as free or zero cost. Puter and the model provider process cloud prompts; there is no claim that this route is server free. Visitors can alternatively download Qwen to run inference in their own browser. The local model download is optional and starts only when requested.

WebGPU devices can choose Qwen2.5-Coder-0.5B, Qwen3-0.6B, or Qwen2.5-1.5B-Instruct. Hatchable's ZIP importer rejected 277 MB of bundled weights because of its 60 MB uncompressed limit, so a published package requests public model weights from Hugging Face. A same-origin service worker retries weight ranges. If a selected WebGPU model fails to initialize, ThinkBro tries the smaller coder model. If WebGPU fails, a separate SmolLM2-135M-Instruct CPU/WASM model loads from Hugging Face. The CPU route was verified locally with a generated answer but has lower quality; it answered a simple arithmetic prompt incorrectly in testing. Model files are cached in browser storage when available.

## Features

- A public "Meet ThinkBro AI" home page comes before the AI workspace. Ask, Build, and Search cards open the matching working modes at `/app/`. How it works, Privacy, and Terms pages describe the actual browser workflow.
- Normal chat, Code Writer, Beast defensive security, Hacking Lab, Decoding Partner, X Pro planning, and Wikipedia-backed Research. Research can show cited article previews without a model.
- Commands: typed or dictated requests such as “open Amazon”, “open Maps for Kolkata”, and “search YouTube for space videos” resolve only to trusted destinations. Search commands go directly to a results URL. ThinkBro shows the exact URL and asks Allow once before opening a new tab. Three successful browser openings are allowed per device per local day; the counter lives in browser storage and can be reset by clearing that storage, so it is not an account-level quota. The website cannot launch Chrome, Edge, or another desktop app, and it cannot control a visitor's computer. No arbitrary URL or shell command is accepted.
- App Maker: counter, task list, notes, focus timer, stopwatch, flashcards, and calculator templates; the selected AI route generates other standalone HTML apps for preview and download.
- Game Maker: playable Flappy Flight and Tic Tac Toe templates, plus AI generation for other small 2D games. Games preview in the phone frame and download as HTML.
- Code Writer: fenced code renders in a dark code panel with a copy button.
- Video Studio: a prompt-driven browser renderer makes themed ocean, space, nature, sunset, city, or abstract motion graphics clips and records them as WebM. This path runs immediately without waiting for Qwen. It is not a photorealistic text-to-video model.
- File Creator: the selected AI route drafts a downloadable Markdown document.
- Voice dictation via the browser SpeechRecognition API where supported. The browser or its speech provider may process microphone audio; this is separate from local Qwen inference.
- Conversation history in browser local storage
- Chat and code answers stream from cloud AI or WebGPU when supported. Recent conversation context is bounded.
- X Pro explains the answer routes, prepares working browser apps for common requests, and exports a project work sheet.
- Responsive Ask, Build, and Explore workspace; mobile navigation; multiple saved conversations; visible generation stages and a Stop control
- App Maker has a framed phone preview switch for checking generated HTML, CSS, and JavaScript at a narrow width. The workspace itself was checked at a 390-pixel phone viewport.
- A prompt-driven three-scene clip was generated and downloaded as WebM in the local preview.
- Hatchable end-user sign-in is enabled with email codes and passkeys. Google is declared as an optional provider but requires a verified custom domain and the project owner's Google OAuth client before its button appears. Phone-number SMS sign-in is not provided by Hatchable and is not claimed in the UI.

## How the answer routes work

Quick Help is a small set of built-in answers and simple arithmetic, limited to five counted replies per chat. Unknown or longer questions need cloud or local AI; Quick Help never pretends to be a language model. The cloud route loads Puter.js, checks Puter's live model catalog for zero-cost choices, and streams an answer after the visitor authorizes Puter. Its monthly quota and model availability can change. A 45-second timeout prevents an unanswered sign-in from leaving the chat thinking forever. The Puter sign-in screen was observed in local browser testing; an actual hosted answer still needs testing with a signed-in visitor.

For local AI, the site downloads public model files and JavaScript runtime code over HTTPS when the visitor chooses to install a model. The browser caches files and runs inference on its WebGPU device; CPU/WASM is a fallback. Local chat prompts are processed on device. Research also requests Wikipedia, and voice dictation may use the browser's speech service. The first download requires a network connection and memory. Offline answers require the chosen model and runtime to have been cached previously. On a 390-pixel browser preview, Qwen2.5 Coder 0.5B WebGPU finished loading from locally served weights and App Maker generated a working counter app with a phone preview. On a Hatchable private preview, the Hugging Face range route downloaded 143 weight pieces, initialized Qwen2.5 Coder 0.5B, and generated a JavaScript answer on WebGPU. That first answer took about 113 seconds on the test browser, so local speed depends heavily on the device.

Sign-in and emailed codes are provided by Hatchable's server and are separate from local Qwen inference. The app remains publicly viewable without signing in; the sign-in link offers an account. Browser-local conversations remain on that device rather than syncing across accounts.

## Import to Hatchable

This ZIP has hatchable.toml and public/ at its root. Hatchable's ZIP import creates a separate private project. Updating the existing public ThinkBro project requires its source synchronization or project file tools. There is no ThinkBro owner AI API key; cloud AI still uses Puter's hosted service and visitor authorization.

GitHub stores source and can run temporary Actions jobs. GitHub-hosted runner machines are decommissioned after each job and jobs have execution limits, so Actions cannot serve as a persistent model or device-control server. A desktop command companion would need separate installation and narrowly scoped user permission on each device.

The optional [ThinkBro Cursor companion](extension/README.md) uses temporary active-tab permission and an explicit one-time approval for each visible scroll, highlight, or simple navigation action. It is source code for local installation; the website cannot install it silently or control arbitrary browser tabs.

The [multi-tenant FastAPI backend](backend/README.md) provides isolated user bots, JWT login, PostgreSQL message history, and a server-side OpenAI-compatible model client. Its Docker Compose setup can run a small Qwen model through Ollama on the same server. The hosted website needs a separately deployed API and sign-in UI before it uses these routes.

The downloaded HAxBRO public repository has hosted `/api/kai/*` routes. Its `api/kai/chat.js` returns an empty `answer` plus routing and search evidence, explicitly requiring browser neural inference for the final text. `kai51/server-core.js` supplies deterministic routing and a few canned answers; `kai51/qwen-chat.js` loads Qwen3 locally for open-ended responses. This source cannot establish what a different or newer private live deployment does. REA statically parsed all nine JavaScript files in the downloaded `kai51` folder; static analysis did not execute the app. ThinkBro has its own implementation and does not contain HAxBRO's private endpoints or copy its application code.

The first model download is large and needs a capable browser and sufficient memory. The smaller CPU backup has lower answer quality than the main Qwen model. Test inference, voice input, App Maker, and Video Studio on intended visitor devices after deployment.

## Sources

The public HAxBRO reference is at https://github.com/m85948190-ctrl/haxbro . It did not show a license file when inspected, so this package uses original code and design. The Qwen models have Apache-2.0 licenses. Browser model/runtime sources: https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f32_1-MLC , https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX-OPT , and https://github.com/mlc-ai/web-llm .
