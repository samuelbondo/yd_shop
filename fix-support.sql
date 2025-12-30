UPDATE system_settings 
SET value = '{"phone": "+250794047261", "email": "support@youngdevsmarket.rw", "whatsapp": "+250794047261"}'::jsonb 
WHERE key = 'support_contact';