import React, { useState } from 'react';
import Badge from '../ui/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '../ui/States';
import useResource from '../../hooks/useResource';
import { abrirChamado, listMeusChamados } from '../../services/moradorService';
import { fmtDateTime } from '../../utils/dates';

const CATEGORIAS = ['Acesso / QR Code', 'Convidados', 'Segurança', 'Manutenção', 'Outro'];
const input = 'w-full rounded-lg border border-white/[0.08] bg-brand-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-accent/70';

/** "Chamados / Suporte" do Morador: abre chamados para a portaria e acompanha o status (MySQL, /api/chamados). */
export default function SuporteMorador({ onNotify }) {
  const chamados = useResource(listMeusChamados, 'meus-chamados', { refreshMs: 15000 });
  const [categoria, setCategoria] = useState(CATEGORIAS[0]);
  const [assunto, setAssunto] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const a = assunto.trim();
    const m = mensagem.trim();
    if (a.length < 3) return setError('Informe o assunto (mínimo 3 caracteres).');
    if (m.length < 5) return setError('Descreva o problema (mínimo 5 caracteres).');
    setSaving(true);
    setError('');
    try {
      await abrirChamado({ assunto: `[${categoria}] ${a}`.slice(0, 150), mensagem: m });
      setAssunto('');
      setMensagem('');
      chamados.refresh();
      onNotify?.('Chamado enviado à portaria.');
    } catch (err) {
      setError(err.message || 'Não foi possível abrir o chamado.');
    } finally {
      setSaving(false);
    }
  };

  const rows = chamados.data ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Chamados / Suporte</h1>
        <p className="mt-1.5 text-sm text-slate-400">Abra um pedido de suporte para a portaria e acompanhe o andamento.</p>
      </div>

      <form onSubmit={submit} className="space-y-4 rounded-xl border border-white/[0.08] bg-brand-800 p-6 shadow-card" noValidate>
        <h2 className="text-base font-semibold text-slate-100">Novo chamado</h2>
        <div className="grid gap-4 sm:grid-cols-[14rem_1fr]">
          <label className="block text-sm text-slate-300">
            Categoria
            <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={`${input} mt-1.5`} disabled={saving}>
              {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="block text-sm text-slate-300">
            Assunto
            <input value={assunto} onChange={(e) => setAssunto(e.target.value)} maxLength={120} className={`${input} mt-1.5`} placeholder="Resumo do pedido" disabled={saving} />
          </label>
        </div>
        <label className="block text-sm text-slate-300">
          Descrição
          <textarea value={mensagem} onChange={(e) => setMensagem(e.target.value)} maxLength={2000} rows={4} className={`${input} mt-1.5`} placeholder="Descreva o que você precisa" disabled={saving} />
        </label>
        {error && <p className="text-sm text-rose-400" role="alert">{error}</p>}
        <button type="submit" disabled={saving} className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-60">
          {saving ? 'Enviando...' : 'Enviar chamado'}
        </button>
      </form>

      <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-brand-800 shadow-card">
        <h2 className="border-b border-white/[0.08] px-6 py-4 text-base font-semibold text-slate-100">Meus chamados</h2>
        {chamados.loading ? (
          <TableSkeleton rows={3} />
        ) : chamados.error ? (
          <ErrorState error={chamados.error} onRetry={chamados.reload} />
        ) : rows.length === 0 ? (
          <EmptyState icon="fa-headset" title="Nenhum chamado aberto" text="Seus chamados e o andamento aparecem aqui." />
        ) : (
          <ul className="divide-y divide-white/[0.06]" data-testid="meus-chamados">
            {rows.map((c) => (
              <li key={c.id} className="px-6 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-100">{c.assunto}</p>
                  <Badge tone={c.status === 'resolvido' ? 'success' : 'warning'}>{c.status === 'resolvido' ? 'Resolvido' : 'Aberto'}</Badge>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-400">{c.mensagem}</p>
                <p className="mt-1.5 text-xs text-slate-500">
                  Aberto em {c.criadoEm ? fmtDateTime(c.criadoEm) : '—'}
                  {c.resolvidoEm ? ` · Resolvido em ${fmtDateTime(c.resolvidoEm)}` : ' · Aguardando a portaria'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
