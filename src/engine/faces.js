// The four clock faces. `size` is the default digit height as a share of screen height.
export const FACES = {
  tall:  { label: "Tall",  font: "Sofia",   weight: 760, size: 0.30,  track: -0.012, aspect: 2.62 },
  serif: { label: "Serif", font: "Bodoni",  weight: 440, size: 0.25,  track: -0.02,  aspect: 3.35 },
  glass: { label: "Glass", font: "Outfit",  weight: 560, size: 0.25,  track: -0.01,  aspect: 3.45, glass: true },
  light: { label: "Light", font: "Figtree", weight: 300, size: 0.20,  track: -0.03,  aspect: 3.45 },
};
// `aspect` is the width of "20:08" over the digit height; test/app.spec.js checks it against the real fonts.
export const STACK_GAP = 0.1;   // gap between hours and minutes in the stacked layout, in digit heights
export const DATE = { size: 0.031, gap: 0.95 };
