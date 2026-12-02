import React, { useMemo, useState } from 'react';
import Modal from '../ui/Modal';
import FormField from '../ui/FormField';
import Select from '../ui/Select';
import useResource from '../../hooks/useResource';
import { listAmbientes } from '../../services/conviteService';
import { aprovarSolicitacao, recusarSolicitacao } from '../../services/moradorService';
import { btnPrimary, btnSecondary, inputBase, inputErr, inputOk } from '../../constants/ui';
import { fromLocalInput, toLocalInput } from '../../utils/dates';

const USOS = ['1', '2', '3', '5', '10'].map((v) => ({ value: v, label: v === '1' ? '1 uso' : `${v} usos` }));

/**
 * mode 'editar': ajusta ambiente/janela e aprova (o convite segue para a portaria).
 * mode 'recusar': recusa com motivo opcional.
 */
export default function DecidirSolicitacaoModal({ request, mode, onClose, onDone }) {
  const isRenewal = request.type === 'renovacao';
  const ambientes = useResource(listAmbientes);
  const [ambienteId, setAmbienteId] = useState(request.ambienteId ? String(request.ambienteId) : '');
  const [validFrom, setValidFrom] = useState(!isRenewal && request.from && request.from > Date.now() ? toLocalInput(request.from) : '');
  const [validUntil, setValidUntil] = useState(request.until ? toLocalInput(request.until) : '');
  const [usosMax, setUsosMax] = useState('1');
  const [motivo, setMotivo] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const options = useMemo(() => (ambientes.data ?? []).map((a) => ({ value: String(a.id), label: a.nome })), [ambientes.data]);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const result =
        mode === 'recusar'
          ? await recusarSolicitacao(request.id, motivo)
          : await aprovarSolicitacao(request.id, {
              ambienteId: isRenewal ? null : Number(ambienteId),
              validFrom: !isRenewal && validFrom ? fromLocalInput(validFrom) : null,
              validUntil: validUntil ? fromLocalInput(validUntil) : null,
              usosMax: isRenewal ? null : Number(usosMax),
            });
      onDone(result, mode);
    } catch (err) {
      setError(err.message || 'Não foi possível concluir.');
      setSaving(false);
    }
  };

  const refuse = mode === 'recusar';
  return (
    <Modal
      title={refuse ? 'Recusar solicitação' : isRenewal ? 'Editar e aprovar renovação' : 'Editar e aprovar acesso'}
      subtitle={`${request.guest.name} · ${isRenewal ? 'renovação de convite' : 'novo acesso'}`}
      onClose={onClose}
      dismissible={!saving}
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className={btnSecondary}>Cancelar</button>
          <button type="submit" form="decidir-form" disabled={saving} className={btnPrimary} data-testid="decidir-confirmar">
            {saving ? 'Enviando...' : refuse ? 'Recusar solicitação' : 'Aprovar e encaminhar à portaria'}
          </button>
        </div>
      }
    >
      <form id="decidir-form" onSubmit={submit} noValidate className="space-y-5">
        {error && <div role="alert" data-testid="decidir-error" className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300">{error}</div>}
        {refuse ? (
          <FormField id="decidir-motivo" label="Motivo" hint={`Opcional (${motivo.length}/255). O convidado verá este texto.`}>
            <textarea id="decidir-motivo" value={motivo} maxLength={255} rows={3} onChange={(e) => setMotivo(e.target.value)} className={`${inputBase} ${inputOk} h-auto py-2.5`} />
          </FormField>
        ) : (
          <>
            {!isRenewal && (
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField id="decidir-ambiente" label="Ambiente permitido">
                  <Select id="decidir-ambiente" variant="field" value={ambienteId} onChange={setAmbienteId} options={options} disabled={saving || ambientes.loading} label="Ambiente permitido" />
                </FormField>
                <FormField id="decidir-usos" label="Quantidade de entradas">
                  <Select id="decidir-usos" variant="field" value={usosMax} onChange={setUsosMax} options={USOS} disabled={saving} label="Quantidade de entradas" />
                </FormField>
              </div>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              {!isRenewal && (
                <FormField id="decidir-from" label="Início" hint="Vazio = assim que a portaria aprovar.">
                  <input id="decidir-from" type="datetime-local" value={validFrom} min={toLocalInput(Date.now())} onChange={(e) => setValidFrom(e.target.value)} className={`${inputBase} ${inputOk}`} />
                </FormField>
              )}
              <FormField id="decidir-until" label={isRenewal ? 'Renovar até' : 'Fim da validade'} hint="Máximo de 30 dias.">
                <input id="decidir-until" type="datetime-local" value={validUntil} min={toLocalInput(Date.now())} onChange={(e) => setValidUntil(e.target.value)} className={`${inputBase} ${validUntil ? inputOk : inputErr}`} />
              </FormField>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}
