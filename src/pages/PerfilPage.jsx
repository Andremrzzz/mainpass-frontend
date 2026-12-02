import React from 'react';
import { Link } from 'react-router-dom';
import PerfilMe from '../components/PerfilMe';
import { getHomeRoute, getSession } from '../auth';

/** Rota /perfil: Dados do perfil do usuário autenticado, com atalho de volta ao painel do seu perfil. */
export default function PerfilPage() {
  const home = getHomeRoute(getSession()?.role) ?? '/';
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link to={home} className="mb-6 inline-flex items-center gap-2 text-sm text-accent-muted hover:text-indigo-300">
        <i className="fas fa-arrow-left" aria-hidden="true"></i> Voltar ao painel
      </Link>
      <PerfilMe />
    </div>
  );
}
