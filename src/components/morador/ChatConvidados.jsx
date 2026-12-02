import React, { useEffect, useRef, useState } from 'react';
import { EmptyState, ErrorState } from '../ui/States';
import useResource from '../../hooks/useResource';
import { listConvidadosOficiais } from '../../services/moradorConvidadoService';
import { listChat, markChatRead, sendChat } from '../../services/moradorService';
import { MESSAGE_MAX_LENGTH } from '../../constants/convidado';
import { fmtDateTime } from '../../utils/dates';

/**
 * "Chat com Convidados" do Morador: conversas persistidas no MySQL com cada convidado vinculado
 * (GET/POST /api/morador/chat/{convidadoId}; atualiza por polling a cada 4 s).
 */
export default function ChatConvidados() {
  const guests = useResource(listConvidadosOficiais, 'chat-guests');
  const [selectedId, setSelectedId] = useState(null);
  const list = guests.data ?? [];
  const current = list.find((g) => g.guestId === selectedId) ?? null;

  useEffect(() => {
    if (!selectedId && list.length > 0) setSelectedId(list[0].guestId);
  }, [list, selectedId]);

  if (guests.loading) return <p className="py-16 text-center text-sm text-slate-500">Carregando convidados...</p>;
  if (guests.error) return <ErrorState error={guests.error} onRetry={guests.reload} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Chat com Convidados</h1>
        <p className="mt-1.5 text-sm text-slate-400">Converse com os convidados vinculados à sua unidade.</p>
      </div>

      {list.length === 0 ? (
        <section className="rounded-xl border border-white/[0.08] bg-brand-800 shadow-card">
          <EmptyState icon="fa-comments" title="Nenhum convidado vinculado" text="Cadastre um convidado em “Meus Convidados” para conversar com ele aqui." />
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
          <ul className="max-h-[min(70vh,640px)] overflow-y-auto rounded-xl border border-white/[0.08] bg-brand-800 shadow-card" aria-label="Convidados" data-testid="chat-convidados-lista">
            {list.map((g) => (
              <li key={g.guestId}>
                <button
                  type="button"
                  onClick={() => setSelectedId(g.guestId)}
                  className={`block w-full border-b border-white/[0.06] px-4 py-3 text-left transition-colors hover:bg-white/[0.03] ${g.guestId === selectedId ? 'bg-white/[0.05]' : ''}`}
                >
                  <p className="truncate text-sm font-medium text-slate-100">{g.name}</p>
                  <p className="truncate text-xs text-slate-500">{g.email}</p>
                </button>
              </li>
            ))}
          </ul>
          {current && <Conversa key={current.guestId} guest={current} />}
        </div>
      )}
    </div>
  );
}

function Conversa({ guest }) {
  const conv = useResource(() => listChat(guest.guestId), `chat-${guest.guestId}`, { refreshMs: 4000 });
  const messages = conv.data ?? [];
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  const incoming = messages.filter((m) => !m.mine && !m.lida).length;

  useEffect(() => {
    if (incoming > 0) markChatRead(guest.guestId);
  }, [incoming, guest.guestId]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages.length]);

  const submit = async () => {
    const clean = text.trim();
    if (!clean || sending) return;
    setSending(true);
    setError('');
    try {
      await sendChat(guest.guestId, clean);
      setText('');
      conv.refresh();
    } catch (err) {
      setError(err.message || 'Não foi possível enviar a mensagem.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="flex h-[min(70vh,640px)] flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-brand-800 shadow-card" aria-label={`Conversa com ${guest.name}`}>
      <div className="border-b border-white/[0.08] px-5 py-4">
        <p className="truncate text-sm font-semibold text-slate-100">{guest.name}</p>
        <p className="truncate text-xs text-slate-500">Convidado · {guest.email}</p>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto px-5 py-4" role="log" aria-live="polite" data-testid="chat-morador-log">
        {conv.error ? (
          <ErrorState error={conv.error} onRetry={conv.reload} />
        ) : conv.loading && !conv.data ? (
          <p className="py-10 text-center text-sm text-slate-500">Carregando conversa...</p>
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">Nenhuma mensagem ainda.</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm sm:max-w-[70%] ${m.mine ? 'rounded-br-md bg-accent text-white' : 'rounded-bl-md border border-white/[0.08] bg-brand-700 text-slate-200'}`} data-mine={m.mine}>
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <p className={`mt-1 text-right text-[11px] ${m.mine ? 'text-indigo-200' : 'text-slate-500'}`}>{m.ts ? fmtDateTime(m.ts) : ''}</p>
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="border-t border-white/[0.08] p-3"
      >
        {error && <p className="mb-2 text-xs text-rose-400" role="alert">{error}</p>}
        <div className="flex items-end gap-2">
          <textarea
            id="chat-morador-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            maxLength={MESSAGE_MAX_LENGTH}
            rows={1}
            placeholder="Escreva uma mensagem..."
            aria-label="Mensagem"
            className="max-h-32 min-h-[2.5rem] flex-1 resize-none rounded-lg border border-white/[0.08] bg-brand-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-accent/70"
          />
          <button type="submit" disabled={sending || !text.trim()} className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50">
            Enviar
          </button>
        </div>
      </form>
    </section>
  );
}
