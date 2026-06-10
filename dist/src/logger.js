import pino from 'pino';
export const appLogger = pino({
    level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
    base: {
        service: 'application-tracker-backend',
    },
    timestamp: pino.stdTimeFunctions.isoTime,
});
