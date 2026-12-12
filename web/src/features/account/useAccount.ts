import { useAccountContext, type AccountContextValue } from './AccountContext';

export type { AccountContextValue };

/**
 * The signed-in account, loaded from the FastAPI backend.
 *
 * Guest mode means no valid token is stored. Nothing is invented: a guest sees
 * an empty profile until they sign in or create an account.
 */
export function useAccount(): AccountContextValue {
  return useAccountContext();
}
