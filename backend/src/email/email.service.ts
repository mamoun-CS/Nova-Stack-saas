import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import * as nodemailer from 'nodemailer';

export interface EmailJob {
  to: string;
  subject: string;
  html: string;
  text: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(
    private configService: ConfigService,
    @InjectQueue('email') private emailQueue: Queue,
  ) {
    this.initTransporter();
  }

  private initTransporter() {
    const host = this.configService.get<string>('SMTP_HOST', 'smtp.gmail.com');
    const port = this.configService.get<number>('SMTP_PORT', 587);
    const user = this.configService.get<string>('SMTP_USER', '');
    const pass = this.configService.get<string>('SMTP_PASS', '');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user && pass ? { user, pass } : undefined,
    });

    this.logger.log(`Email transporter initialized: ${host}:${port}`);
  }

  async sendEmail(job: EmailJob): Promise<boolean> {
    try {
      // Add to queue for async processing
      await this.emailQueue.add(job);
      this.logger.log(`Email queued for: ${job.to}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to queue email: ${error.message}`);
      return false;
    }
  }

  // Direct send (bypasses queue for immediate delivery)
  async sendImmediate(to: string, subject: string, html: string): Promise<boolean> {
    try {
      await this.transporter.sendMail({
        from: this.configService.get<string>('SMTP_FROM', 'noreply@novastack.com'),
        to,
        subject,
        html,
      });
      this.logger.log(`Email sent to: ${to}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send email: ${error.message}`);
      return false;
    }
  }

  // Email Template Methods

  async sendVerificationEmail(email: string, name: string, token: string): Promise<boolean> {
    const baseUrl = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const verifyUrl = `${baseUrl}/verify-email?token=${token}`;

    const html = this.getVerificationTemplate(name, verifyUrl);
    const text = `Hi ${name},\n\nPlease verify your email by visiting: ${verifyUrl}\n\nIf you didn't create this account, please ignore this email.`;

    return this.sendEmail({ to: email, subject: 'Verify your email', html, text });
  }

  async sendPasswordResetEmail(email: string, name: string, token: string): Promise<boolean> {
    const baseUrl = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const resetUrl = `${baseUrl}/reset-password?token=${token}`;

    const html = this.getPasswordResetTemplate(name, resetUrl);
    const text = `Hi ${name},\n\nYou requested a password reset. Click here to reset: ${resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.`;

    return this.sendEmail({ to: email, subject: 'Password Reset Request', html, text });
  }

  async sendWelcomeEmail(email: string, name: string): Promise<boolean> {
    const html = this.getWelcomeTemplate(name);
    const text = `Welcome to Nova Stack, ${name}!\n\nWe're excited to have you on board. Get started by visiting your dashboard.`;

    return this.sendEmail({ to: email, subject: 'Welcome to Nova Stack!', html, text });
  }

  async sendSecurityAlert(email: string, name: string, message: string): Promise<boolean> {
    const html = this.getSecurityAlertTemplate(name, message);
    const text = `Security Alert: ${message}`;

    return this.sendEmail({ to: email, subject: 'Security Alert - Nova Stack', html, text });
  }

  // HTML Templates

  private getVerificationTemplate(name: string, verifyUrl: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa; padding: 20px;">
  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; padding: 40px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
    <h1 style="color: #1a1a2e; margin-bottom: 24px;">Verify Your Email</h1>
    <p style="color: #4a4a6a; line-height: 1.6;">Hi ${name},</p>
    <p style="color: #4a4a6a; line-height: 1.6;">Thank you for creating an account. Please verify your email address to get started.</p>
    <a href="${verifyUrl}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 24px 0;">Verify Email</a>
    <p style="color: #888; font-size: 14px; margin-top: 24px;">This link expires in 24 hours.</p>
    <p style="color: #888; font-size: 14px;">If you didn't create this account, please ignore this email.</p>
  </div>
</body>
</html>`;
  }

  private getPasswordResetTemplate(name: string, resetUrl: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa; padding: 20px;">
  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; padding: 40px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
    <h1 style="color: #1a1a2e; margin-bottom: 24px;">Reset Your Password</h1>
    <p style="color: #4a4a6a; line-height: 1.6;">Hi ${name},</p>
    <p style="color: #4a4a6a; line-height: 1.6;">We received a request to reset your password. Click the button below to create a new password.</p>
    <a href="${resetUrl}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 24px 0;">Reset Password</a>
    <p style="color: #888; font-size: 14px; margin-top: 24px;">This link expires in 1 hour.</p>
    <p style="color: #dc3545; font-size: 14px;">⚠️ If you didn't request this, please contact support immediately.</p>
  </div>
</body>
</html>`;
  }

  private getWelcomeTemplate(name: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Nova Stack</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa; padding: 20px;">
  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; padding: 40px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
    <h1 style="color: #1a1a2e; margin-bottom: 24px;">🎉 Welcome to Nova Stack!</h1>
    <p style="color: #4a4a6a; line-height: 1.6;">Hi ${name},</p>
    <p style="color: #4a4a6a; line-height: 1.6;">We're excited to have you on board! Nova Stack is your complete Agent-as-a-Service platform.</p>
    <h2 style="color: #1a1a2e; margin-top: 24px;">What you can do:</h2>
    <ul style="color: #4a4a6a; line-height: 1.8;">
      <li>Create and manage AI agents</li>
      <li>Integrate multiple AI providers</li>
      <li>Set up channels (Telegram, Website)</li>
      <li>Track conversations and analytics</li>
    </ul>
    <a href="http://localhost:3000/dashboard" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 24px 0;">Go to Dashboard</a>
    <p style="color: #888; font-size: 14px; margin-top: 24px;">Need help? Reply to this email or check our documentation.</p>
  </div>
</body>
</html>`;
  }

  private getSecurityAlertTemplate(name: string, message: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Security Alert</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa; padding: 20px;">
  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; padding: 40px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
    <h1 style="color: #dc3545; margin-bottom: 24px;">🔒 Security Alert</h1>
    <p style="color: #4a4a6a; line-height: 1.6;">Hi ${name},</p>
    <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 8px; padding: 16px; margin: 16px 0;">
      <p style="color: #856404; margin: 0;">${message}</p>
    </div>
    <p style="color: #4a4a6a; line-height: 1.6;">If this was you, you can ignore this message.</p>
    <p style="color: #4a4a6a; line-height: 1.6;">If you didn't perform this action, please:</p>
    <ol style="color: #4a4a6a; line-height: 1.8;">
      <li>Change your password immediately</li>
      <li>Enable two-factor authentication in your settings</li>
      <li>Contact support if you need help</li>
    </ol>
  </div>
</body>
</html>`;
  }
}