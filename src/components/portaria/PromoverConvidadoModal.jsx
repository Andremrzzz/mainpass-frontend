import React, { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import FormField from '../ui/FormField';
import SearchInput from '../ui/SearchInput';
import { EmptyState, ErrorState } from '../ui/States';
import { listConvidadosParaPromover, promoverConvidado } from '../../services/promocaoService';
import { ApiError } from '../../services/api';
import { btnPrimary, btnSecondary, inputBase, inputErr, inputOk } from '../../constants/ui';
import { formatPhone } from '../../utils/masks';

/**
 * Portaria: promove um CONVIDADO a MORADOR, vinculando-o a bloco/unidade.
 * Na próxima sincronização de sessão do usuário, a interface dele passa a ser a do Morador.
 */
export default function PromoverConvidadoModal({ onClose, onPromoted }) {
  const [query, setQuery] = useState('');
  const [list, setList] = useState({ loading: true, error: null, items: [] });
  const [selected, setSelected] = useState(null);
  const [bloco, setBloco] = useState('');
  const [unidade, setUnidade] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setList((s) => ({ ...s, loading: true, error: null }));
    const timer = setTimeout(async () => {
      try {
        const items = await listConvidadosParaPromover(query);
        if (alive) setList({ loading: false, error: null, items });
      } catch (err) {
        if (alive) setList({ loading: false, error: err, items: [] });
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [query]);

  const blocoErr = submitted && !bloco.trim() ? 'Informe o bloco.' : '';
  const unidadeErr = submitted && !unidade.trim() ? 'Informe o apartamento.' : '';

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (!selected || !bloco.trim() || !unidade.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const result = await promoverConvidado(selected.id, { bloco, unidade });
      onPromoted?.(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível promover o convidado.');
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Promover convidado a morador"
      subtitle="O usuário passa a ter o painel completo de Morador, vinculado à unidade informada."
      onClose={onClose}
      dismissible={!saving}
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className={btnSecondary}>Cancelar</button>
          <button type="submit" form="promover-form" disabled={saving} className={btnPrimary} data-testid="promover-confirmar">
            {saving ? 'Promovendo...' : 'Promover a morador'}
          </button>
        </div>
      }
    >
      <form id="promover-form" onSubmit={submit} noValidate className="space-y-5">
        {error && <div role="alert" data-testid="promover-error" className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300">{error}</div>}

        <SearchInput value={query} onChange={setQuery} placeholder="Buscar convidado por nome, e-mail ou CPF" label="Buscar convidado" />

        <div className="max-h-56 overflow-y-auto rounded-lg border border-white/[0.08]">
          {list.error ? (
            <ErrorState error={list.error} onRetry={() => setQuery((q) => q + '')} />
          ) : list.loading ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">Buscando...</p>
          ) : list.items.length === 0 ? (
            <EmptyState icon="fa-user" title="Nenhum convidado encontrado" />
          ) : (
            <ul className="divide-y divide-white/[0.06]" role="radiogroup" aria-label="Convidados">
              {list.items.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected?.id === u.id}
                    data-testid="promover-candidato"
                    onClick={() => setSelected(u)}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${selected?.id === u.id ? 'bg-accent/10' : 'hover:bg-white/[0.03]'}`}
                  >
                    <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selected?.id === u.id ? 'border-accent bg-accent' : 'border-white/25'}`}></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-100">{u.name}</span>
                      <span className="block truncate text-xs text-slate-500">{u.email}{u.cpf ? ` · CPF ${u.cpf}` : ''}{u.phone ? ` · ${formatPhone(u.phone)}` : ''}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {submitted && !selected && <p className="text-xs text-rose-400" role="alert">Selecione o convidado.</p>}

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="promover-bloco" label="Bloco" error={blocoErr}>
            <input id="promover-bloco" value={bloco} maxLength={20} onChange={(e) => setBloco(e.target.value)} placeholder="Ex.: B" className={`${inputBase} ${blocoErr ? inputErr : inputOk}`} />
          </FormField>
          <FormField id="promover-unidade" label="Apartamento / unidade" error={unidadeErr}>
            <input id="promover-unidade" value={unidade} maxLength={20} onChange={(e) => setUnidade(e.target.value)} placeholder="Ex.: 42" className={`${inputBase} ${unidadeErr ? inputErr : inputOk}`} />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}
