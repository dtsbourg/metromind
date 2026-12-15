import { share } from '../share'
export const metadata = share('home', false)
import Home from '../Home'
export default function Page() {
  return <Home />
}
