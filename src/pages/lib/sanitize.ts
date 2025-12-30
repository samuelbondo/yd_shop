// Sanitization utilities to prevent XSS and log injection attacks
export const sanitize = {
  // Sanitize HTML content to prevent XSS
  html: (input: string): string => {
    if (!input) return '';
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  },

  // Sanitize log entries to prevent log injection
  log: (input: string): string => {
    if (!input) return '';
    return input
      .replace(/[\r\n]/g, ' ')
      .replace(/\t/g, ' ')
      .substring(0, 1000); // Limit length
  },

  // Sanitize user input for display
  text: (input: string): string => {
    if (!input) return '';
    return input.trim().substring(0, 5000); // Basic length limit
  },

  // Sanitize general input (alphanumeric, hyphens, underscores)
  input: (input: string): string => {
    if (!input) return '';
    return input.replace(/[^a-zA-Z0-9_-]/g, '').substring(0, 100);
  },

  // Sanitize URLs
  url: (input: string): string => {
    if (!input) return '';
    try {
      const url = new URL(input);
      // Only allow http/https protocols
      if (!['http:', 'https:'].includes(url.protocol)) {
        return '';
      }
      return url.toString();
    } catch {
      return '';
    }
  }
};