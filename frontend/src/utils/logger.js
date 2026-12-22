/**
 * Logger terpusat yang hanya mencetak log diagnostik saat mode development (__DEV__).
 * Mencegah kebocoran URL internal, payload, atau stack trace di production build.
 */

const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

export const logger = {
  log: (...args) => {
    if (isDev) {
      console.log(...args);
    }
  },
  warn: (...args) => {
    if (isDev) {
      console.warn(...args);
    }
  },
  error: (...args) => {
    if (isDev) {
      console.error(...args);
    }
  },
};

export default logger;
