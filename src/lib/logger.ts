// Production-safe logger - no console output in production
const isDev = import.meta.env.DEV;

export const logger = {
  log: (...args: any[]) => isDev && console.log(...args),
  warn: (...args: any[]) => console.warn(...args),
  error: (...args: any[]) => console.error(...args),
  info: (...args: any[]) => isDev && console.info(...args),
  debug: (...args: any[]) => isDev && console.debug(...args)
};