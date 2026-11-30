# Store: saving games and moving through them

The store keeps everything on the device: games, the undo and replay cursor, play time, scripts,
homebrew characters, drafts and settings. [Engine](engine.md) says what an event does to the board
and [Model](model.md) explains why the log comes first.

## What is saved

One record per game, `SavedGame` in `saved.ts`. The log is the game; the rest is what you need to
open it again: the format version, an id, save times, the upstream commits it was played with, its
script, its mode and its play time. The script is embedded, so the game opens on a device that
never saw the script file, and editing the script later never changes the game. Nothing derived
is saved, not the board, not the redo stack. New appends accept only the edits
[Engine](engine.md#events) lists.

Three optional pieces sit beside the log, because none is a board edit. The discussion timer
is saved once the Storyteller starts or adjusts it, with a deadline while it runs, so it keeps
counting while the app is closed. The bag holds the
tokens between Open grimoire and the deal; taking one appends nothing, and
[the deal](#the-cursor) removes the bag. The revealed seats and reminders list the tokens the Storyteller has
turned face up after the ending, for [the players' view](model.md#the-players-view). Saving them
lets that window, which only reads, follow the reveal, and a reload keep it. An empty list is a reveal begun with nothing turned up yet. They belong to one
ending: undoing it or ending again clears them, while undoing a later edit leaves them alone.

## Where it lives

One IndexedDB database, `botcgrimoire`: a `games` store keyed by id, and a `settings` store with
the preferences, scripts, homebrew characters and drafts under their own keys. Never rename the
database or a key, since devices already hold data under them. `localStorage` is too small and
synchronous for a season of games.

Each game is written whole after every append: a log is a few kilobytes. On the first write the
store asks the browser for persistent storage; the app works if it says no. Deleting a game is
permanent, with no trash.

History imports a game file through the same migrations and checks as a load. It keeps its id
unless this device holds a different game under it, in which case both are kept.

Windows of the app on one device share the database, and each writes a game whole. A window
holding an older copy would put it back over newer edits at its next write, a play-time checkpoint
included. So a write lands only while the stored copy is still the one the window's screen was
built on, compared inside the write's own transaction. When another window wrote first, the write
and every later change from the same screen are dropped, since each was built on the older copy,
and the window shows the stored copy: the Storyteller sees the other window's edits and taps
again. A write that fails also puts the stored copy back on screen. Nothing already saved is lost,
and nothing is merged.

Every write, delete and import is announced to the other windows over a `BroadcastChannel`. A
window reads the stored copy when it hears of its game, when it opens a game, and when the board
comes back into view while its clock runs. A write never lands on a game another window deleted
or one this version cannot read; the window leaves the game instead, as it does when a read finds
the game gone. A window on a build from before this rule writes without the check.

## Versions and migrations

Every saved game stays readable, whatever version saved it. `version` goes up whenever `SavedGame`
or an event changes in a way an older app would misread, and `saved.ts` has one step per version,
`migrate1to2`, `migrate2to3` and so on. Loading runs the chain, checks the result and writes it
back. A game from a newer app is refused, and one that fails to migrate is left untouched, so a
bug cannot lose a log.

A step reads only the raw record, never the board. It keeps what old events meant and never
invents what the old format did not record: events saved before timing stay without a time. A
step that rewrites data has a test with a fixture in the old shape.

The `content` pin is separate from the format version. A character the current content no longer
has stays readable by its id, and an old reminder keeps its saved name. A mismatch is reported,
never fixed by rewriting the log.

## Offline build recovery

A service worker precaches the whole build, and the cache must never mix files from two builds.
Every file is checked against the SHA-256 hash `tools/build-pwa.mjs` recorded for it after the
export; a copy from an older cache or the browser's HTTP cache is reused only when its bytes
match. A build that is incomplete or does not match never activates, and the previous one keeps
running.

The host redirects `.html` addresses and browsers refuse a cached page with redirect history, so
the worker strips it. Game addresses use exported route templates, since game ids exist only on
the device. An unknown address gets the cached not-found page, never the homepage. The worker
never touches IndexedDB, so a new build keeps every saved game.
[App](app.md#offline-and-installation) owns when an update downloads and activates.

## The cursor

`Session` in `session.ts` holds the live game, the redo stack and an optional replay cursor,
`lookingAt`. Only the game is saved. The board is `reduce(script, log)`, cut at `lookingAt` while
you look back, and every screen reads that one board from the React context in `index.tsx`.

- `appendAll` adds one gesture as one batch: one undo step and one write. Confirming a nomination,
  for example, batches its total with the ghost votes it spends.
- `deal` is `appendAll` for the deal: the same write also empties the bag, and the session keeps
  that bag so undoing the deal puts it back. Like the redo stack it is not saved, so after a
  reload undoing a deal only clears the seats.
- `undo` takes off the last batch and `redo` puts it back. Undo never removes the batch that set
  up the table, a table of one seat included. No control calls `redo`
  ([App](app.md#saved-games-and-replay) says why); the operation and its tests stay.
- `rewrite` corrects the log in place, for History ([History corrections](#history-corrections)).
  It clears the redo stack, since what was undone may name edits that moved.
- `lookAt` and `returnToPresent` move the cursor and append nothing. Looking back pauses the
  discussion timer, and while you look back nothing can be appended, undone or redone.

The discussion timer is not an action. Every day has one with nothing to add: until it is
started or adjusted it is not saved, and reads 30 seconds for each living player. It is set by
the half minute, and by 15 seconds while under a minute is left, for a last call, from 15 seconds
to an hour. A phase change removes a saved one, and undoing that change does not bring it back. [App](app.md#saved-games-and-replay) owns where the controls are.

## History corrections

A History correction changes the game, so it rewrites the log rather than appending to it:
`rewrite.ts` removes, replaces or inserts edits where they happened and the board is reduced again.
An id is a place in the log, so every id and every reference to one, hands to their nomination,
notes and removals to their reminder, revokes to their grant, batches to their first edit, is
renumbered. Removing an edit removes every edit that names it, and those that name them in turn.
A rewrite that would not reduce is refused and the log stays as it was. Times are kept, and an
inserted edit takes the time of the one it follows. A vote's mark is not a rewrite: History
appends `markNomination`, and `markForExecution` when it marks today's block too.

## Recorded time

The store stamps event times; the engine never reads a clock. A batch gets one time, never earlier
than the event before it, and undo and redo keep the original times.

Play time is a list of finished intervals. The live board saves a checkpoint regularly and when
the page is hidden or closed. Every saved interval has an end, so a crash never counts the hours
the app was closed. Play time counts from creation, setup included, to the ending; older
`storyteller` mode games keep their first-night start. Replay adds no time, and edits after
`endGame` do not stretch the game.

## Custom scripts and settings

Settings hold the language, the board's day and night styles and History's order, apart from any
game. A style is a velvet or an image the Storyteller uploaded, kept as a data URL of at most
2560 pixels a side so it works offline; a value that does not read as one falls back to the
default, so a broken setting never blanks the board. The first render uses
English, or the language of a language's own Home ([App](app.md#search-and-sharing)), so it matches
the static export. After that the store applies the language [App](app.md#language) picks and
saves it; a route change never rewrites it.

Custom scripts are their own list, separate from the copy each game embeds, and
[Content](content.md#script-data) owns their format. Homebrew characters are a second list. An id
is the name's letters and digits plus four random ones, so it never matches an official id and is
unlikely to match someone else's character of the same name. Saving a character also updates its
copy in every saved script, in the same transaction; games keep the copy they started with.
[Content](content.md#homebrew-characters) owns how a record is read. Each list is read and
rewritten in one transaction, so two overlapping saves both land. A record saved before wakes
named their step is given its step when the list is read, and the list is written back at once,
before a later sync can move the numbers it was read from.

## Drafts

The script composer and the character editor save unsaved work on every change, along with what
the editor opened with, so a reopened draft still counts as changed. Saving or discarding clears
it; a failed save keeps it. [App](app.md#scripts) owns when it reopens. A draft of an unexpected
shape is ignored, not migrated: it is work in progress, not a record.

## Script links

A share link is `/scripts#script=` followed by the script file as compact JSON, raw deflate and
base64url. Browsers never send the fragment to the host, so the host learns nothing and the link
opens offline. Reading also accepts the official Script Tool's links, and runs the same checks as
an imported file. A link that inflates past a size cap is refused.

Links leave out embedded `data:` images, a homebrew character's icon or the script's logo, which
are too long for a chat message or a QR code. Art given as a web address stays.
