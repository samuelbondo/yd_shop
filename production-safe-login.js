// Production-safe login fix for AuthContext.tsx
// Replace the login function with this version

const login = async (email: string, password: string, rememberMe: boolean = false) => {
  console.log('🔑 LOGIN ATTEMPT:', { email, rememberMe });
  setIsLoading(true);
  setError(null);
  
  try {
    const cleanEmail = email.replace(/^mailto:/, '').trim().toLowerCase();
    console.log('📧 Clean email:', cleanEmail);
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      console.log('❌ Invalid email format');
      setError('Please enter a valid email address');
      return;
    }
    
    console.log('🔐 Calling Supabase signInWithPassword...');
    
    // Production-safe timeout wrapper
    const loginPromise = supabase.auth.signInWithPassword({
      email: cleanEmail,
      password
    });
    
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Login request timed out. Please check your connection and try again.')), 15000)
    );
    
    const { data, error: authError } = await Promise.race([loginPromise, timeoutPromise]);
    
    console.log('📥 Supabase response:', { 
      user: data?.user?.id, 
      email: data?.user?.email,
      error: authError?.message 
    });
    
    if (authError) {
      console.log('❌ Auth error:', authError);
      setError(String(authError.message || 'Login failed').replace(/[<>&"']/g, '').substring(0, 200));
      return;
    }
    
    if (data.user) {
      console.log('👤 Building user profile...');
      const fullUser = await buildUserFromAuth();
      if (!fullUser) {
        console.log('❌ Failed to build user profile - profile may not exist');
        setError('Your account exists but profile is incomplete. Please contact support.');
        return;
      }
      console.log('✅ User profile built:', { id: fullUser.id, role: fullUser.role, email_verified: fullUser.email_verified });
      
      // Verify email for non-admin users
      if (fullUser.role !== 'admin' && !fullUser.email_verified) {
        await supabase.auth.signOut();
        setError('Please verify your email before logging in. Check your inbox and spam folder.');
        return;
      }
      
      setUser(fullUser);
      console.log('✅ User set in state');
      
      // Handle remember me functionality
      if (rememberMe) {
        localStorage.setItem('rememberMe', 'true');
        localStorage.setItem('rememberedEmail', cleanEmail);
        console.log('💾 Remember me saved');
      } else {
        localStorage.removeItem('rememberMe');
        localStorage.removeItem('rememberedEmail');
      }
      
      // Set flag for dashboard redirect
      sessionStorage.setItem('justLoggedIn', 'true');
      console.log('🎯 Login successful, redirect flag set');
    } else {
      console.log('❌ No user data in response');
      setError('Login failed - no user data received');
    }
  } catch (err: any) {
    console.log('💥 Login exception:', err);
    if (err.message?.includes('timed out')) {
      setError('Connection timeout. Please check your internet connection and try again.');
    } else {
      setError(String(err.message || 'Login failed').replace(/[<>&"']/g, '').substring(0, 200));
    }
  } finally {
    setIsLoading(false);
    console.log('🏁 Login process completed');
  }
};