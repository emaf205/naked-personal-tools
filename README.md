# NAKED. Personal Tools

**An installable, local-first workbench for turning ideas, prompts and visual references into prototypes and build kits.** Nine independent browser tools, one shared interface, by [Emanuele BDC](https://emanuelebdc.com/).

[Open the live workbench on Cloudflare](https://naked-personal-tools.emagumroad.workers.dev/)

![NAKED. Personal Tools home: illustrated cards for the six tools](docs/screenshots/naked-personal-tools.jpg)

## The tools

| Tool | What it does |
|---|---|
| [PWA Builder](site/tools/pwa-builder/index.html) | Designs an installable, offline-ready app and exports an agent-ready build kit. |
| [Idea Prototype Builder](site/tools/idea-prototype-builder/index.html) | Turns an idea into a structured prototype brief and kit for a utility, dashboard or website. |
| [Instant UX](site/tools/instant-ux/index.html) | Extracts a palette and design direction from a visual reference and prepares a reusable prompt. |
| [Prompt to App Studio](site/tools/prompt-to-app/index.html) | Converts a prompt or workflow into an app specification and build instructions. |
| [Wireframe & Asset Studio](site/tools/wireframe-studio/index.html) | Plans screen structure and the visual assets a prototype will need. |
| [Site Template Builder](site/tools/site-template-builder/index.html) | Builds a starting template for a site, with reusable sections and styling choices. |
| [Transcript to Article](site/tools/transcript-to-article/index.html) | Cleans TXT, SRT and VTT and exports a draft as Markdown or HTML. No AI or upload. |
| [Simple PDF Sign](site/tools/simple-pdf-sign/index.html) | Add an imported or hand-drawn signature, a stamp, or text to a PDF. No upload or certified digital signature. |
| [Studio Voce](site/tools/studio-voce/index.html) | Reduce steady voice noise, audition a 20-second A/B preview and export WAV. No AI or upload. |

Tools and archived standalone releases are separate. The hub's install button uses its PWA manifest; browser-dependent capabilities like dictation, clipboard and microphone may require permission. Local files are not uploaded automatically by the hub; browser dictation can use the browser provider.

## Local launcher for macOS

Run from the root of this repository with Python 3 installed. No packages, AI account or cloud API are required by the launcher or palette extraction.

```bash
./naked
./naked palette
./naked transcript
./naked pdf
./naked voce
./naked palette "/path/to/screenshot.png"
```

- `./naked` opens a local browser menu with the nine site tools and the new Palette interface.
- `./naked palette` opens the no-AI palette tool directly. Drop an image, or provide it on the command line. The tool samples pixels and exports CSS or JSON. It does not send the image to a server outside your computer.
- Keep the Terminal window open. Press **Ctrl+C** to stop. If port 8765 is already in use, add `--port 8766`. Use `--no-browser` to print the local URL without opening it.
- The local launcher runs separately from the public Cloudflare site. Existing tools keep their original capabilities; browser-provided dictation can still use the browser's provider if you opt in to it.

## Run just the existing site locally

```bash
python3 -m http.server 8765 --directory site
```

Open [localhost:8765](http://localhost:8765/). HTTPS or localhost is required for service workers and app installation.

## Deploy

**Cloudflare Workers Builds** tracks the `main` branch. It stages the public `site/` assets with `node scripts/prepare-cloudflare.mjs`, then deploys them to the live Worker. Repository documentation, archived releases, agent instructions and local Netlify state are not part of the site. Netlify remains available through the existing `netlify.toml`.

For a new tool, add its page under `site/tools/`, link it from the hub, and add its runtime assets to the service worker cache list. Bump that cache's version when changing an offline release. See [the hub spec](docs/HUB_SPEC.md) and [validation](VALIDATION.md).

See [LICENSE.md](LICENSE.md) for reuse terms.

**Simple PDF Sign:** open About in the live tool to install the standalone PWA or download its offline ZIP. The ZIP includes the app and license notices, never your documents or saved signature.

## Studio Voce · lezioni lunghe

Il [tool web](https://naked-personal-tools.emagumroad.workers.dev/tools/studio-voce/) si può installare come PWA oppure scaricare come [ZIP autonomo](https://naked-personal-tools.emagumroad.workers.dev/tools/studio-voce/studio-voce.zip). Su Mac puoi anche aprirlo con `./naked voce`. Per registrazioni lunghe usa il comando locale, con Python 3 e FFmpeg installati:

```bash
python3 local/studio-voce-local.py "/percorso/lezione.m4a" --anteprima
python3 local/studio-voce-local.py "/percorso/lezione.m4a"
```

Il comando non carica file online e non sovrascrive l'originale. I filtri da terminale e quelli del browser sono distinti.
