import {Link} from 'react-router'
import {SignupForm} from '@/components/signup-form'
export default function SignupPage(){return <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-6 md:p-10"><Link to="/" className="font-semibold">Water Seven</Link><SignupForm/></main>}
