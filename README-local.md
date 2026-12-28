# Vamsi Krishna Portfolio

A responsive, multi-page portfolio for Vamsi Krishna, Python Developer in Bengaluru. Built with HTML, CSS, and vanilla JavaScript.

## Features

- Home page with an animated skill flower and portfolio section carousel
- About, Projects, Experience, Skills, Education, Photos, and Contact pages
- Light and dark themes with page-specific colors
- Responsive layouts and reduced-motion support
- Photo viewer with browser-only photo uploads, editing, and delete controls
- Contact page with browser-only custom contact cards
- Email, LinkedIn, GitHub, and Instagram links

## Run locally

Open a terminal in this folder and start the local server:

```powershell
python serve_local.py
```

Then open [http://localhost:8000](http://localhost:8000) or [http://localhost:8000/VAMSIKRISHNAPORTFOLIO/](http://localhost:8000/VAMSIKRISHNAPORTFOLIO/) in a browser. Stop the server with `Ctrl+C`.

The pages are static HTML, served by a small Python server so both the root URL and the project-prefixed URL work. No packages or build step are required.

## Deploy on Render

The root `render.yaml` configures this repository as a Render Web Service. In Render, create a new Blueprint and select this GitHub repository. Render will build and start the service from that configuration. After deployment, open the URL Render provides; the portfolio also supports the `/VAMSIKRISHNAPORTFOLIO/` path.

## Project files

- `index.html` — home page
- `about.html`, `projects.html`, `experience.html`, `skills.html`, `education.html`, `photos.html`, `contact.html` — portfolio pages
- `styles.css` — shared layout, themes, and responsive styles
- `portfolio.js` — interactive features
- `assets/` — photo gallery images

## Photo management note

Photo uploads are stored in the current browser's IndexedDB; edits and hidden-photo choices are stored in local storage. They are not uploaded to the server or shared with other visitors. Use **Reset changes** on the Photos page to restore photo edits and hidden photos.

Custom contact cards are stored in local storage in the current browser only. They accept website URLs and email addresses and are not published to other visitors. Saving a card plays a rainbow celebration, unless reduced motion is enabled.
