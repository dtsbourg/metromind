import { share } from '../../share'
export const metadata = share('terms', false)
import Legal from '../../Legal'
export default function Page() {
  return <Legal terms />
}
