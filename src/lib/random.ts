import type { RandomUint32 } from '@/domain/wheel';

export const cryptoUint32: RandomUint32 = () => crypto.getRandomValues(new Uint32Array(1))[0];
