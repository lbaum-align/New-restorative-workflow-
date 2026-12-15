// Wand and arrow colour presets (3-stop gradients). Shared by the 3D wand and the dev picker's Wand panel.
// All are saturated or dark enough to read on the light grey-blue canvas.
const flat = (c: string) => [c, c, c];
export const WAND_COLORS: Record<string, string[]> = {
  // Gradients
  primary:  ['#8fe0f8', '#29b0dc', '#009ace'],   // blue scale built on the primary #009ACE
  ocean:    ['#4cc3ff', '#0a74da', '#0b3d91'],
  lagoon:   ['#7cf0ff', '#16b8d8', '#0f6fb5'],
  aurora:   ['#35f5c4', '#009ace', '#7a4dff'],
  graphite: ['#6b7782', '#34414d', '#121a22'],
  ink:      ['#3a4a73', '#1b2a49', '#0b1226'],
  emerald:  ['#2fd9a0', '#0fa37f', '#0a6b6b'],
  violet:   ['#a98bff', '#7a4dff', '#3d2bd1'],
  sunset:   ['#ff9a5a', '#f2556f', '#b83280'],
  // Glass tints — bright rim fading into a deep mid/end tone, so the see-through pane still reads on the pale canvas and the light model
  deepsea:  ['#3fd0e8', '#0a6fa8', '#06284f'],
  twilight: ['#6ea8ff', '#4a3fe0', '#1a1060'],
  amethyst: ['#c9a8ff', '#7a3fe0', '#2d1670'],
  rose:     ['#ff8fb0', '#d6336c', '#7a1240'],
  tealglass:['#5ff0d8', '#0b8f96', '#064656'],
  amber:    ['#ffd36a', '#e08a00', '#8a4b00'],
  smoke:    ['#9aa7b3', '#4a5663', '#161d25'],
  // Grays — soft, see-through-looking tints
  fog:      ['#f6f8fa', '#cdd5dc', '#8f9ba6'],
  silver:   ['#e9edf0', '#a4adb6', '#5f6a75'],
  steel:    ['#b4bec8', '#6f7b87', '#2f3944'],
  ash:      ['#c9c9c9', '#8a8a8a', '#4a4a4a'],
  // Flat (solid) colours
  'flat-primary':  flat('#009ace'),
  'flat-navy':     flat('#0b3d91'),
  'flat-charcoal': flat('#2b3640'),
  'flat-black':    flat('#10151b'),
  'flat-slate':    flat('#5b6770'),
  'flat-teal':     flat('#0e9aa7'),
  'flat-emerald':  flat('#0fa37f'),
  'flat-violet':   flat('#6e4bff'),
  'flat-coral':    flat('#f2556f'),
  'flat-amber':    flat('#e08a00'),
  'flat-fog':      flat('#aab4be'),
  'flat-silver':   flat('#8a95a0'),
  'flat-steel':    flat('#505b66'),
  'flat-indigo':   flat('#3d3bd1'),
  'flat-rose':     flat('#d6336c'),
};
// Arrow colour presets (tail → middle → head). The light ones fade from a near-white tail into a soft tint.
export const ARROW_COLORS: Record<string, string[]> = {
  primary: WAND_COLORS.primary,
  ice:   ['#e6fbff', '#8fe0f8', '#29b0dc'],   // light gradient · icy blue
  mint:  ['#eafff6', '#7be8c8', '#1fb89a'],   // light gradient · mint
  lilac: ['#f1eaff', '#b9a2ff', '#7a4dff'],   // light gradient · lilac
  peach: ['#fff1e6', '#ffb98a', '#f2556f'],   // light gradient · peach to coral
  pearl: ['#ffffff', '#dff3fb', '#7fc8e3'],   // white glass
};
