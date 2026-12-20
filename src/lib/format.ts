export function formatPrice(
  price: number | string | null | undefined,
  currency: string | null | undefined,
): string {
  const value = Number(price);
  if (Number.isNaN(value)) {
    return '—';
  }
  const fractionDigits = currency === 'IDR' ? 0 : 2;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency ?? 'IDR',
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(value);
  } catch {
    return `${currency ?? ''} ${value}`;
  }
}

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return '—';
  }
  return d.toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
