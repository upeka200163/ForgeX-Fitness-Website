// Card and checkout helpers. Card data is only validated and formatted here and is never stored.

const digitsOnly = (value) => String(value || '').replace(/\D/g, '');

export const detectCardBrand = (number) => {
  const n = digitsOnly(number);
  if (/^4/.test(n)) return 'visa';
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(n)) return 'mastercard';
  if (/^3[47]/.test(n)) return 'amex';
  return 'unknown';
};

export const BRAND_LABELS = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', unknown: 'Card' };

export const formatCardNumber = (value) => {
  const n = digitsOnly(value);
  if (detectCardBrand(n) === 'amex') {
    const d = n.slice(0, 15);
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10)].filter(Boolean).join(' ');
  }
  return n.slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
};

export const formatExpiry = (value) => {
  const n = digitsOnly(value).slice(0, 4);
  if (n.length <= 2) return n;
  return `${n.slice(0, 2)}/${n.slice(2)}`;
};

export const luhnValid = (number) => {
  const n = digitsOnly(number);
  if (n.length < 12) return false;
  let sum = 0;
  let double = false;
  for (let i = n.length - 1; i >= 0; i -= 1) {
    let digit = Number(n[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
};

export const validateExpiry = (value, now = new Date()) => {
  const match = /^(\d{2})\/(\d{2})$/.exec(value || '');
  if (!match) return 'Enter the expiry as MM/YY.';
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return 'Enter a valid month (01-12).';
  // A card is valid through the end of its expiry month.
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  if (endOfMonth < now) return 'This card has expired.';
  if (year > now.getFullYear() + 20) return 'Enter a valid expiry year.';
  return '';
};

export const validateCard = ({ name, number, expiry, cvc }, now = new Date()) => {
  const errors = {};
  const brand = detectCardBrand(number);
  const n = digitsOnly(number);

  if (!String(name || '').trim() || String(name).trim().length < 2) errors.name = 'Enter the name on your card.';

  if (!n) errors.number = 'Enter your card number.';
  else if (brand === 'unknown') errors.number = 'We accept Visa, Mastercard and American Express.';
  else if (n.length !== (brand === 'amex' ? 15 : 16) || !luhnValid(n)) errors.number = 'This card number is not valid.';

  const expiryError = validateExpiry(expiry, now);
  if (expiryError) errors.expiry = expiryError;

  const cvcLength = brand === 'amex' ? 4 : 3;
  if (!/^\d+$/.test(cvc || '') || String(cvc).length !== cvcLength) errors.cvc = `Enter the ${cvcLength}-digit security code.`;

  return errors;
};

export const maskCard = (last4) => `\u2022\u2022\u2022\u2022 ${last4}`;

export const applyPromo = (code, subtotal, codes) => {
  const key = String(code || '').trim().toUpperCase();
  if (!key) return { valid: false, discount: 0, message: '' };
  const promo = codes[key];
  if (!promo) return { valid: false, discount: 0, message: 'This promo code is not valid.' };
  const discount = Math.round(subtotal * promo.percent) / 100;
  return { valid: true, code: key, discount, message: promo.label };
};

export const formatMoney = (amount) => `$${Number(amount).toFixed(2)}`;

export const addMonths = (date, months) => {
  const d = new Date(date);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
};

export const receiptNumber = (date = new Date(), random = Math.random) => {
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const suffix = Math.floor(random() * 9000 + 1000);
  return `FX-${ymd}-${suffix}`;
};

// A fixed test number that is always declined, so the failure state can be demonstrated.
export const isDeclinedTestCard = (number) => digitsOnly(number).endsWith('0002');
