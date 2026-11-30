# UI: presentation and interaction

This file covers how the app looks and how you operate it, for the screens under `features/` and
the shared pieces under `ui/`. [App](app.md) owns what each action does, and
[App](app.md#layers) owns which folder may import which.

It keeps the rules a change must not break. How a screen looks today lives in the code and in the
before and after images a UI pull request carries. Keep that look unless the task is to change it.

## The look

The physical grimoire is the model: dark velvet, round tokens with the official art on parchment,
small reminder tokens tucked against their seat, the dead faded. Nothing competes with the art, and
nothing is added that the table does not have. The official online app is the nearest reference for
the feel.

Show character icons rather than written lists of names. Keep the names for screen readers and
hover, and write them out only where text is needed to tell characters apart.

Every page sits on the day's style. The board wears the day's style by day and the night's by
night, a velvet or the Storyteller's own image cropped to fill, and the night's fades in over the
day's as night falls and out again at dawn, so the change of phase reads across the room. The
players' view follows the same styles. The brass border and gold corners belong to the game board
only. Things you read sit on the bundled vellum at one fixed scale, so its grain matches across
screens, with ink washes rather than opaque fills inside it.

The logo is for the favicon and the installed icon, never on app screens.
[The icon notes](../assets/README.md#icons) hold its sources.

## Type

Two faces, both bundled, since the app runs offline. Grenze for display: a serif with blackletter
bones that reads as the game's world. Atkinson Hyperlegible for everything you read: it was drawn
for low vision, and a Storyteller reading ability text in a dim room is that case. Counts, tallies
and clocks use its tabular figures.

Both faces cover Latin script only. Cyrillic, Chinese, Japanese, Korean and Thai text falls back to
the device's own fonts, which every phone and computer reading those languages has: bundling faces
for them would add megabytes to the offline download. The name printed on a token's arc counts a
Han, kana or Hangul character a full em wide and a combining mark as nothing, so it still fits.

Wherever an ability shows, its setup change in square brackets, like the Baron's `[+2 Outsiders]`,
is bold with its brackets, as the official Script Tool prints it, so the Storyteller sees what to
change before play. Nothing else in an ability is bold, and the bold is only how it looks: no rule
is read from the brackets.

## Controls

- Touch targets are at least 44 points. A mis-tap on a phone records an edit.
- A quick second tap never zooms the page.
- A press shows at once, without moving the control. Labels may wrap.
- Keyboard focus always shows: a brass outline on felt, an ink outline on paper.
- Escape closes only the topmost layer.
- Icon buttons carry a translated name, for hover and for screen readers.
- Selection never relies on colour alone: a selected token gets a check as well as an outline.
- A choice among a few options is a set of native radios under a group label, one tab stop.
- A field keeps a visible label, which the heading right above it can be. The one exception is a
  note's field, which is the card's own words: the card is the player's preview, so it carries
  only a placeholder on screen and a name for screen readers. A field with a length limit shows
  its count, such as `231/250`, once the text is in the last fifth of the limit, in the danger
  colour at the limit, and never announces it as you type.
- Delete sits apart from the actions you use often.

Editing windows float in the centre with a margin on every side, phones included. They never stick
to an edge. Their content scrolls and their actions stay inside the window. Close, Escape and a tap
outside dismiss one. There are two exceptions, both where what is being filled must stay in view.

The tokens on a card are typed from keys docked at the foot of an upright window, where a device's
keyboard lives, or in a panel down the right of a wide one, which has no height to give. The card
stays in view above or beside them as its own preview, so the Storyteller sees exactly what the
player will, and its bar stays under the card either way. The card's words are typed on the card in
the card's own type, so the field is the preview too. The token keys and the device's keyboard take
the same place in turn, and the card follows the visible viewport so its bar stays above the
keyboard. The swap never drops the card to the foot between the two: going to the letters, the
keys stay under the rising keyboard and give up only the height it covers, then fold away what
still shows once it settles; going to the keys, they lie at the foot of the page, uncovered as the
keyboard goes down. The card's keys take up to half an upright window, sized from the page and not
the view above the keyboard, and scroll past that.

Token keys are laid out for reading wherever they appear: as many across as keep each key large
enough for the name on its arc, four or five on a phone and seven on a tablet, grown to fill the
row. Seven small keys across showed a whole script at once but no name could be read, and a
Storyteller who does not know the art by heart needs the name. The keys scroll instead.

The token sheets, a seat's character, a reminder, the bluffs, the Fabled and Loric, the bag and what
a Drunk or Lunatic sees, are a drawer of the same keys that comes up from the foot, since a centred
window would cover the seats it changes. It is full width up to a readable maximum, never so tall
that the board is gone, over a light scrim that leaves the board readable. A seat it changes keeps
the brass ring, and the drawer stops short of that seat while it can still list a few rows of keys.
A seat lower than that is covered while the drawer is up, and the title names it: keys that came
down from the top edge instead read as a keyboard upside down, out of the thumb's reach. Reminders
are keys too, under the same rule labels as the characters. Everything read rather than scanned
keeps the centred window: notes, language and history.

A drawer's keys fill their row, and its dock is never wider than the keys, so its buttons stand
under their columns. A chosen key draws a little smaller inside its brass ring, so two chosen
neighbours never run their rings together. Keys carry no wake or setup marks: on a key they only
cover the name.

A drawer that picks one key closes on it. One that picks a set records nothing until Save at its
foot, and a tap outside discards. The header holds the title and the cross, and at most one action
that changes nothing by itself: clearing a seat's character, or what a disguise shows, records on
one tap, so it sits at the foot, apart from the cross. The bluffs drawer docks its count beside
Show and Save, and Shuffle sits in its top row, away from Save. The bag's drawer works as the bluffs
drawer does: the ticked keys are the bag, with its count beside Save, and a tap puts a character in
or takes it out. A long press puts in one more copy, as on the new game sheet, and the key's badge
shows the number in place of the tick. Once the bag is full the keys not ticked dim.

## Motion

Changes of state animate instead of snapping. Animation never delays an accepted action or hides
the current state, and a closing window takes no taps. Three moments get a real show: revealing a
token to a player, dealing the tokens and the win.

Reduced motion removes all movement and keeps only short fades.

## The device

The floor is a phone in portrait, held in one hand by a Storyteller walking around a table in a dim
room. Pointer and keyboard are extra ways in: every action is still a tap. Layout follows the
window width, never the device name, so a phone on its side and a narrow browser window get the
same layout.

- Everything fits a 320-point-wide phone, with the longest translated labels.
- Text fields use at least 16 CSS pixels, or phones zoom in on focus.
- The page cannot zoom out below its fitted size. Pinch zoom in stays available.
- The on-screen keyboard resizes only the visible viewport, never the page, so layout choices such
  as orientation do not flip while you type. With the keyboard open, the focused field stays
  reachable and the actions stay above the keyboard.
- The page asks to cover the whole screen, under the notch and the home indicator, everywhere but
  Android. Chrome there draws such a page under the gesture bar, and with its keyboard up reports
  the visible viewport too tall by that bar's height, so a control standing on the keyboard was cut
  off behind it. Without the request the page ends above the bar and the viewport is right.
- Scrollbars are hidden, and text outside text fields cannot be selected.

The exported page paints before its script runs, and a tap before React has hydrated it is lost:
the layout shifts and moves the control from under your finger. So until the first page has
hydrated, its controls look disabled and take no taps. Its text stays at full strength for readers
and search engines ([App](app.md#search-and-sharing)).

The app is meant to run installed or full screen, since the browser bars take space the board needs.
It lays out from the safe area. [App](app.md#offline-and-installation) owns installation.

## Tokens and art

One piece of art is drawn three ways: the icon alone in lists, the disc on parchment at small
sizes, and the printed token with the name curved along its bottom edge on seats and cards. The
name is text on an SVG arc, so it stays sharp at any size and in print. Art is cropped as
[Content](content.md#character-art) describes.

Alignment is the tint of the art and nothing else: blue for good, red for evil, no extra ring or
badge. A dead token fades toward grey but keeps a trace of its tint. A small skull sits on its rim
until the ghost vote is spent. Both are drawn in code. An empty seat is an outlined circle with the
player's name and no number.

Loading art never delays navigation or holds a screen until its images arrive.

## Shared pieces

Editions and custom scripts share one presentation. A shared piece gets its choices and callbacks
from the feature: it never checks impairment, previews a consequence or reads a character id for a
rule, as [Model](model.md) explains. The script sheet names two ids, the Djinn and the Bootlegger,
only to put the jinxes and the homebrew rules under them. A piece only one feature uses starts in
that feature and moves to `ui/` when a second one needs it.

## Home

The tagline shows only when there is no game to resume, for a first visit from a search. The tokens
and actions stay hidden until they are ready, so nothing changes size and New game never turns into
Resume game under your finger. The actions stay on screen without scrolling, phone on its side
included, and the first-visit prompt covers no control. [App](app.md#search-and-sharing) owns when
the prompt and the About card appear and what they say.

Players' view, the last of Home's rows, is for the device the table watches, which holds no game.

The badge's row shows only where it fits and always holds About. Once there are games Feedback
joins it ([App](app.md#feedback)) and About keeps only its glyph, so both fit beside the badge on a
phone.

## Settings

Group headings sit one level below the page title for screen readers, and links in About are
underlined. Feedback is one row drawn like Language's, with copying the address and the bug form as
links under it, so it stands no taller than the groups a Storyteller comes here for.
[App](app.md#attribution) owns what About says.

## Setup

Each team's band fills toward the usual count for the chosen number of players. The counts are
advisory. A chosen character has its art at full strength, its name in bold and its ability in
black. An unchosen one has faint art, a regular name and muted ink. The weight of the name carries
the choice, since a faded row alone is easy to misread in a dim room, and no badge sits on the art.
Shuffle and Open grimoire float at the bottom of the sheet, under the thumb wherever you have
scrolled.

Discovery hands the phone from player to player, so it must never leak a role. The neutral back is
the same for everyone. Hiding removes the face at once, with no closing animation that could leave
a role readable. The board is unmounted during discovery, not just covered.

The draw is the same turn with a bag of face-down tokens first. Nothing on the bag names a character
or an alignment, and a token's place in the bag says nothing, since the bag is shuffled when it is
filled. Twenty tokens stay big enough to tap. Shaking the phone shakes the bag, past a threshold
that handing the phone over stays under; iPhone allows motion only after a tap, so the start button
asks. Only the Storyteller reads the introduction, so each turn says under the name how to take a
token, in the place the pass button takes once the token is turned.

## The board

The ring is an oval that fills the available space. Tokens share the largest size that fits, never
below the touch target, and no disc or name overlaps another seat. Only when the smallest tokens
cannot fit does the seating area scroll, and the controls stay put. The velvet does not dim with
the phase.

A player's name prints larger under a large token, whose name box then holds the longest default
name in every language. A small token keeps the label size, so a crowded or short board keeps its
token size and no default name loses its number.

The seat menu opens beside its token, wherever it covers the fewest other seats, so a neighbour
stays tappable to move the menu there. It has no backdrop. On a seat with a token, Show a card
comes first and opens the card for that seat's player, so You are, shown to every player on the
first night, is three taps from the board. Add a reminder follows, since on a touch
screen it is the only way to the reminder drawer, then by day Nominate a player. While the nominee
is picked the nominator stays marked, as a seat being moved does. [App](app.md#board-edits) owns
the actions.

A reminder grows with its seat's token, so its words read on a tablet as on a phone, and never
outgrows that token on a crowded board. Its dark disc has a pale rim, so it stands off every velvet.
Reminders stack toward the inside of the ring, nearer their own seat than any other and on their own
side of the ring. On a tall ring the line to the centre runs steeply down from a shoulder seat, so a
stack there leans toward level rather than hang beside the next seat down.

Stacked reminders always show each one's rim and name, or for a note under another its first two
letters, and spread out on hover or tap. With a mouse or keyboard, a plus for adding a reminder
appears on the seat you point at. Touch screens never show it.

A note's text stays within its disc's slot, three lines at most, on the board and in the drawer, so
a long note never runs over a neighbour or a name. A tap opens the whole text in its window.

A placed reminder drags to another seat. Touch lifts it after a long press, so a tap still takes it
off and a pan or a pinch that starts on it still moves the board; a mouse lifts it once it moves.
Lifted, it rides above the finger, the seat it would land on wears the brass ring and the board
holds still. Letting go anywhere else, a second finger or Escape puts it back. No reminder drags
while the seats are being arranged, and nothing drags while a panel or a vote is asking for seats,
or in replay.

While the seats are being arranged, a seat drags the same way and its reminders and menu rest.
Lifted, its disc rides above the finger a little smaller, so the marks of the seat under it still
show, and its own place fades. Every other seat wears the broken brass ring, and every gap that
would change the order shows an empty dashed brass slot. The seat under it takes the solid ring
and a swap badge; over a slot, the slot gives way and the seats either side step apart, so the
place it will take opens up. A gap marker, a slot or an add-seat plus, sits halfway between its two seats
and shrinks where its full size would cover a token, never below a size a finger can find. Let go, it glides in from where it was dropped while the others glide to their new places. A
tap picks a seat up instead, with the same marks, so a keyboard or screen reader arranges the ring
too: a tap on another seat swaps the two, on a slot moves it, and on itself, the velvet or Escape
puts it down. A line under Done says how, at the capsule's width so it never reaches a name, and
names the seat in hand.

Let go over the velvet, a seat stays there. Until the finger has come a third of a token from
where it pressed, letting go puts the seat back whatever it is over, since on touch it rides above
the finger and a long press let go in place would otherwise move it. It keeps the circle's token
size, so laying one out never shrinks the rest. Dropped over another token or name, or under a corner control, it moves to
the nearest clear spot; with none within a token and a half it may cover a token, since a long jump
would surprise more, but never a control. On a laid-out board each seat's reminders stack toward
the middle of the room, a gap marker sits halfway between its two seats wherever they are, and the
count starts in the gap after the nominee as on the circle. The capsule, the vote controls and the result
make way for the seats rather than the seats for them: each goes to clear velvet across the room's
middle, and the capsule and the vote dock at the foot when there is none, over the bluffs and the
plaque, which neither needs. Back to the circle sits in the capsule apart from Done and the turns,
behind a rule, since it moves every laid-out token at once, and the tokens glide home.

The status plaque is also the phase control, in thumb reach at the lower right. A phone has no
hover to show it is a button, so a brass border and a chevron mark it. The floating controls, History,
Players' view, then More, keep that order in every phase and width until the game ends,
when the result's own actions take the middle and the corner holds the players' view and Reveal
all instead. Their first tap always acts.
Undo is a small arrow alone in the top left corner, the one corner with no other control, so a
tap aimed at History or More never lands on it. The ring keeps clear of it as it does of the
toolbar.

References are drawers you drag between closed, compact and full, and a drawer opens at the width
last dragged to. Compact shows names only, so a tap on one of its rows unfolds that row's text
under its name and a second tap folds it: one ability is read without the paper covering the
board, and only a drag opens the drawer full. Nothing dims behind a drawer, the ring never jumps
during a drag, and wider than a phone a fully open drawer leaves some board in reach.

A drawer's tabs are cut from its paper, like the index tabs of a ledger. The open tab is the
sheet's own vellum and joins it with no line between them. The others lie under an ink wash, a
shade darker, and tuck under the sheet's edge while it is out. There is no drag handle: a paper
tab is already the thing to pull. The resize separator is for the keyboard, and draws only while
focused. A sheet carries no title: its open tab names it.

The three sheets share one row: the art, the name with its players under it, and the text beside.
No line runs between rows, since spacing sets them apart and lines made a table of the open sheet.
A night's rows are the characters' rows, in the night's order. On every sheet the row being read
lies under an ink wash, across the whole row so its text is marked with its
name. A tap lays the wash at either width, a tap on another row moves it and a second tap on the
same row takes it away. At the compact width the row's text unfolds with the wash, so one row is
open at a time. Each sheet keeps its own row, and no row is washed until one is tapped. The filter
between what is in play and the whole script heads every sheet and stays while the rows scroll. A
team's name is the word alone, in its colour.

The board gives its spare width to the drawer down to a minimum, and past that the paper covers the
board without moving the seats. An upright window keeps a board 520 points wide, so from 752 points
the compact drawer docks beside it and covers no seat. A window on its side is short, so its ring
needs the width or a big game would scroll: it keeps 760.

While the paper covers seats, a tap on the board closes the drawer. A plain tap on a seat also opens
its menu, so reaching past the paper costs no extra tap. A tap that would record something, such as
on a reminder, a gap or a seat during a vote, only closes the drawer: a tap meant to put the paper
away must not change the game.

A card fills the screen and hides the grimoire. Its words and tokens are one block centred in the
window, laid out from the words' measured height, since they wrap differently in every language. A
lone token takes as much as fits with a margin either side; several stand in a row or a column,
whichever draws them larger, and never run off the side: past the smallest size they wrap and scroll
down. Three under long words stand two and one, where a column has no height and a row no width. A
name too small to read on the arc moves to a caption under its token. The top corner stays clear
for the cross, and a block that cannot fit scrolls. On a card about a player, the player's name
under the token is set as large as the words: who it is about is half of what the card says. The
count of a note's length shows only while the letters are up, never on the card a player reads.

The card has no second state for showing: the Storyteller puts the keyboards away with a tap on
the felt and turns the device round. Its only controls are then the arrow and the tick in the top
corner, or the cross on the blank card, and the keyboard switch at the foot, and none says anything
about the game. The tick closes on a tap, as Escape does. The keys are printed tokens grouped under their team's label, a chosen one
ringed and checked.

A card about a player starts from that player's seat. The first row of the seat's menu turns in
place to the two such cards, so showing one needs no pick mode on the ring, no banner and no dimmed
control, and the ring does not shift. A nomination still picks its nominee on the ring and keeps
its own marks; that pick ends on a tap off the seats or Escape, since a phone has no Escape key.

During a vote the controls sit inside the ring, or dock at the foot when the gap is too small, so no
voter is covered. They name the nomination as the day's list does, nominator then nominee, with a
pip for each hand the threshold needs, and the tally reads "3 of 5". It turns brass once the hands
reach the count that executes. No line is drawn round the ring: each recorded hand's badge shows its
place in the count, from the seat after the nominee round to the nominee, the number the
Storyteller says out loud, and a brass chevron in the gap after the nominee shows where the count
starts and which way it goes. The colour, the pips and the numbers are references only: they never
advance, count or decide anything.

The day's list is a ledger: one line of names per nomination and its count in a column on the
right, where the eye compares the day's votes. The row that put a player on the block carries the
skull's chip, so the list and the board say the same thing; no other row is singled out.

By day each seat also says whether it has nominated or been nominated today, so the Storyteller
sees it without opening the list: a brass mark low on the left of the rim for the nominator, a
cream one low on the right for the nominee, the same figure with its arrow leaving or arriving.
They come from the day's recorded nominations, exiles aside, and go at nightfall. Like the
threshold pips they are references only: a second nomination records as the first did.

End game asks its question on the velvet, with no paper: the board goes almost dark and the two
sides sit on it as tokens over their words, since two tokens stand wider than the ring's middle.
The cross, Escape and a tap on the velvet leave without a result. A tap on a token records the
result at once, and the rest is only the way out: the loser greys as a dead token does, the winner
glides to where the result shows and fades as its words rise.

The result of End game shows at the ring's centre without covering any token or name, and never
blocks or dims the board. In replay the seats are read only. Play again, Replay and Home sit
under the result where the middle holds them as well, with Start revealing above them while it is
offered. On a phone they always dock at the foot in a compact row, Play again first and Start
revealing over the row, so they are in the same place every game whatever the table's size; the
bluffs and the plaque step aside for them, and the ring rises clear of whatever is docked. On a
wider screen they dock there only when the middle is too small, and a board on its side then
gives its foot up to them, as a portrait one always keeps it. Once the reveal starts the result
leaves the middle and the plaque reads it in place of the phase, and the three actions stand as
glyphs in a column under Undo, in the toolbar's frame, which the ring keeps clear of as it does of
Undo. Start revealing and Reveal all wear the token glyph, since the eye is Show a card's.

A token not yet turned up after the ending is drawn fully grey, dead or alive, so its side does not
show before it is revealed, and it turns to its colours on the tap that reveals it.

The players' view is the board with nothing to tap: the velvet, the ring in the Storyteller's
layout and the plaque. A seat whose character is not shown is a face-down token, the bare disc, so
a death still greys it as it does a dealt token. The count sits in the ring's middle, or where a
laid-out room leaves space, with the nomination above a large total and the votes it needs below.
A running discussion timer takes the middle while no count does, large enough to read across a
room, and the plaque drops its own reading meanwhile.
Raised hands keep the brass ring and their numbers. The result shows as it does on the board.
Pairing another screen shows each code as a QR code, black on white for the camera, with its text
under it to paste where no camera reads it: a computer's webcam faces the user, so the other
screen reads the board's code with its front camera, and the tablet reads the other screen's with
its rear one. A
token turned up flips where it lies, the back turning to its edge and the face turning in from it,
rather than being dealt again from the centre.

## History

The list is for finding a game and a game's page for reading one, so a row never unfolds: a list
that grows a page inside it loses its place, and the game its name. A row is a link and, beside
it, one button, Resume while the game runs and Replay once it is over. It names who played, which
is what tells two nights of one script apart. The games still running come first, then the
finished ones under the month they were played.

A game's page is paper, with the script's name in the bar. It reads in one scroll and hides
nothing behind a tab: how the game stands or ended, the players, then the days and nights. A
player is one row with the same things in the same places: the token, the name, the character,
and at the end of the name's line when they died, a skull and the phase in ink. The living carry
no label, so life is never told by green against red. On a phone the rows are one column, read
top to bottom. A row keeps the reminders dealt during setup, beside the character, where they
cannot be read as the next player's. One placed in play belongs to its night or day. Nothing on
the page is set under 14 pixels: it is the screen turned round to the table after a game.

Days and nights shows each player as they were at the time, and reads in order at any width.
[App](app.md#saved-games-and-replay) owns the facts shown. It is a timeline: a rail runs down
each phase from its sun or moon, and every line hangs off it by a dot, so a phase needs no box to
stand apart. A phase's reminders are one wrapped row of pills on an open dot, never a line each,
so a busy night stays as short as a quiet one. A vote is one line, as in the day window: who
nominated whom, as many of the voters' tokens as the line holds, tinted by side, and the tally. A tap opens the voters'
names under it in columns, three on a phone, greyed under a skull for a hand raised while dead.
A name too long for its column is cut short on one line: the vote's own line gives names in
full. An execution and the death recorded right after it are one line. A finished game's rail
ends on a flag and the result, so the story says who won where it stops. The board's History window lists the
same lines in one column under the newest phase, which is the one a Storyteller asks about
mid-game, so it opens on the answer with no scrolling.

## Replay

The board shrinks so the timeline at the bottom never covers a seat, and lays its ring out round
its corners as live play does: Exit replay where the toolbar was, the bluffs and the plaque at the
foot. No vote docks in replay, so even upright the seats come down between those two, as on a board
on its side. Only a full table on a small upright phone still needs more height and scrolls.

The timeline is one row, so a
phone on its side keeps most of its height for the board: a native range input with Previous and
Next either side. Each phase is its glyph and number over the step that opens it (setup, the moon,
the sun, a flag for the end), and a mark under the track shows every step it can stop on, longer
and brass where a phase opens. The marks are not buttons: a tap on one lands the slider there. They
never overlap: the track scrolls sideways when it gets crowded, and steps too close to tell apart
keep no mark of their own. Exit replay sits apart from the timeline. A step is one action, as undo counts them, so a moved reminder
is never seen off the board.

Every action that changes what the board draws is a step, compared on the whole seat view, so a mark
added to the seats later is a step without anyone listing it. A replay always rests on a step,
however it was opened, so the slider, the arrows and the board agree. Each step names its changes in
one line under the timeline, which a screen reader hears, and rings the seats it changed in brass; a
phase alone names only the phase and rings no seat.

## The script sheet

The official player sheet is the model, kept where it works and adapted where paper and phone
differ. Teams come in a fixed order: Townsfolk, Outsiders, Minions, Demons, then Travellers, Fabled
and Loric. The sheet keeps the distribution table and the two night orders.
The line explaining the asterisk is always there, as on the official sheet, since nearly every
script has one. The Storyteller's night instructions stay off the sheet. Jinxes follow, once per
pair, indented under the Djinn, whose rule they are, whether or not the script lists it. Homebrew
rules sit under the Bootlegger, whose ability says the script has them, and are written there in
compose; the board's reference lists them the same way. The Fabled and Loric take one column, so the
rules keep the sheet's width.

On screen, team headers stick while their team scrolls past. The night orders become two lists
below the characters, since paper's upside-down column is meant for turning the page. New game
sits in the toolbar and never floats at the foot, where the bag it opens has Open grimoire: a
second tap landing there would open a board nobody dealt.

The toolbar is glyphs, named by their tooltips, so the paper stays the heaviest thing on the page.
Only Save keeps its word: on a received script it is the one thing that page asks, and in compose
it is the only action there. The pencil edits a
saved script and, on an edition, edits a copy, its only way to edit. A phone has no hover to name a
glyph, so there a saved script's copy and Print go in a More menu that writes them out; New game,
the pencil and Share stay in the bar.

In compose the sheet lists only what the script holds, so every row is drawn as chosen, and a
band says its count against the usual number in words: only the deal's band fills. A band at its
usual count adds a tick, so a finished team reads at a glance. Every band carries its team's add
control, a ringed plus so it reads as a button and not as part of the tally, which opens the
catalogue on that team. Travellers, Fabled and Loric have no usual count, so while they are empty
they share one line of add controls under the teams and the empty sheet fits a phone. A homebrew
row's words open its record, marked by a pencil after the name, so the row keeps one control at its
end and stands no taller than the others. That control is the remove cross, small and muted since
it repeats down every row. A slip while scrolling is harmless: a line at the foot names what was
removed for five seconds, waiting while a pointer or focus is on it, and its Undo puts it back
where it was. Removing a row slides the next cross under the finger, so everything removed while
the line shows comes back with one Undo, the names joined as the language joins a list. A screen
reader hears the line. A row removed from the keyboard hands focus to the next row's cross, else
the one before, else the team's add control, and Undo hands it to the row it brought back.

Save sits in the toolbar, inside its padding and clear of the paper's corner. It is an outline
only when there is nothing to save, a saved script unchanged; a new script or a copy has nothing
saved behind it, so it is ink from the start, and the darkest thing on the page means a press
does something.

On a phone the catalogue is a drawer at the foot of the sheet, since a full-screen catalogue hid the
script being built. Closed, it is a bar that says what the script still lacks, a team word and the
number missing, so no language needs a plural for it. That line is the bar's point, so it wraps
rather than being cut off, and the bar is measured, not assumed. It rests on three stops. Half
leaves the sheet readable above it with no scrim, and a character added there scrolls into view on
the sheet and is washed for a moment, so each tap is seen to land. Whether there is a half is the
window's answer alone: half the sheet must hold a one-line bar, the search, the chips and a
catalogue row. A window shorter than that, such as a phone on its side, has no half, and the
drawer is closed or full. The bar as it measures never decides it, since a tick wraps or unwraps
its line and the drawer would leap between stops under the finger; a tick changes only the bar's
own height, and the list under it scrolls to keep its rows in place. Full stops under the toolbar so
Back and Save stay in reach; a search takes it, as the keyboard would cover half, and it ends above
the keyboard so every match stays reachable. Its head drags it, and it settles on the nearest stop
the release speed carries it to; a drag the browser cancels goes back where it began. Dragging is
never needed: a tap on the bar opens half, a second moves between half and full, the arrow keys
step stops, and Done or Escape closes it, giving focus back to what opened it. While closed,
nothing under the bar takes focus. The sheet's foot scrolls clear of the drawer where it rests, so
it never covers a row. A window wide enough keeps the catalogue beside the sheet, opened from one
control floating at the foot.

The catalogue filters teams with a row of chips that carry each team's count, since at full height
it covers the sheet that shows them. Writing a new character waits at the end of the list and where
a search found nothing, which opens the editor on the name searched for.

A script is listed the same way wherever it is listed, its author then its character count, so
the list to play from and the library read as one list.

The share QR code is black on white with the standard quiet zone, whatever the velvet, because a
camera reads contrast.

A custom script shows the bundled custom logo until it has its own. In compose the logo is a
button, marked by a pencil on a parchment disc at its corner: quieter than the brass one on the
character editor's token, since a logo is chosen rarely. A tap picks an image; once the
script has one, the tap opens a menu to choose another or remove it, so the head of the sheet
never grows a control. The image is cropped to its visible pixels and keeps its shape, since a
logo is often wide lettering. A logo given as a web address, as other
tools write it, shows on the sheet only, and only when the network reaches it; otherwise the
bundled art stands in, so the sheet works offline. A list draws a logo the script carries and
never a linked one, which would ask every script's host each time the list opens.

Printing uses A4, black on white with team colours on names, team words and the count table, which
follows the official sheet's framed table. The logo and the title head the first page, the largest
things on it, with the script's Fabled and Loric named beside them. The second page follows the
official one: the night orders in its outer columns behind pale gold bars, and between them the
jinxes, the Fabled, the Loric with the Bootlegger's rules, the Travellers under a band, so a handful
of those never take a page of their own, and the count table last. The foot of every page names who
owns the game and what the asterisk means. Ability text never shrinks below 8 pt: a long script
continues onto another page rather than clipping. Art on the sheet is an image, never a CSS
background, because browsers leave backgrounds off paper unless the reader turns them on.

## The theme

`theme.ts` holds the palette, type, spacing and touch sizes, each with its reason, and a piece takes
its colours from there. Lower layers never import it. What is drawn rather than themed keeps its
colours beside the drawing: the board's frame, the bag, the QR code, shadows, and the printed
sheet's inks, which include a blue and a red of their own. The page's background before the app
loads repeats the felt.

The team colours are fixed, because players know them from the official material: they come from
the official Script Tool's stylesheet. Everything else, the felt, the parchment and the accent, is
the design's to choose.
