// The ten story missions in order.
import { ATO1 } from './ato1.ts';
import { ATO2 } from './ato2.ts';
import { ATO3 } from './ato3.ts';
import type { Def } from './run.ts';
export const MISSIONS: Def[] = [...ATO1, ...ATO2, ...ATO3];
