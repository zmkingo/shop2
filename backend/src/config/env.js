import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 3000),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  mysql: {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'shop2',
  },
  pay: {
    baseUrl: process.env.PAY_BASE_URL || 'http://pay1.kingo.icu/submit.php',
    mchId: process.env.PAY_MCH_ID || '',
    key: process.env.PAY_KEY || '',
    notifyUrl: process.env.PAY_NOTIFY_URL || '',
    returnUrl: process.env.PAY_RETURN_URL || '',
    queryUrl: process.env.PAY_QUERY_URL || '',
    queryMethod: process.env.PAY_QUERY_METHOD || 'GET',
    reconcileEnabled: String(process.env.PAY_RECONCILE_ENABLED || 'true').toLowerCase() === 'true',
    reconcileIntervalMs: Number(process.env.PAY_RECONCILE_INTERVAL_MS || 60000),
    reconcileBatch: Number(process.env.PAY_RECONCILE_BATCH || 20),
  },
  cardAesSecret: process.env.CARD_AES_SECRET || '',
};
