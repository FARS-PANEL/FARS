import PageHeader from '@/components/layout/page-header'
import { type UseEditFormValues, type UseFormValues, getDefaultUserForm } from '@/features/users/forms/user-form'
import UsersTable from '@/features/users/components/users-table'
import UsersStatistics from '@/features/users/components/users-statistics'
import { useGetSystemUsersStats } from '@/service/api'
import '@/features/users/components/users-page.css'
import { Plus } from 'lucide-react'
import UserModal from '@/features/users/dialogs/user-modal.lazy'
import { useAdmin } from '@/hooks/use-admin'
import { hasPermission } from '@/utils/rbac'
import { useCallback, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useCommandCreate } from '@/hooks/use-command-create'

const Users = () => {
  const { admin } = useAdmin()
  const canCreateUsers = hasPermission(admin, 'users', 'create')
  const { data: stats } = useGetSystemUsersStats(undefined, { query: { refetchInterval: 5000 } })
  const [isUserModalOpen, setUserModalOpen] = useState(false)
  const userForm = useForm<UseFormValues | UseEditFormValues>({
    defaultValues: getDefaultUserForm,
  })

  const handleCreateUser = useCallback(() => {
    if (!canCreateUsers) return
    userForm.reset()
    setUserModalOpen(true)
  }, [canCreateUsers, userForm])

  useCommandCreate('user', handleCreateUser)

  return (
    <div className="users-page mx-auto flex w-full max-w-6xl flex-col gap-2 pb-10">
      <div className="w-full">
        <PageHeader
          className="users-page-header"
          title="users"
          description="manageAccounts"
          buttonIcon={canCreateUsers ? Plus : undefined}
          buttonText={canCreateUsers ? 'createUser' : undefined}
          onButtonClick={canCreateUsers ? handleCreateUser : undefined}
        />
      </div>

      <div className="w-full px-4 pt-2">
        <UsersStatistics data={stats} />
        <UsersTable stats={stats} />
      </div>

      {canCreateUsers && <UserModal isDialogOpen={isUserModalOpen} onOpenChange={setUserModalOpen} form={userForm} editingUser={false} />}
    </div>
  )
}

export default Users
