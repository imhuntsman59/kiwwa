# kiwwa
> A minimalist, local-first web client for OpenAI-compatible AI APIs.  
> Built with vanilla HTML, CSS, and JavaScript — no build tools, no backend, no tracking.

**Live Demo:** [imhuntsman59.github.io/kiwwa](https://imhuntsman59.github.io/kiwwa/)

---

## Features
- **Privacy-First:** Runs entirely in the browser. Chats, endpoints, and API keys stay strictly in your `localStorage`.
- **Multi-Server:** Connect any OpenAI-compatible endpoint (`/v1/models` and `/v1/chat/completions`) with custom JSON parameters.
- **Rich Output:** Markdown rendering, HTML sanitization, code blocks with one-click copy, and LaTeX math equations.
- **Attachments:** Attach text files, code snippets, or images directly to your prompts.
- **Data Control:** Export and import your workspace as a single JSON file, or reset everything.
- **Adaptive UI:** Collapsible sidebar, mobile drawer, custom scrollbars, and Light / Dark themes.
## Quick Start
1. Open the **[Live Demo](https://imhuntsman59.github.io/kiwwa)** or serve the `src/` directory locally.
2. Go to **Settings → Servers** and add your endpoint (`Base URL`, optional `API Key`, and JSON parameters).
3. Select a server and model from the top bar and start chatting (`Enter` to send, `Shift + Enter` for a new line).
> **Note for local endpoints:** When connecting from the hosted HTTPS page to a local `http://localhost` server, enable CORS on your server and allow **Local Network Access** for the site in your browser settings.
## Feedback
Bug reports and suggestions are welcome in **[Issues](https://github.com/imhuntsman59/kiwwa/issues)**.
## License
Licensed under the **Polyform Noncommercial License**.  
Third-party dependencies and their licenses are listed in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
