/** Central place for runtime configuration (read from environment variables). */
export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
  dbFile: process.env.DB_FILE ?? 'data/tickets.db',
};
