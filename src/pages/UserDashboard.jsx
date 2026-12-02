import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import Header from '../components/dashboard/Header';
import Sidebar from '../components/dashboard/Sidebar';
import EntryHistory from '../components/dashboard/EntryHistory';
import PassesSection from '../components/dashboard/PassesSection';
import NewInviteModal from '../components/dashboard/NewInviteModal';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/States';
import QrModal from '../components/dashboard/QrModal';
import ConvidadosOficiais from '../components/dashboard/ConvidadosOficiais';
import SolicitacoesAcesso from '../components/morador/SolicitacoesAcesso';
import HistoricoMorador from '../components/morador/HistoricoMorador';
import ConvitesEnviados from '../components/morador/ConvitesEnviados';
import ChatConvidados from '../components/morador/ChatConvidados';
import SuporteMorador from '../components/morador/SuporteMorador';
import UnitCard from '../components/morador/UnitCard';
import Toast from '../components/dashboard/Toast';
import Profile from './Profile';
import AccessHistory from './AccessHistory';

import useBodyScrollLock from '../hooks/useBodyScrollLock';
import useNow from '../hooks/useNow';
import useResource from '../hooks/useResource';
import useToast from '../hooks/useToast';
import useSessionSync from '../hooks/useSessionSync';
import { listMeusConvites } from '../services/conviteService';
import { countSolicitacoesPendentes } from '../services/moradorService';

import { AVAILABLE_MENUS, menuItemsFor } from '../constants/dashboard';
import { getMe } from '../services/meService';
import { getStatus, toPass } from '../utils/passes';
import { ROLES, clearSession, getSession } from '../auth';
import { ROLE_LABELS } from '../constants/portaria';

/**
 * Dashboard do Morador (ROLE_USER). O Convidado usa /convidado; o porteiro vê só o histórico de entradas.
 * Orquestra o layout e mantém apenas o estado global da página;
 * cada bloco visual vive em seu próprio componente.
 */
export default function UserDashboard({ userName: initialName }) {
  const navigate = useNavigate();
  const session = getSession();
  const isPorteiro = session?.role === ROLES.PORTEIRO;
  // Papel exibido vem SEMPRE da sessão (Morador, Convidado, Porteiro...), nunca de um texto fixo
  const roleLabel = ROLE_LABELS[session?.role] ?? 'Morador';

  // Perfil SEMPRE do usuário real (GET /api/me no MySQL); antes de carregar usa só o que veio no login
  const [profile, setProfile] = useState({
    name: initialName || session?.user?.name || '',
    email: session?.user?.email || '',
    cpf: '',
    phone: '',
    role: roleLabel,
  });
  const meRes = useResource(getMe, 'me-profile');
  useEffect(() => {
    const d = meRes.data;
    if (!d) return;
    setProfile((p) => ({ ...p, name: d.name || p.name, email: d.email || p.email, cpf: d.cpf || '', phone: d.phone || '' }));
  }, [meRes.data]);
  const [activeMenu, setActiveMenu] = useState('passes');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedPassId, setSelectedPassId] = useState(null);
  const [toast, showToast] = useToast();
  const [creating, setCreating] = useState(false);
  const now = useNow(30000);

  // Perfil e unidade lidos do servidor; se a portaria mudar o perfil, a sessão e a tela acompanham (/convidado <-> /dashboard)
  const { me } = useSessionSync({ enabled: !isPorteiro });
  useEffect(() => {
    if (!me || isPorteiro) return;
    setProfile((p) => ({
      ...p,
      name: me.name || p.name,
      email: me.email || p.email,
      cpf: me.cpf || p.cpf,
      phone: me.phone || p.phone,
      unit: me.bloco || me.unidade ? `Apartamento ${me.unidade || '—'} · Bloco ${me.bloco || '—'}` : '',
    }));
  }, [me, isPorteiro]);

  // Badge de pendências do menu "Solicitações de Acesso"
  const pending = useResource(isPorteiro ? () => Promise.resolve(0) : countSolicitacoesPendentes, isPorteiro ? 'none-count' : 'req-count', { refreshMs: 15000 });

  // Convites do morador (o status muda sozinho quando a portaria aprova/recusa: atualiza a cada 15 s)
  const convites = useResource(isPorteiro ? () => Promise.resolve([]) : listMeusConvites, isPorteiro ? 'none' : 'my-invites', { refreshMs: 15000 });

  const passes = useMemo(
    () => (convites.data ?? []).map((c) => toPass(c, profile.name)).map((p) => ({ ...p, status: getStatus(p, now) })),
    [convites.data, now, profile.name]
  );
  const selectedPass = passes.find((p) => p.id === selectedPassId) ?? null;

  // Trava o scroll do fundo quando há drawer ou modal aberto
  useBodyScrollLock(sidebarOpen || Boolean(selectedPass));

  const handleMenuSelect = (key) => {
    setActiveMenu(key);
    setSidebarOpen(false);
    if (!AVAILABLE_MENUS.includes(key)) showToast('Esta seção estará disponível em breve.');
  };

  const handleLogout = () => {
    setSidebarOpen(false);
    clearSession();
    navigate('/', { replace: true });
  };

  const handleCreated = (convite) => {
    // aparece na hora (o backend devolveu o convite) e depois confirma com um GET
    if (convite) convites.setData((prev) => [convite, ...(prev ?? []).filter((c) => c.id !== convite.id)]);
    convites.refresh();
  };

  const renderContent = () => {
    switch (activeMenu) {
      case 'perfil':
        return <Profile user={profile} onSave={(data) => setProfile((prev) => ({ ...prev, ...data }))} />;
      case 'historico':
        return isPorteiro ? <AccessHistory /> : <HistoricoMorador />;
      case 'convidados':
        return (
          <>
            <ConvidadosOficiais onNotify={showToast} />
            <ConvitesEnviados passes={passes} onNew={() => setCreating(true)} onSelect={setSelectedPassId} />
          </>
        );
      case 'suporte':
        return <SuporteMorador onNotify={showToast} />;
      case 'chat':
        return <ChatConvidados />;
      case 'solicitacoes':
        return <SolicitacoesAcesso onNotify={showToast} onChanged={pending.refresh} />;
      default:
        if (isPorteiro) return <EntryHistory />;
        if (convites.loading) return <TableSkeleton rows={4} />;
        if (convites.error) return <ErrorState error={convites.error} onRetry={convites.reload} />;
        return (
          <div className="space-y-8">
            <UnitCard me={me} />
            {passes.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-brand-800">
                <EmptyState icon="fa-ticket" title="Você ainda não criou convites" text="Crie um convite para um visitante. A portaria aprova e o QR Code é liberado." />
                <div className="pb-8 text-center">
                  <button type="button" onClick={() => setCreating(true)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover">
                    <i className="fas fa-plus text-xs"></i>Novo convite
                  </button>
                </div>
              </div>
            ) : (
              <PassesSection passes={passes} now={now} onSelectPass={setSelectedPassId} onRequestAccess={() => setCreating(true)} />
            )}
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-brand-900 font-sans text-slate-400 antialiased selection:bg-accent selection:text-white">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        items={menuItemsFor(isPorteiro, { solicitacoes: pending.data ?? 0 })}
        activeMenu={activeMenu}
        onSelect={handleMenuSelect}
        onLogout={handleLogout}
        userName={profile.name}
        userRole={roleLabel}
      />

      <div className="lg:pl-64">
        <Header
          userName={profile.name}
          notifications={[]}
          onOpenMenu={() => setSidebarOpen(true)}
        />

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {renderContent()}

          <p className="mt-12 text-center text-xs text-slate-600">
            MainPass © {new Date().getFullYear()} — Controle de Acesso
          </p>
        </main>
      </div>

      {!isPorteiro && selectedPass && (
        <QrModal
          pass={selectedPass}
          now={now}
          onClose={() => setSelectedPassId(null)}
          onToast={showToast}
        />
      )}

      {creating && !isPorteiro && (
        <NewInviteModal onClose={() => setCreating(false)} onCreated={handleCreated} />
      )}

      <Toast message={toast} />
    </div>
  );
}
