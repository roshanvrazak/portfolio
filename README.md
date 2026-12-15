# My Portfolio

[🔗 Live Preview](https://roshanvrazak.co.uk/)

Welcome to my personal portfolio repository! This project showcases my work, skills, and experience through a modern, responsive, and dynamic web application built with Next.js and Tailwind CSS.

## 🚀 Tech Stack

- **Framework**: Next.js
- **Language**: TypeScript
- **UI Components**: shadcn
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **Code Formatting**: Prettier
- **Deployment**: Vercel
- **Linting**: ESLint

## 📁 Project Structure

```sh
.
├── README.md                # Project documentation
├── components.json          # Component metadata
├── eslint.config.mjs        # ESLint configuration
├── next.config.ts           # Next.js configuration
├── package.json             # Dependencies and scripts
├── postcss.config.mjs       # PostCSS configuration
├── tailwind.config.ts       # Tailwind CSS configuration
├── tsconfig.json            # TypeScript configuration
├── src
│   ├── app
│   │   ├── data.ts          # Data file
│   │   ├── favicon.ico      # Favicon
│   │   ├── globals.css      # Global styles
│   │   ├── layout.tsx       # Root layout
│   │   ├── not-found.tsx    # 404 page
│   │   ├── page.tsx         # Home page
│   │   ├── projects
│   │   │   └── [slug]
│   │   │       ├── layout.tsx
│   │   │       └── page.tsx
│   │   └── sitemap.ts       # Sitemap
│   ├── assets               # Static assets
│   ├── components           # Reusable UI components
│   │   ├── navbar           # Navbar components
│   │   ├── sections         # Different sections (About, Projects, etc.)
│   │   └── ui               # UI components (e.g., buttons)
│   └── lib                  # Utility functions
```

## Analytics

Self-hosted Umami tracks page visits on `roshanvrazak.co.uk`, excluding URL
queries and fragments. Local development does not send analytics. Named events:

- `project-demo-click` / `project-source-click` with the public project slug.
- `all-projects-click`, `resume-click`, `linkedin-click`, `github-profile-click`.
- `email-click` (no email address in event data).
- `navigation-click` with the static navigation section name.

Project events are present on both the homepage and individual project pages.
DocIntel and InterviewPilot have separate Umami websites; this portfolio's
tracker does not automatically follow visitors across those subdomains.

## Private deployments

`.github/workflows/deploy.yml` runs lint, type checking, deployment-helper tests,
and a production build for pull requests and pushes to `main`. Only `main` pushes
and manual runs on `main` can request production deployment.

The deployment job joins Tailscale as an ephemeral `tag:portfolio-deploy` node,
then posts a GitHub-style push payload to Dokploy's private webhook. The
Tailscale action logs the node out after the job. No public Dokploy port or
GitHub webhook is needed. Actions are pinned to commit SHAs.

`scripts/tailscale-key.mjs` exchanges the explicit OAuth Client ID and secret
for an access token, then creates a single-use, preauthorized, ephemeral auth
key tagged `tag:portfolio-deploy`, valid for 10 minutes. Only the masked auth key
is passed to the Tailscale action; the OAuth secret is not used directly as a
device auth key. Errors distinguish OAuth authentication from key/tag permissions.

Required GitHub repository secrets:

- `TS_OAUTH_CLIENT_ID` and `TS_OAUTH_SECRET`: Tailscale OAuth client with only
  **Auth Keys → Write**, scoped to `tag:portfolio-deploy`.
- `DOKPLOY_WEBHOOK_URL`: the private application's deployment webhook; treat the
  complete URL as a credential. Rotate it in Dokploy and update this secret if
  exposed. Never commit it.

The Tailscale policy must permit the deployment tag to reach only a1 TCP 3000;
check for broader wildcard rules that would also grant access. The setup wizard
for this installation is `/tmp/opencode/setup-portfolio-tailscale.sh` on the
workstation (temporary, not part of the repository).

A successful deployment job means **queued**, not build/rollout complete.
Check the application's **Deployments** tab in Dokploy for the actual result.
Dokploy builds the current `main` branch, so rapid pushes may coalesce to the
latest commit. Workflow concurrency avoids simultaneous triggers but does not
wait for Dokploy's asynchronous build. Roll back a bad release in Dokploy,
then revert the offending Git commit before pushing again.

Local checks: `npm run lint && npm run typecheck && npm test && npm run build`.
Dependency vulnerability remediation is separate from this deployment setup;
this workflow does not add an audit gate to an already vulnerable dependency
tree or silently ignore audit failures.

## 🌟 Features

- **Dynamic Project Pages**: Uses Next.js dynamic routing for individual project pages.
- **Responsive Design**: Optimized for all screen sizes using Tailwind CSS.
- **Smooth Animations**: Framer Motion provides fluid animations for a better user experience.
- **Modular Components**: Organized UI components with shadcn for better maintainability.
- **SEO Optimized**: Implements best practices for SEO and performance.

## 📦 Installation & Setup

1. Clone the repository:

   ```sh
   git clone https://github.com/roshanvrazak/portfolio.git
   cd portfolio
   ```

2. Install dependencies:

   ```sh
   yarn
   ```

3. Run the development server:

   ```sh
   yarn dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📌 Deployment

This portfolio can be easily deployed using **Vercel**.

To deploy on Vercel:

1. Install Vercel CLI:
   ```sh
   npm install -g vercel
   ```
2. Run:
   ```sh
   vercel
   ```
3. Follow the CLI instructions to deploy!

---

Feel free to reach out if you have any questions or suggestions. 🚀
