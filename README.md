# NAKED. Personal Tools

**An installable, local-first workbench for turning ideas, prompts and visual references into prototypes and build kits.** Six independent browser tools, one shared interface, by [Emanuele BDC](https://emanuelebdc.com/).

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

Tools and archived standalone releases are separate. The hub's install button uses its PWA manifest; browser-dependent capabilities like dictation, clipboard and microphone may require permission. Local files are not uploaded automatically by the hub; browser dictation can use the browser provider.

## Run locally

```bash
python3 -m http.server 8765 --directory site
```

Open [localhost:8765](http://localhost:8765/). HTTPS or localhost is required for service workers and app installation.

## Deploy

**Cloudflare Workers Builds** tracks the `main` branch. It stages the public `site/` assets with `node scripts/prepare-cloudflare.mjs`, then deploys them to the live Worker. Repository documentation, archived releases, agent instructions and local Netlify state are not part of the site. Netlify remains available through the existing `netlify.toml`.

For a new tool, add its page under `site/tools/`, link it from the hub, and add its runtime assets to the service worker cache list. Bump that cache's version when changing an offline release. See [the hub spec](docs/HUB_SPEC.md) and [validation](VALIDATION.md).

See [LICENSE.md](LICENSE.md) for reuse terms.
