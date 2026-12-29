// Sample answers offered on the product page. tests/pwa.test.mjs checks that the shipped model really gives these verdicts.
export const SAMPLES = [
  { text: 'Late packets are useless, so waiting for TCP to resend them just adds lag.', verdict: 'correct' },
  { text: 'UDP is more reliable and delivers packets in order.', verdict: 'incorrect' },
  { text: 'Because my friend said so.', verdict: 'unsure' },
];
