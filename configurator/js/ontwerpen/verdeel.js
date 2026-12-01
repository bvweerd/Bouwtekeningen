// Gedeelde hulpfunctie: een vlak vullen met planken.
// Volle planken met een vaste spleet; de laatste plank wordt in de lengte gerept
// zodat het vlak helemaal vol is. Een reststrook < min wordt over de spleten verdeeld.
// Geeft [{ a0, a1, rip }] terug (rip = gerepte breedte of undefined).
export function verdeelPlanken(a0, a1, w, gap, min = 25) {
  const S = a1 - a0;
  if (S <= w) return [{ a0, a1, rip: S < w - 0.01 ? S : undefined }];
  let n = Math.ceil((S + gap) / (w + gap) - 1e-6);
  let laatste = S - (n - 1) * (w + gap);
  let g = gap;
  if (laatste < min) {
    if (n === 2) {                                   // twee planken: beide even breed rippen, zodat het vlak vol is
      const b2 = (S - gap) / 2;
      return [{ a0, a1: a0 + b2, rip: b2 < w - 0.01 ? b2 : undefined }, { a0: a1 - b2, a1, rip: b2 < w - 0.01 ? b2 : undefined }];
    }
    n -= 1; laatste = w; g = (S - n * w) / (n - 1);
  }
  const uit = [];
  let a = a0;
  for (let i = 0; i < n; i++) {
    const b = i === n - 1 ? Math.min(w, laatste) : w;
    uit.push({ a0: a, a1: a + b, rip: b < w - 0.01 ? b : undefined });
    a += b + g;
  }
  return uit;
}
