# Rouf Ahmed, portfolio

Plain HTML, CSS and JavaScript. No build step: open index.html in a browser, or upload the folder to any static host.

- index.html: home page
- muse-ar.html, kala-katha.html, e-pilgrim.html: case studies
- assets/site.css, assets/site.js: shared styles and the home page script
- assets/project.css, assets/project.js: shared by all case studies
- assets/kala-katha.*, assets/e-pilgrim.*: only for that case study
- images/, fonts/, resume.pdf

Hosting: upload everything except the _backup folder. File names are case-sensitive on most hosts,
so keep image names in lower case, exactly as the page writes them.

Top bar: its sizes are set once, on .topbar in assets/site.css. Text sizes changed for one project do not affect it.

Extra files for the host: vercel.json (caching and security headers), robots.txt and sitemap.xml (search engines),
404.html (shown for a wrong address). When you add a page, add its address to sitemap.xml.
Replaced an image under the same name? Browsers may show the old one for up to an hour; press Ctrl+F5 to see it at once.
