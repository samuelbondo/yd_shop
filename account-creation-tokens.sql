-- Create account creation tokens table
CREATE TABLE IF NOT EXISTS account_creation_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  application_id UUID NOT NULL,
  application_type TEXT NOT NULL CHECK (application_type IN ('vendor', 'rider')),
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE account_creation_tokens ENABLE ROW LEVEL SECURITY;

-- Allow public access for account creation
CREATE POLICY "Allow public token verification" ON account_creation_tokens
  FOR SELECT USING (true);

CREATE POLICY "Allow token usage update" ON account_creation_tokens
  FOR UPDATE USING (true);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_account_tokens_token ON account_creation_tokens(token);
CREATE INDEX IF NOT EXISTS idx_account_tokens_email ON account_creation_tokens(email);