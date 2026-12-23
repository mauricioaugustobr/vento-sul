import { describe } from 'vitest';
import { story } from './historia.ts';
describe('activities', () => story(['entregas', 'taxi', 'corrida_orla', 'corrida_centro', 'corrida_serra']));
