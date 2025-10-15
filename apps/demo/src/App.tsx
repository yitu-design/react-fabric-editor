import { createTdesignEditorApp } from '@tdesign/editor'
import { Toolbar } from '@tdesign/editor/toolbar'

function App() {
  createTdesignEditorApp()
  return (
    <>
      <Toolbar />
    </>
  )
}

export default App
