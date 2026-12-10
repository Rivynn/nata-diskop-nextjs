// Component Imports


// Data Imports
import { getUserData } from '@/app/server/actions'
import UserList from '@views/admin/users/all';

/**
 * ! If you need data using an API call, uncomment the below API code, update the `process.env.API_URL` variable in the
 * ! `.env` file found at root of your project and also update the API endpoints like `/apps/user-list` in below example.
 * ! Also, remove the above server action import and the action itself from the `src/app/server/actions.ts` file to clean up unused code
 * ! because we've used the server action for getting our static data.
 */



const UserListApp = async () => {
  // Vars
  const data = await getUserData()

  return <UserList userData={data} />
}

export default UserListApp
