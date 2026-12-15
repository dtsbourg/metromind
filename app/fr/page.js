import { share } from '../share'
export const metadata = share('home', true)
import Home from '../Home'
export default function Page() {
  return <Home fr />
}
