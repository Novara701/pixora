# Pixora

Pixora is a Next.js workspace for making basic images and short motion graphics. The basic modes use no API key or paid credits.

| Mode | What it creates |
| --- | --- |
| **Sana · free** | Text-to-image through Pollinations Classic, with a provider watermark and a maximum of 768 pixels on the longest side. Pollinations limits renders to one every 45 seconds per IP. |
| **Motion card · free** | A four-second MP4 with animated color and a caption. The animation is rendered by Pixora with FFmpeg and is designed for title cards and abstract graphics. |

## Run locally

1. Install Node.js 20 or newer, npm, and FFmpeg with the `drawtext` filter and `libx264` encoder. Install a sans-serif font on the server for motion captions.
2. Run `npm ci` and `npm run dev`.
3. Open [http://localhost:3000](http://localhost:3000), create an account, and open the workspace. Choose **Sana · free** or **Motion card · free**.

Use `npm run build` and `npm start` for a production build. GitHub hosts the source. To let visitors generate in their browsers, deploy to a Node.js host that can run FFmpeg and write to persistent storage. Pixora saves account and creation records in `src/data` and generated media in `public/uploads/generations`. Set a strong `JWT_SECRET` before running a public instance.

## Optional providers

- Set `POLLINATIONS_API_KEY` in `.env.local` for Seedream image generation and reference editing, or Veo text-to-video and starting-frame video. These models require provider funds and Pixora credits.
- Set `MAGIC_HOUR_API_KEY` in `.env.local` for **LTX 2.5 · Magic Hour trial**. The preset uses 120 Magic Hour credits for a five-second 480p text-to-video render. The free allowance is limited.

Restart Pixora after setting the environment variables. Keep API keys out of Git.
- Set `OPENAI_API_KEY` in `.env.local` to enable GPT-Image-2.6 Flare for prompt-to-image generation and uploaded-photo edits. OpenAI API billing is separate from ChatGPT.

The free motion card can also animate an uploaded JPEG, PNG, or WebP with a slow camera push and caption. It renders locally with FFmpeg.
