import React, { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import mascote from '../assets/mascote.png';
import DancingQrMascot from '../components/DancingQrMascot';
import { formatCpf, formatPhone, isValidPhone } from '../utils/masks';
import {
  authenticate,
  AuthError,
  register,
  getHomeRoute,
  getSession,
  resolveRole,
  saveSession,
} from '../auth';
import '../styles/login-motion.css';

/* -------------------------------------------------------------------------- */
/*  Validações                                                                */
/* -------------------------------------------------------------------------- */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PASSWORD_RULES = [
  { key: 'len', label: 'Mínimo de 8 caracteres', test: (v) => v.length >= 8 },
  { key: 'upper', label: 'Uma letra maiúscula', test: (v) => /[A-Z]/.test(v) },
  { key: 'lower', label: 'Uma letra minúscula', test: (v) => /[a-z]/.test(v) },
  { key: 'num', label: 'Um número', test: (v) => /\d/.test(v) },
];

const validateEmail = (v) => EMAIL_REGEX.test(v.trim());
const validatePassword = (v) => PASSWORD_RULES.every((r) => r.test(v));

// Entrada composta só por dígitos e pontuação é tratada como CPF
const isCpfLike = (v) => /^[\d.\-\s]+$/.test(v.trim());

const isValidCpf = (raw) => raw.replace(/\D/g, '').length === 11; // qualquer CPF de 11 dígitos

const validateLogin = (v) => validateEmail(v) || (isCpfLike(v) && isValidCpf(v));

// E-mail em minúsculas ou CPF somente com dígitos
const normalizeLogin = (v) => (isCpfLike(v) ? v.replace(/\D/g, '') : v.trim().toLowerCase());

/* -------------------------------------------------------------------------- */
/*  Estilos reutilizáveis                                                     */
/* -------------------------------------------------------------------------- */
const inputClass =
  'h-11 w-full rounded-xl border bg-[#0E121B] pl-10 pr-3 text-sm text-slate-100 placeholder-slate-500 transition-colors duration-200 hover:border-white/20 focus:outline-none focus:ring-2';
const inputOk = 'border-white/10 focus:border-sky-400/60 focus:ring-sky-400/15';
const inputErr = 'border-rose-500/60 focus:border-rose-500 focus:ring-rose-500/20';
const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07090E]';

/* -------------------------------------------------------------------------- */
/*  Campo de formulário                                                       */
/* -------------------------------------------------------------------------- */
function Field({ id, label, icon, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-slate-300">
        {label}
      </label>
      <div className="relative">
        <i
          className={`fas ${icon} pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-slate-500`}
        ></i>
        {children}
      </div>
      {error && (
        <p className="mt-1.5 text-xs text-rose-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tela de Login / Cadastro                                                  */
/*  Login único: o perfil (role) vem do back-end e define o destino.          */
/* -------------------------------------------------------------------------- */
export default function Login() {
  const navigate = useNavigate();
  const passwordRef = useRef(null);

  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState(''); // e-mail ou CPF (login) | e-mail (cadastro)
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [cpf, setCpf] = useState(''); // só no cadastro (com máscara na tela, só dígitos no envio)
  const [phone, setPhone] = useState('');
  const [cpfTouched, setCpfTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [identifierTouched, setIdentifierTouched] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Quem já tem sessão válida vai direto para a própria área
  const existingSession = getSession();

  const resetForm = () => {
    setName('');
    setCpf('');
    setPhone('');
    setCpfTouched(false);
    setPhoneTouched(false);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setIdentifierTouched(false);
  };

  const toggleMode = () => {
    setIsLogin((v) => !v);
    setError('');
    setNotice('');
    setIdentifier('');
    resetForm();
  };

  const passwordsMatch = password === confirmPassword;

  const identifierValid = isLogin ? validateLogin(identifier) : validateEmail(identifier);
  const identifierError =
    identifierTouched && identifier.trim() && !identifierValid
      ? isLogin
        ? isCpfLike(identifier)
          ? 'Informe um CPF válido.'
          : 'Informe um e-mail ou CPF válido.'
        : 'Insira um e-mail válido.'
      : '';

  // No login basta identificador válido e senha preenchida;
  // as regras de complexidade valem apenas no cadastro.
  const cpfOk = isValidCpf(cpf);
  const phoneOk = isValidPhone(phone);
  const cpfError = cpfTouched && !cpfOk ? 'Informe um CPF válido.' : '';
  const phoneError = phoneTouched && !phoneOk ? 'Informe de 8 a 11 dígitos.' : '';

  const isFormValid = isLogin
    ? identifierValid && password.length > 0
    : name.trim().length > 0 &&
      identifierValid &&
      cpfOk &&
      phoneOk &&
      validatePassword(password) &&
      confirmPassword.length > 0 &&
      passwordsMatch;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !isFormValid) return;

    setError('');
    setNotice('');
    setLoading(true);

    try {
      if (isLogin) {
        const data = await authenticate(normalizeLogin(identifier), password);

        // Role vinda da resposta da API ou, na falta dela, dos claims do JWT
        const role = resolveRole(data);
        const home = getHomeRoute(role);
        if (!role || !home) {
          setError('Seu perfil de acesso não é reconhecido. Procure a administração.');
          return;
        }

        const saved = saveSession({ token: data.token, role, user: data.user });
        if (!saved) {
          setError('Não foi possível salvar a sessão. Verifique se o navegador permite armazenamento local.');
          return;
        }

        // replace: o botão "voltar" não retorna para o login
        navigate(home, { replace: true });
      } else {
        // A conta nasce sempre como Convidado (o perfil não é enviado nem escolhido aqui)
        await register({ name, email: identifier, cpf, phone, password });

        setIsLogin(true);
        setIdentifier('');
        resetForm();
        setNotice('Conta de Convidado criada com sucesso. Faça login para continuar.');
      }
    } catch (err) {
      if (err instanceof AuthError && err.code === 'INVALID_CREDENTIALS') {
        setError(err.message && err.message !== 'INVALID_CREDENTIALS' ? err.message : 'CPF/E-mail ou senha incorretos.');
        setPassword('');
        passwordRef.current?.focus();
      } else if (err instanceof AuthError && err.code === 'EMAIL_IN_USE') {
        setError('Este e-mail já está cadastrado. Faça login ou use outro e-mail.');
      } else if (err instanceof AuthError && err.code === 'CPF_IN_USE') {
        setError('Este CPF já está cadastrado. Faça login ou procure a administração.');
      } else if (err instanceof AuthError && err.code === 'INVALID_DATA') {
        setError(err.message && err.message !== 'INVALID_DATA' ? err.message : 'Confira os dados informados.');
      } else {
        setError(err instanceof AuthError && err.message ? err.message : 'Não foi possível concluir a operação. Tente novamente em instantes.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Todos os hooks já foram chamados acima; o redirecionamento condicional vem depois
  const existingHome = existingSession ? getHomeRoute(existingSession.role) : null;
  if (existingHome) return <Navigate to={existingHome} replace />;

  return (
    <div className="min-h-screen w-full bg-[#07090E] font-sans text-slate-300 antialiased selection:bg-sky-400/30 selection:text-white lg:grid lg:grid-cols-2">
      {/* ----------------------------- Formulário ----------------------------- */}
      <div className="flex min-h-screen flex-col justify-between bg-[#07090E] px-6 py-8 sm:px-12 lg:px-16 xl:px-24">
        {/* Marca */}
        <header className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white shadow-sm">
            <img
              src={mascote}
              alt="Mascote MainPass"
              className="h-full w-full scale-125 object-cover"
              draggable="false"
            />
          </div>
          <span className="text-lg font-semibold tracking-tight text-white">MainPass</span>
        </header>

        {/* Conteúdo central */}
        <div className="my-auto mx-auto w-full max-w-[400px] py-8">
          {/* Título */}
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {isLogin ? 'Entrar na sua conta' : 'Criar sua conta'}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            {isLogin
              ? 'Use seu e-mail ou CPF e sua senha para acessar o sistema.'
              : 'Contas criadas aqui são de Convidado. Contas de Morador são criadas pela portaria.'}
          </p>

          {/* Avisos */}
          {notice && (
            <div
              role="status"
              className="mt-6 flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-300"
            >
              <i className="fas fa-circle-check mt-0.5 text-xs"></i>
              <span>{notice}</span>
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300"
            >
              <i className="fas fa-circle-exclamation mt-0.5 text-xs"></i>
              <span>{error}</span>
            </div>
          )}

          {/* Formulário */}
          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            {!isLogin && (
              <Field id="name" label="Nome completo" icon="fa-user">
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="Seu nome"
                  className={`${inputClass} ${inputOk}`}
                />
              </Field>
            )}

            <Field
              id="identifier"
              label={isLogin ? 'E-mail ou CPF' : 'E-mail'}
              icon={isLogin ? 'fa-user' : 'fa-envelope'}
              error={identifierError}
            >
              <input
                id="identifier"
                type={isLogin ? 'text' : 'email'}
                inputMode={isLogin ? 'email' : undefined}
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setError('');
                }}
                onBlur={() => setIdentifierTouched(true)}
                autoComplete={isLogin ? 'username' : 'email'}
                autoCapitalize="none"
                spellCheck={false}
                placeholder={isLogin ? 'voce@empresa.com ou 000.000.000-00' : 'voce@empresa.com'}
                className={`${inputClass} ${identifierError ? inputErr : inputOk}`}
              />
            </Field>

            {!isLogin && (
              <>
                <Field id="cpf" label="CPF" icon="fa-id-card" error={cpfError}>
                  <input
                    id="cpf"
                    type="text"
                    inputMode="numeric"
                    value={cpf}
                    onChange={(e) => setCpf(formatCpf(e.target.value))}
                    onBlur={() => setCpfTouched(true)}
                    maxLength={14}
                    autoComplete="off"
                    placeholder="000.000.000-00"
                    aria-invalid={Boolean(cpfError)}
                    className={`${inputClass} ${cpfError ? inputErr : inputOk}`}
                  />
                </Field>

                <Field id="phone" label="Telefone" icon="fa-phone" error={phoneError}>
                  <input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(formatPhone(e.target.value))}
                    onBlur={() => setPhoneTouched(true)}
                    maxLength={15}
                    autoComplete="tel"
                    placeholder="(00) 00000-0000"
                    aria-invalid={Boolean(phoneError)}
                    className={`${inputClass} ${phoneError ? inputErr : inputOk}`}
                  />
                </Field>
              </>
            )}

            <div>
              <Field id="password" label="Senha" icon="fa-lock">
                <input
                  id="password"
                  ref={passwordRef}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  className={`${inputClass} ${inputOk} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className={`absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors duration-200 hover:bg-white/5 hover:text-slate-100 ${focusRing}`}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-[13px]`}></i>
                </button>
              </Field>

              {/* Checklist de requisitos (somente no cadastro) */}
              {!isLogin && password.length > 0 && (
                <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {PASSWORD_RULES.map((rule) => {
                    const ok = rule.test(password);
                    return (
                      <li
                        key={rule.key}
                        className={`flex items-center gap-2 text-xs transition-colors duration-200 ${
                          ok ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        <i className={`fas ${ok ? 'fa-circle-check' : 'fa-circle'} text-[10px]`}></i>
                        {rule.label}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {!isLogin && (
              <Field
                id="confirmPassword"
                label="Confirmar senha"
                icon="fa-lock"
                error={confirmPassword && !passwordsMatch ? 'As senhas não coincidem.' : ''}
              >
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className={`${inputClass} ${
                    confirmPassword && !passwordsMatch ? inputErr : inputOk
                  } pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className={`absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors duration-200 hover:bg-white/5 hover:text-slate-100 ${focusRing}`}
                  aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  <i className={`fas ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'} text-[13px]`}></i>
                </button>
              </Field>
            )}

            <button
              type="submit"
              disabled={loading || !isFormValid}
              className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-semibold text-[#07090E] transition-all duration-200 hover:bg-slate-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
            >
              {loading ? (
                <>
                  <i className="fas fa-circle-notch fa-spin text-xs"></i>
                  {isLogin ? 'Autenticando...' : 'Criando conta...'}
                </>
              ) : isLogin ? (
                'Entrar'
              ) : (
                'Criar conta'
              )}
            </button>
          </form>

          {/* Alternar modo */}
          <p className="mt-7 text-center text-sm text-slate-400">
            {isLogin ? 'Ainda não tem acesso?' : 'Já possui uma conta?'}
            <button
              type="button"
              onClick={toggleMode}
              className={`ml-1.5 rounded font-semibold text-white transition-colors duration-200 hover:text-sky-300 ${focusRing}`}
            >
              {isLogin ? 'Criar conta' : 'Fazer login'}
            </button>
          </p>
        </div>

        <footer className="text-xs text-slate-500">
          MainPass © {new Date().getFullYear()} — Controle de Acesso
        </footer>
      </div>

      {/* ---------------- Painel direito — Cores Fluidas + QR Dançante ---------------- */}
      <aside
        aria-label="Apresentação visual do controle de acesso"
        className="relative hidden overflow-hidden border-l border-white/10 bg-[#090D16] p-12 xl:p-16 lg:flex lg:flex-col lg:justify-between"
      >
        {/* Camadas de cores fluidas em movimento */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="fluid-blob-a absolute -top-24 -left-16 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-indigo-600/35 via-sky-500/25 to-transparent blur-3xl" />
          <div className="fluid-blob-b absolute top-1/3 -right-24 h-[460px] w-[460px] rounded-full bg-gradient-to-tl from-emerald-500/25 via-cyan-500/25 to-violet-600/20 blur-3xl" />
          <div className="fluid-blob-c absolute -bottom-28 left-1/4 h-[380px] w-[380px] rounded-full bg-gradient-to-tr from-fuchsia-600/20 via-indigo-500/25 to-sky-400/20 blur-3xl" />

          {/* Grade sutil */}
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />
        </div>

        {/* Cabeçalho editorial */}
        <div className="relative z-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
            Controle de acesso para condomínios e empresas
          </p>
          <h2 className="mt-3 max-w-md text-2xl xl:text-3xl font-semibold leading-snug tracking-tight text-white">
            Cada entrada autorizada, registrada e rastreável.
          </h2>
          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-400">
            Moradores, portaria e convidados em um único sistema, com QR Codes de validade definida e histórico completo.
          </p>
        </div>

        {/* Centro: QR Code dançante */}
        <div className="relative z-10 my-auto flex flex-col items-center justify-center py-6">
          <DancingQrMascot />
        </div>

        {/* Base: 3 destaques essenciais */}
        <div className="relative z-10 grid grid-cols-3 gap-3">
          {[
            {
              icon: 'fa-qrcode',
              title: 'QR com validade',
              text: 'Início e fim definidos, sem senhas compartilhadas.',
            },
            {
              icon: 'fa-user-check',
              title: 'Aprovação rápida',
              text: 'Confirmados pelo anfitrião antes da liberação.',
            },
            {
              icon: 'fa-clock-rotate-left',
              title: 'Histórico claro',
              text: 'Registro de entradas e liberações na portaria.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-md"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <i className={`fas ${item.icon} text-[11px] text-sky-300`}></i>
                <span>{item.title}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{item.text}</p>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}