import React, { useState } from 'react';
import { BoltIcon } from '@heroicons/react/24/outline';
import { Card } from './ui';
import { tr } from '../i18n/tr';

/**
 * Test de débit descendant : télécharge des décimales de π servies par
 * l'API du projet (/api/speedtest) et mesure le temps. Utile pour vérifier
 * rapidement une ligne fibre depuis un navigateur chez le client.
 */

const PARALLEL = 4;
const ROUNDS = 3;

const bust = () => `t=${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const measureLatency = async (count = 5) => {
  const samples = [];
  for (let i = 0; i < count; i += 1) {
    const t0 = performance.now();
    // eslint-disable-next-line no-await-in-loop
    const r = await fetch(`/api/pi?n=1&${bust()}`, { cache: 'no-store' });
    // eslint-disable-next-line no-await-in-loop
    await r.text();
    samples.push(performance.now() - t0);
  }
  samples.sort((a, b) => a - b);
  return samples[Math.floor(samples.length / 2)];
};

const downloadRound = async (mb) => {
  const t0 = performance.now();
  const sizes = await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      const r = await fetch(`/api/speedtest?mb=${mb}&${bust()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return (await r.arrayBuffer()).byteLength;
    })
  );
  const seconds = (performance.now() - t0) / 1000;
  const bytes = sizes.reduce((a, b) => a + b, 0);
  return { mbps: (bytes * 8) / seconds / 1e6, bytes, seconds };
};

export const rateLine = (mbps) => {
  if (mbps >= 200) return ['Excellent', 'text-emerald-600'];
  if (mbps >= 50) return ['Bon', 'text-primary-600'];
  if (mbps >= 10) return ['Moyen', 'text-amber-600'];
  return ['Faible', 'text-red-600'];
};

const SpeedTest = () => {
  const [state, setState] = useState({ status: 'idle' });

  const run = async () => {
    setState({ status: 'running', step: 'Latence…' });
    try {
      const latency = await measureLatency();
      // Premier passage léger, puis taille adaptée à la ligne.
      setState({ status: 'running', step: 'Débit…', latency });
      const warm = await downloadRound(0.5);
      const mb = warm.seconds < 1 ? 4 : 1;
      let best = warm;
      for (let i = 0; i < ROUNDS; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const r = await downloadRound(mb);
        if (r.mbps > best.mbps) best = r;
        setState({ status: 'running', step: `Débit… ${Math.round(best.mbps)} Mbit/s`, latency });
      }
      setState({ status: 'done', latency, mbps: best.mbps });
    } catch (e) {
      setState({
        status: 'error',
        message:
          window.location.hostname === 'localhost'
            ? 'Le test fonctionne sur la version déployée (Vercel) ou avec « vercel dev ».'
            : e.message || 'Test impossible',
      });
    }
  };

  const [label, color] = state.mbps ? rateLine(state.mbps) : ['', ''];

  return (
    <Card title={<span className="inline-flex items-center gap-2"><BoltIcon className="h-5 w-5" /> {tr("Test de débit")}</span>}>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        {tr("Mesure le débit descendant et la latence de la connexion de cet appareil vers le backoffice.")}
      </p>

      {state.status === 'done' && (
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">{tr("Débit descendant")}</p>
            <p className="text-3xl font-bold tabular-nums text-gray-900 dark:text-white">
              {state.mbps >= 100 ? Math.round(state.mbps) : state.mbps.toFixed(1)} <span className="text-base font-medium">{tr("Mbit/s")}</span>
            </p>
            <p className={`text-sm font-semibold ${color}`}>{label}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">{tr("Latence")}</p>
            <p className="text-3xl font-bold tabular-nums text-gray-900 dark:text-white">
              {Math.round(state.latency)} <span className="text-base font-medium">{tr("ms")}</span>
            </p>
          </div>
        </div>
      )}

      {state.status === 'error' && (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300">{state.message}</p>
      )}

      <div className="mt-4 flex items-center gap-3">
        <button type="button" className="btn-primary" onClick={run} disabled={state.status === 'running'}>
          {state.status === 'running' ? state.step : state.status === 'done' ? tr('Relancer') : tr('Lancer le test')}
        </button>
        <a className="text-xs text-gray-500 hover:underline" href="/api/pi?n=1000" target="_blank" rel="noreferrer">
          API π : /api/pi?n=1000
        </a>
      </div>
      <p className="mt-3 text-xs text-gray-400">
        {tr("Le résultat dépend aussi du Wi-Fi et de l'appareil. Pour mesurer la ligne fibre seule, branchez-vous en câble sur la box.")}
      </p>
    </Card>
  );
};

export default SpeedTest;
