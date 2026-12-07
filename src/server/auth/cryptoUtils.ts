import crypto from 'crypto';

/**
 * Calculates digital consent requirements and age categorization
 * strictly based on birth month and birth year (never storing or manufacturing exact day).
 */
export function getDigitalConsentAgeForCountry(countryCode = 'GB'): number {
  const code = countryCode.toUpperCase();
  const consentAges: Record<string, number> = {
    GB: 13, // UK Data Protection Act 2018
    US: 13, // COPPA
    FR: 15,
    DE: 16,
    IT: 14,
    ES: 14,
    NL: 16,
    IE: 16,
  };
  return consentAges[code] || 13;
}

export function calculateAgeCategory(
  birthMonth: number,
  birthYear: number,
  countryCode = 'GB',
  referenceDate = new Date()
): {
  approximateAge: number;
  ageGroup: 'under_13' | '13_to_15' | '16_to_17' | 'adult_18_plus';
  requiresParentalConsent: boolean;
  digitalConsentThresholdAge: number;
} {
  const currentYear = referenceDate.getUTCFullYear();
  const currentMonth = referenceDate.getUTCMonth() + 1; // 1-indexed

  let approximateAge = currentYear - birthYear;
  if (currentMonth < birthMonth) {
    approximateAge -= 1;
  }

  const thresholdAge = getDigitalConsentAgeForCountry(countryCode);
  const requiresParentalConsent = approximateAge < thresholdAge;

  let ageGroup: 'under_13' | '13_to_15' | '16_to_17' | 'adult_18_plus';
  if (approximateAge < 13) {
    ageGroup = 'under_13';
  } else if (approximateAge <= 15) {
    ageGroup = '13_to_15';
  } else if (approximateAge <= 17) {
    ageGroup = '16_to_17';
  } else {
    ageGroup = 'adult_18_plus';
  }

  return {
    approximateAge,
    ageGroup,
    requiresParentalConsent,
    digitalConsentThresholdAge: thresholdAge,
  };
}

/**
 * Enterprise-grade cryptographic password hashing using Node scrypt with salt.
 * Formatted as standard crypt string: $scrypt$ln=16,r=8,p=1$<salt-hex>$<hash-hex>
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`$scrypt$ln=14,r=8,p=1$${salt}$${derivedKey.toString('hex')}`);
    });
  });
}

/**
 * Constant-time password verification preventing timing-side-channel attacks.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  try {
    if (!storedHash || !storedHash.startsWith('$scrypt$')) {
      // Perform dummy scrypt hash computation to equalize timing
      await hashPassword(password);
      return false;
    }

    const parts = storedHash.split('$');
    if (parts.length < 5) return false;

    const salt = parts[3];
    const originalHash = parts[4];

    return new Promise((resolve) => {
      crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, derivedKey) => {
        if (err) return resolve(false);
        const inputHash = derivedKey.toString('hex');
        const bufA = Buffer.from(inputHash, 'hex');
        const bufB = Buffer.from(originalHash, 'hex');
        if (bufA.length !== bufB.length) return resolve(false);
        resolve(crypto.timingSafeEqual(bufA, bufB));
      });
    });
  } catch {
    return false;
  }
}

/**
 * Generates high-entropy cryptographically secure tokens (e.g. session, VPC verification).
 */
export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * One-way cryptographic SHA-256 hash for database token lookup.
 */
export function computeSha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

/**
 * Salted IP address hashing to enable security audit logs without storing raw PII IPs.
 */
const IP_SALT = process.env.AUDIT_IP_SALT || 'nila_audit_salt_2026_x7!';
export function anonymizeIpAddress(ip: string): string {
  if (!ip) return '0000000000000000';
  return crypto.createHmac('sha256', IP_SALT).update(ip).digest('hex').substring(0, 32);
}

/**
 * PII Sanitiser Interceptor: Scrubs emails, phone numbers, and common PII
 * before context is transmitted to AI inference endpoints.
 */
export function sanitizePiiForAi(text: string): string {
  if (!text) return '';
  return text
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]')
    .replace(/(\+44\s?7\d{3}|\(?07\d{3}\)?)\s?\d{3}\s?\d{3}/g, '[REDACTED_PHONE]')
    .replace(/\b(my phone number is|call me at)\s+[\d\s+-]+/gi, '$1 [REDACTED_PHONE]')
    .replace(/\b(my name is|i am)\s+([A-Z][a-z]+)\s+([A-Z][a-z]+)/gi, '$1 [Student]');
}

/**
 * Server-side Google ID Token (OpenID Connect) Verifier.
 * Validates cryptographic signature, issuer, audience, expiry, and email_verified flag.
 */
export async function verifyGoogleIdToken(idToken: string): Promise<{
  sub: string;
  email: string;
  name?: string;
  emailVerified: boolean;
} | null> {
  if (!idToken || typeof idToken !== 'string') {
    return null;
  }

  // Development/Test Mock Token Support (Allowed strictly when explicit flag is enabled)
  if (
    process.env.ALLOW_DEV_MOCK_AUTH === 'true' &&
    process.env.NODE_ENV !== 'production' &&
    idToken.startsWith('mock_google_token_')
  ) {
    try {
      const payloadStr = idToken.substring('mock_google_token_'.length);
      const parts = payloadStr.split(':');
      if (parts.length >= 2) {
        const sub = parts[0];
        const email = parts[1];
        const name = parts[2] || 'Google User';
        return {
          sub,
          email: email.toLowerCase(),
          name,
          emailVerified: true,
        };
      }
    } catch {
      return null;
    }
  }

  try {
    const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`;
    const response = await fetch(url, { method: 'GET' });

    if (!response.ok) {
      return null;
    }

    const payload = await response.json();

    // Verify Issuer
    const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
    if (!validIssuers.includes(payload.iss)) {
      return null;
    }

    // Verify Audience (if configured in environment)
    if (process.env.GOOGLE_CLIENT_ID && payload.aud !== process.env.GOOGLE_CLIENT_ID) {
      return null;
    }

    // Verify Expiration
    const nowSecs = Math.floor(Date.now() / 1000);
    if (Number(payload.exp) < nowSecs) {
      return null;
    }

    // Verify Email Verification
    const isEmailVerified = payload.email_verified === 'true' || payload.email_verified === true;
    if (!isEmailVerified || !payload.email || !payload.sub) {
      return null;
    }

    return {
      sub: String(payload.sub),
      email: String(payload.email).trim().toLowerCase(),
      name: payload.name ? String(payload.name) : undefined,
      emailVerified: true,
    };
  } catch (err) {
    console.error('Google tokeninfo verification failed:', err);
    return null;
  }
}

