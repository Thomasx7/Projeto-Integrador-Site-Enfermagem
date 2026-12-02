import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { areaPorNascimento } from '../lib/areas'
import { calcularIdade } from '../lib/idade'
import { garantirEu } from '../lib/pessoas'
import { situacaoDaPessoa } from '../lib/situacao'
import './inicio.css'

// Letras do avatar: primeira letra das duas primeiras palavras do nome
function iniciais(nome) {
  return nome.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
}

// Conta quantas vacinas estão em cada situação (usa o seu cálculo real)
function resumoDaPessoa(p, area, doses) {
  const dosesDela = doses.filter((d) => d.pessoa_id === p.id)
  const lista = situacaoDaPessoa(p.data_nascimento, area.chave, dosesDela)
  return {
    atrasada: lista.filter((v) => v.resumo === 'atrasada').length,
    a_tomar: lista.filter((v) => v.resumo === 'a_tomar').length,
    em_dia: lista.filter((v) => v.resumo === 'em_dia').length,
  }
}

export default function Inicio() {
  const [pessoas, setPessoas] = useState([])
  const [doses, setDoses] = useState([])
  const [carregando, setCarregando] = useState(true)

  // Ao abrir: busca as pessoas (cria o "eu" se não existir) e todas as doses da conta
  // O RLS do Supabase já devolve só as doses das pessoas desta conta
  useEffect(() => {
    garantirEu()
      .then(async (lista) => {
        const { data } = await supabase.from('doses').select('*')
        setPessoas(lista)
        setDoses(data ?? [])
      })
      .finally(() => setCarregando(false))
  }, [])

  // O primeiro nome vem da linha "eu"
  const eu = pessoas.find((p) => p.parentesco === 'eu')
  const primeiroNome = eu?.nome.split(' ')[0]

  // Data de hoje por extenso, ex.: "segunda-feira, 30 de novembro"
  const hoje = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long', day: 'numeric', month: 'long',
  })

  return (
    <>
      <header className="inicio-banner">
        <div>
          <h1>Olá{primeiroNome ? `, ${primeiroNome}` : ''}!</h1>
          <p>Escolha uma pessoa para ver a vacinação e a área dela.</p>
        </div>
        <span className="banner-data">{hoje}</span>
      </header>

      {carregando && <p>Carregando...</p>}

      <ul className="pessoas-grid">
        {pessoas.map((p) => {
          const area = areaPorNascimento(p.data_nascimento)
          const r = resumoDaPessoa(p, area, doses)
          return (
            <li key={p.id} className="pessoa-card">
              <div className="pessoa-topo">
                <span className="avatar" aria-hidden="true">{iniciais(p.nome)}</span>
                <div>
                  <strong>{p.nome}</strong>
                  <span className="pessoa-sub">
                    {p.parentesco === 'eu' ? 'Você' : p.parentesco} ·{' '}
                    {calcularIdade(p.data_nascimento)} anos
                  </span>
                </div>
              </div>

                           <span className="chip chip-area">{area.nome}</span>

              {/* Três caixinhas sempre iguais: o zero fica apagado */}
              <div className="resumo">
                <div className={r.em_dia > 0 ? 'res res-dia' : 'res'}>
                  <b>{r.em_dia}</b><span>em dia</span>
                </div>
                <div className={r.a_tomar > 0 ? 'res res-tomar' : 'res'}>
                  <b>{r.a_tomar}</b><span>a tomar</span>
                </div>
                <div className={r.atrasada > 0 ? 'res res-atraso' : 'res'}>
                  <b>{r.atrasada}</b><span>em atraso</span>
                </div>
              </div>

              <Link to={`/minha-area?pessoa=${p.id}`}>Abrir área</Link>
            </li>
          )
        })}
      </ul>

      <p className="inicio-aviso">
        Resumo calculado com as regras do Calendário Nacional 2026, ainda sem revisão da Enfermagem.
      </p>
      <Link to="/dependentes">Gerenciar dependentes</Link>
    </>
  )
}