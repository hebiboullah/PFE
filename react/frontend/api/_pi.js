/**
 * Calcul des décimales de π (formule de Machin, entiers BigInt).
 * π = 16·arctan(1/5) − 4·arctan(1/239)
 *
 * Le résultat est gardé en mémoire tant que l'instance de la fonction vit :
 * on calcule une fois le plus grand nombre de décimales demandé, puis on
 * découpe.
 */

const MAX_DIGITS = 100000;
let cache = '';

function arctanInv(x, unity) {
  let sum = 0n;
  let term = unity / x;
  let n = 1n;
  let sign = 1n;
  const x2 = x * x;
  while (term !== 0n) {
    sum += sign * (term / n);
    term /= x2;
    n += 2n;
    sign = -sign;
  }
  return sum;
}

/** Renvoie les `n` premières décimales de π (sans le « 3. »). */
function piDecimals(n) {
  const count = Math.max(0, Math.min(MAX_DIGITS, Math.floor(n)));
  if (cache.length < count) {
    const guard = 10n;
    const unity = 10n ** (BigInt(count) + guard);
    const pi = 4n * (4n * arctanInv(5n, unity) - arctanInv(239n, unity));
    cache = (pi / 10n ** guard).toString().slice(1);
  }
  return cache.slice(0, count);
}

module.exports = { piDecimals, MAX_DIGITS };
