import DOMPurify from 'dompurify';

export class DisplaySanitizer {
  // Sanitize text for display (prevents XSS)
  static text(input: string | null | undefined): string {
    if (!input) return '';
    return String(input)
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  // Sanitize HTML content (for rich text)
  static html(input: string | null | undefined): string {
    if (!input) return '';
    return DOMPurify.sanitize(String(input), {
      ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br'],
      ALLOWED_ATTR: []
    });
  }

  // Sanitize for logging (prevents log injection)
  static log(input: string | null | undefined): string {
    if (!input) return '';
    return String(input)
      .replace(/\r?\n/g, ' ')
      .replace(/\r/g, ' ')
      .replace(/\t/g, ' ')
      .substring(0, 200); // Limit length
  }

  // Sanitize user names
  static userName(name: string | null | undefined): string {
    if (!name) return 'Unknown User';
    return this.text(name).substring(0, 50);
  }

  // Sanitize product names
  static productName(name: string | null | undefined): string {
    if (!name) return 'Unnamed Product';
    return this.text(name).substring(0, 100);
  }

  // Sanitize descriptions
  static description(desc: string | null | undefined): string {
    if (!desc) return '';
    return this.text(desc).substring(0, 500);
  }
}