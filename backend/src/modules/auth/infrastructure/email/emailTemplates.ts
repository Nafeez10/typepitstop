const escapeHtml = (rawText: string): string =>
  rawText
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export interface RenderedEmailContent {
  subject: string;
  htmlContent: string;
  textContent: string;
}

export const renderVerificationEmail = (
  username: string,
  verificationLink: string,
): RenderedEmailContent => {
  const safeUsername = escapeHtml(username);
  const safeLink = escapeHtml(verificationLink);

  return {
    subject: 'Verify your TypePitStop account',
    textContent: `Hi ${username},\n\nVerify your TypePitStop account by visiting:\n${verificationLink}\n\nThis link expires in 24 hours.`,
    htmlContent: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #1e2024; color: #e2e4e9; border-radius: 10px;">
        <h2 style="color: #e2b714; margin-top: 0;">Welcome to TypePitStop, ${safeUsername}</h2>
        <p style="line-height: 1.6;">Click the button below to verify your email address and unlock saved stats and personal best tracking.</p>
        <p style="margin: 24px 0;">
          <a href="${safeLink}" style="display: inline-block; padding: 12px 22px; background: #e2b714; color: #1e2024; font-weight: 700; text-decoration: none; border-radius: 6px;">Verify Email</a>
        </p>
        <p style="font-size: 13px; color: #9ca3af;">This link expires in 24 hours. If you didn't create an account, you can safely ignore this message.</p>
      </div>
    `.trim(),
  };
};

export const renderResetPasswordEmail = (
  username: string,
  resetLink: string,
): RenderedEmailContent => {
  const safeUsername = escapeHtml(username);
  const safeLink = escapeHtml(resetLink);

  return {
    subject: 'Reset your TypePitStop password',
    textContent: `Hi ${username},\n\nReset your TypePitStop password by visiting:\n${resetLink}\n\nThis link expires in 30 minutes.`,
    htmlContent: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #1e2024; color: #e2e4e9; border-radius: 10px;">
        <h2 style="color: #e2b714; margin-top: 0;">Password Reset Request</h2>
        <p style="line-height: 1.6;">Hi ${safeUsername}, use the button below to choose a new password for your TypePitStop account.</p>
        <p style="margin: 24px 0;">
          <a href="${safeLink}" style="display: inline-block; padding: 12px 22px; background: #e2b714; color: #1e2024; font-weight: 700; text-decoration: none; border-radius: 6px;">Reset Password</a>
        </p>
        <p style="font-size: 13px; color: #9ca3af;">This link expires in 30 minutes and can only be used once. If you did not request a reset, ignore this email.</p>
      </div>
    `.trim(),
  };
};

