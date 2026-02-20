import express from 'express';
import cors from 'cors';
import path from 'path';
import { env } from './config/env.js';
import { ensureSchemaCompat } from './config/db.js';
import catalogRoutes from './routes/catalogRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors({ origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/api/catalog', catalogRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function bootstrap() {
  try {
    await ensureSchemaCompat();
    app.listen(env.port, () => {
      console.log(`server running at http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[BOOTSTRAP] 启动失败：', err.message);
    console.error(
      '[BOOTSTRAP] 请执行迁移：mysql -u shop -p -D <你的库名> < /Users/zhemu/Desktop/Project/shop2/database/migration.add-product-sort.sql',
    );
    process.exit(1);
  }
}

bootstrap();
