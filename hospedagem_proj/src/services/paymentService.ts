import { onlyDigits } from '../utils/validators';
import { generateCode } from '../utils/security';
import type { CardData, PaymentMethod, PaymentResult } from '../types';

// RF5 - pagamento eletrônico SIMULADO (num app real seria um gateway como
// Mercado Pago, Stripe ou PagSeguro, chamado pelo servidor).
// O número completo do cartão nunca é salvo: guardamos só os 4 últimos dígitos.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

interface PaymentRequest {
  method: PaymentMethod;
  amount: number;
  card: CardData;
}

export async function processPayment({ method, amount, card }: PaymentRequest): Promise<PaymentResult> {
  await wait(1200); 

  if (!(amount > 0)) throw new Error('Valor de pagamento inválido.');

  if (method === 'card') {
    const digits = onlyDigits(card.number);
    // Cartão de teste que é sempre recusado: 4200 0000 0000 0000
    if (digits.endsWith('0000')) {
      throw new Error('Pagamento recusado pela operadora do cartão. Tente outro cartão.');
    }
    return { method: 'Cartão de crédito', last4: digits.slice(-4), transactionId: generateCode('TX') };
  }

  return { method: 'Pix', last4: null, transactionId: generateCode('PIX') };
}
