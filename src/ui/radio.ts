import { STATIONS } from '../audio/stations.ts';
import { tr, type Txt } from '../core/i18n.ts';
import { button, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';
import './radio.css';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export const RADIO = T('Rádio', 'Radio', 'Radio');
const OFF = T('Rádio desligado', 'Radio off', 'Radio apagada');
const DIAL: Record<string, [string, string]> = {
  maresia: ['94,3', '#72e3ce'], batida: ['96,7', '#ff9367'], sertao: ['98,1', '#ffcb56'],
  dub: ['100,5', '#a7d779'], folia: ['101,9', '#ff97b5'], estrada: ['105,7', '#9ac9fe'],
};

/** The preset also applies to the next vehicle when the player is on foot. */
export function radioPanel(H: Hud): HTMLElement {
  const g = H.g, audio = g.audio;
  const panel = h('div', 'sintonia', h('p', '', tr(T('Escolha a rádio que vai tocar no veículo.', 'Choose which station plays in the vehicle.', 'Elige la emisora que sonará en el vehículo.'))));
  const preset = (i: number) => {
    const station = STATIONS[i], selected = audio?.station === i;
    const [fm, cor] = station ? DIAL[station.id] : ['', '#bdd1cd'];
    const name = station?.name ?? tr(OFF);
    const logo = station ? h('span', 'dial', h('b', '', fm), h('small', '', 'FM')) : h('span', 'dial off', icon('radio'));
    const label = h('span', 'faixa', h('b', '', name), station && h('small', '', tr(station.tag)));
    const b = button(logo, () => {
      if (!audio) return;
      audio.selectStation(i);
      H.pages.clear();
      // In a vehicle the mixer announces the station and current song.
      if (!audio.radioAvailable || selected) {
        H.toast(name, station ? tr(station.tag) : '', 'radio');
      }
    }, 'emissora');
    b.style.setProperty('--fm', cor);
    b.append(label, h('span', 'sintonizada', selected ? '✓' : ''));
    b.setAttribute('aria-pressed', String(selected)); b.disabled = !audio;
    panel.append(b);
  };
  STATIONS.forEach((_, i) => preset(i)); preset(-1);
  return panel;
}
