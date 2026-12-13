# Guestbook server

This small Cloudflare Worker keeps the guestbook on fear.moe.page. It stores each signature
(name, drawing, note) for everyone to see, keeps each signer's contact private, and refuses
rude words and links.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/vloxsins/vloxsins.github.io/tree/main/guestbook-api)

After it deploys, copy the address it shows (it ends in `.workers.dev`) into the site editor:
Guestbook tab, "Guestbook server", then press Publish.
