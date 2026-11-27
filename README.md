# Lolashark

Site vitrine et catalogue de grillz pour @lolashark_.

## Lancer en local

```bash
cd lolashark && python3 -m http.server 5173
```

Puis ouvrir http://localhost:5173

## Vidéo du héros

La vidéo `media/hero.mp4` (et `hero-mobile.mp4`) avance au rythme du défilement. Pour la remplacer, garde le même nom de fichier.

## Mettre en ligne sur GitHub Pages

```bash
git init && git add . && git commit -m "Lolashark" && gh repo create Sekou2206/lolashark --public --source=. --push && gh api repos/Sekou2206/lolashark/pages -X POST -f "source[branch]=main" -f "source[path]=/"
```
