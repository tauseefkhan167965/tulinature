export type UpiPaymentDetails = {
  upiId: string;
  payeeName: string;
  amountPaise: number;
  note: string;
};

export function isValidUpiId(value: string): boolean {
  return /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(value.trim());
}

export function rupeesToPaise(value: string): number {
  const amount = Number(value.trim());
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Enter a price greater than zero.");
  }

  const paise = Math.round(amount * 100);
  if (!Number.isSafeInteger(paise) || paise <= 0) {
    throw new Error("Enter a valid price with up to two decimal places.");
  }

  return paise;
}

export function formatRupees(amountPaise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountPaise / 100);
}

export function createUpiPaymentUri({
  upiId,
  payeeName,
  amountPaise,
  note,
}: UpiPaymentDetails): string {
  if (!isValidUpiId(upiId)) {
    throw new Error("Enter a valid UPI ID before creating a payment QR.");
  }
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
    throw new Error("The payment amount must be greater than zero.");
  }

  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: payeeName.trim(),
    am: (amountPaise / 100).toFixed(2),
    cu: "INR",
    tn: note.trim().slice(0, 80),
  });

  return `upi://pay?${params.toString()}`;
}