/**
 * Validation utilities for form inputs across the application
 */

// Email validation using RFC 5322 compliant regex
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
  return emailRegex.test(email.toLowerCase());
};

// Password validation - at least 8 chars, 1 uppercase, 1 lowercase, 1 number
export const isValidPassword = (password: string): boolean => {
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password);
};

// Name validation - at least 2 characters, letters, spaces, hyphens and apostrophes allowed
export const isValidName = (name: string): boolean => {
  const nameRegex = /^[a-zA-Z\s'-]{2,}$/;
  return nameRegex.test(name.trim());
};

// URL validation
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

// Phone number validation - international format
export const isValidPhone = (phone: string): boolean => {
  const phoneRegex = /^\+?[0-9]{10,15}$/;
  return phoneRegex.test(phone.replace(/\s+/g, ''));
};

// Sanitize HTML to prevent XSS
export const sanitizeHtml = (html: string): string => {
  return html
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

// Validate file extensions
export const isValidFileExtension = (filename: string, allowedExtensions: string[]): boolean => {
  const extension = filename.split('.').pop()?.toLowerCase() || '';
  return allowedExtensions.includes(extension);
};

// Validate file size in bytes
export const isValidFileSize = (fileSize: number, maxSizeInBytes: number): boolean => {
  return fileSize <= maxSizeInBytes;
};

// Form validation result type
export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

// Generic object validator
export function validateObject<T extends Record<string, any>>(
  data: T,
  validators: Partial<Record<keyof T, (value: any) => { isValid: boolean; message?: string }>>
): ValidationResult {
  const result: ValidationResult = { isValid: true, errors: {} };
  
  for (const [field, validator] of Object.entries(validators)) {
    if (field in data && validator) {
      const validation = validator(data[field]);
      if (!validation.isValid) {
        result.isValid = false;
        result.errors[field] = validation.message || `Invalid ${field}`;
      }
    }
  }
  
  return result;
}

// Common validators for reuse
export const validators = {
  required: (value: any) => ({
    isValid: value !== undefined && value !== null && value !== '',
    message: 'This field is required'
  }),
  email: (value: string) => ({
    isValid: isValidEmail(value),
    message: 'Please enter a valid email address'
  }),
  password: (value: string) => ({
    isValid: isValidPassword(value),
    message: 'Password must be at least 8 characters with uppercase, lowercase, and numbers'
  }),
  name: (value: string) => ({
    isValid: isValidName(value),
    message: 'Please enter a valid name'
  }),
  phone: (value: string) => ({
    isValid: isValidPhone(value),
    message: 'Please enter a valid phone number'
  }),
  url: (value: string) => ({
    isValid: isValidUrl(value),
    message: 'Please enter a valid URL'
  }),
  minLength: (min: number) => (value: string) => ({
    isValid: value.length >= min,
    message: `Must be at least ${min} characters`
  }),
  maxLength: (max: number) => (value: string) => ({
    isValid: value.length <= max,
    message: `Cannot exceed ${max} characters`
  })
}; 