/** Where the feature at `at` is once the one at `index` is moved to `to`. */
export const movedIndex = (
  at: number,
  { index, to }: { index: number; to: number },
): number =>
  at === index
    ? to
    : index < at && at <= to
      ? at - 1
      : to <= at && at < index
        ? at + 1
        : at;
