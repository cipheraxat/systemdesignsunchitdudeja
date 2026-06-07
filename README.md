# System Design Learning Site

Static HTML learning site for [Sunchit Dudeja's System Design Interview Preparation Series](https://github.com/Sunchit/SystemDesignInterviewPreparationSeries).

## Features

- **62 lessons** converted from markdown to readable HTML
- **Topic-grouped sidebar** navigation (Foundations, Caching, Kafka, Deployment, etc.)
- **Per-page table of contents** with scroll highlighting
- **Reading time** estimates per lesson
- **Progress tracking** via localStorage (mark complete, resume where you left off)
- **Mermaid diagram** rendering and syntax-highlighted code blocks
- **Excalidraw diagrams** downloadable from linked lessons

## Setup

```bash
# Clone upstream content (if not present)
git clone --depth 1 https://github.com/Sunchit/SystemDesignInterviewPreparationSeries.git content

# Install dependencies and build
npm install
npm run build
```

## Usage

```bash
# Preview locally
npm run serve
# Then open http://localhost:3000

# Or open directly
open dist/index.html
```

## Deploy to GitHub Pages

Pushes to `main` automatically build and deploy via GitHub Actions (`.github/workflows/deploy.yml`).

1. Create a GitHub repo and push this project to `main`
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**
3. After the workflow runs, the site is live at `https://<username>.github.io/<repo>/`

Manual deploy:

```bash
npm run build
# then push dist/ to gh-pages, or rely on the CI workflow
```

## Project Structure

```
├── content/          # Upstream markdown (cloned, gitignored)
├── scripts/build.mjs # MD → HTML build pipeline
├── src/              # Template, CSS, client JS
└── dist/             # Generated static site (deploy this)
```

## License

Content © Sunchit Dudeja. Site tooling is provided for personal learning use.
