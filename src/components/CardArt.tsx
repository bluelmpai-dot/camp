import { ShapeScene, type Block, type Shape } from './ShapeRange'

const COLUMNS = 4
const ROWS = 2

const SHAPE_LETTER: Record<string, Shape> = {
  s: 'square',
  c: 'circle',
  r: 'rise',
  f: 'fall',
  h: 'hill',
  g: 'gem',
  l: 'leaf',
}

/** Only the two cards with room to spare get a picture. A shape letter and its colour (1–5) per cell, `..` for a gap, `/` between rows. */
const PICTURES: Record<'sched' | 'account', string> = {
  sched: 'c1 .. r2 f2 / h5 h3 s1 s5',
  account: 'c1 .. c3 .. / h5 s2 h2 g1',
}

const parse = (picture: string): Block[] =>
  picture
    .split(' / ')
    .flatMap((line, row) =>
      line.split(' ').flatMap((cell, column): Block[] => (cell === '..' ? [] : [[column, row, SHAPE_LETTER[cell[0]], Number(cell[1])]])),
    )

/** Decoration in a card, built from the same shapes as the page's own scene. */
export function CardArt({ card }: { readonly card: keyof typeof PICTURES }) {
  return <ShapeScene className="card-art" columns={COLUMNS} rows={ROWS} blocks={parse(PICTURES[card])} />
}
