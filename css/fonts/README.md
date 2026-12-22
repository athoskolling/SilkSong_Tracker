# Self-hosted fonts

The site serves its own fonts so a visitor's browser contacts no font service. Both families are under the
SIL Open Font License 1.1; the license text of each is next to the files (`OFL-GrenzeGotisch.txt`,
`OFL-AlegreyaSans.txt`) and must stay with them.

| File | Family | Used for | Source |
|---|---|---|---|
| `GrenzeGotisch-VF.woff2` | Grenze Gotisch, variable (weight 100 to 900) | titles, names, big counts | npm `@fontsource-variable/grenze-gotisch` 5.3.1, the latin file. Designer's repository: https://github.com/Omnibus-Type/Grenze-Gotisch |
| `AlegreyaSans-400.woff2`, `-500`, `-700` | Alegreya Sans | body text | npm `@fontsource/alegreya-sans` 5.3.1, the latin files. Designer's repository: https://github.com/huertatipografica/Alegreya-Sans |

The files are copied as published, with no edits. They hold the latin character set (English and Portuguese
included). A character outside it, for example a Cyrillic letter, would show in the fallback font.

To update a font, copy the new file from the same package, replace it here and change the version above.
