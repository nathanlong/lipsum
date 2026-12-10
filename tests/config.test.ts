import { describe, expect, it } from 'vitest';
import config, { BASE } from '../vite.config.ts';

describe('vite config', () => {
  it('serves from the /lipsum/ base path', () => {
    expect(BASE).toBe('/lipsum/');
    expect(config).toMatchObject({ base: '/lipsum/' });
  });
});
