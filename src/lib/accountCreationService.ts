import { supabase } from './supabase';
import { logger } from './logger';

export interface AccountCreationToken {
  id: string;
  email: string;
  role: 'vendor' | 'rider';
  application_id: string;
  token: string;
  expires_at: string;
  used: boolean;
  created_at: string;
}

export class AccountCreationService {
  /**
   * Generate account creation token for approved vendor/rider
   */
  static async generateAccountToken(
    email: string, 
    role: 'vendor' | 'rider', 
    applicationId: string
  ): Promise<{ success: boolean; token?: string; error?: string }> {
    try {
      // Generate secure token
      const token = crypto.randomUUID() + '-' + Date.now().toString(36);
      
      // Set expiration to 7 days from now
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      const { data, error } = await supabase
        .from('account_creation_tokens')
        .insert({
          email,
          role,
          application_id: applicationId,
          token,
          expires_at: expiresAt.toISOString(),
          used: false
        })
        .select()
        .single();

      if (error) {
        logger.error('Failed to create account token:', error);
        return { success: false, error: error.message };
      }

      return { success: true, token };
    } catch (error: any) {
      logger.error('Account token generation error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Validate account creation token
   */
  static async validateToken(token: string): Promise<{
    success: boolean;
    tokenData?: AccountCreationToken;
    error?: string;
  }> {
    try {
      const { data, error } = await supabase
        .from('account_creation_tokens')
        .select('*')
        .eq('token', token)
        .eq('used', false)
        .single();

      if (error || !data) {
        return { success: false, error: 'Invalid or expired token' };
      }

      // Check if token is expired
      if (new Date(data.expires_at) < new Date()) {
        return { success: false, error: 'Token has expired' };
      }

      return { success: true, tokenData: data };
    } catch (error: any) {
      logger.error('Token validation error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create account for approved vendor/rider
   */
  static async createApprovedAccount(
    token: string,
    password: string,
    fullName: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate token first
      const tokenValidation = await this.validateToken(token);
      if (!tokenValidation.success || !tokenValidation.tokenData) {
        return { success: false, error: tokenValidation.error };
      }

      const tokenData = tokenValidation.tokenData;

      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: tokenData.email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: tokenData.role,
            approved: true
          }
        }
      });

      if (authError) {
        logger.error('Auth creation failed:', authError);
        return { success: false, error: authError.message };
      }

      if (!authData.user) {
        return { success: false, error: 'Failed to create user account' };
      }

      // Mark token as used
      await supabase
        .from('account_creation_tokens')
        .update({ used: true })
        .eq('token', token);

      // Get application data to create profile
      let applicationData: any = null;
      if (tokenData.role === 'vendor') {
        const { data } = await supabase
          .from('vendor_applications')
          .select('*')
          .eq('id', tokenData.application_id)
          .single();
        applicationData = data;
      } else {
        const { data } = await supabase
          .from('rider_applications')
          .select('*')
          .eq('id', tokenData.application_id)
          .single();
        applicationData = data;
      }

      // Create user profile (will be handled by admin function)
      // Use admin function to create role-specific profile
      const { data: profileResult, error: profileError } = await supabase.rpc('admin_change_user_role', {
        p_target_user_id: authData.user.id,
        p_new_role: tokenData.role
      });
      
      if (profileError) {
        logger.error('Profile creation failed:', profileError);
        // Continue anyway as user is created
      }

      return { success: true };
    } catch (error: any) {
      logger.error('Account creation error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send account creation email
   */
  static async sendAccountCreationEmail(
    email: string,
    role: 'vendor' | 'rider',
    token: string,
    applicantName: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // In a real app, you'd use an email service like SendGrid, AWS SES, etc.
      // For now, we'll use Supabase's built-in email functionality
      
      const accountCreationUrl = `${window.location.origin}/create-account?token=${token}`;
      
      // This would be replaced with actual email service
      logger.info('Account creation email would be sent:', {
        to: email,
        role,
        url: accountCreationUrl,
        applicantName
      });

      // For demo purposes, we'll create a notification record
      await supabase
        .from('notifications')
        .insert({
          user_email: email,
          type: 'account_creation',
          title: `Your ${role} application has been approved!`,
          message: `Congratulations ${applicantName}! Your ${role} application has been approved. Click the link in your email to create your account and start using the platform.`,
          data: { token, role, account_creation_url: accountCreationUrl }
        });

      return { success: true };
    } catch (error: any) {
      logger.error('Email sending error:', error);
      return { success: false, error: error.message };
    }
  }
}