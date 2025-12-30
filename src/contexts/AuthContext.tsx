import React, { createContext, useContext, useState, ReactNode } from 'react';
import { User } from '../types';
import { supabase, BASE_URL } from '../lib/supabase';
import { UserService } from '../lib/userService';
import { CacheService } from '../lib/cacheService';
import { logger } from '../lib/logger';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isRecovery: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithOTP: (email: string) => Promise<void>;
  verifyOTP: (email: string, token: string) => Promise<void>;
  logout: () => void;
  register: (email: string, password: string, fullName: string, phone?: string, role?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  updateEmail: (email: string) => Promise<void>;
  switchRole: (role: User['role']) => void;
  updateUser: (userData: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRecovery, setIsRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper to build complete user from auth + database
  const buildUserFromAuth = async (authUser: any): Promise<User> => {
    try {
      const { data: profile, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (error || !profile) {
        console.warn('User profile not found, using auth data:', error?.message);
        // Safe fallback - never escalate privileges
        return {
          id: authUser.id,
          email: authUser.email || '',
          full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || '',
          role: 'customer',
          is_active: true,
          email_verified: authUser.email_confirmed_at ? true : false,
          created_at: authUser.created_at,
          updated_at: authUser.updated_at
        };
      }

      return {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        phone: profile.phone,
        avatar_url: profile.avatar_url,
        role: profile.role, // ✅ ADMIN COMES FROM HERE
        is_active: profile.is_active,
        email_verified: profile.email_verified,
        created_at: profile.created_at,
        updated_at: profile.updated_at
      };
    } catch (error) {
      console.error('Error building user from auth:', error);
      // Return safe fallback
      return {
        id: authUser.id,
        email: authUser.email || '',
        full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || '',
        role: 'customer',
        is_active: true,
        email_verified: authUser.email_confirmed_at ? true : false,
        created_at: authUser.created_at,
        updated_at: authUser.updated_at
      };
    }
  };

  // Minimal auth initialization - production safe
  React.useEffect(() => {
    let mounted = true;
    let timeoutId: NodeJS.Timeout;

    const initAuth = async () => {
      try {
        // Immediately set loading to false for public pages
        setIsLoading(false);
        
        // Set a timeout to prevent infinite loading
        timeoutId = setTimeout(() => {
          if (mounted) {
            console.warn('Auth initialization timeout, setting loading to false');
            setIsLoading(false);
          }
        }, 3000);

        // Use getSession instead of getUser for public pages
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (!mounted) return;
        
        // Clear timeout since we got a response
        clearTimeout(timeoutId);
        
        // No error for missing session - this is expected for public pages
        if (error) {
          logger.error('Auth session error:', error);
          setUser(null);
          setIsLoading(false);
          return;
        }
        
        if (session?.user) {
          const fullUser = await buildUserFromAuth(session.user);
          setUser(fullUser);
        } else {
          setUser(null);
        }
      } catch (error) {
        // Silent fail for public pages
        console.error('Auth initialization error:', error);
        setUser(null);
      } finally {
        if (mounted) {
          clearTimeout(timeoutId);
          setIsLoading(false);
        }
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      
      console.log('Auth event:', event);
      
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovery(true);
        setUser(session?.user ? await buildUserFromAuth(session.user) : null);
        setIsLoading(false);
        return;
      }
      
      if (event === 'SIGNED_IN') {
        setIsRecovery(false);
        setUser(session?.user ? await buildUserFromAuth(session.user) : null);
        setIsLoading(false);
        return;
      }
      
      if (event === 'SIGNED_OUT' || !session) {
        setUser(null);
        setIsRecovery(false);
        setIsLoading(false);
      }
    });

    initAuth();

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const cleanEmail = email.replace(/^mailto:/, '').trim().toLowerCase();
      
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanEmail)) {
        setError('Please enter a valid email address');
        return;
      }
      
      const { data, error: authError } = await supabase.auth.signInWithPassword({ 
        email: cleanEmail, 
        password 
      });
      
      if (authError) {
        setError(authError.message);
        return;
      }
      
      if (data.user) {
        const fullUser = await buildUserFromAuth(data.user);
        setUser(fullUser);
      }
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    // Clear all state first
    setUser(null);
    setIsLoading(false);
    
    // Clear only user-specific cache
    CacheService.clear('user_profile');
    sessionStorage.removeItem('justLoggedIn');
    
    // Then logout from Supabase
    await supabase.auth.signOut();
  };

  const register = async (email: string, password: string, fullName: string, phone?: string, role: string = 'customer') => {
    // Input validation
    if (!email?.trim() || !password?.trim() || !fullName?.trim()) {
      throw new Error('Email, password, and full name are required');
    }
    
    const cleanEmail = email.replace(/^mailto:/, '').trim().toLowerCase();
    const cleanFullName = fullName.trim();
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      throw new Error('Please enter a valid email address');
    }
    
    // Password validation
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }
    
    // Name validation
    if (cleanFullName.length < 2) {
      throw new Error('Please enter your full name (at least 2 characters)');
    }
    
    // Phone validation if provided
    if (phone && phone.trim()) {
      const phoneRegex = /^[+]?[0-9\s\-()]{10,}$/;
      if (!phoneRegex.test(phone.trim())) {
        throw new Error('Please enter a valid phone number');
      }
    }
    
    // Role validation
    const validRoles = ['customer', 'vendor', 'rider', 'admin'];
    if (!validRoles.includes(role)) {
      throw new Error('Invalid role specified');
    }

    setIsLoading(true);
    try {
      // Normalize phone - convert empty strings to null
      const normalizedPhone = phone && phone.trim() !== '' ? phone.trim() : null;

      const { data, error } = await supabase.auth.signUp({ 
        email: cleanEmail, 
        password,
        options: {
          data: {
            full_name: cleanFullName,
            phone: normalizedPhone,
            role: role
          },
          emailRedirectTo: `${BASE_URL}/auth`
        }
      });

      if (error) throw error;
      
      // Success - user will be created via email confirmation
      
    } catch (error: any) {
      throw new Error(error.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const switchRole = async (role: User['role']) => {
    if (!user) {
      setError('No user logged in');
      return;
    }
    
    try {
      const result = await UserService.changeUserRole(user.id, role);
      if (!result.success) {
        setError(result.error || 'Failed to change role');
        return;
      }
      setUser({ ...user, role });
    } catch (error: any) {
      setError(error.message || 'Failed to change role');
    }
  };

  const resetPassword = async (email: string) => {
    if (!email?.trim()) {
      throw new Error('Email is required');
    }

    const cleanEmail = email.replace(/^mailto:/, '').trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      throw new Error('Please enter a valid email address');
    }

    // Use proper password reset (not OTP)
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${BASE_URL}/reset-password`
    });

    if (error) throw error;
  };

  const updatePassword = async (password: string) => {
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }
    
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  };

  const updateEmail = async (email: string) => {
    if (!email?.trim()) {
      throw new Error('Email is required');
    }
    
    const cleanEmail = email.replace(/^mailto:/, '').trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      throw new Error('Please enter a valid email address');
    }
    
    const { error } = await supabase.auth.updateUser(
      { email: cleanEmail },
      { emailRedirectTo: `${BASE_URL}/change-email` }
    );
    
    if (error) throw error;
  };

  const updateUser = (userData: User) => {
    setUser(userData);
  };

  // OTP Login Methods (isolated from password reset)
  const loginWithOTP = async (email: string) => {
    if (!email?.trim()) {
      throw new Error('Email is required');
    }
    
    const cleanEmail = email.replace(/^mailto:/, '').trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      throw new Error('Please enter a valid email address');
    }
    
    // Send OTP code only (no magic link)
    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: false // Only allow existing users for OTP login
        // NO emailRedirectTo - this sends OTP code only
      }
    });
    
    if (error) {
      if (error.message.includes('User not found')) {
        throw new Error('No account found with this email. Please sign up first.');
      }
      throw error;
    }
  };

  const verifyOTP = async (email: string, token: string) => {
    if (!email?.trim() || !token?.trim()) {
      throw new Error('Email and verification code are required');
    }
    
    const cleanEmail = email.replace(/^mailto:/, '').trim().toLowerCase();
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: token.trim(),
        type: 'email'
      });
      
      if (error) throw error;
      
      if (data.user) {
        const fullUser = await buildUserFromAuth(data.user);
        setUser(fullUser);
      }
    } catch (error: any) {
      throw new Error(error.message || 'Invalid verification code');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, isRecovery, error, login, loginWithOTP, verifyOTP, logout, register, resetPassword, updatePassword, updateEmail, switchRole, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    logger.error('useAuth used outside AuthProvider');
    return {
      user: null,
      isLoading: false,
      isRecovery: false,
      error: 'Auth not initialized',
      login: async () => {},
      loginWithOTP: async () => {},
      verifyOTP: async () => {},
      logout: () => {},
      register: async () => {},
      resetPassword: async () => {},
      updatePassword: async () => {},
      updateEmail: async () => {},
      switchRole: async () => {},
      updateUser: () => {}
    } as AuthContextType;
  }
  return context;
}