import fs from 'fs/promises';
import path from 'path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import {
  CloudWatchLogsClient,
  PutLogEventsCommand,
  CreateLogGroupCommand,
  CreateLogStreamCommand,
} from '@aws-sdk/client-cloudwatch-logs';
import { env } from './env.js';

const hasAwsCredentials = Boolean(env.awsAccessKeyId && env.awsSecretAccessKey);
const awsConfig = hasAwsCredentials
  ? {
      region: env.awsRegion,
      credentials: {
        accessKeyId: env.awsAccessKeyId,
        secretAccessKey: env.awsSecretAccessKey,
      },
    }
  : { region: env.awsRegion };

const s3Client = env.awsS3Bucket && hasAwsCredentials ? new S3Client(awsConfig) : null;
const sesClient = hasAwsCredentials && env.awsSesFromEmail ? new SESClient(awsConfig) : null;
const snsClient = hasAwsCredentials ? new SNSClient(awsConfig) : null;
const cwClient = hasAwsCredentials ? new CloudWatchLogsClient(awsConfig) : null;

let cwInitialized = false;

/**
 * Emit structured JSON logs to stdout and optionally to AWS CloudWatch Logs.
 */
export async function logEvent(level, message, meta = {}) {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  };

  if (level === 'error') {
    console.error(JSON.stringify(payload));
  } else {
    console.log(JSON.stringify(payload));
  }

  if (!cwClient) return;

  try {
    if (!cwInitialized) {
      await cwClient
        .send(new CreateLogGroupCommand({ logGroupName: env.awsCloudWatchLogGroup }))
        .catch(() => {});
      await cwClient
        .send(
          new CreateLogStreamCommand({
            logGroupName: env.awsCloudWatchLogGroup,
            logStreamName: env.awsCloudWatchStream,
          })
        )
        .catch(() => {});
      cwInitialized = true;
    }

    await cwClient.send(
      new PutLogEventsCommand({
        logGroupName: env.awsCloudWatchLogGroup,
        logStreamName: env.awsCloudWatchStream,
        logEvents: [{ timestamp: Date.now(), message: JSON.stringify(payload) }],
      })
    );
  } catch {
    // Do not crash API requests if CloudWatch logging is temporarily unreachable
  }
}

/**
 * Upload complaint attachment to AWS S3 when configured, or persist locally under /uploads.
 */
export async function uploadComplaintImage(file) {
  if (!file) return null;

  const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

  if (s3Client && env.awsS3Bucket) {
    const key = `complaints/${safeName}`;
    await s3Client.send(
      new PutObjectCommand({
        Bucket: env.awsS3Bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        ServerSideEncryption: 'AES256',
      })
    );
    return {
      key,
      url: `https://${env.awsS3Bucket}.s3.${env.awsRegion}.amazonaws.com/${key}`,
      storage: 's3',
    };
  }

  // Local fallback for college demo / offline Docker development
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  await fs.mkdir(uploadsDir, { recursive: true });
  const targetPath = path.join(uploadsDir, safeName);
  await fs.writeFile(targetPath, file.buffer);

  return {
    key: safeName,
    url: `/uploads/${safeName}`,
    storage: 'local',
  };
}

/**
 * Send email via AWS SES when configured, or log a simulated delivery locally.
 */
export async function sendEmailNotification({ to, subject, text, html }) {
  if (sesClient) {
    try {
      const result = await sesClient.send(
        new SendEmailCommand({
          Source: env.awsSesFromEmail,
          Destination: { ToAddresses: [to] },
          Message: {
            Subject: { Data: subject },
            Body: {
              Text: { Data: text || '' },
              ...(html ? { Html: { Data: html } } : {}),
            },
          },
        })
      );
      await logEvent('info', 'SES email dispatched', { to, subject, messageId: result.MessageId });
      return { sent: true, provider: 'ses', messageId: result.MessageId };
    } catch (err) {
      await logEvent('error', 'SES email failed, falling back to log', { to, error: err.message });
    }
  }

  await logEvent('info', 'Simulated Email Notification (SES mock)', { to, subject, text });
  return { sent: true, provider: 'mock' };
}

/**
 * Send SMS via AWS SNS when configured, or log a simulated SMS locally.
 */
export async function sendSmsNotification({ phone, message }) {
  if (snsClient && phone) {
    try {
      const result = await snsClient.send(
        new PublishCommand({
          PhoneNumber: phone,
          Message: message,
        })
      );
      await logEvent('info', 'SNS SMS dispatched', { phone, messageId: result.MessageId });
      return { sent: true, provider: 'sns', messageId: result.MessageId };
    } catch (err) {
      await logEvent('error', 'SNS SMS failed, falling back to log', { phone, error: err.message });
    }
  }

  await logEvent('info', 'Simulated SMS Notification (SNS mock)', { phone, message });
  return { sent: true, provider: 'mock' };
}
