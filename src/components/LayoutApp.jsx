import { NavLink, Outlet } from 'react-router-dom'
import { Home, Syringe, LayoutDashboard, Pill, Users, Bell, LogOut } from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import AlarmeRemedios from './AlarmeRemedios'
import './layout.css'

// Itens do menu: para mudar o menu, mexa só aqui
// "curto" é o nome menor, usado na barra do celular
const ITENS = [
  { para: '/', texto: 'Início', curto: 'Início', Icone: Home, fim: true },
  { para: '/caderneta', texto: 'Caderneta de Vacinação', curto: 'Caderneta', Icone: Syringe },
  { para: '/minha-area', texto: 'Minha área', curto: 'Área', Icone: LayoutDashboard },
  { para: '/cronicas', texto: 'Doenças e remédios', curto: 'Remédios', Icone: Pill },
  { para: '/dependentes', texto: 'Dependentes', curto: 'Família', Icone: Users },
  { para: '/notificacoes', texto: 'Notificações', curto: 'Avisos', Icone: Bell },
]

export default function LayoutApp() {
  const { sair } = useAuth()

  return (
    <div className="app">
      {/* Avisa a hora dos remédios em qualquer tela (com o site aberto) */}
      <AlarmeRemedios />
      <nav className="menu" aria-label="Menu principal">
        <p className="menu-marca">P.I Enfermagem</p>
        {ITENS.map(({ para, texto, curto, Icone, fim }) => (
          // NavLink marca sozinho o item da página atual (classe "ativo")
          <NavLink
            key={para}
            to={para}
            end={fim}
            className={({ isActive }) => (isActive ? 'menu-item ativo' : 'menu-item')}
          >
            {/* aria-hidden: o ícone é só enfeite, o texto já diz o que é */}
            <Icone size={20} aria-hidden="true" />
            <span className="texto-longo">{texto}</span>
            <span className="texto-curto">{curto}</span>
          </NavLink>
        ))}
        <button className="menu-sair" onClick={sair}>
          <LogOut size={18} aria-hidden="true" />
          Sair
        </button>
      </nav>

      {/* Aqui entra a página da rota atual */}
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  )
}