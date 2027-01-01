# TestNest: project brief and brand guide

Status: final (December 2026). This file replaces every earlier TestNest style, including the off-white, ink black and cobalt blue theme.

## 1. Instructions for the coding agent

The project is already built. Change how it looks, not how it works.

1. Read this whole file first.
2. Find where the project defines its colours, fonts, logo, favicon and landing page images. List those files before you edit anything.
3. Copy the files from section 5 into the frontend's public folder, under `brand/`.
4. Add the colour variables from section 4 to the global stylesheet. If the project uses Tailwind, map the theme to the same variables.
5. Replace the old colours everywhere, including `#F7F6F2`, `#121417` and `#2448C8`.
6. Replace the logo, favicon, hero picture and matched-testers picture.
7. Update the landing page headline as described in section 7.
8. Run the app and go through the checklist in section 10.

Do not change routes, API calls, database code, authentication or form logic. Do not redraw, recolour or stretch the logo. Explain each step in simple words as you go.

## 2. What TestNest is

**Tagline:** Where ideas get tested before they fly

**One line:** TestNest lets founders put an idea or an early build in front of the people it is meant for, and find out whether they would really use it.

**Who it is for:** early-stage startup founders and students in India, and the real target users who test their ideas. One person can be both a founder and a tester.

**How it works**

| Step      | What happens                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------ |
| 1. Post   | A founder posts an idea (Theory Track) or an early build (Prototype Track) and describes the target audience |
| 2. Match  | TestNest shows it to testers whose profiles fit that audience                                                |
| 3. Test   | Testers tap use, maybe or pass, then give structured reasons                                                 |
| 4. Return | Prototype testers check in again on Day 7, Day 14 and at the end                                             |
| 5. Report | The founder gets a clear report                                                                              |

**What the report shows:** the share of testers who would be "very disappointed" without the product (Sean Ellis test, 40% benchmark), the use/maybe/pass split, retention for prototypes, and separate competitor research with sources. Always label AI-written research as an AI estimate.

**What makes it different:** the right audience instead of random voters, testing over time instead of a single vote, and a structured report instead of a pile of comments. Reviews pass anti-spam checks.

## 3. The brand idea

A bird tests its nest before it trusts it. TestNest does the same for ideas.

- **The bird** is an idea that is ready to fly. It is drawn from the words TEST and NEST, which share the letters EST.
- **The nest** is woven from many strands, just as a good answer is woven from many people's opinions.
- **The eggs** are ideas still being tested.
- **The colours** come from a lotus pond: deep leaves, pink petals and fresh lime.

**The feeling:** fresh, natural, confident and friendly. Clean and minimal, with plenty of empty space.

## 4. Colours

| Name      | Code      | Share of screen | Use it for                                 |
| --------- | --------- | --------------- | ------------------------------------------ |
| Petal     | `#FFEDF1` | About 60%       | Page background                            |
| Deep leaf | `#125C3A` | About 20%       | Headings, main buttons, dark sections      |
| Lotus     | `#FFB9CF` | About 10%       | Panels, highlighted cards, the hero circle |
| Lime      | `#7DC03A` | About 5%        | Highlights, progress, "passed"             |
| Raspberry | `#E0316A` | About 5%        | Small sparks: a badge, a dot, the beak     |
| Ink       | `#0A3322` | Text            | Body text                                  |
| White     | `#FFFFFF` | As needed       | Cards, inputs, text on deep leaf           |

```css
:root {
  --tn-petal: #ffedf1;
  --tn-leaf: #125c3a;
  --tn-lotus: #ffb9cf;
  --tn-lime: #7dc03a;
  --tn-raspberry: #e0316a;
  --tn-ink: #0a3322;
  --tn-white: #ffffff;

  /* Lighter tints, for use on deep leaf only */
  --tn-lime-light: #b5ea86;
  --tn-raspberry-light: #ff9dbd;

  --tn-font: 'Rubik', system-ui, sans-serif;
}
```

**The rule to remember:** raspberry and lime are the spice, not the meal. Never fill a large area with both of them.

### Readable pairs

| Text       | Background | Contrast | Allowed                        |
| ---------- | ---------- | -------- | ------------------------------ |
| Ink        | Petal      | 12.3     | Any size                       |
| Ink        | Lotus      | 8.7      | Any size                       |
| White      | Deep leaf  | 8.0      | Any size                       |
| Deep leaf  | Petal      | 7.1      | Any size                       |
| Ink        | Lime       | 6.3      | Any size                       |
| Light lime | Deep leaf  | 5.8      | Any size                       |
| Deep leaf  | Lotus      | 5.0      | Any size                       |
| White      | Raspberry  | 4.4      | Large text only (24px or more) |
| Raspberry  | Petal      | 3.9      | Large text only (24px or more) |
| Lime       | Petal      | 2.0      | Never for text                 |

## 5. Files

| File                                                   | Use it for                                             |
| ------------------------------------------------------ | ------------------------------------------------------ |
| `testnest-logo.svg`                                    | Landing page, pitch deck, posters. At least 160px wide |
| `testnest-logo-on-dark.svg`                            | The same logo on deep leaf                             |
| `testnest-name-logo.svg`                               | Website header, login page, emails                     |
| `testnest-name-logo-on-dark.svg`                       | The same on deep leaf, such as the footer              |
| `testnest-symbol.svg`                                  | Small spaces, loading and empty states                 |
| `app-icon.svg`, `app-icon-512.png`, `app-icon-192.png` | App icon and web manifest                              |
| `favicon.svg`, `favicon-32.png`                        | Browser tab                                            |
| `opening-picture.svg`                                  | Landing page hero                                      |
| `mid-page-picture.svg`                                 | "Matched testers" section                              |
| `colors.css`                                           | The variables from section 4                           |

Use SVG on the website. The PNG copies are for slides and social posts.

**Logo rules**

- Use the name logo wherever people may not know TestNest yet. Some people read the main logo as "TNEST" at first.
- Leave clear space around the logo, at least as tall as the bird's beak.
- Do not recolour, rotate, stretch, outline or add shadows to it.

**Alt text**

- Logo: `TestNest`
- Opening picture: `A bird with lotus-petal wings lifts off from a woven nest that still holds two eggs`
- Mid-page picture: `Matched testers, each joined by a coloured thread; the threads weave into one nest holding an egg`

## 6. Type and shapes

**Font:** Rubik, from Google Fonts.

| Use             | Weight | Size on desktop | Size on phone |
| --------------- | ------ | --------------- | ------------- |
| Hero headline   | 800    | 72 to 92px      | 40 to 48px    |
| Section heading | 800    | 40 to 48px      | 28 to 32px    |
| Card title      | 700    | 22 to 24px      | 20px          |
| Button          | 700    | 16 to 18px      | 16px          |
| Body            | 400    | 16 to 18px      | 16px          |
| Label           | 500    | 14px            | 14px          |

- **Corners:** 14px for buttons and inputs, 24px for cards.
- **Cards:** white on petal, with no heavy shadows.
- **Main button:** deep leaf with white text.
- **Second button:** lotus with ink text.
- **Keyboard focus:** a 3px deep leaf outline with a 2px gap. On deep leaf sections, use light lime.
- **Touch targets:** at least 44px tall.

## 7. Landing page

**Hero**

- Petal background, with the headline on the left and `opening-picture.svg` on the right. The left side of the picture is empty for this reason.
- On a phone, put the headline first and the picture below it, cropped to the bird and nest.
- Headline: "Where ideas get **tested** before they fly".
- The word "tested" sits in a deep leaf block with light lime text.
- That word changes: shared, doubted, debated, tested. Each shows for about 1 second, and "tested" holds for 4 seconds.
- The letters of "fly" rise slightly, one after another.
- If the visitor has reduced motion turned on, show "tested" and do not animate.
- Screen readers should hear one fixed sentence: "Where ideas get tested before they fly".

**Buttons:** "Post an idea" (main) and "Test an idea" (second).

**Matched testers section:** use `mid-page-picture.svg`. Suggested heading: "The right people, not random votes".

**Footer:** deep leaf, with `testnest-name-logo-on-dark.svg`.

## 8. Inside the app

| Place                    | How to style it                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| Header                   | Petal or white, with the name logo on the left                                                          |
| Idea card                | White card, ink text, one small lotus tag for the category                                              |
| Use / Maybe / Pass       | Lime, lotus and white buttons, always with the word and an icon                                         |
| Check-in progress        | Lime bar on a petal track, with "Day 7", "Day 14" and "Final" written out                               |
| Report headline score    | Large deep leaf number, with the 40% line clearly marked                                                |
| Charts                   | Deep leaf first, then lime, raspberry and lotus. Label the values directly                              |
| Success                  | Lime with a tick icon and words                                                                         |
| Error                    | Dark red `#A31515` on white, with an icon and words. Do not use raspberry, because it is a brand colour |
| Loading and empty states | The bird symbol with one short sentence                                                                 |

## 9. Prompts for making more pictures

Use these with an image tool when you need new artwork. Do not use them to remake the logo. Use the logo files instead.

**Style to add to every prompt**

> Flat vector illustration, bold simple shapes, clean edges, no gradients, no 3D, no shadows, no text. Palette only: petal pink #FFEDF1 background, deep leaf green #125C3A, lotus pink #FFB9CF, lime #7DC03A, raspberry #E0316A, white. Plenty of empty space. Calm, natural and optimistic.

**Hero style picture**

> A deep green bird with wings made of lotus petals in raspberry, white and lime lifts off from a large nest woven from thick green, lime and raspberry strands. Two plain eggs rest in the nest. A large lotus pink circle sits behind the bird. The left half is empty for a headline.

**Matching and real users**

> Simple white cards with plain silhouettes of different people on the left. A coloured thread runs from each chosen card. The threads flow to the right and weave together into one nest holding a single white egg. A few faded cards have no thread.

**Report or results**

> A deep green bird stands on a woven nest and looks at a simple rising bar chart made of leaf shapes. The tallest bar is lime. Empty space on the right.

**Community**

> Several small birds in green, raspberry and lime each carry one strand towards the same half-built nest. Empty space above.

## 10. Final checklist

- [ ] No old colours remain in the code (`#F7F6F2`, `#121417`, `#2448C8`)
- [ ] The logo, favicon and both landing page pictures are replaced
- [ ] Every page uses the variables from section 4, with no colour codes typed directly into components
- [ ] Rubik loads, and the page still reads well if it fails to load
- [ ] The landing page works at 360px, 768px and 1440px wide
- [ ] The changing word does not move the rest of the page when it changes
- [ ] The headline animation stops when reduced motion is turned on
- [ ] Buttons, links and inputs show a clear focus outline
- [ ] Login, posting an idea, testing an idea and the report all still work

## 11. Before public launch

- [ ] Search the IP India trademark register for the name "TestNest" and for similar bird and nest logos
- [ ] Show the main logo to a few people and ask them to read it aloud
