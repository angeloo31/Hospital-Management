import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db';
import logger from './config/logger';
import authRoutes from './routes/authRoutes';
import patientRoutes from './routes/patientRoutes';
import rdvRoutes from './routes/rdvRoutes';
import consultationRoutes from './routes/consultationRoutes';
import userRoutes from './routes/userRoutes';
import serviceRoutes from './routes/serviceRoutes';
import optionRoutes from './routes/optionRoutes';
import auditRoutes from './routes/auditRoutes';
import ordonnanceRoutes from './routes/ordonnanceRoutes';
import adminRoutes from './routes/adminRoutes';
import documentRoutes from './routes/documentRoutes';
import analyseRequestRoutes from './routes/analyseRequestRoutes';
import hospitalizationRoutes from './routes/hospitalizationRoutes';
import onCallRoutes from './routes/onCallRoutes';
import rdvSmartRoutes from './routes/rdvSmartRoutes';
import { errorHandler, notFound } from './middlewares/errorHandler';
import './models'; // Register all models

const app = express();
const PORT = process.env.PORT || 5005;

// Connect to MongoDB
connectDB();

// Security middleware
app.use(helmet());

// CORS
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Global rate limiter
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
  max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Static folder for uploads
app.use('/uploads', express.static('uploads'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/rdv', rdvRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/options', optionRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/ordonnances', ordonnanceRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/analyse-requests', analyseRequestRoutes);
app.use('/api/hospitalizations', hospitalizationRoutes);
app.use('/api/on-call', onCallRoutes);
app.use('/api/rdv-smart', rdvSmartRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`🏥 Hospital Management Backend running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
