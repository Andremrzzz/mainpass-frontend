import React, { useMemo, useState } from 'react';
import Modal from '../ui/Modal';
import FormField from '../ui/FormField';
import Select from '../ui/Select';
import { ErrorState } from '../ui/States';
import useResource from '../../hooks/useResource';
import { emitirConvite } from '../../services/moradorService';
import { ApiError } from '../../services/api';
import { btnPrimary, btnSecondary, inputBase, inputErr, inputOk } from '../../constants/ui';
import { fmtDateTime, fromLocalInput, toLocalInput } from '../../utils/dates';

const USOS = ['1', '2', '3', '5', '10'].map((v) => ({ value: v, label: v === '1' ? '1 uso' : `${v} usos` }));
const MAX_WINDOW = 30 * 24 * 3600 * 1000;

const validate = (v) => {
  const e = {};
  const now = Date.now();
  const until = fromLocalInput(v.validUntil);
  const from = v.validFrom ? fromLocalInput(v.validFrom) : now;
  if (!v.guestId) e.guestId = 'Selecione um convidado oficial.';
  if (v.validFrom && from < now - 5 * 60 * 1000) e.validFrom = 'O início não pode estar no passado.';
  if (!Number.isFinite(until)) e.validUntil = 'Informe até quando o convite vale.';
  else if (until <= now) e.validUntil = 'A validade deve estar no futuro.';
  else if (until <= from) e.validUntil = 'O fim deve ser posterior ao início.';
  else if (until - from > MAX_WINDOW) e.validUntil = 'A validade máxima é de 30 dias.';
  return e;
};

/**
 * Emissão direta de convite/passe para um CONVIDADO OFICIAL (janela de validade + ambiente permitido).
 * O convite segue para a portaria: o QR Code só é liberado depois que ela aprovar.
 *
 * Props: guests (convidados oficiais), initialGuestId?, onClose, onCreated(convite)
 */
export default function EmitirConviteModal({ guests = [], initialGuestId = '', onClose, onCreated }) {
  const [values, setValues] = useState({ guestId: initialGuestId ? String(initialGuestId) : '', validFrom: '', validUntil: '', usosMax: '1', observacao: '' });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);

  const errors = validate(values);
  const errorOf = (f) => serverErrors[f] || ((submitted || touched[f]) && errors[f]) || '';

  const guestOptions = useMemo(
    () => [{ value: '', label: 'Selecione o convidado...' }, ...guests.map((g) => ({ value: String(g.guestId), label: `${g.name} · ${g.email}` }))],
    [guests]
  );
  const setField = (f, val) => {
    setValues((v) => ({ ...v, [f]: val }));
    setServerErrors((s) => ({ ...s, [f]: undefined }));
    setFormError('');
  };
  const field = (f) => ({
    id: `emit-${f}`,
    value: values[f],
    disabled: saving,
    onBlur: () => setTouched((t) => ({ ...t, [f]: true })),
    'aria-invalid': Boolean(errorOf(f)),
    className: `${inputBase} ${errorOf(f) ? inputErr : inputOk}`,
  });

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length || saving) return;
    setSaving(true);
    setFormError('');
    try {
      const guest = guests.find((g) => String(g.guestId) === values.guestId);
      const convite = await emitirConvite({
        guestId: guest.guestId,
        validFrom: values.validFrom ? fromLocalInput(values.validFrom) : null,
        validUntil: fromLocalInput(values.validUntil),
        usosMax: Number(values.usosMax),
        observacao: values.observacao,
      });
      setDone({ ...convite, guestName: guest.name, until: fromLocalInput(values.validUntil) });
      onCreated?.(convite);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setServerErrors(err.fieldErrors);
      setFormError(err.message || 'Não foi possível emitir o convite.');
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <Modal title="Convite enviado à portaria" onClose={onClose} footer={<div className="flex justify-end"><button type="button" onClick={onClose} className={btnPrimary}>Concluir</button></div>}>
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400"><i className="fas fa-check"></i></span>
          <p className="text-sm text-slate-300">
            O convite de <span className="font-medium text-slate-100">{done.guestName}</span> (válido até {fmtDateTime(done.until)}) aguarda a aprovação da portaria.
            O QR Code é liberado ao convidado somente depois dela.
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title="Emitir convite"
      subtitle="Para um convidado oficial seu, com janela de validade."
      onClose={onClose}
      dismissible={!saving}
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className={btnSecondary}>Cancelar</button>
          <button type="submit" form="emit-form" disabled={saving || guests.length === 0} className={btnPrimary}>
            {saving ? 'Enviando...' : 'Enviar para aprovação'}
          </button>
        </div>
      }
    >
      {guests.length === 0 ? (
        <p className="text-sm text-slate-400">Você ainda não tem convidados oficiais. Cadastre um em “Meus Convidados”.</p>
      ) : (
        <form id="emit-form" onSubmit={submit} noValidate className="space-y-5">
          {formError && (
            <div role="alert" data-testid="emit-form-error" className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300">{formError}</div>
          )}
          <FormField id="emit-guestId" label="Convidado" error={errorOf('guestId')}>
            <Select id="emit-guestId" variant="field" value={values.guestId} onChange={(v) => setField('guestId', v)} options={guestOptions} disabled={saving} invalid={Boolean(errorOf('guestId'))} label="Convidado" />
          </FormField>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="emit-usosMax" label="Quantidade de entradas">
              <Select id="emit-usosMax" variant="field" value={values.usosMax} onChange={(v) => setField('usosMax', v)} options={USOS} disabled={saving} label="Quantidade de entradas" />
            </FormField>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="emit-validFrom" label="Início" error={errorOf('validFrom')} hint="Opcional. Padrão: assim que a portaria aprovar.">
              <input {...field('validFrom')} type="datetime-local" min={toLocalInput(Date.now())} onChange={(e) => setField('validFrom', e.target.value)} />
            </FormField>
            <FormField id="emit-validUntil" label="Fim da validade" error={errorOf('validUntil')} hint="Máximo de 30 dias.">
              <input {...field('validUntil')} type="datetime-local" min={toLocalInput(Date.now())} onChange={(e) => setField('validUntil', e.target.value)} />
            </FormField>
          </div>
          <FormField id="emit-observacao" label="Observações" hint={`Opcional (${values.observacao.length}/255).`}>
            <textarea {...field('observacao')} rows={2} maxLength={255} className={`${inputBase} ${inputOk} h-auto py-2.5`} onChange={(e) => setField('observacao', e.target.value)} />
          </FormField>
        </form>
      )}
    </Modal>
  );
}
