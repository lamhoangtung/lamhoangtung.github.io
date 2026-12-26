# lamhoangtung.github.io

My portfolio website. It drives itself.

A small self-driving truck tours a miniature Hanoi, from morning to night, and stops at the places on my resume. You can let it drive, take the wheel, or skip all of it and read the resume.

**[lamhoangtung.io.vn](https://lamhoangtung.io.vn)**

The previous version of this README said the site "work poorly responsive lol". This one works on phones.

## Things to try

- Draw a doodle. A small neural network guesses what it is, right in the browser.
- Pull the `-O3` lever at the FPS stop.
- Look up at the end. The stars are GitHub repos I've starred.
- Press `M` for the map, `V` for what the truck sees and `N` for sound.

## How it works

Plain HTML, CSS and JavaScript with [three.js](https://threejs.org). There is no build step. Open `index.html` and it runs.

| File | What's in it |
| --- | --- |
| `index.html`, `style.css` | All the text, and the resume page |
| `world.js`, `kit.js` | Hanoi, and the parts it's built from |
| `drive.js`, `traffic.js` | The truck, the camera and everyone else on the road |
| `play.js`, `net.js`, `model.js`, `doodles.js` | The stops you can play with, and the doodle network |
| `fx.js` | Shading and glow |
| `sound.js` | Music and street sounds, made in the browser |
| `stars.js`, `figures.js` | The night sky |
| `noel.js` | Christmas |
| `tet.js` | Tết, the lunar new year |

Pushing to `master` deploys it to GitHub Pages. If you change a file, change its `?v=` tag in `index.html` too (or in `play.js`, for the files loaded later). Otherwise browsers may keep the old one for a few hours.

## Christmas

From 1 December to 6 January, by the visitor's calendar, it snows in Hanoi. The rest of the year `noel.js` does nothing. Add `?noel=1` to the address to see it any time, or `?noel=0` to turn it off.

## Tết

From a week before the first day of the lunar year to its first full moon, the road signs turn red and Hanoi gets ready for the new year. In 2027 that is 30 January to 20 February. Add `?tet=1` to the address to see it any time, or `?tet=0` to turn it off.

The dates are a short list in `index.html` that runs to 2040, worked out for Vietnamese time. The truck dresses up as the animal of the year, but so far it only owns a goat costume. In other years it just carries the peach branch.

## Credits

The example doodles are real drawings from [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) by Google, used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
