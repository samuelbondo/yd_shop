-- Fix banner settings to ensure they exist in the database
INSERT INTO system_settings (key, value, created_at, updated_at)
VALUES (
  'banner_settings',
  '{
    "show_banner": true,
    "auto_play": true,
    "slide_duration": 5000,
    "slides": [
      {
        "id": "1",
        "title": "Welcome to Young Devs Market",
        "subtitle": "Rwanda''s fastest-growing student marketplace",
        "button_text": "Shop Now",
        "background_image": "",
        "text_color": "#FFFFFF"
      }
    ]
  }'::jsonb,
  NOW(),
  NOW()
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- Verify the banner settings were inserted
SELECT key, value FROM system_settings WHERE key = 'banner_settings';
