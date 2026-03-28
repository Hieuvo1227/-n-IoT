import { translations } from '@/modules/i18n/translations';

/**
 * Converts a backend error (axios error) into a friendly, localized string.
 * Handles NestJS/class-validator messages and standard HTTP status codes.
 */
export const getFriendlyErrorMessage = (error: any, lang: 'en' | 'vi' = 'vi'): string => {
  const t = translations[lang] as any;
  
  if (!error.response) {
    return t.err_network || 'Network Error / Lỗi kết nối';
  }

  const status = error.response.status;
  const data = error.response.data;
  const message = data?.message;

  // Handle specific status codes
  if (status === 401) return t.err_unauthorized;
  if (status === 403) return t.err_forbidden;
  if (status === 404) return t.err_not_found;
  if (status >= 500) return t.err_server;

  // Handle Validation errors (400 Bad Request)
  if (status === 400 && message) {
    // NestJS ValidationPipe often returns an array of strings in 'message'
    const msg = Array.isArray(message) ? message[0] : message;

    // Natural mapping for common class-validator/forbidden property messages
    if (typeof msg === 'string') {
      // "property XXX should not exist"
      if (msg.includes('should not exist')) {
        const field = msg.split(' ')[1] || 'dữ liệu';
        return t.err_property_not_allowed.replace('{{field}}', field);
      }
      
      // "XXX must be a number"
      if (msg.toLowerCase().includes('must be a number')) {
        const field = msg.split(' ')[0] || 'Dữ liệu';
        return t.err_must_be_number.replace('{{field}}', field);
      }

      // "XXX must be an email"
      if (msg.toLowerCase().includes('must be an email')) {
        return t.err_must_be_email;
      }

      // "XXX should not be empty"
      if (msg.toLowerCase().includes('should not be empty')) {
        const field = msg.split(' ')[0] || 'Dữ liệu';
        return t.err_not_empty.replace('{{field}}', field);
      }
    }

    // Fallback for other 400 errors
    return t.err_bad_request;
  }

  return t.err_server;
};
