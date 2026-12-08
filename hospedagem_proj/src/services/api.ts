export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface FetchOptions extends RequestInit {
  timeout?: number;
}

export async function fetchJson<T>(url: string, { timeout = 10000, ...options }: FetchOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) {
      throw new ApiError(`O serviço respondeu com erro (${response.status}).`, response.status);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('Tempo de resposta esgotado. Verifique sua conexão.');
    }
    throw new ApiError('Não foi possível conectar. Verifique sua internet.');
  } finally {
    clearTimeout(timer);
  }
}
