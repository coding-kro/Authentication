import express from 'express';
import morgan from 'morgan';
import { router as authRoutes } from './routes/auth.routes.js';
import cookieParser from 'cookie-parser';

export const app = express();

app.use(express.json());
app.use(morgan('dev'));
app.use(cookieParser());

app.use('/api/auth', authRoutes);
