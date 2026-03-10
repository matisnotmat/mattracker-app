import { useState } from 'react'
import SmartButtons from './SmartButtons'

export default function Dashboard({ expenses, smartButtons, logSmartButton, setSmartButtons, showToast, addExpense }) {
  const [editMode, setEditMode] = useState(false)

  return (
    <div className="pb-4">
      <div className="px-4 pt-12 pb-8 text-center">
        <h1 className="text-6xl font-bold tracking-tight gradient-text">Mat<span className="uppercase">TRACKS</span></h1>
      </div>

      <div className="px-4 mb-4">
        <div className="flex items-center justify-between mb-4">
          <p className="text-text-secondary text-xs font-bold uppercase tracking-widest">Quick Log</p>
          <button
            onClick={() => setEditMode(!editMode)}
            className={`text-xs font-bold uppercase tracking-wider ${editMode ? 'text-accent-coral' : 'text-accent-mint'}`}
          >
            {editMode ? 'Done' : 'Edit'}
          </button>
        </div>
        <SmartButtons
          smartButtons={smartButtons}
          setSmartButtons={setSmartButtons}
          logSmartButton={logSmartButton}
          addExpense={addExpense}
          showToast={showToast}
          editMode={editMode}
        />
      </div>
    </div>
  )
}
