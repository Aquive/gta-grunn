/** Debounce: roept fn pas aan na `ms` stilte, met de laatste argumenten. */
export function debounce(fn, ms, { setT = setTimeout, clearT = clearTimeout } = {}) {
  let id = null;
  const d = (...args) => {
    if (id != null) clearT(id);
    id = setT(() => { id = null; fn(...args); }, ms);
  };
  d.cancel = () => { if (id != null) clearT(id); id = null; };
  return d;
}

/** Deelbare querystring: ?x=&z=&h= met 1 decimaal. */
export function shareQuery(car) {
  return `?x=${car.x.toFixed(1)}&z=${car.z.toFixed(1)}&h=${car.heading.toFixed(1)}`;
}
