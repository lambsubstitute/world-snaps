// One builder per stop: the landmark, its surroundings and local props.
// ctx.g = cell group (always visible), ctx.far = shown when within one stop,
// ctx.farOwn = shown only in this stop. Coordinates are cell-local.
//
// Flat heights, so nothing flickers: water -0.20, lawns that widen the view from
// one stop only (farOwn) -0.16, lawns and plazas -0.12, paths and pools -0.06,
// anything flat inside a cell 0.07 or more. Flat areas at one height never overlap.
import { ROW0 } from './landmark-row0.js';
import { ROW1 } from './landmark-row1.js';
import { ROW2 } from './landmark-row2.js';

export const LANDMARKS = { ...ROW0, ...ROW1, ...ROW2 };
