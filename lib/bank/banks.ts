/**
 * Which bank an IBAN belongs to.
 *
 * In Portugal the first four digits of the NIB name the institution, and
 * those four digits sit inside the IBAN between the country code and the
 * two check digits. That is a public fact about the number, not a guess,
 * which is what lets the send screen say whose account this is while it
 * is still being typed rather than after the money has gone.
 *
 * The list is short on purpose: it is the banks someone in Portugal is
 * likely to be sending to. A bank code that is not in it is not a
 * mistake, it is a bank we have no name for, so nothing is blocked on the
 * answer. The four-digit codes below are illustrative and must be checked
 * against the Banco de Portugal register of authorised institutions
 * before launch.
 */
const BANKS: Record<string, string> = {
  "0925": "Caixa de Crédito",
  "0010": "Banco BPI",
  "0033": "Millennium BCP",
  "0035": "Caixa Geral de Depósitos",
  "0018": "Banco Santander Totta",
  "0269": "Banco BIC Português",
  "0781": "Banco Montepio",
  "0007": "Novo Banco",
};

/** The bank a four-digit bank code belongs to, or null if we have no name for it. */
export function bankNameFor(bankCode: string): string | null {
  const digits = bankCode.replace(/\D/g, "");
  if (digits.length < 4) return null;
  return BANKS[digits.slice(0, 4)] ?? null;
}
