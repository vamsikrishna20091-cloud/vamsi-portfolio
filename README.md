# Vamsi Krishna Portfolio

A responsive, multi-page portfolio for Vamsi Krishna, Python Developer in Bengaluru. Built with HTML, CSS, and vanilla JavaScript.

## Features

- Home page with an animated skill flower and portfolio section carousel
- Home page achievements section highlighting established project results and milestones
- About, Projects, Experience, Skills, Education, Photos, and Contact pages
- Light and dark themes with page-specific colors
- Responsive layouts and reduced-motion support
- Previous and Next buttons for moving between portfolio pages
- Equal-sized photo gallery thumbnails
- Drag-and-drop photo gallery reordering with smooth 3D slides, large firework bursts, and flying dragon animations, saved in the current browser
- Photo viewer with browser-only photo uploads, editing, and delete controls
- Projects page with a `+` option to add browser-only project cards
- Experience page with a `+` option to add browser-only internship entries
- Skills and Education pages with `+` options to add browser-only entries
- Contact page with browser-only custom contact cards
- Email, LinkedIn, GitHub, and Instagram links

## Run locally

Open a terminal in this folder and start the local server:

```powershell
python serve_local.py
```

Then open [http://localhost:8000](http://localhost:8000) or [http://localhost:8000/VAMSIKRISHNAPORTFOLIO/](http://localhost:8000/VAMSIKRISHNAPORTFOLIO/) in a browser. Stop the server with `Ctrl+C`.

The pages are static HTML served by a small Python server. No packages or build step are required.

## Deploy on Render

The root `render.yaml` configures this repository as a Render Web Service. In Render, create a new Blueprint and select this GitHub repository. Render will build and start the service from that configuration. After deployment, open the URL Render provides; the portfolio also supports the `/VAMSIKRISHNAPORTFOLIO/` path.

## Project files

- `index.html` â€” home page
- `about.html`, `projects.html`, `experience.html`, `skills.html`, `education.html`, `photos.html`, `contact.html` â€” portfolio pages
- `styles.css` â€” shared layout, themes, and responsive styles
- `portfolio.js` â€” interactive features
- `assets/` â€” photo gallery images

## Photo management note

Photo uploads are stored in the current browser's IndexedDB; edits, hidden-photo choices, and gallery order are stored in local storage. They are not uploaded to the server or shared with other visitors. Use **Reset changes** on the Photos page to restore photo edits, hidden photos, and the original gallery order.

Custom contact cards are stored in local storage in the current browser only. They accept website URLs and email addresses and are not published to other visitors. Saving a card plays a rainbow celebration, unless reduced motion is enabled.

Custom project cards are stored in local storage in the current browser only. They are not published to other visitors.

Custom internship entries are stored in local storage in the current browser only. They are not published to other visitors.

Custom skill groups and education entries are stored in local storage in the current browser only. They are not published to other visitors.

Use the `+` dialog to add or delete custom projects, internships, skill groups, and education entries. Newly added entries show the date they were added. The dialog stays open after saving, and the new entry immediately appears with its Delete button. Tap a card on Projects, Experience, Skills, or Education to open its details in a preview and reveal Delete in the card's top-right corner. Delete is also available in the preview. Deletions are saved only in the current browser.
