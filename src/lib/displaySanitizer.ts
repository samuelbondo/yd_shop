import DOMPurify from 'dompurify';
export const DisplaySanitizer = {
  // Sanitize text for display (prevents XSS)
  text(input: string | null | undefined): string {
    if (!input) return '';
    return String(input)
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  },
  // Sanitize HTML content (for rich text)
  html(input: string | null | undefined): string {
    if (!input) return '';
    return DOMPurify.sanitize(String(input), {
      ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br'],
      ALLOWED_ATTR: []
    });
  },
  // Sanitize for logging (prevents log injection)
  log(input: string | null | undefined): string {
    if (!input) return '';
    return String(input)
      .replace(/\r?\n/g, ' ')
      .replace(/\r/g, ' ')
      .replace(/\t/g, ' ')
      .substring(0, 200); // Limit length
  },
  // Sanitize user names
  userName(name: string | null | undefined): string {
    if (!name) return 'Unknown User';
    return this.text(name).substring(0, 50);
  },
  // Sanitize product names
  productName(name: string | null | undefined): string {
    if (!name) return 'Unnamed Product';
    return this.text(name).substring(0, 100);
  },
  // Sanitize descriptions
  description(desc: string | null | undefined): string {
    if (!desc) return '';
    return this.text(desc).substring(0, 500);
  },
  // Sanitize review titles
  reviewTitle(title: string | null | undefined): string {
    if (!title) return '';
    return this.text(title).substring(0, 100);
  },
  // Sanitize review comments
  reviewComment(comment: string | null | undefined): string {
    if (!comment) return '';
    return this.text(comment).substring(0, 1000);
  },
  // Sanitize business names
  businessName(name: string | null | undefined): string {
    if (!name) return 'Unknown Vendor';
    return this.text(name).substring(0, 50);
  },
  // Sanitize variant names
  variantName(name: string | null | undefined): string {
    if (!name) return '';
    return this.text(name).substring(0, 50);
  }
};
