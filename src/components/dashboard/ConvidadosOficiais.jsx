import React, { useState } from 'react';
import CadastrarConvidadoModal from './CadastrarConvidadoModal';
import EmitirConviteModal from '../morador/EmitirConviteModal';
import { EmptyState, ErrorState, TableSkeleton } from '../ui/States';
import useResource from '../../hooks/useResource';
import { listConvidadosOficiais } from '../../services/moradorConvidadoService';
import { btnPrimary, btnSecondary } from '../../constants/ui';
import { formatPhone } from '../../utils/masks';

/**
 * Seção "Convidados Oficiais" do MORADOR: lista os convidados vinculados e abre o cadastro.
 * Autônoma (busca os próprios dados). Uso: <ConvidadosOficiais onNotify={showToast} />
 */
export default function ConvidadosOficiais({ onNotify }) {
  const guests = useResource(listConvidadosOficiais, 'convidados-oficiais');
  const [open, setOpen] = useState(false);
  const [emit, setEmit] = useState(null); // { guestId } | null

  const handleLinked = (result) => {
    guests.refresh();
    onNotify?.(`${result.guest.name} vinculado como convidado oficial.`);
  };

  const list = guests.data ?? [];

  return (
    <section className="mt-8 rounded-xl border border-white/[0.08] bg-brand-800 shadow-card" aria-labelledby="convidados-oficiais-titulo">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-6 py-5">
        <div>
          <h2 id="convidados-oficiais-titulo" className="text-base font-bold text-white">Convidados oficiais</h2>
          <p className="mt-0.5 text-sm text-slate-500">Pessoas vinculadas à sua unidade.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setEmit({ guestId: '' })} disabled={list.length === 0} className={btnSecondary} data-testid="abrir-emitir-convite">
            <i className="fas fa-ticket mr-2"></i>Emitir convite
          </button>
          <button type="button" onClick={() => setOpen(true)} className={btnPrimary} data-testid="abrir-cadastrar-convidado">
            <i className="fas fa-user-plus mr-2"></i>Cadastrar Convidado
          </button>
        </div>
      </div>

      {guests.loading ? (
        <TableSkeleton rows={3} />
      ) : guests.error ? (
        <ErrorState error={guests.error} onRetry={guests.reload} />
      ) : list.length === 0 ? (
        <EmptyState icon="fa-user-group" title="Nenhum convidado oficial ainda" text="Cadastre um convidado para poder enviar convites a ele." />
      ) : (
        <ul className="divide-y divide-white/[0.06]" data-testid="lista-convidados-oficiais">
          {list.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-6 py-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-brand-700 text-xs font-semibold text-slate-300">
                {g.name.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-100">{g.name}</p>
                <p className="truncate text-xs text-slate-500">{g.email}</p>
              </div>
              <p className="text-xs text-slate-400">CPF {g.cpf}</p>
              <p className="text-xs text-slate-400">{formatPhone(g.phone) || '—'}</p>
              <button type="button" onClick={() => setEmit({ guestId: String(g.guestId) })} className="text-xs font-medium text-accent hover:underline" data-testid="emitir-para-convidado">Emitir convite</button>
            </li>
          ))}
        </ul>
      )}

      {emit && (
        <EmitirConviteModal
          guests={list}
          initialGuestId={emit.guestId}
          onClose={() => setEmit(null)}
          onCreated={() => onNotify?.('Convite enviado para aprovação da portaria.')}
        />
      )}

      {open && <CadastrarConvidadoModal onClose={() => setOpen(false)} onLinked={handleLinked} />}
    </section>
  );
}
