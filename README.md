# Splitmark

Split video or audio into clips on a real timeline. Drop a file, mark cuts, export numbered files (and optional start frames) to your Downloads folder.

No account is required.

## Requirements

- **Node.js 22** (this repo is set up for Node 22)
- **npm** (comes with Node)
- **FFmpeg** on your PATH — used to probe media, cut clips, and extract start frames

Check:

```bash
node -v    # v22.x
ffmpeg -version
```

On Ubuntu/Debian:

```bash
sudo apt update
sudo apt install -y ffmpeg
```

macOS (Homebrew):

```bash
brew install ffmpeg
```

Windows: install [FFmpeg](https://ffmpeg.org/download.html) and make sure `ffmpeg` works in a new terminal.

## Run locally

```bash
git clone https://github.com/tretretretretre/splitmark.git
cd splitmark
npm install
npm run dev
```

Open **http://localhost:8080** in your browser.

The dev server binds to port **8080**. If something else is using that port, stop it and start again.

Optional helper (same command, skips start if 8080 is already up):

```bash
sh startup.sh
```

## Use the app

1. Drop a video/audio file, or click **Sample video** / **Sample audio**.
2. **Auto** lays equal slices (5–10s). **Manual** lets you cut anywhere.
3. On the timeline:
   - The **ruler / clip row** moves the red playhead.
   - The **waveform** left-click adds a cut; right-click a teal marker deletes it.
   - Drag a teal marker to move a cut. Start and End of the file stay locked.
4. **Create clips** encodes the slices.
5. **Save ZIP to Downloads** puts `splitmark-clips.zip` in your browser Downloads folder.

Nothing is saved on your computer until you download it. The original file is never overwritten.

Session files live in a temp folder on this machine (`/tmp/splitmark` on Linux) and expire; treat Downloads as the real output.

## Other commands

```bash
npm test          # unit + ffmpeg integration tests
npm run typecheck
npm run build     # production build
npm run preview   # serve the production build (port 8081)
```

`npm run build` may skip database migrate if `DATABASE_URL` is unset. Local dev uses an in-process store; you do not need Postgres to run the splitter.
