function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Add it to .env.local`,
    );
  }
  return value;
}

export const env = {
  MONGODB_URI: requireEnv("MONGODB_URI"),
};
