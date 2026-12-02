import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertTriangle, Check, Clock, HeartPulse, Info, Pencil, Pill, Plus, Trash2, X } from 'lucide-react'
import { areaPorNascimento } from '../lib/areas'
import { DOENCAS } from '../lib/doencas'
import { garantirEu } from '../lib/pessoas'
import {
  adicionarMedicamento, atualizarMedicamento, listarCondicoes, listarMedicamentos,
  marcarCondicao, removerCondicao, removerMedicamento,
} from '../lib/remedios'
import './inicio.css'
import './caderneta.css'
import './cronicas.css'

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

// Letras do avatar: primeira letra das duas primeiras palavras do nome
const iniciais = (nome) =>
  nome.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')

// Bloco de lista dentro do cartão da doença (tipo muda a cor: "alerta" fica âmbar)
function Lista({ titulo, itens, tipo }) {
  if (itens.length === 0) return null
  return (
    <div className={`cr-bloco ${tipo}`}>
      <h3>
        {tipo === 'alerta' && <AlertTriangle size={18} aria-hidden="true" />}
        {titulo}
      </h3>
      <ul className="cr-lista">{itens.map((t) => <li key={t}>{t}</li>)}</ul>
    </div>
  )
}

export default function Cronicas() {
  const [pessoas, setPessoas] = useState([])
  const [condicoes, setCondicoes] = useState([])
  const [remedios, setRemedios] = useState([])
  const [erro, setErro] = useState('')
  const [params, setParams] = useSearchParams()
  // id do remédio que está pedindo confirmação para remover (null = nenhum)
  const [confirmando, setConfirmando] = useState(null)
  // id do remédio que está sendo editado (null = formulário cadastra um novo)
  const [editandoId, setEditandoId] = useState(null)
  // guarda o formulário para rolar a tela até ele ao clicar em Editar
  const formRef = useRef(null)
  // formulário do remédio
  const [nome, setNome] = useState('')
  const [dose, setDose] = useState('')
  const [horarios, setHorarios] = useState([''])
  const [dias, setDias] = useState([])
  const [outra, setOutra] = useState('')

  useEffect(() => {
    garantirEu().then(setPessoas).catch(() => setErro('Não foi possível carregar as pessoas.'))
  }, [])

  const atual = pessoas.find((p) => p.id === params.get('pessoa')) ?? pessoas[0]
  const atualId = atual?.id

  const recarregar = useCallback(async () => {
    if (!atualId) return
    try {
      setCondicoes(await listarCondicoes(atualId))
      setRemedios(await listarMedicamentos(atualId))
    } catch {
      setErro('Não foi possível carregar os dados.')
    }
  }, [atualId])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  const avisarAlarme = () => window.dispatchEvent(new Event('remedios-mudaram'))

  // Esvazia o formulário e sai do modo de edição
  function limparFormulario() {
    setEditandoId(null)
    setNome(''); setDose(''); setHorarios(['']); setDias([])
  }

  // Copia os dados do remédio para o formulário e leva a tela até ele
  function comecarEdicao(r) {
    setErro('')
    setConfirmando(null)
    setEditandoId(r.id)
    setNome(r.nome)
    setDose(r.dose ?? '')
    setHorarios(r.horarios.length > 0 ? r.horarios : [''])
    setDias(r.dias_semana ?? [])
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  async function alternarDoenca(chave) {
    setErro('')
    try {
      const existente = condicoes.find((c) => c.doenca === chave)
      if (existente) await removerCondicao(existente.id)
      else await marcarCondicao({ pessoa_id: atual.id, doenca: chave })
      await recarregar()
    } catch {
      setErro('Não foi possível salvar. Tente de novo.')
    }
  }

  async function salvarOutra(e) {
    e.preventDefault()
    if (!outra.trim()) return
    try {
      await marcarCondicao({ pessoa_id: atual.id, doenca: 'outra', outra_descricao: outra.trim() })
      setOutra('')
      await recarregar()
    } catch {
      setErro('Só é possível cadastrar uma "outra doença" por pessoa.')
    }
  }

  // O mesmo formulário cria ou atualiza, conforme editandoId
  async function salvarRemedio(e) {
    e.preventDefault()
    setErro('')
    const hs = [...new Set(horarios.filter(Boolean))].sort()
    if (hs.length === 0) return setErro('Informe pelo menos um horário.')
    const dados = { nome: nome.trim(), dose: dose.trim() || null, horarios: hs, dias_semana: dias }
    try {
      if (editandoId) await atualizarMedicamento(editandoId, dados)
      else await adicionarMedicamento({ pessoa_id: atual.id, ...dados })
      limparFormulario()
      await recarregar()
      avisarAlarme()
    } catch {
      setErro('Não foi possível salvar o remédio.')
    }
  }

  async function apagarRemedio(r) {
    setConfirmando(null)
    try {
      await removerMedicamento(r.id)
      if (editandoId === r.id) limparFormulario()
      await recarregar()
      avisarAlarme()
    } catch {
      setErro('Não foi possível remover.')
    }
  }

  if (!atual) return erro ? <p className="cad-erro">{erro}</p> : <p>Carregando...</p>

  const area = areaPorNascimento(atual.data_nascimento)
  const paraAdulto = area.chave === 'adulto' || area.chave === 'idoso'
  const escolhidas = DOENCAS.filter((d) => condicoes.some((c) => c.doenca === d.chave))
  const outraCond = condicoes.find((c) => c.doenca === 'outra')

  return (
    <>
      <h1>Doenças e remédios</h1>

      {/* Seletor de pessoas com avatar (mesmo estilo da Caderneta) */}
      <div className="cad-seletor">
        {pessoas.map((p, idx) => (
          <button
            key={p.id}
            className={p.id === atual.id ? 'ativo' : ''}
            aria-pressed={p.id === atual.id}
            onClick={() => { limparFormulario(); setConfirmando(null); setParams({ pessoa: p.id }) }}
          >
            <span className={`cad-av av-${idx % 4}`} aria-hidden="true">{iniciais(p.nome)}</span>
            {p.parentesco === 'eu' ? 'Eu' : p.nome.split(' ')[0]}
          </button>
        ))}
      </div>
      {erro && <p className="cad-erro" role="alert">{erro}</p>}

      {!paraAdulto ? (
        <p className="cad-aviso">
          <Info size={20} aria-hidden="true" />
          Esta área é para adultos e idosos. Escolha outra pessoa acima.
        </p>
      ) : (
        <>
          <p className="cad-aviso">
            <Info size={20} aria-hidden="true" />
            <span>
              Conteúdo informativo, adaptado de páginas do Ministério da Saúde e ainda sem revisão da Enfermagem.
              Não substitui a consulta: confirme sempre com a unidade de saúde.
            </span>
          </p>

          <h2 className="cr-titulo">{atual.nome} tem alguma doença crônica?</h2>
          <div className="cr-chips">
            {DOENCAS.map((d) => {
              const marcada = condicoes.some((c) => c.doenca === d.chave)
              return (
                <button
                  key={d.chave}
                  className={marcada ? 'cr-chip ativo' : 'cr-chip'}
                  aria-pressed={marcada}
                  onClick={() => alternarDoenca(d.chave)}
                >
                  {marcada && <Check size={16} aria-hidden="true" />}
                  {d.nome}
                </button>
              )
            })}
          </div>

          {outraCond ? (
            <div className="cr-outra">
              <span>Outra doença: <strong>{outraCond.outra_descricao}</strong></span>
              <button className="cr-ghost" onClick={() => removerCondicao(outraCond.id).then(recarregar)}>
                <Trash2 size={16} aria-hidden="true" />Remover
              </button>
              <p className="cad-obs">Não há texto informativo para esta doença. Converse com a equipe de saúde.</p>
            </div>
          ) : (
            <form className="cad-form" onSubmit={salvarOutra}>
              <label>Outra doença
                <input value={outra} onChange={(e) => setOutra(e.target.value)} />
              </label>
              <button type="submit">Adicionar</button>
            </form>
          )}

          {/* Um cartão por doença escolhida */}
          <div className="cr-doencas" key={`d-${atual.id}`}>
            {escolhidas.map((d, n) => (
              <section key={d.chave} className="cad-card cr-doenca" style={{ '--i': n }}>
                <div className="cr-doenca-topo">
                  <span className="cr-icone"><HeartPulse size={22} aria-hidden="true" /></span>
                  <h2>{d.nome}</h2>
                </div>
                <p>{d.oQueE}</p>
                <Lista tipo="sintomas" titulo="Sintomas" itens={d.sintomas} />
                <Lista tipo="alerta" titulo="Sinais de alerta" itens={d.alerta} />
                <Lista tipo="cuidados" titulo="Cuidados" itens={d.cuidados} />
                <p className="cad-obs">
                  Fonte: <a href={d.fonte.url} target="_blank" rel="noreferrer">{d.fonte.titulo}</a>
                </p>
              </section>
            ))}
          </div>

          <h2 className="cr-titulo">Remédios</h2>
          <p className="cad-obs">O alarme toca e aparece na tela enquanto o site estiver aberto.</p>

          <form
            ref={formRef}
            className={editandoId ? 'cr-form editando' : 'cr-form'}
            onSubmit={salvarRemedio}
          >
            {/* Faixa que avisa que o formulário está editando um remédio */}
            {editandoId && (
              <div className="cr-editando">
                <Pencil size={16} aria-hidden="true" />
                Editando um remédio já cadastrado
              </div>
            )}

            <div className="cr-linha">
              <label className="cr-campo">Nome do remédio
                <input value={nome} onChange={(e) => setNome(e.target.value)} required />
              </label>
              <label className="cr-campo">Dose (ex.: 50 mg)
                <input value={dose} onChange={(e) => setDose(e.target.value)} />
              </label>
            </div>

            <fieldset>
              <legend>Horários</legend>
              <div className="cr-horarios">
                {horarios.map((h, i) => (
                  <div key={i} className="cr-hora-item">
                    <input type="time" className="cr-hora" value={h} aria-label={`Horário ${i + 1}`}
                      onChange={(e) => setHorarios(horarios.map((x, j) => (j === i ? e.target.value : x)))} />
                    {/* O X só aparece quando há mais de um horário */}
                    {horarios.length > 1 && (
                      <button type="button" className="cr-x" aria-label={`Remover horário ${i + 1}`}
                        onClick={() => setHorarios(horarios.filter((_, j) => j !== i))}>
                        <X size={16} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" className="cr-ghost" onClick={() => setHorarios([...horarios, ''])}>
                  <Plus size={16} aria-hidden="true" />horário
                </button>
              </div>
            </fieldset>

            <fieldset>
              <legend>Dias da semana (vazio = todos os dias)</legend>
              <div className="cr-dias">
                {DIAS.map((nomeDia, n) => (
                  <label key={n} className="cr-dia">
                    <input type="checkbox" checked={dias.includes(n)}
                      onChange={() => setDias(dias.includes(n) ? dias.filter((x) => x !== n) : [...dias, n])} />
                    <span>{nomeDia}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button type="submit" className="cr-salvar">
              {editandoId ? 'Salvar alterações' : 'Salvar remédio'}
            </button>
            {editandoId && (
              <button type="button" className="cr-ghost cr-cancelar-edicao" onClick={limparFormulario}>
                Cancelar edição
              </button>
            )}
          </form>

          {remedios.length === 0 && <p className="cad-obs">Nenhum remédio cadastrado para esta pessoa.</p>}
          <ul className="cr-remedios">
            {remedios.map((r, n) => (
              <li
                key={r.id}
                className={`cad-card cr-remedio${confirmando === r.id ? ' confirmando' : ''}${editandoId === r.id ? ' sendo-editado' : ''}`}
                style={{ '--i': n }}
              >
                <span className="cr-icone amber"><Pill size={22} aria-hidden="true" /></span>
                <div className="cr-remedio-info">
                  <strong>{r.nome}</strong> {r.dose && <span className="cr-dose">{r.dose}</span>}
                  <div className="cr-horas">
                    {r.horarios.map((h) => (
                      <span key={h} className="cr-hora-chip"><Clock size={14} aria-hidden="true" />{h}</span>
                    ))}
                  </div>
                  {r.dias_semana?.length > 0 && (
                    <div className="cad-obs">Dias: {r.dias_semana.map((x) => DIAS[x]).join(', ')}</div>
                  )}
                </div>

                {confirmando === r.id ? (
                  <div className="cr-confirma" role="group" aria-label={`Confirmar remoção de ${r.nome}`}>
                    <button className="cr-sim" onClick={() => apagarRemedio(r)}>Sim, remover</button>
                    {/* autoFocus no Cancelar: um Enter sem querer não apaga nada */}
                    <button className="cr-ghost" autoFocus onClick={() => setConfirmando(null)}>Cancelar</button>
                    <span>Remover {r.nome}?</span>
                  </div>
                ) : (
                  <div className="cr-acoes">
                    <button className="cr-ghost" onClick={() => comecarEdicao(r)}>
                      <Pencil size={16} aria-hidden="true" />Editar
                    </button>
                    <button className="cr-ghost" onClick={() => setConfirmando(r.id)}>
                      <Trash2 size={16} aria-hidden="true" />Remover
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}