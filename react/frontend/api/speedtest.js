/**
 * GET /api/speedtest?mb=2  →  2 Mo de décimales de π, jamais mis en cache.
 *
 * Sert au test de débit du backoffice : le navigateur télécharge ce contenu
 * et mesure le temps. Les décimales (10 000, calculées une fois) sont
 * répétées jusqu'à la taille demandée. 4 Mo au maximum (limite de réponse
 * des fonctions Vercel : 4,5 Mo).
 */
const { piDecimals } = require('./_pi');

const MAX_MB = 4;
let block = null;

module.exports = (req, res) => {
  const mb = Math.min(MAX_MB, Math.max(0.1, Number(req.query?.mb) || 1));
  const size = Math.floor(mb * 1024 * 1024);

  if (!block) block = Buffer.from(piDecimals(10000), 'ascii');
  const body = Buffer.allocUnsafe(size);
  for (let i = 0; i < size; i += block.length) block.copy(body, i, 0, Math.min(block.length, size - i));

  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', String(size));
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.status(200).send(body);
};
