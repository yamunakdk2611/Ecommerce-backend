import { validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  const DATABASE_URL = 'postgresql://user:secret@localhost:5432/test_db';

  it('accepts valid values and converts PORT to a number', () => {
    expect(validateEnv({ DATABASE_URL, PORT: '4000' })).toEqual({
      DATABASE_URL,
      PORT: 4000,
    });
  });

  it('defaults PORT to 3000', () => {
    expect(validateEnv({ DATABASE_URL }).PORT).toBe(3000);
  });

  it.each([undefined, '', '   '])(
    'rejects missing DATABASE_URL (%j)',
    (url) => {
      expect(() => validateEnv({ DATABASE_URL: url })).toThrow(
        'DATABASE_URL is required',
      );
    },
  );

  it.each(['abc', '0', '65536', '30.5'])('rejects PORT %s', (PORT) => {
    expect(() => validateEnv({ DATABASE_URL, PORT })).toThrow('PORT must be');
  });

  it('rejects a non-PostgreSQL URL without revealing its value', () => {
    const url = 'mysql://user:secret@localhost:3306/test_db';

    expect(() => validateEnv({ DATABASE_URL: url })).toThrow(
      /^(?!.*secret).*DATABASE_URL must look like/,
    );
  });
});
