# Model: a manual digital grimoire

Why the app is shaped the way it is. The details live in [Content](content.md), [Engine](engine.md),
[Store](store.md), [App](app.md) and [UI](ui.md).

## The Storyteller owns the game

The app is the grimoire the Storyteller keeps: seats, tokens, reminders, notes, bluffs, night
references, nominations and votes. The app records, the Storyteller rules, and each consequence is
its own edit: changing a character doesn't clear its poison, reviving doesn't refresh an ability,
and marking an execution doesn't kill anyone. One action can group edits into one undo step.

The app never calculates information, applies a reaction, picks legal targets, kills a player,
passes on a role, expires a reminder or declares a winner. The player counts and night order are
references, never limits. The setup shuffle is a helper before the game and never rewrites a
manual choice ([App](app.md#setup)).

## Character support

Every bundled character is supported as reference material: name, ability, team, reminders, art,
night order and jinxes. A homebrew character gets the same from its own record
([Content](content.md#homebrew-characters)). The same manual controls work for every character, so
none is more automated than another. Adding a character changes data, never code: no rule handler,
target filter, scenario or special flow. A missing or wrong reference is a content fix, made
upstream and taken at the next sync.

## Identity survives changes to the ring

A seat is a player, whatever its position, name or role. Moving or renaming it keeps its history; a
removed player and a later addition are different seats.

Actual character, shown character, alignment, life, ghost vote, reminders and ability annotations
are independent. As on a paper grimoire, a Drunk or Marionette sits as the character the player
believes, under their own reminder and on their real side, and that reminder counts the real
character as in play. The deal seats the Drunk that way, but a game starts with the Marionette off
the ring, since only the Storyteller can pick the Demon's neighbor. A Lunatic keeps its own token
with the Demon it was shown. Nothing works out a shown character during play. Characters can also
sit outside the ring.

## The log records edits

A saved game is its script plus an event log, and a pure reducer rebuilds the board from it. Undo
drops the last action's events and replay reduces a prefix, so there's no second board to sync. The
log records what was done in the app, not the game at the table: a night step checked in an older
game doesn't prove anyone woke. Old events keep their meaning, and compatibility code never runs
for new edits.

## One offline device

A game needs no account, server or network, and a future account stays optional for play. The
Storyteller is the only user: the event audience field is metadata, not access control.

## The players' view

The one shared view is the players' view, put on a screen the table watches. It is a second
window on the Storyteller's own device, or another device on the same network, such as a computer
on a TV. What protects the game is what the view is given, decided in one place from an allowlist
of what the table already knows:

- Each seat's name, where it sits, whether it is dead and whether it still holds its ghost vote.
  A death at night is news only once the Storyteller announces it, so by night each seat shows its
  life as it was at dusk, and the night's deaths show when the Storyteller starts the day.
- The day's nominations, the block and the count while it is open, as the Storyteller records it.
- The phase, how many are alive and the day's discussion timer.
- A Traveller's character, which is announced when they join, drawn grey: their side is secret,
  and a Traveller's art comes only in a good or an evil colour.

Characters, sides, reminders, notes and bluffs stay off it. After the ending the Storyteller turns
seats face up one by one, or all at once, and only then does a seat show its token and its side.
A reminder stays off until the Storyteller turns it up with its own tap, as they would the Drunk's
to show who was really the Drunk; a note never shows. The reveal draws every token clean, with no
death or ghost vote, as the grimoire is laid out when a game is talked over. Showing a token is display, so it records no event
and undo leaves it alone. A new fact for the table is added to the allowlist on purpose, never by
drawing the Storyteller's board in a second place.

A window on the Storyteller's device reads the game from the shared database, which a curious
player at that device could read too: the window is a screen, not access control. Another device
gets only the allowlist. The board works out a snapshot of the view and sends that alone, so the
game never leaves the Storyteller's device and nothing on the other one can show more.

The other device connects to the board directly, with no server and no host on the internet, so
the game still needs no network beyond the room's. The two devices trade codes screen to camera,
or by pasting, and each code carries its device's encryption fingerprint. The connection is
encrypted to those keys, so only the device that showed a code can finish it: a third device on
the network learns nothing by listening. A network that keeps its devices apart, as some guest
networks do, cannot carry the view.

## Boundaries

Put a new capability in the smallest layer that explains it, within the imports [App](app.md#layers)
allows. A new board operation needs an event, its reduction, validation and a history entry, with
round-trip and undo tests where it touches state.
