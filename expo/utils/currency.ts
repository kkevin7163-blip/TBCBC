/**
 * Currency formatting utilities for Kenyan Shillings (KSh).
 */

/**
 * Format a number as Kenyan Shillings.
 * @example formatKES(1499) -> "KSh 1,499"
 */
export function formatKES(amount: number = 0): string {
  const rounded = Math.round(amount ?? 0);
  return `KSh ${rounded.toLocaleString('en-KE')}`;
}

/**
 * Format a number as Kenyan Shillings with decimals (for unit costs, etc.).
 * @example formatKESDecimal(8.25) -> "KSh 8.25"
 */
export function formatKESDecimal(amount: number = 0): string {
  const safeAmount = amount ?? 0;
  return `KSh ${safeAmount.toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}