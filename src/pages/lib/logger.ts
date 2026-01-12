// Production-safe logger - no console output in production
const isDev = process.env.NODE_ENV === 'development';
export const logger = {
  log: (...args: any[]) => isDev && 
};