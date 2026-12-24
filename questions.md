# Quiz questions

The whole quiz lives in this file, in playing order. Save it and the dev site updates; the live site
updates on the next deploy. If something is wrong, the server stops and names the question.

Each question starts with a `##` heading holding its id: a short, unique name that players never see.
Below it is a list:

- **Type**: how the question is answered. See the types below.
- **Category**: the small line shown above the question.
- **Question**: what the player reads.
- **Points**: what a right answer is worth, such as `1`. For `labelling`, `ordering`, `matching`
  and `multiple-answers`, which have several answers, write `1 each` to give points for every one the player gets right, or
  `1 for all` to give points only when all of them are right.
- **Answer**: the correct answer.
- **Fact**: optional. Shown with the answer on the results page.
- **Image**: optional, for any type. Shows a picture between the question and the answers. Put the file
  in `frontend/public/images` and give its name, then add **Description** (for people who can't see it; don't
  give the answer away) and, if needed, **Credit**.

Once people have started playing, don't change ids or the wording of options, because saved answers
refer to them.

**Types**

- `multiple-choice`: add **Options**, an indented list. The answer must match one of them exactly.
- `multiple-answers`: like `multiple-choice`, but players can pick more than one. The answer is an
  indented list of every right option. **Points** is optional here: leave it out for `1 for all`, where
  players need every right option and no wrong ones. With `1 each`, each wrong pick cancels out a right one, so
  picking everything doesn't pay; a score never drops below 0.
- `range`: a scale the player swipes. Add **Range**, such as `12 to 500`. **Tolerance** is optional:
  how far off still earns the **Points**. Leave it out to accept only the exact number. **Exact points**
  is optional: what the exact number earns instead, such as `2`.
- `labelling`: numbered labels on a picture, which the player fills in by typing. Add an
  **Image**, as above. The answer is an indented list, one line per label: `1 at 25% 45%: Sam Neill`. The
  percentages say how far across and down the picture the label sits. To accept more than one
  answer, separate them with `|`: `Sam Neill | Neill`. Capitals, accents and one wrong letter are
  forgiven.
- `ordering`: a list the player drags into order. The answer is an indented list in the correct
  order; players see it shuffled. With `1 each`, every item in its right place counts. For a tie,
  put the items on one line with `|` between them, and either order is right. **Top** and **Bottom** are optional captions for each end.
- `crossword`: a crossword whose circled letters rearrange into the answer. **Grid** is an indented
  list of rows: a dot for an empty square, capitals for letters, and lower case for circled letters.
  **Clues** is an indented list with one line per word in the grid, such as `TURKEY: Roast bird`;
  they are numbered for you. **Final clue** is the hint for the answer. Put spaces in the answer
  where the words break. Only the final answer is marked. Keep grids to 10 squares wide.
- `runner`: the kangaroo game. The player jumps over snowmen to collect the letters of the answer,
  then rearranges them. **Final clue** is the hint for the answer. Answers can have 3 to 16 letters.
- `matching`: two columns the player joins with wires. The answer is an indented list of pairs, such as
  `Pavlova = New Zealand`; the right column is reordered for players. Nothing can appear twice.
- `wordle`: guess a hidden word, with each letter coloured after every guess. The answer is one word of
  2 to 12 letters, and **Hint** is shown above the squares. Players can guess as often as they like and
  see their last 4 guesses. Guesses can be any letters, not just real words.

---

## famous-faces

- Type: labelling
- Category: Famous faces
- Question: Who are these four? Type their full names.
- Points: 1 each
- Image: famous-faces.jpg
- Description: Four portrait photos in a grid, numbered 1 to 4
- Credit: Photos, cropped: sean.koo (CC BY-SA 2.0), Commonwealth of Australia (CC BY 3.0 AU), Bahnfrend and Anderseidesvik (CC BY-SA 4.0), via Wikimedia Commons
- Answer:
  - 1 at 25% 45%: Sam Neill
  - 2 at 75% 45%: Sussan Ley
  - 3 at 25% 95%: Ellyse Perry
  - 4 at 75% 95%: Jensen Huang
- Fact: An actor, a politician, a cricketer and the boss of Nvidia.

## victorian-parties

- Type: ordering
- Category: 2026 in politics
- Question: Order these Victorian political parties by the number of seats they have in the lower house
- Points: 1 each
- Top: Most seats
- Bottom: Fewest seats
- Answer:
  - Liberal
  - Nationals
  - Greens
  - Labor
  - One Nation
- Fact: After November’s election: Liberal 63, Nationals 11, Greens 9, Labor 3, One Nation 2.

## eurovision-winner

- Type: multiple-choice
- Category: 2026 in music
- Question: Which country won Eurovision 2026 in Vienna with “Bangaranga”?
- Points: 1
- Options:
  - UK
  - Bulgaria
  - Sweden
  - Austria
- Answer: Bulgaria
- Fact: Dara gave Bulgaria its first ever Eurovision win.

## commonwealth-games

- Type: multiple-choice
- Category: sport
- Question: Where were the Commonwealth Games held this year? 
- Points: 1
- Options:
  - Birmingham
  - Glasgow
  - Bristol
  - Port Moresby
  - Montreal
- Answer: Glasgow
- Fact: Galsgow bid on the games after it was dropped by Melbourne ( thanks Dan ).

## twelve-days-total

- Type: range
- Category: Christmas songs
- Question: Add up every gift given on every one of the Twelve Days of Christmas. How many are there?
- Points: 1
- Exact points: 2
- Range: 12 to 500
- Tolerance: 10
- Answer: 364
- Fact: The gifts repeat each day, which makes 364: one for every day of the year but one.

## world-cup-final-score

- Type: multiple-choice
- Category: 2026 in sport
- Question: How did the 2026 World Cup final finish?
- Points: 1
- Options:
  - Argentina beat Spain on penalties
  - Spain beat Argentina 1–0
  - Spain beat Argentina 3–2
  - Argentina beat Spain 2–1
- Answer: Spain beat Argentina 1–0
- Fact: Ferran Torres scored the only goal in the 106th minute, deep in extra time.

## wordle

- Type: wordle
- Category: Wordle
- Question: Guess the hidden word
- Points: 1
- Hint: Gaming giant
- Answer: NVIDIA

## kfc-christmas

- Type: multiple-choice
- Category: Christmas food
- Question: Where is a bucket of KFC a much-loved Christmas dinner?
- Points: 1
- Options:
  - Japan
  - Brazil
  - Iceland
  - South Africa
- Answer: Japan
- Fact: A 1970s advertising campaign started it. Many people order weeks ahead.

## artemis-first-dark-side

- Type: range
- Category: 2026 in space
- Question: Artemis 2 was the first manned craft to visit the moon since what year? 
- Points: 1
- Exact points: 2
- Range: 1969 to 2026
- Tolerance: 5
- Answer: 1972
- Fact: Apollo 17 was the last craft

## silent-night-origin

- Type: multiple-choice
- Category: Christmas songs
- Question: Silent Night was first performed in 1818. In which present-day country?
- Points: 1
- Options:
  - Austria
  - Germany
  - Switzerland
  - England
- Answer: Austria
- Fact: It was first sung on Christmas Eve in Oberndorf, a village near Salzburg.

## famous-places

- Type: labelling
- Category: Famous places
- Question: Which countries are these?
- Points: 1 each
- Image: famous-places.svg
- Description: Four maps, numbered 1 to 4, each with one country highlighted among its neighbours
- Answer:
  - 1 at 25% 43%: Ukraine
  - 2 at 75% 43%: Venezuela
  - 3 at 25% 92.5%: Israel | Isreal
  - 4 at 75% 92.5%: Yemen

## most-streamed-songs

- Type: matching
- Category: 2026 in music
- Question: Match Spotify’s five most-streamed songs of 2026 to their artists
- Points: 1 each
- Answer:
  - End of Beginning = Djo
  - Babydoll = Dominic Fike
  - back to friends = sombr
  - Beauty and a Beat = Justin Bieber
  - SWIM = BTS
- Fact: They’re in chart order, worldwide. End of Beginning came out in 2022, and Beauty and a Beat (with Nicki Minaj) in 2012.

## winter-olympics-golds

- Type: multiple-choice
- Category: 2026 in sport
- Question: Which country took home the most gold medals from the Milano Cortina Winter Olympics?
- Points: 1
- Options:
  - United States
  - Italy
  - Norway
  - Netherlands
- Answer: Norway
- Fact: Norway won 18. Johannes Høsflot Klæbo collected six of them himself.

## christmas-movies

- Type: ordering
- Category: Christmas movies
- Question: Put these classic Christmas movies in order of release date, from oldest to newest
- Points: 1 each
- Top: Oldest
- Bottom: Newest
- Answer:
  - Die Hard
  - Home Alone
  - Elf | Love Actually
  - The Polar Express
- Fact: Die Hard came out in 1988, Home Alone in 1990 and The Polar Express in 2004. Elf and Love Actually both opened in the US on 7 November 2003, so either order is right.

## crossword-christmas-song

- Type: crossword
- Category: Christmas crossword
- Question: Solve the crossword, then unscramble the circled letters
- Points: 1
- Final clue: Classic Christmas song
- Grid:
  - `.CoMEt...`
  - `S...v....`
  - `TUrKEy...`
  - `o..I...m.`
  - `C.SNOwMAN`
  - `k..g.R.N.`
  - `I..SLEIGh`
  - `N....a.e.`
  - `G...STaR.`
  - `.....H...`
- Clues:
  - COMET: Reindeer named after something you might see in space
  - EVE: 24 December, Christmas ___
  - STOCKING: Hung up for Santa to fill
  - TURKEY: Roast bird that shares its name with a country
  - KINGS: We Three ___
  - MANGER: Away in a ___
  - SNOWMAN: He often has a carrot for a nose
  - WREATH: Ring of leaves on the front door
  - SLEIGH: Santa’s ride
  - STAR: It sits on top of the tree
- Answer: HOW TO MAKE GRAVY
- Fact: Paul Kelly’s 1996 song is a letter home from prison, written four days before Christmas.

## measles

- Type: multiple-choice
- Category: world
- Question: Which country lost its eradication status for Measles this year?
- Points: 1
- Options:
  - Papua New Ginea
  - Romaina
  - Lebanon
  - United States
- Answer: United States
- Fact: The US has a booming antivax movement.


## dune

- Type: multiple-choice
- Category: culture
- Question: What is the name of the central planet of the Dune universe
- Points: 1
- Options:
  - Tatooine
  - Tartarus
  - Arrakis
  - Terra
- Answer: Arrakis
- Fact: The US has a booming antivax movement.

## christmas-dishes

- Type: matching
- Category: Christmas food
- Question: Match each Christmas dish to its country of origin
- Points: 1 each
- Answer:
  - Turkey = Mexico
  - Pavlova = New Zealand
  - Christmas pudding = England
  - Panettone = Italy
  - Stollen = Germany
- Fact: Turkeys were first farmed in Mexico about 2,000 years ago. Australians may dispute the pavlova.

## lachie-neale-grand-finals

- Type: multiple-answers
- Category: Footy
- Question: In which of these years did Lachie Neale play in a Grand Final?
- Options:
  - 2013
  - 2015
  - 2017
  - 2023
  - 2024
  - 2026
- Answer:
  - 2013
  - 2023
  - 2024
  - 2026
- Fact: He played in 2025 too. He lost with Fremantle in 2013 and Brisbane in 2023, then won three in a row.

## baby-faces

- Type: labelling
- Category: Baby faces
- Question: Who are these four, back when they were starting out? Type their full names.
- Points: 1 each
- Image: baby-faces.jpg
- Description: Four black and white portrait photos in a grid, numbered 1 to 4
- Credit: Photos, cropped: We Did Creative (CC BY 3.0, made black and white) and public domain, via Wikimedia Commons
- Answer:
  - 1 at 25% 45%: Jess Wilson | Jessica Wilson
  - 2 at 75% 45%: Tim Curry
  - 3 at 25% 95%: Benjamin Netanyahu | Bibi Netanyahu
  - 4 at 75% 95%: Clint Eastwood
- Fact: Jess Wilson as a new MP in 2023, Tim Curry in 1978, Benjamin Netanyahu joining the army in 1967, and Clint Eastwood in Rawhide in 1959.

## kangaroo-run

- Type: runner
- Category: Kangaroo run
- Question: Collect the letters, then unscramble them
- Points: 1
- Final clue: Margy’s Christmas Specialty
- Answer: PRAWNMOLD

## movies

- Type: multiple-choice
- Category: culture
- Question: What was the highest grossing film of 2026?
- Points: 1
- Options:
  - Toy Story 3
  - Project Hail Mary
  - The Odyssey
  - Spiderman Brand New Day
- Answer: Spiderman Brand New Day
- Fact: Tom Holland is not actually spiderman.

## elon

- Type: range
- Category: culture
- Question: How many zeroes are in 1 trillion?
- Points: 1
- Range: 10 to 14
- Tolerance: 1
- Answer: 12
- Fact: A trillion is too much money for one person.


## insufficient-intent-signal

- Type: multiple-choice
- Category: Footy
- Question: What is the AFL umpire’s hand signal for insufficient intent?
- Points: 1
- Image: lewis.jpg
- Description: A Brisbane player wearing number 31 runs behind an opponent who is reaching up for the ball near the boundary
- Options:
  - Both hands covering both ears
  - Both hands raised, middle fingers up
  - Both hands covering both eyes
  - One arm forward and down, palm up
- Answer: One arm forward and down, palm up

## Reimann

- Type: multiple-choice
- Category: AI
- Question: The Reimann Hypothesis relates to what field? 
- Points: 1
- Options:
  - Physics
  - Chemistry
  - Mathematics
  - Computer Science
- Answer: Mathematics
- Fact: Multiple Millenium prizes have been solved by AI this year: Reimann was the first
