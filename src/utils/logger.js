const winston = require('winston');
const path = require('path');
const fs = require('fs');

class Logger {
  constructor() {
    this.logDir = path.join(__dirname, '../../logs');
    this.ensureLogDirectory();
    this.logger = this.createLogger();
  }

  ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  createLogger() {
    const logFormat = winston.format.combine(
      winston.format.timestamp({
        format: 'YYYY-MM-DD HH:mm:ss'
      }),
      winston.format.errors({ stack: true }),
      winston.format.json()
    );

    const consoleFormat = winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp({
        format: 'HH:mm:ss'
      }),
      winston.format.printf(({ timestamp, level, message, ...meta }) => {
        let msg = `${timestamp} [${level}]: ${message}`;
        if (Object.keys(meta).length > 0) {
          msg += ` ${JSON.stringify(meta)}`;
        }
        return msg;
      })
    );

    return winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: logFormat,
      defaultMeta: { service: 'tinyed-backend' },
      transports: [
        // Write all logs with level 'error' and below to error.log
        new winston.transports.File({
          filename: path.join(this.logDir, 'error.log'),
          level: 'error',
          maxsize: 5242880, // 5MB
          maxFiles: 5
        }),

        // Write all logs to combined.log
        new winston.transports.File({
          filename: path.join(this.logDir, 'combined.log'),
          maxsize: 5242880, // 5MB
          maxFiles: 5
        }),

        // Write agent-specific logs
        new winston.transports.File({
          filename: path.join(this.logDir, 'agents.log'),
          level: 'info',
          maxsize: 5242880, // 5MB
          maxFiles: 3,
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json()
          )
        })
      ]
    });

    // Add console transport for development
    if (process.env.NODE_ENV !== 'production') {
      this.logger.add(new winston.transports.Console({
        format: consoleFormat
      }));
    }
  }

  // Agent-specific logging methods
  logAgentStart(agentName, task) {
    this.logger.info('Agent started', {
      agent: agentName,
      task: task,
      timestamp: new Date().toISOString(),
      type: 'agent_start'
    });
  }

  logAgentComplete(agentName, task, duration, result) {
    this.logger.info('Agent completed', {
      agent: agentName,
      task: task,
      duration: duration,
      result: typeof result === 'object' ? 'object' : result,
      timestamp: new Date().toISOString(),
      type: 'agent_complete'
    });
  }

  logAgentError(agentName, task, error) {
    this.logger.error('Agent error', {
      agent: agentName,
      task: task,
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
      type: 'agent_error'
    });
  }

  // Content generation specific logging
  logContentGeneration(topic, category, status, metadata = {}) {
    this.logger.info('Content generation', {
      topic: topic,
      category: category,
      status: status,
      metadata: metadata,
      timestamp: new Date().toISOString(),
      type: 'content_generation'
    });
  }

  // API request logging
  logApiRequest(method, path, ip, userAgent = null) {
    this.logger.info('API request', {
      method: method,
      path: path,
      ip: ip,
      userAgent: userAgent,
      timestamp: new Date().toISOString(),
      type: 'api_request'
    });
  }

  logApiResponse(method, path, statusCode, duration) {
    this.logger.info('API response', {
      method: method,
      path: path,
      statusCode: statusCode,
      duration: duration,
      timestamp: new Date().toISOString(),
      type: 'api_response'
    });
  }

  // Performance logging
  logPerformance(operation, duration, metadata = {}) {
    this.logger.info('Performance metric', {
      operation: operation,
      duration: duration,
      metadata: metadata,
      timestamp: new Date().toISOString(),
      type: 'performance'
    });
  }

  // Proxy methods for standard winston methods
  info(message, meta = {}) {
    this.logger.info(message, meta);
  }

  warn(message, meta = {}) {
    this.logger.warn(message, meta);
  }

  error(message, meta = {}) {
    this.logger.error(message, meta);
  }

  debug(message, meta = {}) {
    this.logger.debug(message, meta);
  }

  // Create child logger for specific contexts
  child(defaultMeta) {
    return this.logger.child(defaultMeta);
  }

  // Get logs for monitoring/debugging
  async getRecentLogs(level = 'info', limit = 100) {
    return new Promise((resolve, reject) => {
      const logs = [];
      const stream = this.logger.query({
        from: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
        until: new Date(),
        limit: limit,
        order: 'desc',
        level: level
      });

      stream.on('data', (log) => {
        logs.push(log);
      });

      stream.on('end', () => {
        resolve(logs);
      });

      stream.on('error', (error) => {
        reject(error);
      });
    });
  }
}

// Export singleton instance
module.exports = new Logger();
