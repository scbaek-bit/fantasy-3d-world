FANTASY RPG ICONS
=================
by Tinker Tavern

Thank you for downloading. This file explains what is inside and how to use it.


WHAT'S INSIDE
-------------
Three styles, each in its own folder:

  candy/   Bright full colour with a dark outline and soft shadow.
  dusk/    Dark fantasy: muted earthy colours, warm outline, deeper shading.
  ink/     Mono line art in light greys. Tint it to any colour in your engine.

Inside candy/ and dusk/:

  png/<size>/icons/<category>/            The plain icons.
  png/<size>/icons-disabled/<category>/   The same icons greyed out (unusable item, cooldown).
  png/<size>/icons-locked/<category>/     Greyed out with a padlock (not unlocked yet).
  png/<size>/slots/<shape>-<rarity>/      Each icon inside a slot frame, one per rarity:
                                          common, uncommon, rare, epic, legendary.
  png/<size>/frames/                      Empty slot frames (square, round, hex) in every
                                          rarity, normal and disabled, for layering yourself.
  svg/...                                 The same files as scalable vectors (64 x 64 artboard).
  cursors/                                The cursor set (see CURSORS below).
  manifest.json                           Every file and the counts.

PNG sizes are 32, 64 and 128 px. Each size is drawn separately, with the outline kept at
least 1 px thick at small sizes, so do not just scale the 128 px files down. For other sizes,
export from the SVG files.


ICON NAMES
----------
File names are the same in every style and every folder, so switching style or state is a path
change. Colour variants end in the colour: potion-round-red, potion-round-blue, and so on.


CURSORS
-------
cursors/ in candy and dusk holds the cursor set: 33 cursors in the full pack (two animated,
plus the Windows scheme installer), 4 in the free sample.

  windows/*.cur, *.ani   Windows cursor files with the click point (hotspot) built in,
                         at 32, 48 and 64 px.
  windows/install.inf    Installs the whole set as a Windows cursor scheme. Right-click it,
                         choose Install, then open Settings > Bluetooth & devices > Mouse >
                         Additional mouse settings > Pointers and pick the scheme.
  png/<size>/            PNG versions at 24, 32, 48, 64 and 128 px.
  animations/            The frames of the animated cursors.
  hotspots.json          The click point of each cursor at each PNG size.

Using cursors in an engine:
  Unity:  Cursor.SetCursor(texture, new Vector2(x, y), CursorMode.Auto);
  Godot:  Input.set_custom_mouse_cursor(texture, Input.CURSOR_ARROW, Vector2(x, y))
where x, y come from hotspots.json for the PNG size you use. In Unity, set the texture's
Texture Type to Cursor.


HOW THESE WERE MADE
-------------------
Every icon is vector geometry written as code: shapes, outlines and shading rules. No
image-generation model was used, and no existing artwork was traced or copied. The geometry
was written with an AI coding assistant under human art direction, review and correction.


LICENCE
-------
See LICENSE.txt. In short: use them in any number of commercial or free games and apps,
change them as you like, no credit required. Do not resell or share the icons themselves.
