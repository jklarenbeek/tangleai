/** Appearance controls for a host without its own message catalogue. */
export const appearanceMessagesEn = {
  'appearance/title': 'Appearance', // Settings: name of the Appearance section, and its heading
  'appearance/kit-loom': 'Loom', // Appearance section: the name of the "Loom" theme kit (a look named after a printing or drawing technique)
  'appearance/kit-loom-about': 'Threads woven across fog, with knots where they cross.', // Appearance section: one line under the "Loom" theme kit describing its wallpaper
  'appearance/kit-topograph': 'Topograph', // Appearance section: the name of the "Topograph" theme kit (a look named after a printing or drawing technique)
  'appearance/kit-topograph-about': 'Contour lines of a landscape that is only yours.',
  'appearance/kit-risograph': 'Risograph', // Appearance section: the name of the "Risograph" theme kit (a look named after a printing or drawing technique)
  'appearance/kit-risograph-about': 'Two fluorescent inks printed a hair off register.', // Appearance section: one line under the "Risograph" theme kit describing its wallpaper
  'appearance/kit-cyanotype': 'Cyanotype', // Appearance section: the name of the "Cyanotype" theme kit (a look named after a printing or drawing technique)
  'appearance/kit-cyanotype-about': 'Plants laid on blue paper and left in the sun.', // Appearance section: one line under the "Cyanotype" theme kit describing its wallpaper
  'appearance/kit-tide': 'Tide', // Appearance section: the name of the "Tide" theme kit (a look named after a printing or drawing technique)
  'appearance/kit-tide-about': 'Two swells meeting, drawn as rings that interfere.', // Appearance section: one line under the "Tide" theme kit describing its wallpaper
  'appearance/mode': 'Mode', // Appearance section: legend of the light/dark choice
  'appearance/mode-system': 'Follow the system', // Appearance section: mode choice that follows the device
  'appearance/mode-light': 'Light', // Appearance section: mode choice for the light scheme
  'appearance/mode-dark': 'Dark', // Appearance section: mode choice for the dark scheme
  'appearance/theme': 'Theme', // Appearance section: heading of the theme gallery, and its accessible name
  'appearance/make-yours': 'Make it yours', // Appearance section: heading of the customisations
  'appearance/accent': 'Accent', // Appearance section: label of the accent colour swatches
  'appearance/accent-colour': 'Accent colour', // Appearance section: accessible name of the accent colour picker
  'appearance/highlights': 'Highlights', // Appearance section: label of the highlight (knot) colour
  'appearance/knot-colour': 'Knot colour', // Appearance section: accessible name of the highlight colour picker
  'appearance/theme-own': 'Use the theme\'s own', // Appearance section: link that drops a custom colour and uses the theme's
  'appearance/wallpaper': 'Wallpaper', // Appearance section: label of the wallpaper patterns
  'appearance/wallpaper-pattern': 'Wallpaper pattern', // Appearance section: accessible name of the pattern choices
  'appearance/pattern-weave': 'Threads', // Appearance section: name of the woven-threads wallpaper pattern
  'appearance/pattern-contours': 'Contours', // Appearance section: name of the contour-lines wallpaper pattern
  'appearance/pattern-halftone': 'Halftone', // Appearance section: name of the halftone-dots wallpaper pattern
  'appearance/pattern-sunprint': 'Sun print', // Appearance section: name of the sun-print (cyanotype) wallpaper pattern
  'appearance/pattern-moire': 'Moiré', // Appearance section: name of the moiré wallpaper pattern
  'appearance/shuffle': 'Shuffle the pattern', // Appearance section: button that draws the pattern from a new random number
  'appearance/pattern-number': 'Pattern number {number}', // Appearance section: which random number the pattern is drawn from
  'appearance/density': 'Pattern density', // Appearance section: slider for how dense the pattern is
  'appearance/glass': 'Glass', // Appearance section: slider for how translucent windows are
  'appearance/corners': 'Corners', // Appearance section: legend of the corner shape choice
  'appearance/corners-sharp': 'Sharp', // Appearance section: square corners
  'appearance/corners-soft': 'Soft', // Appearance section: slightly rounded corners
  'appearance/corners-round': 'Round', // Appearance section: well rounded corners
  'appearance/spacing': 'Spacing', // Appearance section: legend of the spacing choice
  'appearance/spacing-compact': 'Compact', // Appearance section: tight spacing
  'appearance/spacing-comfortable': 'Comfortable', // Appearance section: roomy spacing
  'appearance/export': 'Export theme', // Appearance section: button that saves the theme as a file
  'appearance/import': 'Import theme', // Appearance section: button that loads a theme file
  'appearance/reset': 'Reset to the theme', // Appearance section: button that drops every customisation
  'appearance/dock': 'Dock', // Appearance section: heading above the dock options
  'appearance/dock-note': 'Resetting the dock puts each application back in its default place.',
  'appearance/dock-reset': 'Reset the dock to its default', // Appearance section: button that puts the dock back to its default arrangement
  'appearance/dock-reset-done': 'The dock is back to its default arrangement.', // Appearance section: status after the dock was reset
  'appearance/dock-reset-failed': 'The dock could not be reset. Desktop state is unavailable right now.',
  'appearance/exported': 'Theme exported.', // Appearance section status: the theme file was saved
  'appearance/not-a-theme': 'This file is not a Tangle theme.', // Appearance section status detail: the chosen file is not a theme
  'appearance/import-failed': 'Could not import the theme. {detail}',
} as const;

export type AppearanceMessageKey = keyof typeof appearanceMessagesEn;

export const appearanceMessagesNl: Record<AppearanceMessageKey, string> = {
  'appearance/title': 'Weergave',
  'appearance/kit-loom': 'Weverij',
  'appearance/kit-loom-about': 'Draden geweven door de mist, met knopen waar ze elkaar kruisen.',
  'appearance/kit-topograph': 'Topografie',
  'appearance/kit-topograph-about': 'Hoogtelijnen van een landschap dat alleen van jou is.',
  'appearance/kit-risograph': 'Risografie',
  'appearance/kit-risograph-about': 'Twee fluorescerende inkten, een haarbreedte uit register gedrukt.',
  'appearance/kit-cyanotype': 'Cyanotypie',
  'appearance/kit-cyanotype-about': 'Planten, op blauw papier gelegd en in de zon gelaten.',
  'appearance/kit-tide': 'Getij',
  'appearance/kit-tide-about': 'Twee deiningen die elkaar ontmoeten, getekend als ringen die interfereren.',
  'appearance/mode': 'Modus',
  'appearance/mode-system': 'Het systeem volgen',
  'appearance/mode-light': 'Licht',
  'appearance/mode-dark': 'Donker',
  'appearance/theme': 'Thema',
  'appearance/make-yours': 'Maak het persoonlijk',
  'appearance/accent': 'Accent',
  'appearance/accent-colour': 'Accentkleur',
  'appearance/highlights': 'Markeringen',
  'appearance/knot-colour': 'Knoopkleur',
  'appearance/theme-own': 'Die van het thema gebruiken',
  'appearance/wallpaper': 'Achtergrond',
  'appearance/wallpaper-pattern': 'Achtergrondpatroon',
  'appearance/pattern-weave': 'Draden',
  'appearance/pattern-contours': 'Hoogtelijnen',
  'appearance/pattern-halftone': 'Rasterpunten',
  'appearance/pattern-sunprint': 'Cyanotypie',
  'appearance/pattern-moire': 'Moiré',
  'appearance/shuffle': 'Het patroon husselen',
  'appearance/pattern-number': 'Patroonnummer {number}',
  'appearance/density': 'Patroondichtheid',
  'appearance/glass': 'Glas',
  'appearance/corners': 'Hoeken',
  'appearance/corners-sharp': 'Scherp',
  'appearance/corners-soft': 'Zacht',
  'appearance/corners-round': 'Rond',
  'appearance/spacing': 'Afstand',
  'appearance/spacing-compact': 'Compact',
  'appearance/spacing-comfortable': 'Ruim',
  'appearance/export': 'Thema exporteren',
  'appearance/import': 'Thema importeren',
  'appearance/reset': 'Terugzetten naar het thema',
  'appearance/dock': 'Dock',
  'appearance/dock-note': 'Je kunt je eigen indeling wissen en alle pictogrammen op hun standaardplek terugzetten.',
  'appearance/dock-reset': 'Dock terugzetten naar de standaard',
  'appearance/dock-reset-done': 'Het dock heeft weer de standaardindeling.',
  'appearance/dock-reset-failed': 'Het dock kon niet worden teruggezet. De status van het bureaublad is nu niet beschikbaar.',
  'appearance/exported': 'Thema geëxporteerd.',
  'appearance/not-a-theme': 'Dit bestand is geen thema van Tangle.',
  'appearance/import-failed': 'Het importeren van het thema is mislukt. {detail}',
};
