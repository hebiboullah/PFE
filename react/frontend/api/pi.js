/**
 * GET /api/pi?n=100  →  3.1415926535...
 *
 * Reprend le format de l'ancienne API « Pi as a Service » (pi.vercel.app),
 * qui ne répond plus : `n` = nombre de décimales (9 par défaut, 100 000 au
 * maximum) ; un `n` négatif renvoie « 3 ».
 */
const { piDecimals, MAX_DIGITS } = require('./_pi');

module.exports = (req, res) => {
  const raw = req.query?.n;
  let n = raw === undefined || raw === '' ? 9 : Number(raw);

  if (!Number.isFinite(n)) {
    res.status(400).json({ error: 'n doit être un nombre' });
    return;
  }
  n = Math.floor(n);

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000, immutable');

  if (n < 0) {
    res.status(200).send('3');
    return;
  }
  if (n > MAX_DIGITS) {
    res.status(400).json({ error: `n ne peut pas dépasser ${MAX_DIGITS}` });
    return;
  }
  res.status(200).send(n === 0 ? '3' : `3.${piDecimals(n)}`);
};
