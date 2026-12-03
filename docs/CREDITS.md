# Credits

- [Three.js](https://threejs.org) r169, MIT license (`vendor/THREE-LICENSE`). Includes OrbitControls, CSS2DRenderer and RoundedBoxGeometry from the Three.js examples.
- Social icons from [Lucide](https://lucide.dev), ISC license.
- Company logos belong to their companies and are taken from their public websites.
- All 3D device models are drawn in code (`scene.js`). No third-party models or trademarked logos are used.

## Edit content

All text, skills, devices and work history are in `data.js`.

## Run locally

ES modules need a web server, so opening `index.html` directly will not work:

```bash
python3 -m http.server 8000 --directory docs
```

Then open http://localhost:8000.

## Publish on GitHub Pages

Repository Settings → Pages → Deploy from a branch → `main` / `/docs`.
