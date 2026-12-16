import CoreEditorPage from '@/features/core-editor/routes/core-editor-page'
import { Navigate, useParams } from 'react-router'

export default function CoresCoreEditorRoute() {
  const { coreId, protocol } = useParams()
  if (protocol && protocol !== 'xray' && protocol !== 'wireguard') return <Navigate to="/core-settings/xray" replace />
  return <CoreEditorPage key={`${protocol ?? 'all'}:${coreId}`} />
}
