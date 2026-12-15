import Alert from 'react-bootstrap/Alert'
import { Link } from 'react-router'
import ConfirmModal from '../ui/ConfirmModal.jsx'
import ErrorAlert from '../ui/ErrorAlert.jsx'
import { termos } from './termos.js'

/** Aviso de sucesso ou de erro de uma ação da lista (de `useAcoesRegistro`). */
export function AvisoAcao({ acoes }) {
  const { aviso, limparAviso } = acoes
  if (aviso?.tipo === 'sucesso')
    return (
      <Alert variant="success" role="status" dismissible onClose={limparAviso}>
        {aviso.texto}
      </Alert>
    )
  if (aviso?.tipo === 'erro')
    return (
      <ErrorAlert className="mb-3" acao={aviso.acao}>
        {aviso.texto}{' '}
        {aviso.empresa && <Link to="/empresa">Ir para a empresa</Link>}
      </ErrorAlert>
    )
  return null
}

/** Modais de confirmação de inativar e de excluir (de `useAcoesRegistro`). */
export function ModaisAcao({ config, acoes }) {
  const { singular, msgHistorico } = config
  const t = termos(config)
  return (
    <>
      <ConfirmModal
        aberto={acoes.inativando !== null}
        titulo={`Inativar ${t.art} ${singular}?`}
        rotuloConfirmar="Inativar"
        carregando={acoes.carregandoSituacao}
        aoConfirmar={() => acoes.alterarSituacao(acoes.inativando, false)}
        aoCancelar={acoes.cancelarInativacao}
      >
        Inativar {t.art} {singular} <strong>{acoes.inativando?.nome}</strong>?{' '}
        {t.ele} deixará de aparecer nas seleções, mas o histórico é mantido e
        você pode {t.reativa}.
      </ConfirmModal>

      <ConfirmModal
        aberto={acoes.excluindo !== null}
        titulo={`Excluir ${t.art} ${singular}?`}
        rotuloConfirmar="Excluir"
        carregando={acoes.carregandoExclusao}
        erro={acoes.erroExcluir}
        acaoAlternativa={
          acoes.erroExcluir === msgHistorico
            ? {
                rotulo: `Inativar ${singular}`,
                aoClicar: acoes.inativarDoModal,
              }
            : null
        }
        aoConfirmar={acoes.confirmarExclusao}
        aoCancelar={acoes.cancelarExclusao}
      >
        Excluir {t.art} {singular} <strong>{acoes.excluindo?.nome}</strong>?
        Esta ação não pode ser desfeita.
      </ConfirmModal>
    </>
  )
}
