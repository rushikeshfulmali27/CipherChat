const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const blockchain = require('./blockchain/Blockchain');
const { startDestroyJob } = require('./jobs/destroyExpiredMessages');

// Load env variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const blockchainRoutes = require('./routes/blockchain');
const keyRoutes = require('./routes/keys');
const verifyRoutes = require('./routes/verify');
const anonymousRoutes = require('./routes/anonymous');
const groupRoutes = require('./routes/groups');

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging (development only)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
  });
}

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/blockchain', blockchainRoutes);
app.use('/api/keys', keyRoutes);
app.use('/api/verify', verifyRoutes);
app.use('/api/anonymous', anonymousRoutes);
app.use('/api/groups', groupRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Blockchain Secure Messaging API is running',
    chainLength: blockchain.chain.length,
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
  });
});

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Initialize blockchain (load from DB or create genesis)
    await blockchain.initialize();

    // Start the message self-destruct cron job
    startDestroyJob();

    app.listen(PORT, () => {
      console.log(`\n🚀 Server running on port ${PORT}`);
      console.log(`📡 API: http://localhost:${PORT}/api`);
      console.log(`⛓️  Blockchain: ${blockchain.chain.length} blocks`);
      console.log(`🔒 Difficulty: ${blockchain.difficulty}\n`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
