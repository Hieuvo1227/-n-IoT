import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.MAIL_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    });
  }

  /**
   * Listen for password reset event
   */
  @OnEvent('auth.password_reset')
  async handlePasswordReset(payload: { to: string; fullName: string; resetToken: string }) {
    const { to, fullName, resetToken } = payload;
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #f9fafb; border-radius: 8px;">
        <h2 style="color: #1e293b; font-size: 22px; font-weight: 700; margin-bottom: 8px;">🔐 Đặt lại mật khẩu SAMS</h2>
        <p style="color: #64748b; font-size: 14px;">Xin chào <strong>${fullName}</strong>,</p>
        <p style="color: #64748b; font-size: 14px;">Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nhấn nút bên dưới để tiếp tục:</p>
        
        <div style="text-align: center; margin: 32px 0;">
          <a href="${resetLink}" 
             style="display: inline-block; padding: 14px 32px; background: #4680FF; color: white; text-decoration: none; border-radius: 4px; font-weight: 700; font-size: 14px; letter-spacing: 0.05em; text-transform: uppercase;">
            Đặt lại mật khẩu
          </a>
        </div>
        
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">Link có hiệu lực trong <strong>15 phút</strong>. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="color: #cbd5e1; font-size: 11px; text-align: center;">SAMS — Smart Access Management System</p>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"SAMS System" <${process.env.MAIL_USER}>`,
        to,
        subject: '[SAMS] Đặt lại mật khẩu của bạn',
        html,
      });
      this.logger.log(`Password reset email sent to ${to}`);
    } catch (err) {
      this.logger.error(`Failed to send password reset email to ${to}`, err);
    }
  }

  /**
   * Listen for critical security events
   */
  @OnEvent('security.critical')
  async handleCriticalAlert(payload: { alertTitle: string; alertLevel: string; alertDesc: string }) {
    const { alertTitle, alertLevel, alertDesc } = payload;
    const adminEmail = process.env.MAIL_USER; // Default to sender for testing/demo
    if (!adminEmail) return;

    const levelColors: Record<string, string> = {
      CRITICAL: '#dc2626',
      WARNING: '#d97706',
      INFO: '#4680FF',
    };
    const color = levelColors[alertLevel] || '#4680FF';

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #f9fafb;">
        <div style="border-left: 4px solid ${color}; padding-left: 16px; margin-bottom: 20px;">
          <span style="display: inline-block; padding: 3px 10px; background: ${color}; color: white; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; border-radius: 2px;">${alertLevel}</span>
          <h2 style="color: #1e293b; font-size: 18px; font-weight: 700; margin: 8px 0 4px;">${alertTitle}</h2>
          <p style="color: #64748b; font-size: 13px; margin: 0;">${alertDesc}</p>
        </div>
        <p style="color: #94a3b8; font-size: 12px;">Đăng nhập vào hệ thống SAMS để xem chi tiết và xử lý cảnh báo này.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #cbd5e1; font-size: 11px; text-align: center;">SAMS — Smart Access Management System • ${new Date().toLocaleString('vi-VN')}</p>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"SAMS Alerts" <${process.env.MAIL_USER}>`,
        to: adminEmail,
        subject: `[SAMS ${alertLevel}] ${alertTitle}`,
        html,
      });
      this.logger.log(`Critical alert email sent to ${adminEmail}`);
    } catch (err) {
      this.logger.error(`Failed to send alert notification email to ${adminEmail}`, err);
    }
  }

  /**
   * Listen for new notification events
   */
  @OnEvent('notification.new')
  async handleNewNotification(payload: { to: string; fullName: string; title: string; message: string }) {
    const { to, fullName, title, message } = payload;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #f9fafb;">
        <h2 style="color: #1e293b; font-size: 18px;">🔔 Thông báo mới từ SAMS</h2>
        <p style="color: #64748b; font-size: 14px;">Xin chào <strong>${fullName}</strong>, bạn có một thông báo mới:</p>
        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="color: #1e293b; font-weight: 700; margin: 0 0 8px;">${title}</p>
          <p style="color: #64748b; font-size: 13px; margin: 0;">${message}</p>
        </div>
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">Đăng nhập vào SAMS để xem toàn bộ thông báo.</p>
        <p style="color: #cbd5e1; font-size: 11px; text-align: center;">SAMS — Smart Access Management System</p>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"SAMS" <${process.env.MAIL_USER}>`,
        to,
        subject: `[SAMS] ${title}`,
        html,
      });
    } catch (err) {
      this.logger.error(`Failed to send notification email to ${to}`, err);
    }
  }

  /**
   * Listen for guest invitation events
   */
  @OnEvent('guest.invited')
  async handleGuestInvite(payload: { guestName: string; guestEmail: string; sponsorName: string; validTo: string; token: string }) {
    const { guestName, guestEmail, sponsorName, validTo, token } = payload;
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const qrLink = `${frontendUrl}/guest/access?token=${token}`;

    const html = `
      <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px; background: #ffffff; border: 1px solid #e1e8ed; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); text-align: center;">
        <div style="margin-bottom: 24px;">
           <span style="padding: 6px 12px; background: #F0F4FF; color: #4680FF; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; border-radius: 4px;">E-TICKET ACCESS</span>
        </div>
        <h2 style="color: #262626; font-size: 24px; font-weight: 900; margin-bottom: 8px;">🎫 XÁC NHẬN TRUY CẬP KHÁCH</h2>
        <p style="color: #8C8C8C; font-size: 14px; margin-bottom: 32px;">Chào <strong>${guestName}</strong>, bạn đã được <strong>${sponsorName}</strong> mời truy cập vào tòa nhà.</p>
        
        <div style="background: #F8F9FA; border: 2px dashed #E1E8ED; border-radius: 8px; padding: 24px; margin: 32px 0;">
           <p style="color: #595959; font-size: 12px; font-weight: 700; text-transform: uppercase; margin-bottom: 16px;">Mã QR Truy cập của bạn</p>
           <a href="${qrLink}" style="display: inline-block; padding: 16px 32px; background: #262626; color: white; text-decoration: none; border-radius: 4px; font-weight: 800; font-size: 14px; letter-spacing: 0.05em; text-transform: uppercase;">
              Mở Thẻ Điện Tử (E-Ticket)
           </a>
        </div>

        <div style="text-align: left; margin-top: 32px; border-top: 1px solid #F0F0F0; pt: 24px;">
           <p style="color: #8C8C8C; font-size: 12px; margin-bottom: 4px;">Có hiệu lực đến:</p>
           <p style="color: #262626; font-size: 14px; font-weight: 700;">${validTo}</p>
        </div>

        <p style="color: #BFBFBF; font-size: 11px; margin-top: 40px;">Vui lòng xuất trình mã QR này tại các đầu đọc thẻ "Guest Express" để vào tòa nhà.</p>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"SAMS Concierge" <${process.env.MAIL_USER}>`,
        to: guestEmail,
        subject: `[SAMS] Thẻ Truy cập Khách - ${guestName}`,
        html,
      });
      this.logger.log(`Guest invite email sent to ${guestEmail}`);
    } catch (err) {
      this.logger.error(`Failed to send guest invite email to ${guestEmail}`, err);
    }
  }
}
