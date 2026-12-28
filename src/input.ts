/** What the keyboard and the body both send to the game. */
export type InputEvent =
  | { type: 'flap'; strength: number }
  | { type: 'poo' }
  | { type: 'sink'; on: boolean };
