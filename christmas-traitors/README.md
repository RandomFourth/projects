# Christmas Traitors

A one-phone host app for a Christmas murder party game: Imposter played in the style of The Traitors. The host's phone deals secret roles, runs the Turret, works as the "Death Registry" during the party, times the Roundtable, collects secret ballots and handles the dramatic reveals.

It's a single `index.html` with no build step and no server. Everything runs in the browser, and the game in progress is saved on the phone, so a reload or a locked screen doesn't lose it.

## How a game runs

1. **Setup.** Enter players in seating order. Pick the number of Traitors (1 for 5 to 7 players, 2 for 8 to 11, 3 for 12 or more), the murder style, timers, missions, voting style and the final.
2. **The Selection.** Pass the phone around. Each player presses and holds the card to see their role. Traitors also see who the other Traitors are.
3. **The Turret.** The Faithful step away. The Traitors take the phone and choose a victim.
4. **The Mingle** (secret signal mode). Back to the party. The Traitors have to kill their victim with this round's death signal (a wink, a toast, a whispered "mistletoe", and so on) without being seen. The victim waits a minute, then reports it on the phone. The phone checks the report against the Turret's choice, so an innocent wink is a false alarm.
5. **Breakfast.** The host reveals who died, or that the Shield held, or that the Traitors failed.
6. **The Mission** (optional). A quick holiday challenge from the built-in list (carols, reindeer, trivia, charades and more). The winner gets the Shield for the next murder, and the group can add money to the prize pot.
7. **The Roundtable.** A debate timer, optional speaking turns, then the vote: secret ballots passed around the phone and revealed one by one, or "point on three" with the host entering the counts. Ties go to a revote between the tied players, then to drawing lots.
8. **Banishment.** Last words, a drumroll, and the role reveal.
9. **The final.** When only a few players are left, the murders stop. With the endgame vote on, the finalists vote in secret to end the game or banish again, and only a unanimous vote ends it.

## Murder styles

- **Secret signal** (the murder variant): the Traitors pick in the Turret and must deliver the signal in person during the Mingle. Set the Mingle to "Open" for an all-night game where the host rings the breakfast bell when ready.
- **Turret pick only:** the Turret choice dies at breakfast. Faster, with less sneaking.

## Host tools

The menu (top right) has the player list, the rules, a Moderator view that shows every role (only for a host who isn't playing), Undo last step, sound on or off, End the game now, and Quit.

## Use it on a phone

Open `index.html` from any web host (GitHub Pages works) in Safari or Chrome, then use "Add to Home Screen" to get a full-screen app with its own icon. The screen stays awake while it's open, where the browser allows it.

## Run locally

```bash
python3 -m http.server -d christmas-traitors 8000
```

Then open http://localhost:8000.
