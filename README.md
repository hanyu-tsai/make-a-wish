# Make a Wish — Analog Birthday Photobooth

Open this folder in VS Code using Live Server, or run `python3 -m http.server 8000` and browse to http://localhost:8000.

1. Enable your camera, then start shooting four black-and-white photos. You can also upload four local images.
2. Wait for the strip to slide into the delivery tray.
3. Select Customize & save to choose a film border, birthday message, canvas aspect ratio, custom background color, pattern, photo scale and position.
4. Download a PNG. Photos stay entirely in the browser.

Original strip: 600 × 2400; 9:16 portrait: 1080 × 1920; 16:9 landscape: 1920 × 1080; 1:1 square: 1080 × 1080; 4:5 post: 1080 × 1350; phone: 1170 × 2532.
Deploy the folder as a static site (e.g. GitHub Pages). Webcam access requires HTTPS or localhost. No external libraries.

V4 adds Original Color and Black & White filters, selectable both before and after capture. Both versions are kept locally until the page closes. Cormorant Garamond and Barlow Condensed are bundled with their SIL Open Font Licenses, so no external font request is required.
