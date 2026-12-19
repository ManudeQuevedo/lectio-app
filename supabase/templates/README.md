# Melior — Authentication emails

13 bilingual HTML templates. Copy the entire HTML into hosted Supabase Authentication → Notifications → Email → Templates. The language uses user metadata `language` (Spanish if `es`, otherwise English). Each email is transactional, not marketing. Melior does not use AI to replace personal reflection.

## Subjects and files

Use the subject exactly as shown or choose one language in the Dashboard. Bodies are automatically localized; these subjects are intentionally static and bilingual.

| Supabase template | HTML | Subject |
|---|---|---|
| Confirm sign up | [confirmation.html](confirmation.html) | Melior · Confirma tu correo / Confirm your email |
| Invite user | [invite.html](invite.html) | Melior · Tu invitación / Your invitation |
| Magic link | [magic_link.html](magic_link.html) | Melior · Tu enlace de acceso / Your sign-in link |
| Reset password | [recovery.html](recovery.html) | Melior · Restablece tu contraseña / Reset your password |
| Change email address | [email_change.html](email_change.html) | Melior · Confirma el cambio de correo / Confirm email change |
| Reauthentication | [reauthentication.html](reauthentication.html) | Melior · Tu código de seguridad / Your security code |
| Password changed | [password_changed_notification.html](password_changed_notification.html) | Melior · Contraseña modificada / Password changed |
| Email address changed | [email_changed_notification.html](email_changed_notification.html) | Melior · Correo modificado / Email changed |
| Phone number changed | [phone_changed_notification.html](phone_changed_notification.html) | Melior · Teléfono modificado / Phone changed |
| Sign-in method linked | [identity_linked_notification.html](identity_linked_notification.html) | Melior · Nuevo método de acceso / Sign-in method added |
| Sign-in method removed | [identity_unlinked_notification.html](identity_unlinked_notification.html) | Melior · Método de acceso eliminado / Sign-in method removed |
| Verification method added | [mfa_factor_enrolled_notification.html](mfa_factor_enrolled_notification.html) | Melior · Verificación añadida / Verification added |
| Verification method removed | [mfa_factor_unenrolled_notification.html](mfa_factor_unenrolled_notification.html) | Melior · Verificación eliminada / Verification removed |

## SMTP (Resend)

1. Add and verify `melior.live` in Resend using the exact DNS records provided. Preserve your mailbox provider's existing MX records and avoid duplicate SPF policies.
2. Disable click and open tracking for the sending domain. Create a restricted sending API key for this domain.
3. Supabase Authentication → Notifications → Email → SMTP Settings: enable custom SMTP, sender name Melior, sender email support@melior.live, host smtp.resend.com, port 465, username resend, password the API key. Do not commit credentials or put them in a browser environment variable.
4. Save the templates separately and enable the security notifications you want. Keep email confirmation and secure email changes enabled.
5. In URL configuration, set the Site URL to the actual production canonical HTTPS origin, and allow only legitimate redirect URLs used by the app. Keep the native ConfirmationURL and Token variables unchanged.
6. Test with new accounts in English and Spanish, verify the actual sender and link, then test email change and reauthentication. Recovery, invite and passwordless templates only run if their respective app/admin flows are used; installing these files does not implement those flows.
7. For production, review auth rate limits, abuse controls, SPF, DKIM and DMARC. If links are consumed by mailbox scanners, consider an OTP flow or a confirmation landing page in the app.

The repository alone does not apply the templates to a hosted Supabase project. No live SMTP settings or user accounts were changed.

Official docs: https://supabase.com/docs/guides/auth/auth-email-templates and https://resend.com/docs/send-with-supabase-smtp
