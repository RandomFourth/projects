# MTG Token Signs

Art cards for common Magic token creatures and artifacts, made for the Santek EZ Sign 4-color e-paper display. Every pixel is pure black, white, red or yellow, the four inks the panel has, so the sign shows them exactly with no dithering.

## Sizes

| Folder | Pixels | For |
| --- | --- | --- |
| `signs/4.2in/` | 400 x 300 | EZ Sign 4.2" (landscape) |
| `signs/2.9in/` | 384 x 168 | EZ Sign 2.9" (landscape). Also works on the 2.13", where the app scales it down |

Santek doesn't publish the panel resolutions. 400 x 300 is the common 4.2" 4-color panel. The 2.9" files are the common 2.9" panel shape; if your sign's app crops them, let it fit the whole image.

## Tokens

Creatures: Soldier, Spirit, Angel, Knight, Bird (white); Zombie, Vampire, Rat (black); Goblin, Dragon (red); Beast, Saproling, Elf Warrior, Insect, Wolf, Squirrel (green); Thopter, Servo (colorless artifact creatures).

Artifacts: Treasure, Clue, Food, Blood, Map, Powerstone, Gold, Junk, Lander. Rules text matches current Oracle wording.

The panel has no green or blue, so the header color stands in for the token's color:

| Token color | Header |
| --- | --- |
| White | White with black name |
| Black | Black with white name |
| Red | Red with white name |
| Green | Black with yellow name |
| Colorless | Yellow with black name |

## Put one on the sign

1. Save the PNG to your phone (from the gallery page, or from this folder on GitHub).
2. Open the Santek EZ Sign app and pick the image.
3. If the app offers cropping, keep the whole image. If it offers a dithering or photo mode, turn it off; the images already use only the sign's four inks.
4. Hold the phone on the sign until the update finishes. Santek lists about 30 seconds for the 4-color model.

## Change or add a token

Everything is generated from `tokens.json` and the drawings in `art/`.

- To change a power/toughness or ability, edit `tokens.json`.
- To add a token, add an entry to `tokens.json` and an `art/<slug>.svg` drawing (viewBox `0 0 240 224`, only `#000`, `#fff`, `#f00`, `#ff0`). Keep the subject inside x 24 to 216, since the 2.9" layout crops the sides.

Then rebuild:

```bash
node build.js                     # all tokens, both sizes
node build.js --only zombie,clue  # just some
node build.js --size 4.2          # one size
```

The build needs Node and Playwright with Chromium. It lays each card out in HTML, renders it at 4x, and reduces it to the display size by picking the ink that covers most of each pixel, so edges stay crisp and no in-between colors appear.

## Fonts

Cinzel and Inter, both under the SIL Open Font License (`fonts/OFL-*.txt`).

All art is original. Magic: The Gathering is a trademark of Wizards of the Coast; this is an unofficial fan project.
