import React from 'react';
import Badge from '../ui/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '../ui/States';
import useResource from '../../hooks/useResource';
import { listHistorico } from '../../services/moradorService';
import { fmtDateTime } from '../../utils/dates';

/** Entradas do próprio morador e dos convidados vinculados a ele (a API filtra pelo token). */
export default function HistoricoMorador() {
  const history = useResource(listHistorico, 'morador-historico', { refreshMs: 30000 });
  const rows = history.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Histórico de acessos</h1>
        <p className="mt-1.5 text-sm text-slate-400">Suas entradas e as dos convidados vinculados à sua unidade.</p>
      </div>
      <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-brand-800 shadow-card">
        {history.loading ? (
          <TableSkeleton rows={5} />
        ) : history.error ? (
          <ErrorState error={history.error} onRetry={history.reload} />
        ) : rows.length === 0 ? (
          <EmptyState icon="fa-clock-rotate-left" title="Nenhum acesso registrado" text="As entradas aparecem aqui assim que forem lidas na portaria." />
        ) : (
          <ul className="divide-y divide-white/[0.06]" data-testid="historico-lista">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-100">
                    {r.person}
                    {r.own && <span className="ml-2 text-xs font-normal text-slate-500">(você)</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500">{r.place}{r.reason ? ` · ${r.reason}` : ''}</p>
                </div>
                <p className="text-xs text-slate-400">{r.at ? fmtDateTime(r.at) : '—'}</p>
                <Badge tone={r.allowed ? 'success' : 'danger'}>{r.allowed ? 'Autorizado' : 'Negado'}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
