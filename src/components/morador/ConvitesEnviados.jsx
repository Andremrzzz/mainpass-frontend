import React from 'react';
import StatusBadge from '../dashboard/StatusBadge';
import { EmptyState } from '../ui/States';
import { btnPrimary } from '../../constants/ui';
import { fmtDateTime } from '../../utils/dates';

/**
 * Convites criados pelo morador logado (todos os status, inclusive "Aguardando portaria").
 * Props: passes (com status calculado), onNew, onSelect(id)
 */
export default function ConvitesEnviados({ passes, onNew, onSelect }) {
  return (
    <section className="mt-8 rounded-xl border border-white/[0.08] bg-brand-800 shadow-card" aria-labelledby="convites-enviados-titulo">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-6 py-5">
        <div>
          <h2 id="convites-enviados-titulo" className="text-base font-semibold text-slate-100">Convites enviados</h2>
          <p className="mt-0.5 text-sm text-slate-500">O QR Code é liberado depois que a portaria aprovar.</p>
        </div>
        <button type="button" onClick={onNew} className={btnPrimary} data-testid="novo-convite-convidados">
          <i className="fas fa-plus mr-2"></i>Novo convite
        </button>
      </div>
      {passes.length === 0 ? (
        <EmptyState icon="fa-ticket" title="Nenhum convite ainda" text="Crie um convite para um visitante." />
      ) : (
        <ul className="divide-y divide-white/[0.06]" data-testid="lista-convites-enviados">
          {passes.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-100">{p.guest.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {p.unit} · até {fmtDateTime(p.validUntil)}
                </p>
                {p.status === 'pendente' && <p className="mt-1 text-xs font-medium text-amber-400">Aguardando aprovação da portaria</p>}
                {p.status === 'recusado' && p.motivoRecusa && <p className="mt-1 text-xs text-rose-400">Motivo: {p.motivoRecusa}</p>}
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={p.status} />
                {p.status === 'valido' && (
                  <button type="button" onClick={() => onSelect(p.id)} className="text-xs font-medium text-accent hover:underline">Ver QR Code</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
