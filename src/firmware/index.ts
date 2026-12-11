/**
 * The secret firmwares' content: the lazy chunk, loaded at the first screw
 * turn, from the keyboard "Open the case" key, or at startup once unlocked
 * (spec/extras.md → Loading). The engine itself is in the main bundle.
 */
import type { Firmware, FirmwareId } from './engine.ts';
import { hacker } from './hacker.ts';
import { painter } from './painter.ts';
import { quest } from './quest.ts';
import { service } from './service.ts';

export const FIRMWARES: Readonly<Record<FirmwareId, Firmware>> = {
  service,
  quest,
  hacker,
  painter,
};
