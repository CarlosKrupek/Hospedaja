import { ApiError, fetchJson } from './api';
import { onlyDigits } from '../utils/validators';
import type { Address } from '../types';

// Formato da resposta da API ViaCEP: https://viacep.com.br
interface ViaCepResponse {
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean | string;
}

export async function getAddressByCep(cep: string): Promise<Address> {
  const digits = onlyDigits(cep);
  if (digits.length !== 8) throw new ApiError('O CEP deve ter 8 dígitos.');

  const data = await fetchJson<ViaCepResponse>(`https://viacep.com.br/ws/${digits}/json/`);
  if (data.erro) throw new ApiError('CEP não encontrado.');

  return {
    street: data.logradouro ?? '',
    neighborhood: data.bairro ?? '',
    city: data.localidade ?? '',
    state: data.uf ?? '',
  };
}
