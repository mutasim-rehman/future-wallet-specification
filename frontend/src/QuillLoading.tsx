import { CubeLoadingScene } from './CubeLoadingScene'

interface Props {
  inline?: boolean
}

export function QuillLoading({ inline }: Props) {
  return (
    <div className={`quill-loading ${inline ? 'quill-inline' : ''}`}>
      <CubeLoadingScene />
      {!inline && <p className="quill-text">Simulating your future...</p>}
    </div>
  )
}

