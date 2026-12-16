export const CREDITS = {
  SIGNUP_BONUS: 6,
  POST_THEORY_COST: 6,
  POST_PROTOTYPE_COST: 15,
  REVIEW_REWARD: 2,
  CHECKIN_REWARD: 2,
  HELPFUL_REWARD: 1,
  MIN_REVIEWS_FOR_NO_REFUND: 5,
} as const;

export interface CreditPack {
  id: string;
  credits: number;
  priceInr: number;
  amountPaise: number;
  label: string;
}

export const CREDIT_PACKS: readonly CreditPack[] = [
  { id: 'pack_20', credits: 20, priceInr: 199, amountPaise: 19900, label: '20 credits' },
  { id: 'pack_50', credits: 50, priceInr: 449, amountPaise: 44900, label: '50 credits' },
  { id: 'pack_120', credits: 120, priceInr: 999, amountPaise: 99900, label: '120 credits' },
];
