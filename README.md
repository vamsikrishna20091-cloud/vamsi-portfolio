# Vamsi Krishna Portfolio

A responsive, multi-page portfolio for Vamsi Krishna, Python Developer in Bengaluru. Built with HTML, CSS, and vanilla JavaScript.

## Features

- Home page with an animated skill flower and portfolio section carousel
- About, Projects, Experience, Skills, Education, Photos, and Contact pages
- Light and dark themes with page-specific colors
- Responsive layouts and reduced-motion support
- Photo viewer with edit and delete controls
- Email, LinkedIn, GitHub, and Instagram links

## Run locally

Open a terminal in this folder and start Python's built-in static web server:

```powershell
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in a browser. Stop the server with `Ctrl+C`.

The site is static; no package installation or build step is required.

## Project files

- `index.html` â€” home page
- `about.html`, `projects.html`, `experience.html`, `skills.html`, `education.html`, `photos.html`, `contact.html` â€” portfolio pages
- `styles.css` â€” shared layout, themes, and responsive styles
- `portfolio.js` â€” interactive features
- `assets/` â€” photo gallery images

## Photo management note

Photo edits and removals are stored in the current browser only. They do not modify the original image files or publish changes for other visitors. Use **Reset changes** on the Photos page to restore the original gallery in that browser.
