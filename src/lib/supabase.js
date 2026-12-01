import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://rajqootheupvbejwfrgh.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJhanFvb3RoZXVwdmJlandmcmdoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY1NjAwMjgsImV4cCI6MjA2MjEzNjAyOH0.3CEqEf1uy23CKt4rTSoATGb93rEpNzEmXobkO-eOopw';

export const AUTH_STORAGE_KEY = 'clean_sweep_auth_token';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce', // Use PKCE for better security and robustness on mobile devices
    storageKey: AUTH_STORAGE_KEY,
  }
});
