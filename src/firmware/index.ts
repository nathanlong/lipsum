/**
 * The secret firmwares' content: the lazy chunk, loaded at the first screw
 * turn, from the keyboard "Open the case" key, or at startup once unlocked
 * (spec/extras.md → Loading). The engine itself is in the main bundle.
 */
import type { DataVoice } from '../data/generators.ts';
import { hackerData } from './data/hacker.ts';
import { painterData } from './data/painter.ts';
import { questData } from './data/quest.ts';
import { serviceData } from './data/service.ts';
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

/** Each firmware's Data panel voice (spec/data.md → Firmware voices). */
export const DATA_VOICES: Readonly<Record<FirmwareId, DataVoice>> = {
  service: serviceData,
  quest: questData,
  hacker: hackerData,
  painter: painterData,
};
