export function newId(): string {
  return crypto.randomUUID();
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatAmount(amount: number, currency: string): string {
  return `${currencySymbol(currency)}${amount.toLocaleString('zh-TW', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function currencySymbol(currency: string): string {
  switch (currency) {
    case 'TWD':
      return 'NT$';
    case 'USD':
      return '$';
    case 'JPY':
      return '¥';
    case 'CNY':
      return '¥';
    case 'EUR':
      return '€';
    default:
      return currency + ' ';
  }
}

export function formatMonthLabel(dateISO: string): string {
  const [y, m] = dateISO.split('-');
  return `${y}/${m}`;
}
