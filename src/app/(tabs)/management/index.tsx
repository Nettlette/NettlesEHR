import { Redirect } from 'expo-router';

import { useCan } from '@/auth/auth-context';

/** /management on its own goes to the first subtab this user can see. */
export default function ManagementIndex() {
  const canViewUsers = useCan('users.view');
  return <Redirect href={canViewUsers ? '/management/users' : '/management/settings'} />;
}
