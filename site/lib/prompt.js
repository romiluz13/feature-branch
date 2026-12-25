// The art prompt is assembled only from the sentences in this file.
// Nothing typed by an account (name, login, repository, message) is ever placed in it.
const SCENES = {
  noir: 'A rain-soaked city at night seen from street level: crowded towers with scattered amber windows, one sodium street lamp, and a single small figure in a long coat with their back to us, reflected in the wet road. Deep teal shadows, sodium orange haze.',
  western: 'A vast desert at sundown: a huge pale sun behind layered red mesas, a lone small figure standing in the foreground with a very long shadow. Oxblood, burnt orange and bone.',
  disaster: 'One colossal ocean wave rearing over a tiny lit fishing boat, under a burning orange sky. Deep sea green, cream foam, vermilion.',
  space: 'A banded planet with a radiant corona of long thin rays, and one small tethered astronaut drifting below it. Ultramarine, magenta and peach.',
  road: 'A small cream car driving a wide road of coloured stripes that sweeps from a low half sun on the horizon toward us. Teal, marigold, tomato and plum.',
  heist: 'A board of oversized cut-paper keys hanging on hooks, with one hook empty. Tomato red, mustard, cream and midnight blue, bold flat shapes.',
  arthouse: 'A still pale sea at dusk, one low red sun, a single small rowing boat with one person, and a loose flock of birds high above. Mostly empty sky. Pale celadon, slate and coral.',
};
const SEASONS = ['Crisp winter light.', 'Cool spring light.', 'High summer light.', 'Low autumn light.'];
const MATERIALS = new Map(Object.entries({
  Rust: 'weathered iron and oxide textures', Go: 'smooth river-stone textures', Python: 'scaled, woven textures', JavaScript: 'sun-faded painted-sign textures',
  TypeScript: 'blueprint-crisp edges', Ruby: 'faceted, gem-like light', Java: 'dark roasted, smoky tones', C: 'raw steel and concrete textures', 'C++': 'raw steel and concrete textures',
  Swift: 'feather-light brushwork', Kotlin: 'layered lacquer textures', Zig: 'sharp zigzag shadows', Shell: 'pearled, spiral textures', HTML: 'paper-collage textures', CSS: 'paper-collage textures',
}));

export function artPrompt(genre, f) {
  const material = MATERIALS.get(f.language) ?? 'visible ink and paper textures';
  const season = f.peakMonth ? SEASONS[Math.floor(((f.peakMonth.index + 1) % 12) / 3)] : '';
  return [
    'Original illustrated cinema poster artwork, vertical, painted by hand for a film that does not exist.',
    SCENES[genre], season, `Finish: ${material}, subtle print grain.`,
    'Composition: keep the top fifth and the bottom quarter calm and dark or plain, because lettering is added there later.',
    'No text, letters, numbers, logos, signatures, watermarks, borders or frames. No recognisable person, character, building or brand; any figure is small, distant and faceless.',
  ].filter(Boolean).join(' ');
}
