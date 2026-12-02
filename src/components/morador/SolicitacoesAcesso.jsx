import React, { useState } from 'react';
import Badge from '../ui/Badge';
import DecidirSolicitacaoModal from './DecidirSolicitacaoModal';
import { EmptyState, ErrorState, TableSkeleton } from '../ui/States';
import useResource from '../../hooks/useResource';
import { aprovarSolicitacao, listSolicitacoes } from '../../services/moradorService';
import { btnPrimary, btnSecondary } from '../../constants/ui';
import { fmtDateTime, timeAgo } from '../../utils/dates';
import { formatPhone } from '../../utils/masks';

const TABS = [
  { key: 'pendente', label: 'Pendentes' },
  { key: 'respondidas', label: 'Respondidas' },
];
const STATUS_TONE = { pendente: 'warning', aprovada: 'success', recusada: 'danger' };
const STATUS_LABEL = { pendente: 'Pendente', aprovada: 'Aprovada', recusada: 'Recusada' };

/**
 * Fila de pedidos (novo acesso / renovação) feitos pelos convidados do morador.
 * Aprovar -> o convite segue para a portaria (QR só depois dela). Props: onChanged() atualiza o badge do menu.
 */
export default function SolicitacoesAcesso({ onNotify, onChanged }) {
  const list = useResource(() => listSolicitacoes(), 'solicitacoes', { refreshMs: 15000 });
  const [tab, setTab] = useState('pendente');
  const [modal, setModal] = useState(null); // { request, mode }
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const all = list.data ?? [];
  const rows = all.filter((s) => (tab === 'pendente' ? s.status === 'pendente' : s.status !== 'pendente'));
  const pendingCount = all.filter((s) => s.status === 'pendente').length;

  const done = (result, mode, name) => {
    setModal(null);
    setError('');
    list.refresh();
    onChanged?.();
    onNotify?.(
      mode === 'recusar'
        ? `Solicitação de ${name} recusada.`
        : result.type === 'renovacao'
          ? `Renovação de ${name} aprovada.`
          : `Acesso de ${name} aprovado e enviado à portaria.`
    );
  };

  const approve = async (s) => {
    if (busyId) return;
    setBusyId(s.id);
    setError('');
    try {
      done(await aprovarSolicitacao(s.id), 'aprovar', s.guest.name);
    } catch (err) {
      setError(err.message || 'Não foi possível aprovar.');
      list.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Solicitações de acesso</h1>
        <p className="mt-1.5 text-sm text-slate-400">Pedidos dos seus convidados. Ao aprovar, a portaria faz a liberação final.</p>
      </div>

      <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-brand-800 shadow-card">
        <div role="tablist" aria-label="Filtro" className="flex gap-1 border-b border-white/[0.08] px-4 pt-3">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-t-md px-3 py-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-b-2 border-accent text-slate-100' : 'text-slate-500 hover:text-slate-200'}`}
            >
              {t.label}
              {t.key === 'pendente' && pendingCount > 0 && <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">{pendingCount}</span>}
            </button>
          ))}
        </div>

        {error && <div role="alert" data-testid="solicitacao-error" className="m-4 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300">{error}</div>}

        {list.loading ? (
          <TableSkeleton rows={3} />
        ) : list.error ? (
          <ErrorState error={list.error} onRetry={list.reload} />
        ) : rows.length === 0 ? (
          <EmptyState icon="fa-inbox" title={tab === 'pendente' ? 'Nenhuma solicitação pendente' : 'Nenhuma solicitação respondida'} text={tab === 'pendente' ? 'Quando um convidado seu pedir acesso ou renovação, ele aparece aqui.' : undefined} />
        ) : (
          <ul className="divide-y divide-white/[0.06]" data-testid="solicitacoes-lista">
            {rows.map((s) => (
              <li key={s.id} data-testid="solicitacao-row" className="px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-slate-100">{s.guest.name}</span>
                  <Badge tone={s.type === 'renovacao' ? 'info' : 'neutral'} dot={false}>{s.type === 'renovacao' ? 'Renovação' : 'Novo acesso'}</Badge>
                  <Badge tone={STATUS_TONE[s.status]}>{STATUS_LABEL[s.status]}</Badge>
                  <span className="ml-auto text-xs text-slate-500">{s.createdAt ? timeAgo(s.createdAt) : ''}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{s.guest.email}{s.guest.phone ? ` · ${formatPhone(s.guest.phone)}` : ''}</p>
                <dl className="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-3">
                  <div><dt className="text-xs text-slate-500">Ambiente</dt><dd className="text-slate-200">{s.ambiente || '—'}</dd></div>
                  <div><dt className="text-xs text-slate-500">{s.type === 'renovacao' ? 'Início do convite' : 'De'}</dt><dd className="text-slate-200">{s.from ? fmtDateTime(s.from) : '—'}</dd></div>
                  <div><dt className="text-xs text-slate-500">{s.type === 'renovacao' ? 'Pede até' : 'Até'}</dt><dd className="text-slate-200">{s.until ? fmtDateTime(s.until) : '—'}</dd></div>
                </dl>
                {s.motivo && <p className="mt-3 rounded-lg bg-brand-900/60 px-3 py-2 text-sm text-slate-300">“{s.motivo}”</p>}
                {s.status === 'recusada' && s.motivoRecusa && <p className="mt-2 text-xs text-rose-300">Motivo da recusa: {s.motivoRecusa}</p>}

                {s.status === 'pendente' && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" disabled={busyId === s.id} onClick={() => approve(s)} className={btnPrimary}>
                      {busyId === s.id ? 'Aprovando...' : 'Aprovar'}
                    </button>
                    <button type="button" disabled={busyId === s.id} onClick={() => setModal({ request: s, mode: 'editar' })} className={btnSecondary}>Editar e aprovar</button>
                    <button type="button" disabled={busyId === s.id} onClick={() => setModal({ request: s, mode: 'recusar' })} className={btnSecondary}>Recusar</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {modal && (
        <DecidirSolicitacaoModal request={modal.request} mode={modal.mode} onClose={() => setModal(null)} onDone={(r, m) => done(r, m, modal.request.guest.name)} />
      )}
    </div>
  );
}
