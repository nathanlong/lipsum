/**
 * The traditional opening, from Cicero's "De finibus bonorum et malorum"
 * as mangled by typesetters. Used when the "Start with Lorem ipsum"
 * preference is on.
 */
export const CANONICAL_SENTENCE = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

/** The canonical sentence as bare lowercase words (no punctuation). */
export const CANONICAL_WORDS: readonly string[] = CANONICAL_SENTENCE.toLowerCase()
  .replace(/[.,]/g, '')
  .split(' ');

const CLASSIC = `
  lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor
  incididunt ut labore et dolore magna aliqua enim ad minim veniam quis
  nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat
  duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla
  pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui
  officia deserunt mollit anim id est laborum
`;

const ADDITIONS = `
  aenean aliquam ante arcu augue blandit cras curabitur diam donec egestas
  eget eros facilisis felis gravida integer justo lacus lectus libero ligula
  mauris morbi nam nec nunc odio orci pellentesque quam risus sapien tellus
  tortor urna vitae vivamus
`;

/**
 * Word list for random text: the classic lorem ipsum passage's vocabulary plus
 * common additions from the traditional generators. All lowercase, unique, ASCII.
 */
export const WORDS: readonly string[] = `${CLASSIC} ${ADDITIONS}`.trim().split(/\s+/);
