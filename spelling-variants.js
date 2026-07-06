window.SpellingVariants = (() => {
  const pairs = [
    ["fulfil", "fulfill"],
    ["neighbour", "neighbor"],
    ["practise", "practice"]
  ];
  const variants = new Map();

  for (const [a, b] of pairs) {
    variants.set(a, [b]);
    variants.set(b, [a]);
  }

  function normalize(answer) {
    return answer.trim().toLowerCase().replace(/\s+/g, " ");
  }

  function acceptedFor(answer) {
    const canonical = normalize(answer);
    return new Set([canonical, ...(variants.get(canonical) || [])]);
  }

  function equivalent(answer, expected) {
    return acceptedFor(expected).has(normalize(answer));
  }

  return { acceptedFor, equivalent, normalize, pairs };
})();
