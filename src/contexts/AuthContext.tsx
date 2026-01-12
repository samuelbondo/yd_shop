import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types';
import { supabase, BASE_URL } from '../lib/supabase';
import { UserService } from '../lib/userService';
import { CacheService } from '../lib/cacheService';
import { logger } from '../lib/logger';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthStable: boolean;
  isLoginInProgress: boolean;
  isAdmin: boolean;
  error: string | null;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<boolean>;
  logout: () => void;
  register: (email: string, password: string, fullName: string, phone?: string) => Promise<{success: boolean, message: string}>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthStable, setIsAuthStable] = useState(true);
  const [isLoginInProgress, setIsLoginInProgress] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const buildUserFromAuth = async (authUser?: any): Promise<User | null> => {
    try {
      const { data: { user } } = authUser ? { data: { user: authUser } } : await supabase.auth.getUser();
      if (!user) return null;

      // CRITICAL: Always fetch role from DB, never trust JWT
      let { data: profile, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error || !profile) {
        const { data: newProfile, error: createError } = await supabase
          .from('users')
          .insert({
            id: user.id,
            email: user.email,
            full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
            role: user.user_metadata?.role || 'customer',
            email_verified: !!user.email_confirmed_at,
            is_active: true,
            created_at: user.created_at,
            updated_at: new Date().toISOString()
          })
          .select()
          .single();
          
        if (createError) return null;
        profile = newProfile;
      }

      return {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        phone: profile.phone,
        avatar_url: profile.avatar_url,
        role: profile.role, // This comes from DB, not JWT
        is_active: profile.is_active,
        email_verified: profile.email_verified,
        created_at: profile.created_at,
        updated_at: profile.updated_at
      };
    } catch (error) {
      logger.error('Error in buildUserFromAuth:', error);
      return null;
    }
  };

  // SIMPLIFIED AUTH INITIALIZATION - NO HOOK VIOLATIONS
  useEffect(() => {
    let mounted = true;
    let initTimeout: NodeJS.Timeout;

    const initAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        // Clear corrupted session if error
        if (error) {
          await supabase.auth.signOut();
          if (mounted) {
            setUser(null);
            setIsLoading(false);
            setIsAuthStable(true);
          }
          return;
        }
        
        if (mounted) {
          if (session?.user) {
            const fullUser = await buildUserFromAuth();
            if (fullUser) {
              setUser(fullUser);
              setIsAdmin(fullUser.role === 'admin');
            } else {
              // Failed to build user, clear session
              await supabase.auth.signOut();
              setUser(null);
              setIsAdmin(false);
            }
          } else {
            setUser(null);
            setIsAdmin(false);
          }
          setIsLoading(false);
          setIsAuthStable(true);
        }
      } catch (error) {
        // Force clear on any error
        try {
          await supabase.auth.signOut();
        } catch {}
        
        if (mounted) {
          setUser(null);
          setIsLoading(false);
          setIsAuthStable(true);
        }
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      
      setIsAuthStable(false);
      
      try {
        if (event === 'SIGNED_IN' && session?.user) {
          const fullUser = await buildUserFromAuth();
          if (fullUser) {
            setUser(fullUser);
            setIsAdmin(fullUser.role === 'admin');
          } else {
            await supabase.auth.signOut();
            setUser(null);
            setIsAdmin(false);
          }
        } else if (event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED' && !session) {
          setUser(null);
          setIsAdmin(false);
        }
      } catch (error) {
        setUser(null);
        setIsAdmin(false);
      }
      
      setIsAuthStable(true);
    });

    // Timeout fallback to prevent infinite loading - REDUCED TO 2 SECONDS FOR PRODUCTION
    initTimeout = setTimeout(() => {
      if (mounted && isLoading) {
        sessionStorage.clear();
        localStorage.removeItem('rememberMe');
        localStorage.removeItem('rememberedEmail');
        setUser(null);
        setIsAdmin(false);
        setIsLoading(false);
        setIsAuthStable(true);
      }
    }, 2000);

    initAuth();

    return () => {
      mounted = false;
      clearTimeout(initTimeout);
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string, rememberMe: boolean = false): Promise<boolean> => {
    setIsLoading(true);
    setIsLoginInProgress(true);
    setIsAuthStable(false);
    setError(null);
    
    try {
      const cleanEmail = email.replace(/^mailto:/, '').trim().toLowerCase();
      
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password
      });
      
      if (authError) {
        setError(authError.message);
        return false;
      }
      
      if (data.user) {
        const fullUser = await buildUserFromAuth();
        if (!fullUser) {
          setError('Failed to load user profile');
          return false;
        }

        setUser(fullUser);
        setIsAdmin(fullUser.role === 'admin');
        
        if (rememberMe) {
          localStorage.setItem('rememberMe', 'true');
          localStorage.setItem('rememberedEmail', cleanEmail);
        }

        sessionStorage.setItem('justLoggedIn', 'true');
        return true;
      }
      
      return false;
    } catch (err: any) {
      setError(err.message || 'Login failed');
      return false;
    } finally {
      setIsLoading(false);
      setIsLoginInProgress(false);
      setIsAuthStable(true);
    }
  };

  const logout = async () => {
    try {
      setUser(null);
      setIsAdmin(false);
      setError(null);
      CacheService.clear('user_profile');
      sessionStorage.clear();
      localStorage.removeItem('rememberMe');
      localStorage.removeItem('rememberedEmail');
      await supabase.auth.signOut();
    } catch (error) {
      logger.error('Logout failed:', error);
      // Force clear even if logout fails
      setUser(null);
      setIsAdmin(false);
      sessionStorage.clear();
      localStorage.removeItem('rememberMe');
      localStorage.removeItem('rememberedEmail');
    }
  };

  const register = async (email: string, password: string, fullName: string, phone?: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const cleanEmail = email.replace(/^mailto:/, '').trim().toLowerCase();
      
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail, 
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone?.trim() || null,
            role: 'customer'
          },
          emailRedirectTo: `${BASE_URL}/auth/callback`
        }
      });

      if (error) {
        setError(error.message);
        throw new Error(error.message);
      }
      
      if (data.user) {
        if (!data.user.email_confirmed_at) {
          return { 
            success: true, 
            message: 'Registration successful! Please check your email and click the confirmation link.' 
          };
        } else {
          const fullUser = await buildUserFromAuth();
          if (fullUser) {
            setUser(fullUser);
            setIsAdmin(fullUser.role === 'admin');
            sessionStorage.setItem('justLoggedIn', 'true');
          }
          return { 
            success: true, 
            message: 'Registration successful! Your account is ready to use.' 
          };
        }
      }
      
      return { 
        success: true, 
        message: 'Registration initiated. Please check your email.' 
      };
    } catch (error: any) {
      setError(error.message);
      throw new Error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => {
    setError(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isLoading, 
      isAuthStable,
      isLoginInProgress,
      isAdmin,
      error, 
      login, 
      logout, 
      register, 
      clearError 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}