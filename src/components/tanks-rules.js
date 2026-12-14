// src/components/tanks-rules.js
//
// The rules of the tank game (TanksGame.jsx), with nothing drawn: an arena
// of blocks on a grid, tanks that drive and turn their turrets, shells that
// bounce off the walls, mines that go off, and the enemy tanks' minds.
// Separate from the page, as the snake's rules are, so it can be run
// without a screen.
//
// The arena is COLS by ROWS squares, and everything is measured in squares.
// A square is open floor, a wall (glass: stops tanks and turns shells back),
// a soft block (stops both, and a mine's blast clears it), or a hole (stops
// tanks; shells fly over it).

export const COLS = 22
export const ROWS = 16
export const TANK_R = 0.36            // a tank, for running into things
export const SHELL_R = 0.09
export const EMPTY = 0, WALL = 1, SOFT = 2, HOLE = 3

const MINE_ARM = 1.0                  // seconds before a mine can go off
const MINE_FUSE = 10                  // and when it goes off by itself
const MINE_TRIGGER = 0.8              // how near a tank sets it off
export const BLAST_R = 1.7
// how far an artillery shell's burst reaches
export const LOB_R = 1.15
const LAST_MARK = 0.2                 // squares between tread marks

// The tanks, after the ones in Wii Play's tank game: yours fires up to
// five slow shells that bounce once and lays up to two mines; one hit ends
// any tank; and the enemies, from a turret that never moves to a quick
// hunter that bank-shoots and dodges, each have one way of being dangerous
// (a fast shell that does not bounce, shots that bounce twice, mines left
// everywhere). Yours, and six kinds of enemy, each a colour of the site's
// own (resolved when drawn): how fast it drives, its shells (how fast, how
// many bounces, how many out at once, how soon again), how quickly its
// turret comes round, how it aims, how well it gets out of the way, and
// whether it lays mines.
export const TYPES = {
  // (yours reload as in Wii Play: as many shots as you have shells off the
// screen, out of five; the cooldown only keeps one click from firing two)
  player: { hue: 'var(--hue-1)', speed: 2.5, shellSpeed: 6, bounces: 1, maxShells: 5, cooldown: 0.06, mines: 2 },
  a: { name: 'Sentry', hue: 'var(--hue-6)', speed: 0, shellSpeed: 3.6, bounces: 1, maxShells: 1, cooldown: 2.6, turn: 1.1, aim: 'direct', jitter: 0.1, dodge: 0 },
  b: { name: 'Rover', hue: 'var(--hue-3)', speed: 1.0, shellSpeed: 4.4, bounces: 1, maxShells: 1, cooldown: 1.9, turn: 1.6, aim: 'direct', jitter: 0.08, dodge: 0.3, wander: 4 },
  c: { name: 'Banker', hue: 'var(--hue-5)', speed: 0.6, shellSpeed: 5, bounces: 2, maxShells: 2, cooldown: 1.8, turn: 1.8, aim: 'bank', jitter: 0.03, dodge: 0.4, wander: 3 },
  d: { name: 'Dart', hue: 'var(--hue-2)', speed: 1.5, shellSpeed: 9, bounces: 0, maxShells: 1, cooldown: 1.7, turn: 2.4, aim: 'lead', jitter: 0.02, dodge: 0.6, wander: 5 },
  e: { name: 'Sapper', hue: 'var(--hue-4)', speed: 2.0, shellSpeed: 4.8, bounces: 1, maxShells: 1, cooldown: 2.2, turn: 2, aim: 'direct', jitter: 0.06, dodge: 0.5, wander: 6, mines: 3 },
  f: { name: 'Hunter', hue: '#e0484f', speed: 2.3, shellSpeed: 6.4, bounces: 1, maxShells: 2, cooldown: 0.7, turn: 3.4, aim: 'bank', jitter: 0.04, dodge: 0.85, chase: true, wise: true },
  // the dart grown up: a launcher in army green, a pod of six rockets lying
  // along its turret, two rows of three, that looses all six in a quick salvo (`salvo`, one each
  // `cooldown`), missiles that stop at the first wall, and then has to load
  // them all again (`reload`, s); in the rounds made up after the boss
  // (its missiles the rocket tank's own, `shellHue` their colour where it
  // is not the tank's)
  h: { name: 'Launcher', hue: '#2f5d3a', shellHue: 'var(--hue-2)', speed: 1.7, shellSpeed: 8.5, bounces: 0, maxShells: 6, cooldown: 0.13, salvo: 6, reload: 2.6,
    spread: 0.045, turn: 3, aim: 'lead', jitter: 0.03, dodge: 0.75, wander: 5, wise: true },
  // artillery: a long barrel tipped up, whose shells (`lob`) arc high over
  // the walls and blocks, to burst (LOB_R) where it aimed, at you (or where
  // you are going), up to `range` squares off; in the rounds made up after
  // the boss. Its bursts reach less far than yours (`lobR`): at yours, the
  // minigun, slowest of your tanks, was caught by a quarter of the shells
  // it tried to get out from under (the glass tank by one in nine); at
  // this, by one in seven (one in fourteen)
  i: { name: 'Artillery', hue: '#8a7a48', speed: 1.1, shellSpeed: 6.5, bounces: 0, maxShells: 2, cooldown: 1.4, lob: true, range: 11, lobR: 0.9,
    turn: 2.6, aim: 'lob', jitter: 0.2, dodge: 0.5, wander: 3 },
  // the phantom: pale glass that goes unseen once the round is under way,
  // fading out over `fade` seconds after `shows` (seen while the round is
  // announced, and for a moment as it starts), and not again, even as it
  // fires; its tread marks, shells and mines are seen as any tank's. Round
  // 100's (FINALE).
  j: { name: 'Phantom', hue: '#a9c3d4', phantom: true, shows: 1.2, fade: 0.8, speed: 1.5, shellSpeed: 5.4, bounces: 1, maxShells: 2, cooldown: 1.5,
    turn: 2.2, aim: 'direct', jitter: 0.05, dodge: 0.5, wander: 4 },
  // (`wise`: the hunter, the launcher and the boss know what artillery is
  // about: against yours they rush in close, quicker, finding their way
  // again often as you move)
  // the final boss (BOSS, after the rounds made by hand): a minigun of its
  // own, in matte black, that takes six hits (`hp`) and sprays while it can
  // see you, until its barrels overheat and it has to stop and cool; it
  // sees a shell coming round off the walls (`foresee`, s ahead) and most
  // of the time (`bankDodge`) is out of its way before it turns
  g: { name: 'Minigun', hue: '#26282c', matte: true, boss: true, hp: 6, speed: 1.1, shellSpeed: 6, bounces: 0, maxShells: Infinity, cooldown: 0.2,
    auto: true, spread: 0.07, heat: 0.12, cool: 0.28, coolHot: 0.5, turn: 2.6, aim: 'direct', jitter: 0.04, dodge: 0.45, wander: 4, wise: true,
    foresee: 1.2, bankDodge: 0.85 },
}

// The shop's tanks (TanksGame.jsx), to drive in place of yours, in the
// rounds or one against one: yours, four built after the enemies, each in
// that enemy's colour and with its way of being dangerous, made fair for a
// person to drive, and the minigun, in matte black (`matte`: drawn without
// the others' shine). Bought with the coins a game earns (`price`); `alt` the
// colour one is painted when both players in a match bring the same tank;
// `auto` one that goes on firing while the button is held, `spread` how far
// (radians, either way) each of its shots may stray from where it aims;
// `heat` how far each shot takes its barrels to overheating (at 1 they have,
// and it cannot fire until they are cold again), `cool` how much they lose a
// second as it goes on, `coolHot` how much once overheated.
export const GARAGE = {
  glass: { ...TYPES.player, name: 'Glass', price: 0, alt: 'var(--hue-3)',
    blurb: 'Five shells that bounce once, and two mines. Where everyone starts.' },
  rocket: { name: 'Rocket', hue: TYPES.d.hue, alt: 'var(--hue-6)', price: 25,
    speed: 2.4, shellSpeed: 8.5, bounces: 0, maxShells: 3, cooldown: 0.25, mines: 2, bossHit: 2, tough: 2,
    blurb: 'Missiles at nearly twice a shell\'s speed, three at a time. They do not bounce, but each takes two shells to stop it, and hurts the boss twice as much as a shell.' },
  banker: { name: 'Banker', hue: TYPES.c.hue, alt: 'var(--hue-3)', price: 40,
    speed: 2.2, shellSpeed: 5.5, bounces: 2, maxShells: 4, cooldown: 0.12, mines: 2,
    blurb: 'Shells that come off the walls twice, for shots round corners. Slower to drive.' },
  sapper: { name: 'Sapper', hue: TYPES.e.hue, alt: 'var(--hue-6)', price: 40,
    speed: 3.0, shellSpeed: 5.5, bounces: 1, maxShells: 3, cooldown: 0.15, mines: 5,
    blurb: 'The quickest tank there is, with five mines to leave behind it.' },
  hunter: { name: 'Hunter', hue: TYPES.f.hue, alt: 'var(--hue-5)', price: 80,
    speed: 2.8, shellSpeed: 7, bounces: 1, maxShells: 4, cooldown: 0.18, mines: 2,
    blurb: 'Quick on its treads, quick shells, and four of them out at once.' },
  // (the artillery: shells lobbed over the walls and blocks to the
  // crosshair, no further than `range`, bursting where they come down;
  // not held back by how many are out but loaded: `rounds` of them, each
  // loaded again `reloadEach` seconds after it goes, landed or not; for
  // sale only once you have destroyed five of the enemy's, `earnedBy`)
  artillery: { name: 'Artillery', hue: TYPES.i.hue, alt: 'var(--hue-4)', price: 250, earnedBy: { type: 'i', n: 5 },
    speed: 2.1, shellSpeed: 6.5, bounces: 0, maxShells: Infinity, rounds: 3, reloadEach: 1.8, cooldown: 0.15, mines: 1, lob: true, range: 9, hp: 2,
    blurb: 'Its shells arc high over walls and blocks to the crosshair, and burst where they come down in a blast that takes out every other tank close by. Its own blasts cannot hurt it, so it can fire at a tank right beside it. Armoured: it takes two hits to stop it, online too. Three shells, each loaded again 1.8 seconds after it is fired. One mine. For sale once you have destroyed five enemy artillery tanks (from round 16).' },
  // (the strongest, and the dearest: ten out at once, five a second while
  // held; what it gives up, the slowest treads in the
  // shop, shells that stop at the first wall and stray a little, and mines)
  // (and only for sale once the boss, a minigun of its own, has been beaten:
  // `afterBoss`)
  minigun: { name: 'Minigun', hue: '#26282c', alt: '#6a7079', matte: true, price: 250, afterBoss: true,
    speed: 1.5, shellSpeed: 6, bounces: 0, maxShells: Infinity, cooldown: 0.2, mines: 0, auto: true, spread: 0.04, hp: 2,
    // (no count of shells out, as the others have: held down, hot in about
    // three seconds, fifteen shots or so; then two seconds cooling before it
    // can fire again)
    heat: 0.12, cool: 0.28, coolHot: 0.5,
    blurb: 'The strongest there is. Hold to fire: no limit on shells, only on heat, its barrels overheating after about three seconds and cooling for two. Its shells scatter a little and do not bounce. Armoured: it takes two hits to stop it, online too. It is the slowest tank to drive, and it carries no mines.' },
}
export const garageKind = (id) => GARAGE[id] || GARAGE.glass
// How much of a tank is seen, 0 to 1: all of it, but for a phantom, which
// fades out once the round has begun and stays gone, firing or not
export function seenOf(w, t) {
  const k = t.kind
  if (!k.phantom) return 1
  return 1 - Math.min(1, Math.max(0, (w.t - k.shows) / k.fade))
}

// The rounds, each an arena with a way through it, as Wii Play's are: you
// start somewhere on the left half (a different place each round), and the
// enemies are along the way, the left half too. The long way round is by
// driving; the short ways are off it: crates (a mine clears them) to blow a
// way through, holes (shells fly over them, tanks cannot cross) to shoot
// across, and the walls to bounce a shell off, since yours come off a wall
// once and most enemies' only by chance (just the banker and the hunter aim
// off the walls). None of them can hit you where you start. '#' a wall, '+'
// a soft block, 'o' a hole, 'P' you, and a letter one of the enemies above.
// After the last of these, the rounds are these arenas again, with more and
// harder enemies (makeLayout).
export const LEVELS = [
  // 1: A wall between you and a sentry: round its ends, where it can shoot
  // back, or off the top or bottom edge, where it cannot
  [
    '......................',
    '......................',
    '......................',
    '......................',
    '.......######.........',
    '..........##..........',
    '..........##..........',
    '..P.......##......a...',
    '..........##..........',
    '..........##..........',
    '..........##..........',
    '.......######.........',
    '......................',
    '......................',
    '......................',
    '......................',
  ],
  // 2: A long wall across, to drive round the far end of; crates in it near
  // you, a mine's way through, and holes to shoot over it by
  [
    '......................',
    '......................',
    '...b..#...............',
    '......#........a......',
    '......#...............',
    '......................',
    '......................',
    '###++#######oo####....',
    '......................',
    '......................',
    '......................',
    '.............##.......',
    '..P..........##.......',
    '......................',
    '......................',
    '......................',
  ],
  // 3: An S: along the top, back along the middle, out along the bottom, each
  // wall with crates to cut through and a hole to shoot through
  [
    '......................',
    '......................',
    '..P...................',
    '......................',
    '......................',
    '#######++####o#####...',
    '......................',
    '...........b....#.....',
    '................#.....',
    '......................',
    '...#####o#####++######',
    '......................',
    '.........#............',
    '....b....#.........a..',
    '......................',
    '......................',
  ],
  // 4: A lake in the middle, to go round above or below it; shells fly over
  // it, so the darts beyond are reached across it or off the walls
  [
    '......................',
    '....P............#....',
    '.................#.d..',
    '.................#....',
    '.......########.......',
    '.......oooooooo.......',
    '...+...oooooooo.......',
    '...+...oooooooo.b.....',
    '...+...oooooooo.......',
    '...+...oooooooo.......',
    '.......oooooooo.......',
    '.......########.......',
    '.................#....',
    '.................#.d..',
    '.................#....',
    '......................',
  ],
  // 5: A zigzag through four bays, each wall with a crate door to blow and a
  // window to shoot through; the banker in the third bay
  [
    '.....#.........#......',
    '.P...#.........#......',
    '.....#......c..#......',
    '.....#.........#......',
    '.....#....#....o......',
    '.....+....#....#......',
    '.....+....#....#..##..',
    '.....#....o....#......',
    '.....#....#....+......',
    '.....#....#....+......',
    '.....#....#....#......',
    '.....#....+....#...b..',
    '.......b..+...........',
    '..........#...........',
    '..........#...........',
    '..........#...........',
  ],
  // 6: The way round is long, through rooms with crate walls: a mine makes it
  // short, and so does the sapper's
  [
    '......................',
    '......................',
    '.........P............',
    '.................++++.',
    '......................',
    '####++########........',
    '.............#........',
    '.............#........',
    '........c....#...+....',
    '.............+...+....',
    '....###++##..+...+....',
    '.............#........',
    '.............#........',
    '...b...............e..',
    '......................',
    '......................',
  ],
  // 7: A keep at the top right, its gate at the bottom and a crate door in
  // its side, a dart up on the left; you start below a wall with holes in it
  [
    '......................',
    '............#########.',
    '............#.......#.',
    '..d.........#.a.#.a.#.',
    '....##......+.c.#...#.',
    '....##......+...#...#.',
    '............#.......#.',
    '............#.......#.',
    '............###..####.',
    '......................',
    '####oo###.............',
    '......................',
    '......................',
    '...P..................',
    '......................',
    '......................',
  ],
  // 8: A road down the left with three lanes off it, crates at the end of the
  // top lane's wall and holes in the bottom one's
  [
    '...............#......',
    '...............#..e...',
    '...............#......',
    '......................',
    '....############++####',
    '......................',
    '........##............',
    '.P......##.........d..',
    '........##...e........',
    '........##............',
    '......................',
    '....########oo########',
    '......................',
    '..........b....#......',
    '...............#......',
    '...............#......',
  ],
  // 9: A field of pillars for the hunter to come at you through, the banker
  // and the dart in corners behind walls
  [
    '.........#............',
    '....+....#............',
    '....+.P..#..........d.',
    '......................',
    '......................',
    '...##...##...##...##..',
    '...##...##...##...##..',
    '......................',
    '..................f...',
    '......................',
    '...##...##...##...##..',
    '...##...##...##...##..',
    '......................',
    '..............#.......',
    '..............#..c....',
    '..............#.......',
  ],
  // 10: A ring with holes in its top and bottom walls, crates at its heart,
  // hunters round it; you start behind a wall in the corner
  [
    '......................',
    '...................f..',
    '......................',
    '.......###oo###.......',
    '..##..#........#......',
    '......#........#......',
    '......#.......c#......',
    '..........++..........',
    '..........++..........',
    '......#........#......',
    '......#........#......',
    '......#........#..##..',
    '.....#.###oo###.......',
    '.....#.............e..',
    '..P..#......f.........',
    '.....#................',
  ],
  // 11: A room in each corner, each with its door to the arena's edge and a
  // crate wall towards the middle; you start beside a wall down the middle,
  // with crates in it
  [
    '......................',
    '.#...##........##...#.',
    '.#.a..#......f.#..c.#.',
    '.#....+........+....#.',
    '.#....+...##...+....#.',
    '.######...##...######.',
    '..........##..........',
    '........P.++..........',
    '..........++..........',
    '..........##..........',
    '.######...##...######.',
    '.#....+...##...+....#.',
    '.#....+........+....#.',
    '.#.d..#........#..e.#.',
    '.#...##........##...#.',
    '......................',
  ],
  // 12: A cross of wall cuts the arena in four, open where its arms meet,
  // with holes to shoot through and crate doors in its arms
  [
    '..........##..........',
    '........P.##..........',
    '......#...oo..e....f..',
    '......#...##....##....',
    '......#...##....##....',
    '..........##..........',
    '......................',
    '####oo####..####++####',
    '####oo####..####++####',
    '......................',
    '..........##..........',
    '....##....##...#......',
    '....##....++...#......',
    '....c...a.++.d.#...f..',
    '..........##..........',
    '..........##..........',
  ],
]

// The final boss's round, the one after the last made by hand (arenaFor):
// the minigun alone, behind holes it can shoot over and you cannot drive
// across, a wall between it and where you start
export const BOSS = [
  '......................',
  '......................',
  '...##..........##.....',
  '...##..........##.....',
  '......................',
  '.......#....#.........',
  '.......#....o.........',
  '..P....#....o.....g...',
  '.......#....o.........',
  '.......#....#.........',
  '......................',
  '...##..........##.....',
  '...##..........##.....',
  '......................',
  '......................',
  '......................',
]
export const BOSS_ROUND = LEVELS.length + 1

// Round 100, the last (cleared, the game is won: TanksGame.jsx): round
// 1's arena again — the wall between you and the far side, the long way
// round its ends — but held by five phantoms (`j`)
// where the sentry stood, unseen once the round is under way: only their
// tread marks, shells and mines give them away, and the blast when one
// goes. As in round 1, none can shoot straight at
// where you start, though one in the middle can bank a shell there off the
// top or bottom edge.
export const FINALE_ROUND = 100
export const FINALE = [
  '......................',
  '......................',
  '.................j....',
  '......................',
  '.......######.........',
  '..........##......j...',
  '..........##..........',
  '..P.......##.......j..',
  '..........##..........',
  '..........##......j...',
  '..........##..........',
  '.......######.........',
  '......................',
  '.................j....',
  '......................',
  '......................',
]

// Every tenth round from 20 to 90 (arenaFor), one made by hand to a plan
// of its own, named on the round's banner, with more and harder enemies
// the later it is, as the made-up rounds round them have. As in the others,
// none of them can hit you where you start (nor the artillery reach it),
// and each can be hit, straight or off a wall, from somewhere you can drive.
export const STAPLES = {
  // 20, The Spiral: the arena's own edge its outer coil: from where you
  // start, up the left, along the top, down the right and back along the
  // bottom, then in and round again to the heart, corridors three wide;
  // crates in the first wall a mine's short cut, a window of holes into
  // the heart
  20: { name: 'The Spiral', rows: [
    '......................',
    '...........d..........',
    '......................',
    '...################...',
    '...#..............#...',
    '...#..............#...',
    '...#.e............#...',
    '...#...###oo###...#.h.',
    '...+...#..........#...',
    '...+...#....f.....#...',
    '...#...#........a.#...',
    '...#...#..........#...',
    '...#...############...',
    '...#..................',
    '.P.#........c......b..',
    '...#..................',
  ] },
  // 30, The River: a river winding down the middle, holes from top to bottom with two
  // bridges over it; you in a trench on the near bank, the far bank held from
  // behind walls, and the artillery lobbing over the water
  30: { name: 'The River', rows: [
    '.......oo.............',
    '.......oo.....#..d....',
    '........oo....#.......',
    '........oo....###...c.',
    '......................',
    '.####.................',
    '....#....oo..c........',
    '....#....oo.....#.....',
    '.P..#.....oo....o.h...',
    '....#.....oo....#.....',
    '....#......oo.........',
    '.####.................',
    '...............###....',
    '............oo......i.',
    '.....e......oo..f.....',
    '.............oo.......',
  ] },
  // 40, The Fortress: a keep on the right behind a moat, one bridge to its gate and the
  // launcher just inside it; arrow slits (holes) in its walls, a tower in its
  // yard with crates on its gate side, and two artillery lobbing over the walls
  40: { name: 'The Fortress', rows: [
    '....#....o.d..........',
    '.P..#....o............',
    '....#....o..########..',
    '....#....o..#......#..',
    '.####....o..o....i.#..',
    '.........o..#......#..',
    '.........o..#..##..#..',
    '...............+#..o..',
    '.............h.+#.f#..',
    '.....##..o..#..##..#..',
    '.....##..o..#......#..',
    '.........o..o....i.#..',
    '..#......o..#......#..',
    '..#......o..########..',
    '.........o............',
    '.........o....e......c',
  ] },
  // 50, The Labyrinth: a maze two squares wide (made as a maze is, from a seed, with two
  // ways round and three crate walls a mine opens); its way in on the left,
  // and crates beside it to blow open another
  50: { name: 'The Labyrinth', rows: [
    '...#..#...............',
    '...+..#d.....c......i.',
    '...+..#...............',
    '...#..#..#..#######...',
    '...#.....#.....+......',
    '...#.....#.....+......',
    '...####..#..#..#++#...',
    '.........#..#..#......',
    '.........#f.#..#......',
    '...####..#..#..#..#...',
    '...#.....#..#...h.#...',
    '...#.....#..#.....#...',
    '...#..#######++####...',
    '.P.#..................',
    '...#......e.........f.',
    '...#..................',
  ] },
  // 60, The Village: houses with doorways and windows, streets
  // between them, a well in the square (holes) with market crates beside
  // it; some of them indoors, some out in the streets, and you starting in
  // a house of your own, its door at the back
  60: { name: 'The Village', rows: [
    '...........#####......',
    '...#####...#...#..####',
    '...#.d.o...o.i.#..#..#',
    '...#...#...#...#..#.i#',
    '...##.##...##..#.....#',
    '####..............#o##',
    '#..#.........++..e....',
    '#P.#....+.oo........f.',
    '#..#......oo..........',
    '#..#...........##o###.',
    '....##..##.....#....#.',
    '....#....#..f.....h.+.',
    '....#.c..o..........+.',
    '....#....#.....#....#.',
    '....######.....######.',
    '......................',
  ] },
  // 70, The Watchtowers: five towers set out as the five on a die,
  // each with windows to shoot through and most with a crate door a mine
  // opens; the gunners in the towers (the artillery in a far one), the rest
  // out on the open ground between them; you behind a wall
  70: { name: 'The Watchtowers', rows: [
    '......................',
    '.....#++#.......####..',
    '.....#h.o.......#c.+..',
    '.....#..#.......o..+..',
    '..#..#o##.....f.##o#..',
    '..#...................',
    '..#.......#o##........',
    'P.#.......#a.#........',
    '..#.......#..o......d.',
    '..#.......##o#........',
    '..#...................',
    '.....#o##.....f.##o#..',
    '.....#h.#.......oi.+..',
    '.....#..o.......#..+..',
    '.....#++#.......####..',
    '......................',
  ] },
  // 80, The Target: rings about a bullseye: walls, open at the middle of each side; holes
  // (to shoot across, not to drive), open at the corners; and the bullseye, a
  // pit between two posts
  80: { name: 'The Target', rows: [
    '......................',
    'P.########..########..',
    '..#.......c........#..',
    '..#................#..',
    '..#....oooooooo....#..',
    '..#................#..',
    '..#..o.f......i.o..#..',
    '.....o...#oo#...o.....',
    '.....o...#oo#...o....h',
    '..#..o.f......h.o..#..',
    '..#................#..',
    '..#....oooooooo....#..',
    '..#................#..',
    '..#e.............d.#..',
    '..########..########..',
    '......................',
  ] },
  // 90, The Gauntlet: the long way: along the bottom and back along the top, past posts held
  // on both sides, and windows in the wall between the two halves for them
  // to shoot through at you on the way
  90: { name: 'The Gauntlet', rows: [
    '.....#.........#......',
    '.....#.i.......#.i....',
    '..h..#....+....#......',
    '.....#....#....#......',
    '.....#....#.f..#....f.',
    '..........#...........',
    '..........#...........',
    '####o###o###o###o#....',
    '####o###o###o###o#....',
    '...........#..........',
    '...........#..e.......',
    '......#....#....#.....',
    '......#....+....#..h..',
    '......#.........#.....',
    '.P....#..d......#.....',
    '......#.........#.....',
  ] },
}

// --- the arena ---------------------------------------------------------

export function parse(rows) {
  const grid = []
  const spawns = []
  rows.forEach((row, y) => {
    grid.push([...row].map((ch, x) => {
      if (ch === '#') return WALL
      if (ch === '+') return SOFT
      if (ch === 'o') return HOLE
      if (ch === 'P' || TYPES[ch]) spawns.push({ type: ch === 'P' ? 'player' : ch, x: x + 0.5, y: y + 0.5 })
      return EMPTY
    }))
  })
  return { grid, spawns }
}

export const cellAt = (grid, x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? WALL : grid[y][x])
const stopsShell = (grid, cx, cy) => { const c = cellAt(grid, cx, cy); return c === WALL || c === SOFT }
const stopsTank = (grid, cx, cy) => cellAt(grid, cx, cy) !== EMPTY

const rand = (a, b) => a + Math.random() * (b - a)
const randn = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// The rounds after the last made by hand: one of the arenas again (not the
// first two, which are there to learn on), perhaps turned top to bottom
// (never end to end, which would put you on the right), with you where you
// were and an enemy wherever there was one, but harder ones the further you
// get, and more: the extra ones away from you, out of a straight line to
// where you start, and only where a shell of yours could reach them,
// straight or off a wall. Harder all the way to the last of them (round 99):
// one more tank every three rounds to three more (round 20), then one more
// every twenty (eight enemies at most); the kinds coming in one by one to
// round 29, and from there the sentry and the rover giving way, and the
// hunter, the launcher and the artillery coming twice as often, until by
// round 99 two of every three are one of those
export function makeLayout(round) {
  const past = round - LEVELS.length
  const extra = past <= 7 ? Math.min(3, 1 + Math.floor((past - 1) / 3)) : 3 + Math.floor((past - 7) / 20)
  const pool = ['b', 'c', 'd', 'e', 'f', 'h', 'i', 'a', 'c', 'd', 'e', 'f', 'h', 'i']
  const reach = Math.min(pool.length, 6 + Math.floor(past / 2))
  const later = Math.min(1, Math.max(0, (past - 16) / 70))
  const weights = { a: 1 - later, b: 1 - later, c: 2, d: 2, e: 2, f: 2 + 2 * later, h: 2 + 2 * later, i: 2 + 2 * later }
  const sum = Object.values(weights).reduce((a, b) => a + b, 0)
  const pick = () => {
    if (past < 16) return pool[Math.floor(Math.random() * reach)]
    let x = Math.random() * sum
    for (const [k, v] of Object.entries(weights)) if ((x -= v) < 0) return k
    return 'i'
  }
  let best = null, most = -1
  for (let tries = 0; tries < 40; tries += 1) {
    const base = LEVELS[2 + Math.floor(Math.random() * (LEVELS.length - 2))]
    const flip = Math.random() < 0.5
    const g = Array.from({ length: ROWS }, (_, y) => [...base[flip ? ROWS - 1 - y : y]].map((ch) => (TYPES[ch] ? pick() : ch)))
    const { grid, spawns } = parse(g.map((r) => r.join('')))
    const you = spawns.find((s) => s.type === 'player')
    const yours = bfs(grid, Math.floor(you.x), Math.floor(you.y)).dist
    const free = []
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        if (g[y][x] !== '.' || (yours[y][x] >= 0 && yours[y][x] < 10)) continue
        if (!clearLine(grid, x + 0.5, y + 0.5, you.x, you.y)) free.push([x, y])
      }
    }
    const taken = spawns.map((s) => [Math.floor(s.x), Math.floor(s.y)])
    const more = Math.min(extra, 9 - spawns.length)   // (eight enemies at most)
    let added = 0
    for (let k = 0; k < 200 && added < more && free.length; k += 1) {
      const [x, y] = free[Math.floor(Math.random() * free.length)]
      if (taken.some(([sx, sy]) => Math.abs(sx - x) + Math.abs(sy - y) <= 2) || !inReach(grid, yours, x, y)) continue
      g[y][x] = pick()
      taken.push([x, y])
      added += 1
    }
    if (added < more) {
      // (no room for them all here: kept, in case nowhere has more)
      if (added > most) { most = added; best = g.map((r) => r.join('')) }
      continue
    }
    return g.map((r) => r.join(''))
  }
  return best || LEVELS[LEVELS.length - 1]
}

// Whether nothing stops a shell straight from one point to another
function clearLine(grid, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.1)
  for (let i = 1; i < n; i += 1) {
    if (stopsShell(grid, Math.floor(x0 + ((x1 - x0) * i) / n), Math.floor(y0 + ((y1 - y0) * i) / n))) return false
  }
  return true
}

// Whether a shell of yours could reach a square from somewhere you can drive
// to (`yours`, distances from you): a shell's path run backwards is a path
// too, so one sent out from the square, straight or off a wall once, that
// crosses your ground will do
function inReach(grid, yours, x, y) {
  for (let i = 0; i < 120; i += 1) {
    const a = (i / 120) * Math.PI * 2
    const p = { x: x + 0.5, y: y + 0.5, vx: Math.cos(a), vy: Math.sin(a) }
    let left = 1
    for (let len = 0; len < 40; len += 0.1) {
      if (shellStep(grid, p, 0.1) && left-- <= 0) break
      const cx = Math.floor(p.x), cy = Math.floor(p.y)
      if (len > 1.5 && cellAt(grid, cx, cy) === EMPTY && yours[cy][cx] >= 0) return true
    }
  }
  return false
}

// The round's arena, as its rows
// (the made-up rounds after the boss's as hard as if it had not been there)
export const arenaFor = (round) => (round <= LEVELS.length ? LEVELS[round - 1] : round === BOSS_ROUND ? BOSS : round === FINALE_ROUND ? FINALE : STAPLES[round] ? STAPLES[round].rows : makeLayout(round - 1))

// Distances over the open floor from a square, four ways
function bfs(grid, sx, sy) {
  const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(-1))
  const prev = Array.from({ length: ROWS }, () => Array(COLS).fill(null))
  const q = [[sx, sy]]
  dist[sy][sx] = 0
  for (let i = 0; i < q.length; i += 1) {
    const [x, y] = q[i]
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy
      if (stopsTank(grid, nx, ny) || dist[ny][nx] >= 0) continue
      dist[ny][nx] = dist[y][x] + 1
      prev[ny][nx] = [x, y]
      q.push([nx, ny])
    }
  }
  return { dist, prev }
}

// --- a round -------------------------------------------------------------

// The round's arena and tanks; `down` the enemies already beaten in it (by
// where they started), who stay beaten when you are hit and it starts again;
// `yours` the tank from the shop you drive (by its name in GARAGE)
export function newRound(rows, down = new Set(), yours = 'glass') {
  const { grid, spawns } = parse(rows)
  let id = 1
  const tanks = []
  spawns.forEach((s, si) => {
    if (s.type !== 'player' && down.has(si)) return
    const player = s.type === 'player'
    const face = player ? 0 : Math.PI
    tanks.push({
      id: id++, si, type: s.type, kind: player ? garageKind(yours) : TYPES[s.type], player,
      x: s.x, y: s.y, vx: 0, vy: 0, body: face, turret: face, alive: true,
      cool: player ? 0 : rand(1, 2.2), travel: 0, mark: 0, hp: (player ? garageKind(yours).hp : TYPES[s.type].hp) || 1,
      ai: { goal: null, path: [], think: rand(0, 1), aim: 0, want: face, mineT: rand(3, 6), seen: new Map(), stuck: 0, was: { x: s.x, y: s.y } },
    })
  })
  return { grid, tanks, shells: [], mines: [], blasts: [], marks: [], scorch: [], bits: [], smoke: [], t: 0, next: 1, down }
}

const shellsOf = (w, t) => w.shells.filter((s) => s.owner === t.id).length
// (a tank whose shells are loaded, `rounds`, rather than counted out: when
// each will be ready, by the round's clock)
const loadsOf = (w, t) => (t.loads ??= Array(t.kind.rounds).fill(0))
// whether a tank has a shell it may fire: one loaded, or fewer out than it may have
const hasShell = (w, t) => (t.kind.rounds ? loadsOf(w, t).some((at) => at <= w.t) : shellsOf(w, t) < t.kind.maxShells)
// how long until each of a tank's loaded shells is ready (none for the others)
export const loadsLeft = (w, t) => (t.kind.rounds ? loadsOf(w, t).map((at) => Math.max(0, at - w.t)) : null)
const minesOf = (w, t) => w.mines.filter((m) => m.owner === t.id).length

// (the launcher's tubes across its turret, in the order it fires them: the
// top row of three and then the bottom, the outside ones first in each;
// TanksGame.jsx draws them where these are)
const POD_TUBES = [-0.12, 0.12, 0, -0.12, 0.12, 0]

function fire(w, t, angle, events, at = null) {
  // (from the tube whose turn it is, to one side of the turret)
  const side = t.kind.salvo ? POD_TUBES[(t.kind.salvo - (t.salvoLeft || t.kind.salvo)) % POD_TUBES.length] : 0
  const tc = Math.cos(t.turret), ts = Math.sin(t.turret)
  if (t.kind.spread) angle += (Math.random() * 2 - 1) * t.kind.spread
  const c = Math.cos(angle), s = Math.sin(angle)
  const x = t.x + c * 0.5 - ts * side, y = t.y + s * 0.5 + tc * side
  t.cool = t.kind.cooldown
  // (a loaded shell: the first ready one used, and loading again from now)
  if (t.kind.rounds) {
    const loads = loadsOf(w, t), i = loads.findIndex((at) => at <= w.t)
    if (i >= 0) loads[i] = w.t + t.kind.reloadEach
  }
  // (a salvo: the last of it fired, all of them loaded again before the next)
  if (t.kind.salvo) {
    t.salvoLeft = (t.salvoLeft || t.kind.salvo) - 1
    if (t.salvoLeft === 0) t.cool = t.kind.reload
  }
  events.push({ type: 'fire', tank: t })
  if (t.kind.heat) {
    t.heat = (t.heat || 0) + t.kind.heat
    if (t.heat >= 1) { t.heat = 1; t.hot = true; events.push({ type: 'overheat', tank: t }) }
  }
  if (t.kind.lob) { lob(w, t, angle, at); return }
  // (the barrel's end inside a wall: the shell bursts there)
  if (stopsShell(w.grid, Math.floor(x), Math.floor(y))) { puff(w, t.x + c * 0.4, t.y + s * 0.4, 6); return }
  w.shells.push({ id: w.next++, x, y, vx: c * t.kind.shellSpeed, vy: s * t.kind.shellSpeed, left: t.kind.bounces, owner: t.id, hue: t.kind.shellHue || t.kind.hue, age: 0, fast: t.kind.shellSpeed > 7, bossHit: t.kind.bossHit || 1, tough: t.kind.tough || 1 })
}

// An artillery shell: lobbed from the end of the barrel, in an arc high over
// everything (the higher the further it goes, lower when close), to where it was aimed (`at`:
// no further than the tank's range, nor nearer than just past its barrel,
// nor off the arena), as quickly along the floor as its shells go; burst by
// step() where it comes down
function lob(w, t, angle, at) {
  const k = t.kind, c = Math.cos(angle), s = Math.sin(angle)
  const far = Math.max(1.4, Math.min(k.range, at ? Math.hypot(at.x - t.x, at.y - t.y) : k.range))
  const tx = Math.max(0.3, Math.min(COLS - 0.3, t.x + c * far)), ty = Math.max(0.3, Math.min(ROWS - 0.3, t.y + s * far))
  const x0 = t.x + c * 0.55, y0 = t.y + s * 0.55
  const d = Math.max(0.3, Math.hypot(tx - x0, ty - y0)), dur = d / k.shellSpeed
  w.shells.push({
    id: w.next++, x: x0, y: y0, x0, y0, tx, ty, z: 0, h: Math.min(0.9 + d * 0.16, d * 0.6), dur, lob: true,
    vx: (tx - x0) / dur, vy: (ty - y0) / dur, left: 0, owner: t.id, hue: k.shellHue || k.hue, age: 0, fast: false, bossHit: k.bossHit || 1, tough: 1,
    // (how far its burst reaches: the enemy's less far than yours, `lobR`)
    r: k.lobR ?? LOB_R,
  })
}

function layMine(w, t, events) {
  w.mines.push({ id: w.next++, x: t.x, y: t.y, owner: t.id, age: 0, hue: t.kind.hue })
  events.push({ type: 'mine', tank: t })
}

export function puff(w, x, y, n, hot = false) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2, v = rand(0.4, hot ? 3.2 : 1.4)
    w.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.3, hot ? 0.9 : 0.5), age: 0, hot })
  }
}

function kill(w, t, events, n = 1) {
  if (!t.alive) return
  // (a tank that takes more than one hit, the boss or your minigun: one
  // fewer left, or `n` for a heavier hit, and a flash and a shower of sparks)
  if (t.hp > n) {
    t.hp -= n
    t.hurtAt = w.t
    puff(w, t.x, t.y, 12, true)
    events.push({ type: 'hurt', tank: t })
    return
  }
  t.alive = false
  t.vx = 0; t.vy = 0
  w.blasts.push({ x: t.x, y: t.y, age: 0, r: 1.1 })
  w.scorch.push({ x: t.x, y: t.y, r: 0.55, hue: t.kind.hue })
  puff(w, t.x, t.y, 26, true)
  if (!t.player) w.down.add(t.si)
  events.push({ type: 'kill', tank: t })
}

function explode(w, m, events) {
  if (m.gone) return
  m.gone = true
  burst(w, m.x, m.y, BLAST_R, events)
}
// A blast, a mine's or where an artillery shell lands: every tank in reach
// hit (but the one that fired it, `spare`: an artillery tank's own shells
// do it no harm, so it can fire at a tank right beside it), the shells in it
// gone (not those still high in the air), crates broken, and mines set off
function burst(w, bx, by, r, events, spare = null, bossHit = 1) {
  w.blasts.push({ x: bx, y: by, age: 0, r })
  puff(w, bx, by, 34, true)
  events.push({ type: 'boom', x: bx, y: by, r })
  for (const t of w.tanks) if (t.alive && t.id !== spare && Math.hypot(t.x - bx, t.y - by) < r + TANK_R * 0.4) kill(w, t, events, t.kind.boss ? bossHit : 1)
  for (const s of w.shells) if (!s.lob && Math.hypot(s.x - bx, s.y - by) < r) s.dead = true
  for (let y = Math.floor(by - r); y <= Math.floor(by + r); y += 1) {
    for (let x = Math.floor(bx - r); x <= Math.floor(bx + r); x += 1) {
      if (cellAt(w.grid, x, y) === SOFT && Math.hypot(x + 0.5 - bx, y + 0.5 - by) < r + 0.3) {
        w.grid[y][x] = EMPTY
        puff(w, x + 0.5, y + 0.5, 8)
      }
    }
  }
  for (const o of w.mines) if (!o.gone && Math.hypot(o.x - bx, o.y - by) < r) explode(w, o, events)
}

// A shell's next stretch: on through open floor, or off a wall (which wall
// is told by which square it came from)
function shellStep(grid, s, h) {
  const nx = s.x + s.vx * h, ny = s.y + s.vy * h
  const cx0 = Math.floor(s.x), cy0 = Math.floor(s.y), cx1 = Math.floor(nx), cy1 = Math.floor(ny)
  if (!stopsShell(grid, cx1, cy1)) { s.x = nx; s.y = ny; return false }
  let hx = cx1 !== cx0 && stopsShell(grid, cx1, cy0)
  let hy = cy1 !== cy0 && stopsShell(grid, cx0, cy1)
  if (!hx && !hy) { hx = cx1 !== cx0; hy = cy1 !== cy0 }
  if (hx) s.vx = -s.vx
  if (hy) s.vy = -s.vy
  return true
}

// Where a shell fired from a tank at an angle would go, and the first tank
// it would meet (with how far it went to get there)
export function traceShot(w, t, angle, bounces = t.kind.bounces, upTo = 46) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const p = { x: t.x + c * 0.5, y: t.y + s * 0.5, vx: c, vy: s }
  const path = [{ x: p.x, y: p.y }]
  if (stopsShell(w.grid, Math.floor(p.x), Math.floor(p.y))) return { tank: null, len: 0, path }
  let left = bounces, len = 0
  const h = 0.1
  while (len < upTo) {
    if (shellStep(w.grid, p, h)) {
      path.push({ x: p.x, y: p.y })
      if (left <= 0) return { tank: null, len, path }
      left -= 1
      len += h
      continue
    }
    len += h
    for (const u of w.tanks) {
      if (!u.alive || (u === t && len < 0.9)) continue
      if (Math.hypot(u.x - p.x, u.y - p.y) < TANK_R + SHELL_R) { path.push({ x: p.x, y: p.y }); return { tank: u, len, path } }
    }
  }
  path.push({ x: p.x, y: p.y })
  return { tank: null, len, path }
}

// --- the enemies' minds --------------------------------------------------

// where you will be when an artillery shell fired now gets there (half way
// there: you might yet turn, and its burst is wide)
function leadFor(t, P) {
  const d = Math.hypot(P.x - t.x, P.y - t.y)
  const time = (d / t.kind.shellSpeed) * 0.5
  return { x: P.x + P.vx * time, y: P.y + P.vy * time }
}

function chooseAim(w, t, P) {
  const k = t.kind
  if (!P || !P.alive) return t.turret + 0.8
  const direct = Math.atan2(P.y - t.y, P.x - t.x)
  if (k.aim === 'lob') { const at = leadFor(t, P); return Math.atan2(at.y - t.y, at.x - t.x) }
  if (k.aim === 'lead') {
    const time = Math.hypot(P.x - t.x, P.y - t.y) / k.shellSpeed
    return Math.atan2(P.y + P.vy * time * 0.85 - t.y, P.x + P.vx * time * 0.85 - t.x)
  }
  if (k.aim === 'bank') {
    if (traceShot(w, t, direct, 0).tank === P) return direct
    let best = null
    for (let i = 0; i < 90; i += 1) {
      const a = (i / 90) * Math.PI * 2
      const r = traceShot(w, t, a)
      if (r.tank === P && (!best || r.len < best.len)) best = { a, len: r.len }
    }
    if (best) return best.a
  }
  return direct
}

// What is coming at a tank: shells about to pass close, and mines near it.
// Each shell is weighed once, as it is first seen: whether this tank notices
// it is down to how good it is at getting out of the way.
function danger(w, t) {
  let ax = 0, ay = 0
  for (const s of w.shells) {
    // (one coming down: away from where it lands, if near it)
    if (s.lob && s.owner !== t.id) {
      const d = Math.hypot(t.x - s.tx, t.y - s.ty)
      if (d <= (s.r ?? LOB_R) + 0.6 && d > 0.001) {
        if (!t.ai.seen.has(s.id)) t.ai.seen.set(s.id, Math.random() < t.kind.dodge * 0.6)
        if (t.ai.seen.get(s.id)) { ax += ((t.x - s.tx) / d) * 1.5; ay += ((t.y - s.ty) / d) * 1.5 }
        continue
      }
    }
    if (s.owner === t.id && s.age < 0.4) continue
    // (one that sees ahead, `foresee` seconds: a shell followed on round the
    // walls it will come off, and got out of the way of where it will pass
    // after them — the boss, which others caught off a wall every time,
    // seeing a banked shell only once it had turned to it, too late for
    // anything as slow)
    if (t.kind.foresee && !s.lob && s.owner !== t.id) {
      const way = cornered(w, s, t, t.kind.foresee)
      if (way) {
        const key = `b${s.id}`
        if (!t.ai.seen.has(key)) t.ai.seen.set(key, Math.random() < (t.kind.bankDodge ?? t.kind.dodge))
        if (t.ai.seen.get(key)) { ax += way.x * 1.3; ay += way.y * 1.3; continue }
      }
    }
    const px = t.x - s.x, py = t.y - s.y
    const vv = s.vx * s.vx + s.vy * s.vy
    const tc = (px * s.vx + py * s.vy) / vv
    if (tc < 0 || tc > 0.9) continue
    const cx = s.x + s.vx * tc, cy = s.y + s.vy * tc
    const d = Math.hypot(t.x - cx, t.y - cy)
    if (d > 0.85) continue
    if (!t.ai.seen.has(s.id)) t.ai.seen.set(s.id, Math.random() < t.kind.dodge)
    if (!t.ai.seen.get(s.id)) continue
    if (d < 0.02) { ax += -s.vy; ay += s.vx } else { ax += (t.x - cx) / d; ay += (t.y - cy) / d }
  }
  for (const m of w.mines) {
    const d = Math.hypot(t.x - m.x, t.y - m.y)
    if (d < BLAST_R + 0.4 && d > 0.001) { ax += ((t.x - m.x) / d) * 1.2; ay += ((t.y - m.y) / d) * 1.2 }
  }
  const len = Math.hypot(ax, ay)
  return len > 0.01 ? { x: ax / len, y: ay / len } : null
}

// Where a shell will pass a tank after coming off a wall, within `ahead`
// seconds (none: it does not, or it will on the way it is going now, which
// danger() sees for itself): the way out of its line there, sideways to it
function cornered(w, s, t, ahead) {
  const p = { x: s.x, y: s.y, vx: s.vx, vy: s.vy }
  let left = s.left, turned = false
  const h = 0.02
  for (let tt = 0; tt < ahead; tt += h) {
    if (shellStep(w.grid, p, h)) {
      if (left <= 0) return null
      left -= 1
      turned = true
      continue
    }
    if (!turned) continue
    const d = Math.hypot(t.x - p.x, t.y - p.y)
    if (d > 0.85) continue
    // sideways from the line it comes in on, the side the tank is already on
    const sp = Math.hypot(p.vx, p.vy)
    const side = ((t.x - p.x) * p.vy - (t.y - p.y) * p.vx) / sp
    const sg = side >= 0 ? 1 : -1
    return { x: (p.vy / sp) * sg, y: (-p.vx / sp) * sg }
  }
  return null
}

// a wise enemy against your artillery: rushing in on you
const rushing = (t, P) => !!(t.kind.wise && P?.alive && P.kind.lob)

function pickGoal(w, t, P) {
  const k = t.kind, cx = Math.floor(t.x), cy = Math.floor(t.y)
  const rush = rushing(t, P)
  const { dist, prev } = bfs(w.grid, cx, cy)
  const ok = []
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (dist[y][x] <= 0) continue
      if (w.mines.some((m) => Math.hypot(m.x - x - 0.5, m.y - y - 0.5) < BLAST_R + 0.6)) continue
      if (rush) {
        // (right up close, where a shell lobbed at it would catch you too)
        const d = Math.hypot(P.x - x - 0.5, P.y - y - 0.5)
        if (d < 0.9 || d > 2.2) continue
      } else if (k.chase && P?.alive) {
        const d = Math.hypot(P.x - x - 0.5, P.y - y - 0.5)
        if (d < 2.5 || d > 5.5) continue
      } else if (dist[y][x] > (k.wander || 4)) continue
      ok.push([x, y])
    }
  }
  t.ai.path = []
  if (!ok.length) return
  // (rushing: the nearest of them by the way there, not one at random, so it
  // keeps to one way round)
  let [x, y] = rush ? ok.reduce((a, b) => (dist[b[1]][b[0]] < dist[a[1]][a[0]] ? b : a)) : ok[Math.floor(Math.random() * ok.length)]
  const path = []
  while (x !== cx || y !== cy) { path.unshift({ x: x + 0.5, y: y + 0.5 }); [x, y] = prev[y][x] }
  t.ai.path = path
}

function think(w, t, P, dt, events) {
  const k = t.kind, ai = t.ai
  // the turret: round to where it means to shoot
  ai.aim -= dt
  if (ai.aim <= 0) { ai.aim = k.aim === 'bank' ? 0.3 : 0.12; ai.want = chooseAim(w, t, P) }
  const turn = wrap(ai.want - t.turret)
  t.turret += Math.sign(turn) * Math.min(Math.abs(turn), k.turn * dt)
  // (artillery: lobbed at where you will be when it comes down, walls or
  // no walls, once you are in its reach and it is turned your way)
  if (k.lob) {
    if (P?.alive && t.cool <= 0 && hasShell(w, t) && Math.abs(turn) < 0.12) {
      const at = leadFor(t, P)
      if (Math.hypot(at.x - t.x, at.y - t.y) <= k.range + 0.5) fire(w, t, t.turret, events, { x: at.x + randn() * k.jitter, y: at.y + randn() * k.jitter })
      else t.cool = 0.3
    }
  }
  // and fires when its shot would find you, and not one of its own
  else if (P?.alive && t.cool <= 0 && !t.hot && shellsOf(w, t) < k.maxShells) {
    const hit = traceShot(w, t, t.turret).tank
    if (hit === P) fire(w, t, t.turret + randn() * k.jitter, events)
    else t.cool = 0.1
  }
  // a sapper leaves a mine behind now and then, away from you, and goes
  if (k.mines) {
    ai.mineT -= dt
    if (ai.mineT <= 0) {
      ai.mineT = rand(1.8, 4.5)
      if (minesOf(w, t) < k.mines && (!P || Math.hypot(P.x - t.x, P.y - t.y) > 2.5)) { layMine(w, t, events); ai.path = [] }
    }
  }
  if (!k.speed) { t.vx = 0; t.vy = 0; return }
  const away = danger(w, t)
  if (away) { t.vx = away.x * k.speed * 1.15; t.vy = away.y * k.speed * 1.15; ai.path = []; return }
  // somewhere to go, and the way there
  ai.think -= dt
  ai.stuck += dt
  if (ai.stuck > 1) {
    if (Math.hypot(t.x - ai.was.x, t.y - ai.was.y) < 0.1) ai.path = []
    ai.stuck = 0; ai.was = { x: t.x, y: t.y }
  }
  const rush = rushing(t, P)
  if (!ai.path.length || ai.think <= 0) { ai.think = rush ? rand(0.6, 1.2) : rand(2, 5); pickGoal(w, t, P) }
  const to = ai.path[0]
  if (!to) { t.vx = 0; t.vy = 0; return }
  const dx = to.x - t.x, dy = to.y - t.y, d = Math.hypot(dx, dy)
  if (d < 0.18) { ai.path.shift(); return }
  const sp = k.speed * (rush ? 1.4 : 1)
  t.vx = (dx / d) * sp; t.vy = (dy / d) * sp
}

// --- a step of the game ----------------------------------------------------

function pushOut(w, t) {
  for (let pass = 0; pass < 2; pass += 1) {
    for (let cy = Math.floor(t.y - TANK_R); cy <= Math.floor(t.y + TANK_R); cy += 1) {
      for (let cx = Math.floor(t.x - TANK_R); cx <= Math.floor(t.x + TANK_R); cx += 1) {
        if (!stopsTank(w.grid, cx, cy)) continue
        const nx = Math.max(cx, Math.min(cx + 1, t.x)), ny = Math.max(cy, Math.min(cy + 1, t.y))
        const dx = t.x - nx, dy = t.y - ny, d = Math.hypot(dx, dy)
        if (d >= TANK_R) continue
        if (d < 1e-6) { t.x = cx + 0.5 + Math.sign(t.x - cx - 0.5 || 1) * (0.5 + TANK_R); continue }
        t.x += (dx / d) * (TANK_R - d); t.y += (dy / d) * (TANK_R - d)
      }
    }
  }
}

// One tank driven on its own for a moment, as step() drives it: what a screen
// playing one against one does with its own tank between the server's
// states, so it answers the keys at once (the server's word still final)
export function drive(w, t, move, dt) {
  const len = Math.hypot(move.x, move.y)
  const sp = t.kind.speed * Math.min(1, len)
  t.vx = len > 0.05 ? (move.x / len) * sp : 0
  t.vy = len > 0.05 ? (move.y / len) * sp : 0
  const x0 = t.x, y0 = t.y
  t.x += t.vx * dt; t.y += t.vy * dt
  pushOut(w, t)
  for (const o of w.tanks) {
    if (o.id === t.id || !o.alive) continue  // (itself, or the copy of it being driven)
    const dx = t.x - o.x, dy = t.y - o.y, d = Math.hypot(dx, dy)
    if (d >= TANK_R * 2 || d < 1e-6) continue
    t.x += (dx / d) * (TANK_R * 2 - d); t.y += (dy / d) * (TANK_R * 2 - d)
    pushOut(w, t)
  }
  if (Math.hypot(t.x - x0, t.y - y0) > 0.0005) {
    let want = Math.atan2(t.vy, t.vx)
    if (Math.abs(wrap(want - t.body)) > Math.PI / 2) want += Math.PI
    const turn = wrap(want - t.body)
    t.body += Math.sign(turn) * Math.min(Math.abs(turn), 9 * dt)
  }
}

// input: { move: {x, y}, aim: {x, y} | null, fire, mine } for your tank;
// or, with two people playing (versus), { byTank: { [id]: that } }, one
// for each of their tanks (a tank with none stands still)
export function step(w, dt, input) {
  const events = []
  w.t += dt
  const people = w.tanks.filter((t) => t.player)
  const P = people[0]
  for (const t of w.tanks) if (t.alive) t.cool -= dt
  // barrels that heat as they fire cooling again (overheated, faster, and
  // ready again only once quite cold)
  for (const t of w.tanks) {
    if (!t.alive || !t.kind.heat || !t.heat) continue
    t.heat = Math.max(0, t.heat - (t.hot ? t.kind.coolHot : t.kind.cool) * dt)
    if (t.hot && t.heat <= 0) { t.hot = false; events.push({ type: 'cooled', tank: t }) }
  }
  for (const T of people) {
    if (!T.alive) continue
    const said = input.byTank ? input.byTank[T.id] : input
    if (!said) { T.vx = 0; T.vy = 0; continue }
    const m = said.move, len = Math.hypot(m.x, m.y)
    const sp = T.kind.speed * Math.min(1, len)
    T.vx = len > 0.05 ? (m.x / len) * sp : 0
    T.vy = len > 0.05 ? (m.y / len) * sp : 0
    if (said.aim) T.turret = Math.atan2(said.aim.y - T.y, said.aim.x - T.x)
    if (said.fire && T.cool <= 0 && !T.hot && hasShell(w, T)) fire(w, T, T.turret, events, said.aim)
    if (said.mine && minesOf(w, T) < T.kind.mines) layMine(w, T, events)
  }
  for (const t of w.tanks) if (t.alive && !t.player) think(w, t, P, dt, events)

  // the tanks drive, the body turning to the way it goes (either end
  // first: a tank backs up as readily as it goes forward)
  for (const t of w.tanks) {
    if (!t.alive) continue
    const x0 = t.x, y0 = t.y
    t.x += t.vx * dt; t.y += t.vy * dt
    pushOut(w, t)
    const moved = Math.hypot(t.x - x0, t.y - y0)
    if (moved > 0.0005) {
      let want = Math.atan2(t.vy, t.vx)
      if (Math.abs(wrap(want - t.body)) > Math.PI / 2) want += Math.PI
      const turn = wrap(want - t.body)
      t.body += Math.sign(turn) * Math.min(Math.abs(turn), 9 * dt)
      t.travel += moved
      if (t.travel - t.mark > LAST_MARK) {
        t.mark = t.travel
        w.marks.push({ x: t.x, y: t.y, a: t.body, t: w.t })
        if (w.marks.length > 900) w.marks.shift()
      }
    }
  }
  // tanks do not drive through each other
  for (let i = 0; i < w.tanks.length; i += 1) {
    const a = w.tanks[i]
    if (!a.alive) continue
    for (let j = i + 1; j < w.tanks.length; j += 1) {
      const b = w.tanks[j]
      if (!b.alive) continue
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy)
      if (d >= TANK_R * 2 || d < 1e-6) continue
      const push = (TANK_R * 2 - d) / 2
      a.x -= (dx / d) * push; a.y -= (dy / d) * push
      b.x += (dx / d) * push; b.y += (dy / d) * push
      pushOut(w, a); pushOut(w, b)
    }
  }

  // the shells, in short steps so none passes through a wall or a tank
  for (const s of w.shells) {
    if (s.dead) continue
    s.age += dt
    // (one lobbed: on over everything, rising and falling, to burst where it
    // comes down)
    if (s.lob) {
      const p = Math.min(1, s.age / s.dur)
      s.x = s.x0 + (s.tx - s.x0) * p; s.y = s.y0 + (s.ty - s.y0) * p; s.z = 4 * s.h * p * (1 - p)
      if (p >= 1) { s.dead = true; burst(w, s.tx, s.ty, s.r ?? LOB_R, events, s.owner, s.bossHit) }
      continue
    }
    const speed = Math.hypot(s.vx, s.vy)
    const n = Math.max(1, Math.ceil((speed * dt) / 0.05)), h = dt / n
    for (let k = 0; k < n && !s.dead; k += 1) {
      if (shellStep(w.grid, s, h)) {
        if (s.left <= 0) { s.dead = true; puff(w, s.x, s.y, 5); break }
        s.left -= 1
        events.push({ type: 'bounce' })
      }
      for (const t of w.tanks) {
        if (!t.alive || (t.id === s.owner && s.age < 0.12)) continue
        if (Math.hypot(t.x - s.x, t.y - s.y) < TANK_R + SHELL_R) { s.dead = true; kill(w, t, events, t.kind.boss ? s.bossHit || 1 : 1); break }
      }
      for (const m of w.mines) {
        if (!m.gone && !s.dead && Math.hypot(m.x - s.x, m.y - s.y) < 0.3) { s.dead = true; explode(w, m, events) }
      }
    }
    if (!s.dead && Math.random() < 0.7) w.smoke.push({ x: s.x, y: s.y, age: 0 })
  }
  // shells meeting shells
  for (let i = 0; i < w.shells.length; i += 1) {
    const a = w.shells[i]
    if (a.dead) continue
    for (let j = i + 1; j < w.shells.length; j += 1) {
      const b = w.shells[j]
      if (b.dead || a.lob || b.lob) continue
      // (each loses one of what it can take, `tough`, a missile of the
      // rocket tank's two, and goes on if it has any left; the same two not
      // counted again as they pass through each other)
      if (a.met === b.id || b.met === a.id) continue
      if (Math.hypot(a.x - b.x, a.y - b.y) < SHELL_R * 2.4) {
        for (const [s, o] of [[a, b], [b, a]]) { s.tough = (s.tough || 1) - 1; s.met = o.id; if (s.tough <= 0) s.dead = true }
        puff(w, (a.x + b.x) / 2, (a.y + b.y) / 2, 8); events.push({ type: 'clink', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
        if (a.dead) break
      }
    }
  }
  w.shells = w.shells.filter((s) => !s.dead)

  // the mines: set off by time, or by a tank coming near (the one that
  // laid it only once it has had time to get away)
  for (const m of w.mines) {
    if (m.gone) continue
    m.age += dt
    if (m.age > MINE_FUSE) { explode(w, m, events); continue }
    if (m.age < MINE_ARM) continue
    for (const t of w.tanks) {
      if (!t.alive || (t.id === m.owner && m.age < 3)) continue
      if (Math.hypot(t.x - m.x, t.y - m.y) < MINE_TRIGGER) { explode(w, m, events); break }
    }
  }
  w.mines = w.mines.filter((m) => !m.gone)

  settle(w, dt)
  return events
}

// What is left in the air (blasts, bits and smoke) let fade; a step of its
// own for a screen that draws a game run somewhere else (versus)
export function settle(w, dt) {
  for (const b of w.blasts) b.age += dt
  w.blasts = w.blasts.filter((b) => b.age < 0.6)
  for (const b of w.bits) { b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.94; b.vy *= 0.94 }
  w.bits = w.bits.filter((b) => b.age < b.life)
  for (const p of w.smoke) p.age += dt
  w.smoke = w.smoke.filter((p) => p.age < 0.45)
}

// A round over: every shell still out bursts where it is, and nothing more is
// stepped (the tanks and mines stand as they are) while what is in the air fades
export function stopShells(w) {
  for (const s of w.shells) puff(w, s.x, s.y, 5)
  w.shells = []
}

export const enemiesLeft = (w) => w.tanks.filter((t) => !t.player && t.alive).length
export const playerOf = (w) => w.tanks.find((t) => t.player)
export const mineFuse = MINE_FUSE

// --- one against one (versus) ----------------------------------------------
//
// Two people, each at their own computer, each with the tank they chose in
// the shop, one at each end of an arena the same both ways round. The game is
// run by the server (worker/src/tanks.js) with these same rules, and each
// screen draws what it is sent (TanksGame.jsx). One hit and a tank is gone;
// the one left standing takes the round, and the first to WIN_AT rounds the
// match.

export const WIN_AT = 5
// The ways to play online: one against one; two against one, the two on the
// left and the one on the right taking three hits to stop (`hp`, by seat);
// and every one for themselves, two to four of them. `teams` says whose side
// each seat is on (a round goes to the side with a tank still standing);
// `seats` how many there are, `least` how few a match can start with.
export const MODES = {
  '1v1': { name: '1 v 1', seats: 2, least: 2, teams: [0, 1] },
  '2v1': { name: '2 v 1', seats: 3, least: 3, teams: [0, 0, 1], hp: [1, 1, 3] },
  ffa: { name: 'Free-for-all', seats: 4, least: 2, teams: [0, 1, 2, 3] },
}
export const modeOf = (id) => MODES[id] || MODES['1v1']
// each player's tank (from the shop) as it is painted in a match: one that
// would look the same as another's before it in its other colour, or failing
// that in another of the site's
const SPARE_HUES = ['var(--hue-5)', 'var(--hue-6)', 'var(--hue-4)', 'var(--hue-2)', 'var(--hue-3)', 'var(--hue-1)']
export const sidesOf = (tanks) => {
  const used = []
  return tanks.map((id) => {
    const k = garageKind(id)
    const hue = [k.hue, k.alt, ...SPARE_HUES].find((h) => h && !used.includes(h)) || k.hue
    used.push(hue)
    return hue === k.hue ? k : { ...k, hue }
  })
}

// The arenas, each drawn as its left half: the right half is the left
// turned end to end, so neither side is ever better placed. 'P' where the
// tank on the left starts (the one on the right the same, mirrored).
const HALVES = [
  // Pillars: open ground, and blocks to get behind
  [
    '...........',
    '...........',
    '...........',
    '....##.....',
    '....##.....',
    '...........',
    '.........#.',
    '.P.......#.',
    '.........#.',
    '...........',
    '....##.....',
    '....##.....',
    '...........',
    '...........',
    '...........',
    '...........',
  ],
  // The Moat: holes down the middle to shoot across but not drive through
  [
    '...........',
    '...........',
    '..#........',
    '..#.....o..',
    '........o..',
    '........o..',
    '...##......',
    '.P.........',
    '...........',
    '...##......',
    '........o..',
    '........o..',
    '..#.....o..',
    '..#........',
    '...........',
    '...........',
  ],
  // Crates: a block in the middle, and crates either side a mine clears
  [
    '...........',
    '...........',
    '...###.....',
    '.........+.',
    '.........+.',
    '.........+.',
    '...........',
    '.P.......##',
    '.........##',
    '.........+.',
    '.........+.',
    '.........+.',
    '...........',
    '...###.....',
    '...........',
    '...........',
  ],
  // Bunkers: a wall round each end to bank shots off, holes between
  [
    '...........',
    '...........',
    '..#####....',
    '......#....',
    '......#....',
    '...........',
    '.......o...',
    '.P.....o...',
    '.......o...',
    '...........',
    '......#....',
    '......#....',
    '..#####....',
    '...........',
    '...........',
    '...........',
  ],
]
export const VERSUS = HALVES.map((half) => half.map((row) => row + [...row].reverse().join('').replace('P', 'Q')))

// A round of versus: the arena, and a tank for each seat, ids 1 up, each
// the tank its player brought from the shop. One against one, at 'P' and 'Q';
// two against one, the two above and below 'P' and the one at 'Q'; every one
// for themselves, out towards the corners (the first two opposite each
// other), each on the nearest open square to where it would be
export function newVersus(rows, brought = ['glass', 'glass'], mode = '1v1') {
  const M = modeOf(mode)
  const kinds = sidesOf(brought)
  const grid = []
  let P = null, Q = null
  rows.forEach((row, y) => {
    grid.push([...row].map((ch, x) => {
      if (ch === '#') return WALL
      if (ch === '+') return SOFT
      if (ch === 'o') return HOLE
      if (ch === 'P') P = { x, y }
      if (ch === 'Q') Q = { x, y }
      return EMPTY
    }))
  })
  const want = mode === '2v1'
    ? [{ x: P.x, y: P.y - 3 }, { x: P.x, y: P.y + 3 }, Q]
    : mode === 'ffa'
      ? [{ x: 1, y: 1 }, { x: COLS - 2, y: ROWS - 2 }, { x: COLS - 2, y: 1 }, { x: 1, y: ROWS - 2 }]
      : [P, Q]
  const taken = new Set()
  const spots = brought.map((_, seat) => {
    const s = openNear(grid, want[seat], taken)
    taken.add(s.y * COLS + s.x)
    return { x: s.x + 0.5, y: s.y + 0.5 }
  })
  const tanks = spots.map((p, side) => {
    const face = Math.atan2(ROWS / 2 - p.y, COLS / 2 - p.x)
    // (facing the middle: straight across for the two ends of one against one)
    const body = mode === 'ffa' ? face : p.x < COLS / 2 ? 0 : Math.PI
    // (the hits it takes: the one alone's three, two against one, or its own,
    // the minigun's two, whichever is more)
    const hp = Math.max(M.hp?.[side] || 1, kinds[side].hp || 1)
    return {
      id: side + 1, side, team: M.teams[side], si: side, type: 'player', kind: kinds[side], player: true,
      x: p.x, y: p.y, vx: 0, vy: 0, body, turret: body, alive: true, hp, maxHp: hp,
      cool: 0, travel: 0, mark: 0,
    }
  })
  return { grid, tanks, shells: [], mines: [], blasts: [], marks: [], scorch: [], bits: [], smoke: [], t: 0, next: 1, down: new Set() }
}
// the open square nearest one (and not one of `taken`), with open floor round it
function openNear(grid, at, taken) {
  const ok = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && grid[y][x] === EMPTY
  const roomy = (x, y) => ok(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => ok(x + dx, y + dy)).length >= 3
  let best = null, bestD = Infinity
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (!roomy(x, y) || taken.has(y * COLS + x)) continue
      const d = Math.hypot(x - at.x, y - at.y)
      if (d < bestD) { best = { x, y }; bestD = d }
    }
  }
  return best || at
}
// the sides (`team`s) with a tank still standing
export const sidesStanding = (w) => [...new Set(w.tanks.filter((t) => t.alive).map((t) => t.team ?? t.side))]

// a blast where a tank was hit or a mine went off, as the rules leave it (for
// a screen that only hears of it)
export function blastAt(w, x, y, r, hue) {
  w.blasts.push({ x, y, age: 0, r })
  if (hue) w.scorch.push({ x, y, r: 0.55, hue })
  puff(w, x, y, hue ? 26 : 34, true)
}
