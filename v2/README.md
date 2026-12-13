# Sehrli Bağça (prototip v0.1)

Merge + gül dükanı oyunu. Saf HTML/CSS/JS, build yoxdur, PWA.

- Oyna: https://ilkoninn.github.io/sehrli-bagca/
- Lokal: `python3 -m http.server 8080` → http://localhost:8080
- Testlər: `node --test tests/*.test.js` (məntiq + balans simulyasiyası), `node tests/sim.js` (balans hesabatı)
- Brauzer smoke testi: `uv run --with playwright python tests/smoke.py http://localhost:8080/ /tmp/bagca.png`
- Deploy: `bash deploy.sh "mesaj"`

Fayllar: `logic.js` (oyun məntiqi, UI-sız), `main.js` (ekran, sürüşdürmə), `style.css`, `sw.js` (oflayn keş).
