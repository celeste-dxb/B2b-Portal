import { ExperienceCategory, GuestAgePolicy, TravelProduct } from '../types';

export const DEFAULT_GUEST_AGE_POLICY: GuestAgePolicy = {
  adultAgeRange: '12+ yrs',
  childAgeRange: '3–11 yrs',
  infantAgeRange: '0–2 yrs',
  adultCompulsory: true,
  minAdults: 1,
  allowChild: true,
  allowInfant: true,
  policyNote: 'At least 1 adult (12+ yrs) is required per booking.'
};

export const normalizeGuestAgePolicy = (
  policy?: Partial<GuestAgePolicy> | null
): GuestAgePolicy => {
  const adultCompulsory = policy?.adultCompulsory ?? true;
  const minAdults = adultCompulsory ? Math.max(1, Number(policy?.minAdults) || 1) : 0;
  const adultAgeRange = policy?.adultAgeRange?.trim() || DEFAULT_GUEST_AGE_POLICY.adultAgeRange;
  const childAgeRange = policy?.childAgeRange?.trim() || DEFAULT_GUEST_AGE_POLICY.childAgeRange;
  const infantAgeRange = policy?.infantAgeRange?.trim() || DEFAULT_GUEST_AGE_POLICY.infantAgeRange;
  const allowChild = policy?.allowChild ?? true;
  const allowInfant = policy?.allowInfant ?? true;

  const defaultNote = adultCompulsory
    ? `Minimum ${minAdults} adult${minAdults > 1 ? 's' : ''} (${adultAgeRange}) required per booking.`
    : `Adults optional (${adultAgeRange}); independent child/guest booking allowed.`;

  return {
    adultAgeRange,
    childAgeRange,
    infantAgeRange,
    adultCompulsory,
    minAdults,
    allowChild,
    allowInfant,
    policyNote: policy?.policyNote?.trim() || defaultNote
  };
};

export const resolveGuestAgePolicy = (
  product?: TravelProduct | null,
  experienceCategories?: ExperienceCategory[]
): GuestAgePolicy => {
  if (product?.agePolicy) {
    return normalizeGuestAgePolicy(product.agePolicy);
  }
  if (product && experienceCategories && experienceCategories.length > 0) {
    const matchedCat = experienceCategories.find(
      (c) => c.name.toLowerCase() === product.category.toLowerCase()
    );
    if (matchedCat?.agePolicy) {
      return normalizeGuestAgePolicy(matchedCat.agePolicy);
    }
  }
  return { ...DEFAULT_GUEST_AGE_POLICY };
};
