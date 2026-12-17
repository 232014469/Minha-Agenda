import { Navigate, Route, Routes } from 'react-router'
import AgendaPage from './features/agenda/AgendaPage'
import InicioPage from './features/inicio/InicioPage'
import NovaMateriaPage from './features/materias/NovaMateriaPage'
import PaginaMateria from './features/materias/PaginaMateria'
import PostItPage from './features/postit/PostItPage'
import ComunidadePage, {
  PaginaDoGrupo,
} from './features/comunidade/ComunidadePage'
import Cronograma from './features/estudo/Cronograma'
import Desempenho from './features/estudo/Desempenho'
import EstudoInicio from './features/estudo/EstudoInicio'
import MateriasDeEstudo from './features/estudo/MateriasDeEstudo'
import QuadroDeTopicos from './features/estudo/QuadroDeTopicos'
import AvisoDeAtualizacao from './shared/atualizacao/AvisoDeAtualizacao'
import LayoutBase from './shared/layout/LayoutBase'
import { usePreferencias } from './shared/preferencias'

/** A tela de entrada depende do modo: a faculdade ou o estudo. */
function Entrada() {
  const { objetivo } = usePreferencias()

  return (
    <Navigate to={objetivo === 'estudo' ? '/estudo' : '/dashboard'} replace />
  )
}

function App() {
  return (
    <>
      <AvisoDeAtualizacao />
      <Routes>
        <Route element={<LayoutBase />}>
          <Route index element={<Entrada />} />
          <Route path="dashboard" element={<InicioPage />} />
          <Route
            path="materias"
            element={<Navigate to="/dashboard" replace />}
          />
          <Route path="materias/:id" element={<PaginaMateria />} />
          <Route path="agenda" element={<AgendaPage />} />
          <Route path="post-it" element={<PostItPage />} />
          <Route path="adicionar-materia" element={<NovaMateriaPage />} />
          <Route path="comunidade" element={<ComunidadePage />} />
          <Route path="comunidade/:codigo" element={<PaginaDoGrupo />} />
          <Route path="estudo" element={<EstudoInicio />} />
          <Route path="estudo/cronograma" element={<Cronograma />} />
          <Route path="estudo/quadro" element={<QuadroDeTopicos />} />
          <Route path="estudo/acompanhamento" element={<Desempenho />} />
          <Route
            path="estudo/desempenho"
            element={<Navigate to="/estudo/acompanhamento" replace />}
          />
          <Route path="estudo/materias" element={<MateriasDeEstudo />} />
          <Route path="*" element={<Entrada />} />
        </Route>
      </Routes>
    </>
  )
}

export default App
