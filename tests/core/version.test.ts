import { describe, expect, it } from 'vitest';
import { VERSION_SCHEMA } from '../../src/core/version';

describe('échafaudage', () => {
  it('expose une version de schéma', () => {
    expect(VERSION_SCHEMA).toBe(1);
  });
});
