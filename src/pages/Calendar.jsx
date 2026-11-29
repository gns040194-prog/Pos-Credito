import { useNavigate } from 'react-router-dom'
import { Icon, BACK } from '../components/ui'
import CalendarView from '../components/CalendarView'

export default function Calendar() {
  const nav = useNavigate()
  return (
    <div className="page">
      <header className="top row-h">
        <button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button>
        <h1 className="h-sm grow">Calendário</h1>
      </header>
      <CalendarView />
    </div>
  )
}
