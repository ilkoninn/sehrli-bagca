# Sehrli Bağça (prototip v4)

Merge + gül dükanı oyunu. Saf HTML/CSS/JS, build yoxdur, PWA.

- Oyna: https://ilkoninn.github.io/sehrli-bagca/
- Lokal: `python3 -m http.server 8080` → http://localhost:8080
- Testlər: `node --test tests/*.test.js` (məntiq + balans simulyasiyası), `node tests/sim.js` (balans hesabatı)
- Brauzer smoke testi: `uv run --with playwright python tests/smoke.py http://localhost:8080/ /tmp/bagca.png`
- Deploy: `bash deploy.sh "mesaj"`

Fayllar: `logic.js` (oyun məntiqi, UI-sız), `main.js` (ekran, sürüşdürmə), `style.css`, `sw.js` (oflayn keş).

## v3 (2026-12-13)
Telefon ekranı, portretli söhbət balonları (sürüşdürərək digər sifarişə keç), aşağı sürüşdürülən panellər,
7 günlük mükafat və tutorial oxu. Panelin kənarına və ya üst tutacağına toxunmaqla da bağlamaq olur.
Mükafat günü UTC ilə dəyişir. Səs Menyu-dan idarə olunur; titrəmə cihaz dəstəyindən asılıdır.
v2 `v2/` altında arxivlənib. v2 save avtomatik v3 olur; orijinal `sb2-backup-<id>` açarında qalır.
Arxivdə oynamaq `sb2-archive-<id>` açarına yazır, əsas oyunu dəyişmir.
Yeni bitmap tələb olunmadı: mövcud WebP şəkilləri və yüngül SVG portretlər istifadə edilir.

## v4 (2026-12-13)
16 ad üçün cins, yaş, saç, geyim və eynək müxtəlifliyi olan sabit SVG portretlər.
Dekor şəkilləri sabit contain qutusundadır; bütün sikkələr eyni qızılı assetdir.
Mərhələ statusu SVG-dir, lövhə telefon enini doldurur, bağ səhnəsi tam hündürlükdədir.
Save sxemi v3 olaraq qalır: mövcud irəliləyiş və profil açarları dəyişmir.
v3 `v3/` arxivindədir; ayrıca `sb3-archive-*` yaddaş açarları istifadə edir.
Kiçik ekran smoke: `uv run --with playwright python tests/smoke.py http://localhost:18764/ /tmp/v4-small 360 640`.
