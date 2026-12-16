export interface EnvironmentVariables {
  DATABASE_URL: string;
  PORT: number;
}

const DEFAULT_PORT = 3000;

/**
 * Checks the environment once, at startup. Error messages name the variable
 * but never include its value, because values can contain credentials.
 */
export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> & EnvironmentVariables {
  const errors: string[] = [];

  const databaseUrl = config.DATABASE_URL;
  if (typeof databaseUrl !== 'string' || databaseUrl.trim() === '') {
    errors.push('DATABASE_URL is required');
  } else if (!isPostgresUrl(databaseUrl)) {
    errors.push(
      'DATABASE_URL must look like postgresql://USER:PASSWORD@HOST:PORT/DATABASE',
    );
  }

  const rawPort = config.PORT;
  const port =
    rawPort === undefined || rawPort === '' ? DEFAULT_PORT : Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push('PORT must be a whole number between 1 and 65535');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment variables: ${errors.join('; ')}`);
  }

  return { ...config, DATABASE_URL: databaseUrl as string, PORT: port };
}

function isPostgresUrl(value: string): boolean {
  if (!URL.canParse(value)) {
    return false;
  }
  const { protocol, hostname, pathname } = new URL(value);
  return (
    (protocol === 'postgresql:' || protocol === 'postgres:') &&
    hostname !== '' &&
    pathname.length > 1
  );
}
