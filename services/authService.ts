import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Supabase configuration missing! Check .env file');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  company_name: string | null;
  vat_number: string | null;
  phone: string | null;
  logo_url: string | null;
  address: string | null;
  city: string | null;
  zip_code: string | null;
  website: string | null;
  user_type: string | null;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export const authService = {
  async signUp(email: string, password: string, fullName?: string, companyName?: string, phone?: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName || '',
          company_name: companyName || '',
          phone: phone || '',
        },
      },
    });

    if (error) {
      if (error.message?.includes('User already registered') || error.status === 422) {
        throw new Error('EMAIL_EXISTS');
      }
      throw error;
    }
    return data;
  },

  async signUpWithPhone(phone: string, fullName?: string) {
    const { data, error } = await supabase.auth.signInWithOtp({
      phone,
      options: {
        data: {
          full_name: fullName || '',
        },
      },
    });

    if (error) throw error;
    return data;
  },

  async signUpWithEmailAndPhone(email: string, password: string, phone: string, companyName?: string) {
    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone,
    });

    if (otpError) throw otpError;

    return { email, password, phone, companyName };
  },

  async completeSignUpAfterOtp(email: string, password: string, phone: string, companyName?: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      phone,
      options: {
        data: {
          company_name: companyName || '',
        },
      },
    });

    if (error) throw error;
    return data;
  },

  async verifyOtp(phone: string, token: string) {
    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: 'sms',
    });

    if (error) throw error;
    return data;
  },

  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  },

  async signInWithPhone(phone: string) {
    const { data, error } = await supabase.auth.signInWithOtp({
      phone,
    });

    if (error) throw error;
    return data;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getCurrentUser() {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return session?.user || null;
  },

  async getProfile(userId?: string): Promise<UserProfile | null> {
    let targetUserId = userId;

    if (!targetUserId) {
      const user = await this.getCurrentUser();
      if (!user) return null;
      targetUserId = user.id;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', targetUserId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async isAdmin(): Promise<boolean> {
    const user = await this.getCurrentUser();
    console.log('Current user:', user);
    if (!user) return false;

    const profile = await this.getProfile(user.id);
    console.log('User profile:', profile);
    console.log('Is admin?', profile?.is_admin);
    return profile?.is_admin || false;
  },

  async updateProfile(userId: string, updates: Partial<UserProfile>) {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async uploadLogo(userId: string, file: File): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/logo.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('logos')
      .upload(fileName, file, { upsert: true });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from('logos')
      .getPublicUrl(fileName);

    return data.publicUrl;
  },

  async deleteLogo(userId: string) {
    const { data: files } = await supabase.storage
      .from('logos')
      .list(userId);

    if (files && files.length > 0) {
      const filesToRemove = files.map(file => `${userId}/${file.name}`);
      const { error } = await supabase.storage
        .from('logos')
        .remove(filesToRemove);

      if (error) throw error;
    }
  },

  async sendPasswordReset(email: string) {
    const appBaseUrl = import.meta.env.VITE_APP_BASE_URL || window.location.origin;
    // Redirect to root - the hash will be handled by React app
    const redirectTo = `${appBaseUrl}/`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });

    if (error) throw error;
  },

  async resetPassword(email: string) {
    return this.sendPasswordReset(email);
  },

  async updatePassword(newPassword: string) {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) throw error;
  },

  onAuthStateChange(callback: (event: string, session: any) => void) {
    return supabase.auth.onAuthStateChange((event, session) => {
      (async () => {
        callback(event, session);
      })();
    });
  },

  async trackUserAccess() {
    try {
      const { error } = await supabase.rpc('update_last_seen');
      if (error) {
        console.error('Error tracking user access:', error);
      }
    } catch (error) {
      console.error('Error in trackUserAccess:', error);
    }
  },
};
