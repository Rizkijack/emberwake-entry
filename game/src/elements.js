// The three elements of the Ashen Court. Each is told apart by colour AND by its glyph's shape,
// so a card stays legible at thumbnail size and to a colour-blind eye. `glyph` is the inner
// markup of a 24x24 SVG drawn in the element's ink.

export const ELEMENTS = {
  ember: {
    name: 'Ember',
    ink: '#c2410c',
    glow: '#ff8a4c',
    glyph:
      '<path d="M12 2c.2 3-1.8 4.6-1.8 7.4 0 1.5.8 2.7 2.1 3.3-.2-1.7.3-3.2 1.5-4.4 1.6 1.8 3.2 4 3.2 6.6a5 5 0 1 1-10 0C7 9.6 11.8 7.4 12 2z"/>',
  },
  tide: {
    name: 'Tide',
    ink: '#1d4ed8',
    glow: '#5bb8ff',
    glyph: '<path d="M12 2.5c3.6 4.6 6.5 8 6.5 11.7a6.5 6.5 0 0 1-13 0C5.5 10.5 8.4 7.1 12 2.5z"/>',
  },
  thorn: {
    name: 'Thorn',
    ink: '#166534',
    glow: '#7ed957',
    glyph:
      '<path d="M20 4C9.5 4 4 9.5 4 20c10.5 0 16-5.5 16-16z"/><path d="M6.5 17.5C9.5 12.8 13.2 9.2 17.5 6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
  },
};

/** The order elements are dealt and listed in. */
export const ELEMENT_ORDER = ['ember', 'tide', 'thorn'];
