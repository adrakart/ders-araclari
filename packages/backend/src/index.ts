import app from './app';
import config, { validateConfig } from './config';
import logger from './config/logger';
import { initializeDatabase, closeDatabaseConnections } from './config/database';
import fs from 'fs';
import path from 'path';

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Validate configuration
validateConfig();

async function startServer() {
  try {
    // Initialize database connections
    await initializeDatabase();

    // Start server
    const server = app.listen(config.port, () => {
      logger.info(`
========================================
  EduAI Content Generator API
========================================
  Environment: ${config.env}
  Port: ${config.port}
  API Version: ${config.apiVersion}

  API Base URL: http://localhost:${config.port}/api/${config.apiVersion}
  Health Check: http://localhost:${config.port}/api/${config.apiVersion}/health
========================================
      `);
    });

    // Graceful shutdown handling
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully...`);

      server.close(async () => {
        logger.info('HTTP server closed');

        try {
          await closeDatabaseConnections();
          logger.info('Database connections closed');
          process.exit(0);
        } catch (error) {
          logger.error('Error during shutdown:', error);
          process.exit(1);
        }
      });

      // Force exit after 30 seconds
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 30000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
