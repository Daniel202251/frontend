type ReviewBinding = {
  draft: {
    epoch: string;
    intent: { owner: string; profile_hash: string; migration?: unknown };
  };
  profileHash: string;
};

type RouteBinding = {
  epoch: string;
  profileHash: string;
  migration?: unknown;
};

export function isCurrentMigrationReview(
  review: ReviewBinding,
  bundle: RouteBinding,
  owner: string,
): boolean {
  return (
    !!bundle.migration &&
    !!review.draft.intent.migration &&
    review.draft.epoch === bundle.epoch &&
    review.draft.intent.profile_hash === bundle.profileHash &&
    review.profileHash === bundle.profileHash &&
    review.draft.intent.owner === owner
  );
}
