import React from 'react';
import Profile from '../pages/Profile';
import { ErrorState } from './ui/States';
import useResource from '../hooks/useResource';
import { getMe } from '../services/meService';
import { getSession } from '../auth';
import { ROLE_LABELS } from '../constants/portaria';

/**
 * "Dados do perfil" do usuário autenticado (qualquer perfil): lê GET /api/me no MySQL.
 * Mostra carregando / erro com "tentar de novo" / dados — nunca fica em branco.
 */
export default function PerfilMe() {
  const me = useResource(getMe, 'perfil-me');
  const session = getSession();

  if (me.error) return <ErrorState error={me.error} onRetry={me.reload} />;
  if (!me.data) {
    return (
      <p className="py-16 text-center text-sm text-slate-500" role="status">
        Carregando seus dados...
      </p>
    );
  }

  const user = {
    name: me.data.name || session?.user?.name || '',
    email: me.data.email || session?.user?.email || '',
    cpf: me.data.cpf || '',
    phone: me.data.phone || '',
    role: ROLE_LABELS[session?.role] ?? ROLE_LABELS[me.data.role] ?? '',
  };

  // Ainda não existe PUT /api/me: recusa em vez de fingir que salvou
  const onSave = async () => {
    throw new Error('Edição de perfil indisponível');
  };

  return <Profile user={user} onSave={onSave} />;
}
