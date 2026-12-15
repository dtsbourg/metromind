import { share } from '../../share'
export const metadata = share('methodology', false)
import Methodology from '../../Methodology'
export default function Page() {
  return <Methodology />
}
