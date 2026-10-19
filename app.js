import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import compression from 'compression';

import reviewRouter from './routes.js';
import globalErrorHandler from './errorController.js';

const app = express();

app.use((req, res, next) => {
  next();
});

app.use(express.json());
app.use(express.json());
app.use(helmet());
app.use(morgan('dev'));
app.use(compression());

app.use('/api/v1/reviews', reviewRouter);

app.use(globalErrorHandler);

app.get('/', (req, res) => {
  res.json({
    message: 'Review Service is running',
  });
});

export default app;
