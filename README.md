# Tuhin Subhra Biswas, portfolio

![Hey folks, I'm Tuhin and I love playing with visuals](photos/share.jpg)

Mini-documentaries on creators and films for brands. Live at **[subhratuhinn.github.io](https://subhratuhinn.github.io/)**.

The site is plain HTML, CSS and JavaScript. It has no framework and no build step.

## Run it on your computer

You need [Node](https://nodejs.org).

```bash
git clone https://github.com/subhratuhinn/tuhin-portfolio.git
cd tuhin-portfolio
node serve.mjs
```

Then open http://localhost:4323. The download is about 350 MB, because the films are in it.

## What each file does

| File | What it holds |
|---|---|
| `index.html` | The page and its sections |
| `works.js` | Films, work experience, brand logos and photos. Most edits happen here |
| `main.js` | Opening films, turning cards, film player and turntable |
| `style.css` | Type, spacing and layout |
| `lists.js` | The YouTube playlists |
| `mix.js` | The songs on the turntable |
| `visits.js` | Counts visits on the live address only. No cookies, no names |
| `stamp.mjs` | Run it after editing a script or the stylesheet, so browsers load the new version |
| `serve.mjs` | The local preview server |
| `media/` | Silent clips and stills, with the full films in `media/full/` |
| `photos/` | Photos, logos and the handwritten signature |

## Add a film

1. Save a silent clip of a few seconds as `media/KEY.mp4`, a still from it as `media/KEY.jpg`, and the whole film as `media/full/KEY.mp4`.
2. Add `KEY` to `FILMS` in `works.js` with its name, tag and text.
3. Put `KEY` in the list where it should appear, such as `SHELF` for brand films.

A mini-documentary needs only the clip and the still. Its card turns over to the reel in `insta`.

## Reuse

The films, photos and brand logos are here so the site can run. Ask [@subhratuhinn](https://www.instagram.com/subhratuhinn/) before you use them anywhere else.

The camera in "Who am I?" comes from [a CC0 photograph](https://www.flickr.com/photos/10456228@N00/4465556640), free to use. The pixel arrow was drawn for this site.
