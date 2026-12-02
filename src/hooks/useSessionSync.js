import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adoptRole, getHomeRoute, getSession } from '../auth';
import { getMe } from '../services/meService';

/**
 * Mantém a sessão alinhada ao perfil REAL do servidor (GET /api/me).
 * Se a portaria promover CONVIDADO -> MORADOR (ou o inverso), a role da sessão é trocada e a pessoa vai
 * para a tela do novo perfil, sem precisar sair e entrar de novo.
 *
 * Verifica ao abrir, a cada `intervalMs`, ao voltar para a aba e ao reconectar.
 * Retorna { me, error, reload }.
 */
export default function useSessionSync({ intervalMs = 20000, enabled = true } = {}) {
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [error, setError] = useState(null);
  const busy = useRef(false);

  const check = useCallback(async () => {
    if (!enabled || busy.current) return;
    busy.current = true;
    try {
      const data = await getMe();
      setMe(data);
      setError(null);
      const session = getSession();
      if (session && data.role && data.role !== session.role) {
        const next = await adoptRole(data.role);
        const home = next ? getHomeRoute(next) : null;
        if (home) navigate(home, { replace: true });
      }
    } catch (err) {
      setError(err);
    } finally {
      busy.current = false;
    }
  }, [navigate, enabled]);

  useEffect(() => {
    check();
    const timer = setInterval(check, intervalMs);
    const onVisible = () => document.visibilityState === 'visible' && check();
    window.addEventListener('focus', check);
    window.addEventListener('online', check);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', check);
      window.removeEventListener('online', check);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [check, intervalMs]);

  return { me, error, reload: check };
}
