import { FaFacebook } from 'react-icons/fa';
import { FcGoogle } from 'react-icons/fc';
import { AUTH_URL } from '../../constant';
import { useGetProvidersQuery } from '../../slices/usersApiSlice';

const PROVIDERS = [
  { id: 'google', name: 'Google', icon: FcGoogle },
  { id: 'facebook', name: 'Facebook', icon: FaFacebook },
];

// Shows only the social logins that are switched on. The server handles the rest.
export default function SocialLogin() {
  const { data } = useGetProvidersQuery();
  const active = PROVIDERS.filter(({ id }) => data?.[id]);
  if (active.length === 0) return null;
  return (
    <div className="mt-6">
      <p className="mb-4 flex items-center gap-3 text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
      <div className="grid gap-3">
        {active.map(({ id, name, icon: Icon }) => <a key={id} href={`${AUTH_URL}/${id}`} className="btn btn-outline"><Icon size={20} aria-hidden="true" />Continue with {name}</a>)}
      </div>
    </div>
  );
}
