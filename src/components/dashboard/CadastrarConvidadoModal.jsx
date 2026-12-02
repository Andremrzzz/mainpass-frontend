import React, { useState } from 'react';
import Modal from '../ui/Modal';
import FormField from '../ui/FormField';
import { cadastrarConvidado } from '../../services/moradorConvidadoService';
import { ApiError } from '../../services/api';
import { btnPrimary, btnSecondary, inputBase, inputErr, inputOk } from '../../constants/ui';
import { formatCpf, formatPhone, isValidCpf, isValidEmail, onlyDigits } from '../../utils/masks';

// DDD (11-99) + 8 dígitos (fixo, não começa com 0/1) ou 9 dígitos (celular, começa com 9)
const isValidPhone = (raw) => {
  const n = String(raw ?? '').replace(/\D/g, '').length;
  return n >= 8 && n <= 11; // qualquer sequência de 8 a 11 dígitos
};

const validate = (v) => {
  const e = {};
  if (!isValidEmail(v.email)) e.email = 'Informe um e-mail válido.';
  if (!isValidCpf(v.cpf)) e.cpf = 'Informe um CPF válido.';
  if (!isValidPhone(v.phone)) e.phone = 'Informe de 8 a 11 dígitos.';
  return e;
};

/**
 * Cadastrar convidado oficial (vínculo Morador ↔ Convidado).
 * O morador não é enviado: a API o obtém do token.
 *
 * Props: onClose, onLinked(resultado) (atualiza a lista e avisa o usuário)
 */
export default function CadastrarConvidadoModal({ onClose, onLinked }) {
  const [values, setValues] = useState({ email: '', cpf: '', phone: '' });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);

  const errors = validate(values);
  const errorOf = (f) => ((touched[f] || submitted) && errors[f]) || serverErrors[f] || '';

  const bind = (field, format = (x) => x) => ({
    id: `cc-${field}`,
    value: values[field],
    disabled: saving,
    'aria-invalid': Boolean(errorOf(field)),
    'aria-describedby': errorOf(field) ? `cc-${field}-error` : undefined,
    className: `${inputBase} ${errorOf(field) ? inputErr : inputOk}`,
    onChange: (e) => {
      setValues((s) => ({ ...s, [field]: format(e.target.value) }));
      setServerErrors((s) => ({ ...s, [field]: undefined }));
      setFormError('');
    },
    onBlur: () => setTouched((s) => ({ ...s, [field]: true })),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length || saving) return;
    setSaving(true);
    setFormError('');
    try {
      const result = await cadastrarConvidado(values);
      setDone(result);
      onLinked?.(result);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setServerErrors(err.fieldErrors);
      setFormError(err instanceof ApiError ? err.message : 'Não foi possível cadastrar o convidado.');
    } finally {
      setSaving(false);
    }
  };

  /* --------------------------------- Sucesso -------------------------------- */
  if (done) {
    return (
      <Modal title="Convidado vinculado" onClose={onClose} footer={
        <div className="flex justify-end"><button type="button" onClick={onClose} className={btnPrimary}>Concluir</button></div>
      }>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
            <i className="fas fa-check"></i>
          </span>
          <p className="text-sm text-slate-200">
            <span className="font-medium text-slate-100">{done.guest.name}</span> agora é um convidado oficial seu.
          </p>
        </div>
        <dl className="mt-5 divide-y divide-white/[0.06] border-t border-white/[0.06]">
          {[['E-mail', done.guest.email], ['CPF', done.guest.cpf], ['Telefone', formatPhone(done.guest.phone)]].map(([l, v]) => (
            <div key={l} className="grid gap-1 py-3 sm:grid-cols-3 sm:gap-4">
              <dt className="text-sm text-slate-500">{l}</dt>
              <dd className="text-sm text-slate-100 sm:col-span-2">{v || '—'}</dd>
            </div>
          ))}
        </dl>
        {done.temporaryPassword ? (
          <div className="mt-4 rounded-lg border border-white/[0.08] bg-brand-900/60 p-3 text-sm text-slate-300">
            Conta criada. Senha provisória (exibida <strong className="text-slate-100">uma única vez</strong>; repasse ao convidado):{' '}
            <span className="font-mono text-slate-100">{done.temporaryPassword}</span>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">Este convidado já tinha conta e entrou na sua lista de convidados oficiais.</p>
        )}
      </Modal>
    );
  }

  /* ------------------------------- Formulário ------------------------------- */
  return (
    <Modal
      title="Cadastrar Convidado"
      subtitle="Vincule uma pessoa como convidado oficial da sua unidade."
      onClose={onClose}
      dismissible={!saving}
      footer={
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={saving} className={btnSecondary}>Cancelar</button>
          <button type="submit" form="cadastrar-convidado-form" disabled={saving} className={btnPrimary}>
            {saving ? 'Cadastrando...' : 'Cadastrar convidado'}
          </button>
        </div>
      }
    >
      <form id="cadastrar-convidado-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && (
          <div role="alert" data-testid="cc-form-error" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300">
            {formError}
          </div>
        )}
        <FormField id="cc-email" label="E-mail" error={errorOf('email')}>
          <input type="email" inputMode="email" autoComplete="off" placeholder="convidado@email.com" {...bind('email')} />
        </FormField>
        <FormField id="cc-cpf" label="CPF" error={errorOf('cpf')}>
          <input type="text" inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" maxLength={14} {...bind('cpf', formatCpf)} />
        </FormField>
        <FormField id="cc-phone" label="Telefone" error={errorOf('phone')}>
          <input type="tel" inputMode="tel" autoComplete="off" placeholder="(00) 00000-0000" maxLength={15} {...bind('phone', formatPhone)} />
        </FormField>
      </form>
    </Modal>
  );
}
