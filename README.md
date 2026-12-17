# Syed Yalish Hussain — Liberty City Dossier

Interactive GTA IV-inspired WebGL portfolio featuring:
- **Gunshot & GTA IV Loading Screen Intro** with Web Audio soundtrack
- **Split WebGL Particle Portrait** + volumetric smoke & blood-drip shaders
- **Interactive 3D MacBook Pro & Nokia E72 Workstation** (Three.js)
- **Green Nokia E72 "CONTACT ME" Messenger** with retro LCD UI & keypad tones
- **Full-Screen Orbit World** with custom emoji sticker popups (German Shepherd, Tony Montana, Chainsaw Man, GTA IV, Mountain Bike, and more)

## Run Locally
Because the project uses ES Modules and Three.js via CDN import maps, serve it with any local static server (no `npm install` needed):

```bash
npx serve .
# or
python -m http.server 4173
```

## Deploy to GitHub Pages
1. Push this folder to a GitHub repository.
2. Go to **Settings → Pages**.
3. Set **Source** to **Deploy from a branch**, select `main` and `/ (root)`, and click **Save**.
