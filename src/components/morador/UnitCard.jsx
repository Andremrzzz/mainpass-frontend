import React from 'react';

/** Dados da unidade do morador (vêm de GET /api/me: sempre os vigentes no banco). */
export default function UnitCard({ me }) {
  const hasUnit = Boolean(me?.bloco || me?.unidade);
  return (
    <section className="rounded-xl border border-white/[0.08] bg-brand-800 shadow-card" aria-labelledby="unit-card-title" data-testid="unit-card">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 px-6 py-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-brand-700 text-slate-300">
            <i className="fas fa-building"></i>
          </span>
          <div>
            <h2 id="unit-card-title" className="text-base font-semibold text-slate-100">Minha unidade</h2>
            <p className="text-sm text-slate-500">{hasUnit ? 'Vinculada ao seu cadastro de morador.' : 'Unidade ainda não informada pela portaria.'}</p>
          </div>
        </div>
        {hasUnit && (
          <dl className="flex gap-8 sm:ml-auto">
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Bloco</dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-100">{me.bloco || '—'}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Apartamento</dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-100">{me.unidade || '—'}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Perfil</dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-100">Morador</dd>
            </div>
          </dl>
        )}
      </div>
    </section>
  );
}
