import dotenv from 'dotenv';
dotenv.config();

// Centralized configuration module so all modules read validated env settings
export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  databaseUrl: process.env.DATABASE_URL || '',

  // JWT + httpOnly Cookie configuration
  jwtSecret: process.env.JWT_SECRET || 'dev_only_fallback_secret_change_in_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  cookieName: process.env.COOKIE_NAME || 'hostel_token',
  cookieSecure: process.env.COOKIE_SECURE === 'true',

  // CORS origin (must be explicit when credentials: true)
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  // Hostel operational thresholds
  curfewHour: Number(process.env.CURFEW_HOUR ?? 22),
  curfewMinute: Number(process.env.CURFEW_MINUTE ?? 0),
  complaintSlaHours: Number(process.env.COMPLAINT_SLA_HOURS ?? 48),

  // Razorpay test mode credentials
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_placeholder',

  // AWS credentials & service targets (optional locally)
  awsRegion: process.env.AWS_REGION || 'ap-south-1',
  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  awsS3Bucket: process.env.AWS_S3_BUCKET || '',
  awsSesFromEmail: process.env.AWS_SES_FROM_EMAIL || 'hostel-noreply@example.com',
  awsSnsTopicArn: process.env.AWS_SNS_TOPIC_ARN || '',
  awsCloudWatchLogGroup: process.env.AWS_CLOUDWATCH_LOG_GROUP || '/hostel-management/api',
  awsCloudWatchStream: process.env.AWS_CLOUDWATCH_STREAM || 'backend-api',
};
