import { Summary } from '@/components/layout/summary'
import type { AdminFormValuesInput } from '@/features/admins/forms/admin-form'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DecimalInput } from '@/components/common/decimal-input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { LoaderButton } from '@/components/ui/loader-button'
import { PasswordInput } from '@/components/ui/password-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { CustomVariablesPopover, normalizeCustomVariableKey, VariablesPopover } from '@/components/ui/variables-popover'
import { useAdmin } from '@/hooks/use-admin'
import useDynamicErrorHandler from '@/hooks/use-dynamic-errors.ts'
import { deleteAdminPasskey as deleteAdminPasskeyForAdmin, adminPasskeyRegisterOptions as getAdminPasskeyRegistrationOptionsForAdmin, listAdminPasskeys as getAdminPasskeysForAdmin, adminPasskeyRegisterVerify as registerAdminPasskeyForAdmin, useCreateAdmin, useGetRolesSimple, useModifyAdminById } from '@/service/api'
import { fromBase64Url, getDefaultPasskeyName, serializeCredential } from '@/utils/passkeys'
import type { AdminDetails, RoleLimits } from '@/service/api'
import { builtInVariableKeys, normalizeCustomVariablesForPayload } from '@/features/subscriptions/components/subscription-settings-schema'
import { upsertAdminInAdminsCache } from '@/utils/adminsCache'
import { removeAuthToken } from '@/utils/authStorage'
import { hasPermission, isOwner } from '@/utils/rbac'
import { bytesToFormGigabytes, formatBytes, gbToBytes } from '@/utils/formatByte'
import { useQueryClient } from '@tanstack/react-query'
import { Bell, IdCard, KeyRound, LoaderCircle, Pencil, Plus, Sliders, Trash2, UserCog } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { UseFormReturn, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'

const BUILTIN_ADMIN_ROLES = [
  { id: 2, name: 'administrator', is_owner: false },
  { id: 3, name: 'operator', is_owner: false },
]
const normalizeOverrideValue = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

const SECONDS_PER_DAY = 86_400

const normalizePermissionOverrides = (overrides: AdminFormValuesInput['permission_overrides']): RoleLimits => {
  const minDays = normalizeOverrideValue(overrides?.expire_days_min)
  const maxDays = normalizeOverrideValue(overrides?.expire_days_max)
  const minTimeoutDays = normalizeOverrideValue(overrides?.on_hold_timeout_days_min)
  const maxTimeoutDays = normalizeOverrideValue(overrides?.on_hold_timeout_days_max)
  return {
    max_users: normalizeOverrideValue(overrides?.max_users),
    data_limit_min: normalizeOverrideValue(overrides?.data_limit_min),
    data_limit_max: normalizeOverrideValue(overrides?.data_limit_max),
    expire_min: minDays === null ? null : Math.round(minDays * SECONDS_PER_DAY),
    expire_max: maxDays === null ? null : Math.round(maxDays * SECONDS_PER_DAY),
    min_hwid_per_user: normalizeOverrideValue(overrides?.min_hwid_per_user),
    max_hwid_per_user: normalizeOverrideValue(overrides?.max_hwid_per_user),
    on_hold_timeout_min: minTimeoutDays === null ? null : Math.round(minTimeoutDays * SECONDS_PER_DAY),
    on_hold_timeout_max: maxTimeoutDays === null ? null : Math.round(maxTimeoutDays * SECONDS_PER_DAY),
  }
}

const normalizeDataLimit = (value: AdminFormValuesInput['data_limit']): number => {
  const normalized = normalizeOverrideValue(value)
  return normalized && normalized > 0 ? normalized : 0
}
const ONE_GB_IN_BYTES = 1024 * 1024 * 1024

const nextCustomVariableKey = (variables: NonNullable<AdminFormValuesInput['custom_variables']>) => {
  let index = variables.length + 1
  let key = `CUSTOM_${index}`
  const usedKeys = new Set(variables.map(variable => variable.key))
  while (usedKeys.has(key)) {
    index += 1
    key = `CUSTOM_${index}`
  }
  return key
}

interface AdminModalProps {
  isDialogOpen: boolean
  onOpenChange: (open: boolean) => void
  editingAdmin?: boolean
  editingAdminId?: number | null
  editingAdminParentId?: number | null
  editingAdminExpiresAt?: string | null
  form: UseFormReturn<AdminFormValuesInput>
}

export default function AdminModal({ isDialogOpen, onOpenChange, editingAdminId, editingAdminParentId, editingAdminExpiresAt, editingAdmin, form }: AdminModalProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const handleError = useDynamicErrorHandler()
  const queryClient = useQueryClient()
  const { admin: currentAdmin } = useAdmin()
  const currentAdminDetails = currentAdmin as unknown as AdminDetails | null
  const addAdminMutation = useCreateAdmin()
  const modifyAdminMutation = useModifyAdminById()
  const selectedRoleId = form.watch('role_id')
  const creatingSubAdmin = !editingAdmin && Boolean(currentAdminDetails?.can_manage_sub_admins) && !isOwner(currentAdminDetails)
  const inheritsRole = creatingSubAdmin || editingAdminParentId != null
  const requiresAssignedQuota = creatingSubAdmin && (currentAdminDetails?.data_limit ?? 0) > 0
  const rolesQuery = useGetRolesSimple({ query: { enabled: !creatingSubAdmin } })
  const canGrantSubAdmins = isOwner(currentAdminDetails) && !inheritsRole && selectedRoleId !== 1
  const inheritedRoleId = creatingSubAdmin ? currentAdminDetails?.role?.id ?? selectedRoleId : selectedRoleId
  const isEditingCurrentAdmin = Boolean(editingAdmin && currentAdminDetails && ((currentAdminDetails.id != null && editingAdminId === currentAdminDetails.id) || form.getValues('username') === currentAdminDetails.username))
  const canSetUsageCoefficient = isOwner(currentAdminDetails)
  const canGrantConfigNames = isOwner(currentAdminDetails) && selectedRoleId !== 1
  const canRestrictUsers = isOwner(currentAdminDetails) && !inheritsRole && selectedRoleId !== 1
  const canSetValidity = selectedRoleId !== 1 && !isEditingCurrentAdmin
  const validityEnd = Date.parse(editingAdminExpiresAt ?? '')
  const validityEndText = Number.isFinite(validityEnd)
    ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(validityEnd)
    : null
  const passkeyAdminId = editingAdminId ?? (isEditingCurrentAdmin ? currentAdminDetails?.id : null)
  const canManagePasskeys = Boolean(
    editingAdmin &&
    passkeyAdminId != null &&
    (isEditingCurrentAdmin || hasPermission(currentAdminDetails, 'admins', 'passkeys')),
  )
  const canRegisterPasskeys = Boolean(canManagePasskeys && isEditingCurrentAdmin)
  const [passkeys, setPasskeys] = useState<Array<{ id: number; name: string }>>([])
  const [passkeysLoading, setPasskeysLoading] = useState(false)
  const [passkeyName, setPasskeyName] = useState('')
  const [passkeyBusy, setPasskeyBusy] = useState(false)
  const customVariables = form.watch('custom_variables') || []
  const typedCustomVariables = customVariables.filter((v): v is { key: string; value?: string } => v.key !== undefined)
  const builtInKeys = new Set<string>(builtInVariableKeys)
  const roleOptions = useMemo(() => {
    const rolesById = new Map<number, { id: number; name: string; is_owner: boolean }>()
    BUILTIN_ADMIN_ROLES.forEach(role => rolesById.set(role.id, role))
    const roles = (rolesQuery.data as unknown as { roles?: Array<{ id: number; name: string; is_owner: boolean }> } | undefined)?.roles || []
    roles.forEach(role => {
      if (!role.is_owner && role.id !== 1) {
        rolesById.set(role.id, role)
      }
    })

    return Array.from(rolesById.values()).sort((a, b) => a.id - b.id)
  }, [rolesQuery.data])
  const inheritedRoleName = creatingSubAdmin ? currentAdminDetails?.role?.name : roleOptions.find(role => role.id === inheritedRoleId)?.name
  const selectedRoleExists = selectedRoleId == null || roleOptions.some(role => role.id === selectedRoleId)

  useEffect(() => {
    if (!isDialogOpen) {
      setOpenSection(undefined)
    }
  }, [isDialogOpen])

  useEffect(() => {
    setPasskeys([])
    if (!isDialogOpen || !canManagePasskeys || passkeyAdminId == null) {
      setPasskeysLoading(false)
      return
    }
    const controller = new AbortController()
    setPasskeysLoading(true)
    getAdminPasskeysForAdmin(passkeyAdminId, { signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted) setPasskeys(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) setPasskeys([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setPasskeysLoading(false)
      })
    return () => controller.abort()
  }, [isDialogOpen, canManagePasskeys, passkeyAdminId])

  // Accordion: only one section open at a time
  const [openSection, setOpenSection] = useState<string | undefined>(undefined)

  // Watch notification enable fields
  const watchedNotificationEnable = useWatch({ control: form.control, name: 'notification_enable' })
  const watchedPermissionOverrides = useWatch({ control: form.control, name: 'permission_overrides' })
  const NOTIFICATION_KEYS = ['create', 'modify', 'delete', 'status_change', 'reset_data_usage', 'data_reset_by_next', 'subscription_revoked'] as const
  const notificationEnabledCount = useMemo(() => NOTIFICATION_KEYS.reduce((sum, key) => sum + ((watchedNotificationEnable as any)?.[key] ? 1 : 0), 0), [watchedNotificationEnable])
  const allNotificationsEnabled = notificationEnabledCount === NOTIFICATION_KEYS.length
  const permissionOverridesCount = useMemo(
    () => Object.values(watchedPermissionOverrides || {}).filter(value => value !== null && value !== undefined && value !== '').length,
    [watchedPermissionOverrides],
  )

  const handleAccordionChange = (value: string) => {
    setOpenSection(prev => (prev === value ? undefined : value))
  }

  const registerPasskey = async () => {
    if (passkeyAdminId == null || !canRegisterPasskeys) return
    if (!window.PublicKeyCredential) {
      toast.error(t('admins.passkeyUnsupported', { defaultValue: 'Passkeys are not supported in this browser.' }))
      return
    }
    setPasskeyBusy(true)
    try {
      const options: any = await getAdminPasskeyRegistrationOptionsForAdmin(passkeyAdminId)
      options.challenge = fromBase64Url(options.challenge)
      options.user.id = fromBase64Url(options.user.id)
      options.excludeCredentials = options.excludeCredentials?.map((item: any) => ({ ...item, id: fromBase64Url(item.id) }))
      const credential = await navigator.credentials.create({ publicKey: options })
      if (!credential) throw new Error('No passkey was created')
      await registerAdminPasskeyForAdmin(passkeyAdminId, { credential: serializeCredential(credential), name: passkeyName.trim() || getDefaultPasskeyName() })
      const updated = await getAdminPasskeysForAdmin(passkeyAdminId)
      setPasskeys(updated)
      toast.success(t('admins.passkeyAdded', { defaultValue: 'Passkey added successfully' }))
    } catch (error: any) {
      toast.error(t('admins.passkeyAddFailed', { defaultValue: 'Could not add passkey' }), { description: error?.data?.detail || error?.message })
    } finally {
      setPasskeyBusy(false)
    }
  }

  const removePasskey = async (id: number) => {
    if (passkeyAdminId == null) return
    setPasskeyBusy(true)
    try {
      await deleteAdminPasskeyForAdmin(passkeyAdminId, id)
      setPasskeys(current => current.filter(passkey => passkey.id !== id))
      toast.success(t('admins.passkeyRemoved', { defaultValue: 'Passkey removed' }))
    } catch (error: any) {
      toast.error(t('admins.passkeyRemoveFailed', { defaultValue: 'Could not remove passkey' }), { description: error?.data?.detail || error?.message })
    } finally {
      setPasskeyBusy(false)
    }
  }

  const setCustomVariables = (variables: NonNullable<AdminFormValuesInput['custom_variables']>) => {
    form.setValue('custom_variables', variables, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    })
  }

  const addCustomVariable = () => {
    setCustomVariables([...customVariables, { key: nextCustomVariableKey(customVariables), value: '' }])
  }

  const updateCustomVariable = (index: number, patch: Partial<NonNullable<AdminFormValuesInput['custom_variables']>[number]>) => {
    setCustomVariables(customVariables.map((variable, variableIndex) => (variableIndex === index ? { ...variable, ...patch } : variable)))
  }

  const removeCustomVariable = (index: number) => {
    setCustomVariables(customVariables.filter((_, variableIndex) => variableIndex !== index))
  }

  // Ensure form is cleared when modal is closed
  const handleClose = (open: boolean) => {
    if (!open) {
      form.reset()
    }
    onOpenChange(open)
  }

  const onSubmit = async (values: AdminFormValuesInput) => {
    try {
      const passwordChanged = typeof values.password === 'string' && values.password.length > 0
      const isEditingCurrentAdmin = editingAdmin && currentAdminDetails != null && ((currentAdminDetails.id != null && editingAdminId === currentAdminDetails.id) || values.username === currentAdminDetails.username)
      if (requiresAssignedQuota && !normalizeDataLimit(values.data_limit)) {
        form.setError('data_limit', { type: 'required', message: t('admins.delegation.quotaRequired') })
        return
      }
      const dataLimitChanged = !!form.formState.dirtyFields.data_limit
      const dataLimitHasValue = values.data_limit !== null && values.data_limit !== undefined && values.data_limit !== ''
      const dataLimitPayload = editingAdmin
        ? dataLimitChanged
          ? { data_limit: normalizeDataLimit(values.data_limit) }
          : {}
        : dataLimitHasValue
          ? { data_limit: normalizeDataLimit(values.data_limit) }
          : {}
      const validityDays = Number(values.expires_in_days) || null
      const usageCoefficient = typeof values.usage_coefficient === 'number' ? values.usage_coefficient : 1
      const editData = {
        ...(canGrantConfigNames && form.formState.dirtyFields.can_rename_configs ? { can_rename_configs: Boolean(values.can_rename_configs) } : {}),
        ...(canGrantConfigNames && form.formState.dirtyFields.can_subscription ? { can_subscription: Boolean(values.can_subscription) } : {}),
        ...(canGrantConfigNames && form.formState.dirtyFields.can_domain ? { can_domain: Boolean(values.can_domain) } : {}),
        ...(canRestrictUsers && form.formState.dirtyFields.deny_user_edit ? { deny_user_edit: Boolean(values.deny_user_edit) } : {}),
        ...(canRestrictUsers && form.formState.dirtyFields.deny_user_delete ? { deny_user_delete: Boolean(values.deny_user_delete) } : {}),
        ...(canSetUsageCoefficient && form.formState.dirtyFields.usage_coefficient ? { usage_coefficient: usageCoefficient } : {}),
        ...(canSetValidity && form.formState.dirtyFields.expires_in_days ? { expires_in_days: validityDays } : {}),
        password: values.password || undefined,
        ...(form.formState.dirtyFields.status ? { status: values.status || 'active' } : {}),
        ...dataLimitPayload,
        discord_webhook: values.discord_webhook,
        sub_domain: values.sub_domain,
        sub_template: values.sub_template,
        support_url: values.support_url,
        telegram_id: values.telegram_id,
        profile_title: values.profile_title,
        custom_variables: normalizeCustomVariablesForPayload(values.custom_variables),
        note: values.note,
        notification_enable: values.notification_enable || null,
        ...(inheritsRole ? {} : { role_id: values.role_id, permission_overrides: normalizePermissionOverrides(values.permission_overrides) }),
        ...(canGrantSubAdmins && form.formState.dirtyFields.can_manage_sub_admins
          ? { can_manage_sub_admins: Boolean(values.can_manage_sub_admins) }
          : {}),
      }
      if (editingAdmin && editingAdminId != null) {
        const updatedAdmin = await modifyAdminMutation.mutateAsync({
          adminId: editingAdminId,
          data: editData,
        })
        upsertAdminInAdminsCache(queryClient, updatedAdmin as unknown as AdminDetails, { allowInsert: true })
        if (passwordChanged && isEditingCurrentAdmin) {
          toast.success(t('admins.passwordChangedTitle', { defaultValue: 'Password changed' }), {
            description: t('admins.passwordChangedLogout', { defaultValue: 'Please sign in again with your new password.' }),
          })
          onOpenChange(false)
          form.reset()
          await queryClient.cancelQueries()
          removeAuthToken()
          queryClient.clear()
          navigate('/login', { replace: true })
          return
        }
        toast.success(
          t('admins.editSuccess', {
            name: values.username,
            defaultValue: 'Admin «{{name}}» has been updated successfully',
          }),
        )
      } else {
        if (!values.password) return
        const createData = {
          ...(canSetUsageCoefficient ? { usage_coefficient: usageCoefficient } : {}),
          ...(canSetValidity && validityDays ? { expires_in_days: validityDays } : {}),
          username: values.username,
          password: values.password, // Ensure password is present
          status: values.status || 'active',
          ...dataLimitPayload,
          discord_webhook: values.discord_webhook,
          sub_domain: values.sub_domain,
          sub_template: values.sub_template,
          support_url: values.support_url,
          telegram_id: values.telegram_id,
          profile_title: values.profile_title,
          custom_variables: normalizeCustomVariablesForPayload(values.custom_variables),
          note: values.note,
          notification_enable: values.notification_enable || null,
          role_id: creatingSubAdmin ? inheritedRoleId : values.role_id,
          ...(inheritsRole ? {} : { permission_overrides: normalizePermissionOverrides(values.permission_overrides) }),
          ...(canGrantConfigNames ? { can_rename_configs: Boolean(values.can_rename_configs) } : {}),
          ...(canGrantConfigNames ? { can_subscription: Boolean(values.can_subscription) } : {}),
          ...(canGrantConfigNames ? { can_domain: Boolean(values.can_domain) } : {}),
          ...(canRestrictUsers ? { deny_user_edit: Boolean(values.deny_user_edit), deny_user_delete: Boolean(values.deny_user_delete) } : {}),
          ...(canGrantSubAdmins ? { can_manage_sub_admins: Boolean(values.can_manage_sub_admins) } : {}),
        }
        const createdAdmin = await addAdminMutation.mutateAsync({
          data: createData,
        })
        upsertAdminInAdminsCache(queryClient, createdAdmin as unknown as AdminDetails, { allowInsert: true })
        toast.success(
          t('admins.createSuccess', {
            name: values.username,
            defaultValue: 'Admin «{{name}}» has been created successfully',
          }),
        )
      }
      onOpenChange(false)
      form.reset()
    } catch (error: any) {
      const fields = [
        'username',
        'password',
        'passwordConfirm',
        'role_id',
        'status',
        'data_limit',
        'expires_in_days',
        'usage_coefficient',
        'discord_webhook',
        'sub_domain',
        'sub_template',
        'support_url',
        'telegram_id',
        'profile_title',
        'custom_variables',
        'note',
        'permission_overrides',
      ]
      handleError({ error, fields, form, contextKey: 'admins' })
    }
  }

  return (
    <Dialog open={isDialogOpen} onOpenChange={handleClose}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] h-auto max-w-[calc(100vw-1rem)] overflow-hidden p-4 sm:max-w-160 sm:p-6" onOpenAutoFocus={e => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {editingAdmin ? <Pencil className="h-5 w-5" /> : <UserCog className="h-5 w-5" />}
            <span>{editingAdmin ? t('admins.editAdmin') : t('admins.createAdmin')}</span>
          </DialogTitle>
          <DialogDescription className="sr-only">{t('admins.description', { defaultValue: 'Configure admin account settings.' })}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" autoComplete="off">
            <div className="-mr-4 max-h-[75dvh] space-y-4 overflow-y-auto px-2 pr-4 sm:max-h-[70dvh]">
              {/* Essentials: always visible */}
 <Summary values={{account:form.watch('username'),role:inheritedRoleName}}/>
              <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => {
                    const hasError = !!form.formState.errors.username
                    return (
                      <FormItem>
                        <FormLabel>{t('admins.username')}</FormLabel>
                        <FormControl>
                          <Input placeholder={t('admins.enterUsername')} disabled={editingAdmin} isError={hasError} autoComplete="off" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )
                  }}
                />
                <FormField
                  control={form.control}
                  name="role_id"
                  render={({ field }) => {
                    const isOwnerAdmin = editingAdmin && selectedRoleId === 1
                    return (
                      <FormItem>
                        <FormLabel>{t('admins.role')}</FormLabel>
                        {inheritsRole ? (
                          <>
                            <Input readOnly value={inheritedRoleName ? t(`adminRoles.names.${inheritedRoleName}`, { defaultValue: inheritedRoleName }) : t('admins.role')} />
                            <FormDescription>{t('admins.delegation.inheritedRole')}</FormDescription>
                          </>
                        ) : (
                        <Select value={field.value?.toString() || '3'} onValueChange={value => field.onChange(Number(value))} disabled={isOwnerAdmin}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={t('admins.role')} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {isOwnerAdmin && (
                              <SelectItem value="1" disabled>
                                {t('adminRoles.names.owner', { defaultValue: 'Owner' })}
                              </SelectItem>
                            )}
                            {!selectedRoleExists && !isOwnerAdmin && selectedRoleId != null && (
                              <SelectItem value={String(selectedRoleId)} disabled>
                                {t('adminRoles.currentRoleUnavailable', { defaultValue: 'Current role unavailable' })}
                              </SelectItem>
                            )}
                            {roleOptions.map(role => (
                              <SelectItem key={role.id} value={role.id.toString()}>
                                {t(`adminRoles.names.${role.name}`, { defaultValue: role.name })}
                              </SelectItem>
                            ))}
                            {rolesQuery.isLoading && (
                              <SelectItem value="loading" disabled>
                                {t('loading', { defaultValue: 'Loading...' })}
                              </SelectItem>
                            )}
                            {rolesQuery.isError && (
                              <SelectItem value="roles-error" disabled>
                                {t('adminRoles.loadFallback', { defaultValue: 'Using built-in roles' })}
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        )}
                        <FormMessage />
                      </FormItem>
                    )
                  }}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => {
                    const hasError = !!form.formState.errors.password
                    return (
                      <FormItem>
                        <FormLabel>{t('admins.password')}</FormLabel>
                        <FormControl>
                          <PasswordInput placeholder={t('admins.enterPassword')} isError={hasError} autoComplete="new-password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )
                  }}
                />
                <FormField
                  control={form.control}
                  name="passwordConfirm"
                  render={({ field }) => {
                    const hasError = !!form.formState.errors.passwordConfirm
                    return (
                      <FormItem>
                        <FormLabel>{t('admins.passwordConfirm')}</FormLabel>
                        <FormControl>
                          <PasswordInput placeholder={t('admins.enterPasswordConfirm')} isError={hasError} autoComplete="new-password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )
                  }}
                />
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('status', { defaultValue: 'Status' })}</FormLabel>
                      <Select value={field.value || 'active'} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('status', { defaultValue: 'Status' })} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">{t('status.active', { defaultValue: 'Active' })}</SelectItem>
                          {editingAdmin && <SelectItem value="disabled">{t('status.disabled', { defaultValue: 'Disabled' })}</SelectItem>}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <AdminDataLimitField form={form} requiresAssignedQuota={requiresAssignedQuota} />
                {!inheritsRole && selectedRoleId !== 1 && <AdminUserCountField form={form} />}
                {canSetUsageCoefficient && (
                  <FormField
                    control={form.control}
                    name="usage_coefficient"
                    render={({ field }) => (
                      <FormItem className="col-span-full">
                        <FormLabel>{t('admins.usageCoefficient.label')}</FormLabel>
                        <FormControl>
                          <Input
                            ref={field.ref}
                            name={field.name}
                            onBlur={field.onBlur}
                            type="number"
                            min={0}
                            max={1000}
                            step="any"
                            value={field.value ?? ''}
                            onChange={event => field.onChange(event.target.value === '' ? '' : Number(event.target.value))}
                            placeholder="1"
                          />
                        </FormControl>
                        <FormDescription>{t('admins.usageCoefficient.hint')}</FormDescription>
                        {form.formState.errors.usage_coefficient && (
                          <p role="alert" className="text-destructive text-sm">{t('admins.usageCoefficient.invalid')}</p>
                        )}
                      </FormItem>
                    )}
                  />
                )}
                {canSetValidity && (
                  <FormField
                    control={form.control}
                    name="expires_in_days"
                    render={({ field }) => (
                      <FormItem className="col-span-full">
                        <FormLabel>{t('admins.validity.label')}</FormLabel>
            <div className="fp-admin-quick fp-validity" dir="ltr">
              {[{"label": "1m", "value": 30}, {"label": "3m", "value": 90}, {"label": "6m", "value": 180}, {"label": "12m", "value": 365}, {"label": "18m", "value": 545}].map(({ label, value }) => (
                <button key={label} type="button" onClick={() => field.onChange((Number(field.value) || 0) + value)}>
                  +{label}
                </button>
              ))}
            </div>
                        <FormControl>
                          <Input
                            ref={field.ref}
                            name={field.name}
                            onBlur={field.onBlur}
                            type="number"
                            min={0}
                            max={36500}
                            step={1}
                            value={field.value ?? ''}
                            onChange={event => field.onChange(event.target.value === '' ? '' : Number(event.target.value))}
                            placeholder={t('adminRoles.unlimited')}
                          />
                        </FormControl>
                        <FormDescription>{t('admins.validity.hint')}</FormDescription>
                        {validityEndText && <FormDescription>{t('admins.validity.currentEnd', { date: validityEndText })}</FormDescription>}
                        {form.formState.errors.expires_in_days && (
                          <p role="alert" className="text-destructive text-sm">{t('admins.validity.invalidDays')}</p>
                        )}
                      </FormItem>
                    )}
                  />
                )}
                {(canRestrictUsers || canGrantConfigNames || canGrantSubAdmins) && (
                  <div className="col-span-full grid gap-2">
                    {canRestrictUsers && (
                      <div className="grid gap-2">
                        {(['deny_user_edit', 'deny_user_delete'] as const).map(name => (
                          <FormField
                            key={name}
                            control={form.control}
                            name={name}
                            render={({ field }) => (
                              <FormItem className="flex items-center gap-2 rounded-md border p-3">
                                <FormControl><Checkbox checked={Boolean(field.value)} onCheckedChange={value => field.onChange(value === true)} /></FormControl>
                                <FormLabel>{t(name === 'deny_user_edit' ? 'admins.denyUserEdit' : 'admins.denyUserDelete')}</FormLabel>
                              </FormItem>
                            )}
                          />
                        ))}
                      </div>
                    )}
                    {canGrantConfigNames && (
                      <FormField
                        control={form.control}
                        name="can_rename_configs"
                        render={({ field }) => (
                          <FormItem className="flex items-center gap-3 rounded-md border p-3">
                            <FormControl><Checkbox checked={Boolean(field.value)} onCheckedChange={value => field.onChange(value === true)} /></FormControl>
                            <div>
                              <FormLabel>{'My Hosts'}</FormLabel>
                              <FormDescription>{/^fa/i.test(localStorage.i18nextLng || document.documentElement.lang) ? 'رایگان · تغییر نام هاست کاربران خود' : 'Free · Customize host names for your users.'}</FormDescription>
                            </div>
                          </FormItem>
                        )}
                      />
                    )}
                    {canGrantConfigNames && (
                      <FormField
                        control={form.control}
                        name="can_subscription"
                        render={({ field }) => (
                          <FormItem data-p7-admin="" className="flex items-center gap-3 rounded-md border p-3">
                            <FormControl><Checkbox checked={Boolean(field.value)} onCheckedChange={value => field.onChange(value === true)} /></FormControl>
                            <div>
                              <FormLabel>{'My Subscription'}</FormLabel>
                              <FormDescription>{/^fa/i.test(localStorage.i18nextLng || document.documentElement.lang) ? 'تنظیم اشتراک با پریمیوم فعال' : 'Allow subscription settings with an active Premium plan.'}</FormDescription>
                            </div>
                          </FormItem>
                        )}
                      />
                    )}
                    {canGrantConfigNames && (
                      <FormField
                        control={form.control}
                        name="can_domain"
                        render={({ field }) => (
                          <FormItem data-p7-admin="" className="flex items-center gap-3 rounded-md border p-3">
                            <FormControl><Checkbox checked={Boolean(field.value)} onCheckedChange={value => field.onChange(value === true)} /></FormControl>
                            <div>
                              <FormLabel>{/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang)?'🌐 دامنه من':'🌐 My Domain'}</FormLabel>
                              <FormDescription>{/^fa/i.test(localStorage.i18nextLng || document.documentElement.lang) ? 'نصب و مدیریت دامنه پنل و لینک ساب' : 'Manage panel and subscription domains.'}</FormDescription>
                            </div>
                          </FormItem>
                        )}
                      />
                    )}
                    {canGrantSubAdmins && (
                      <FormField
                        control={form.control}
                        name="can_manage_sub_admins"
                        render={({ field }) => (
                          <FormItem className="flex items-start gap-3 space-y-0 rounded-md border p-3">
                            <FormControl>
                              <Checkbox checked={field.value ?? false} onCheckedChange={value => field.onChange(value === true)} className="mt-0.5" />
                            </FormControl>
                            <div className="space-y-1">
                              <FormLabel className="cursor-pointer font-semibold">{t('admins.delegation.label')}</FormLabel>
                              <FormDescription>{t('admins.delegation.description')}</FormDescription>
                            </div>
                          </FormItem>
                        )}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Advanced settings: collapsed by default */}
              <Accordion type="single" collapsible value={openSection} onValueChange={handleAccordionChange} className="!mt-0 flex w-full flex-col gap-y-3">
                {canManagePasskeys && (
                  <AccordionItem className="rounded-md border px-4 [&_[data-state=closed]]:no-underline [&_[data-state=open]]:no-underline" value="passkeys">
                    <AccordionTrigger>
                      <div className="flex items-center gap-2">
                        <KeyRound className="h-4 w-4" />
                        <span>{t('admins.passkeys', { defaultValue: 'Passkeys' })}</span>
                        <span className="text-muted-foreground text-xs">{passkeysLoading ? '—' : passkeys.length}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-1 pt-1">
                      <div className="bg-muted/20 flex flex-col gap-3 rounded-md border p-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold">{t('admins.passkeyDevicesTitle', { defaultValue: 'Sign-in devices' })}</p>
                            <p className="text-muted-foreground mt-1 text-xs leading-5">
                              {t('admins.passkeyDevicesHint', { defaultValue: 'Add multiple passkeys for this admin, such as a laptop, phone, or security key.' })}
                            </p>
                          </div>
                        </div>
                        {canRegisterPasskeys ? (
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                            <label className="flex min-w-0 flex-1 flex-col gap-1"><span className="text-muted-foreground text-xs">{t('admins.passkeyName', { defaultValue: 'Device name' })}</span><Input value={passkeyName} onChange={event => setPasskeyName(event.target.value)} placeholder={getDefaultPasskeyName()} maxLength={128} autoComplete="off" className="h-9 w-full" /></label>
                            <Button type="button" size="sm" className="w-full shrink-0 sm:w-auto" onClick={registerPasskey} disabled={passkeyBusy || passkeysLoading}>
                              {passkeyBusy ? <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-1.5 h-3.5 w-3.5" />}
                              {t('admins.addPasskey', { defaultValue: 'Add passkey' })}
                            </Button>
                          </div>
                        ) : (
                          <p className="text-muted-foreground rounded-md border border-dashed px-3 py-2 text-xs">{t('admins.passkeyViewOnlyHint', { defaultValue: 'You can view and remove passkeys here. Only the admin can add a new passkey.' })}</p>
                        )}
                      </div>
                      {passkeysLoading ? (
                        <div className="mt-3 grid gap-2 sm:grid-cols-2"><div className="bg-muted/50 h-14 animate-pulse rounded-md" /><div className="bg-muted/50 h-14 animate-pulse rounded-md" /></div>
                      ) : passkeys.length > 0 ? (
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {passkeys.map((passkey, index) => (
                            <div key={passkey.id} className="bg-background group flex min-w-0 items-center justify-between gap-3 rounded-md border p-3 transition-colors hover:bg-muted/30">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <KeyRound className="text-primary h-4 w-4 shrink-0" />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-medium">{passkey.name || `${t('admins.passkey', { defaultValue: 'Passkey' })} ${index + 1}`}</p>
                                  <p className="text-muted-foreground text-[11px]">{t('admins.passkeyReady', { defaultValue: 'Ready for sign-in' })}</p>
                                </div>
                              </div>
                              <Button type="button" variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive h-8 shrink-0 px-2 text-xs opacity-70 transition-opacity group-hover:opacity-100" onClick={() => removePasskey(passkey.id)} disabled={passkeyBusy}>
                                <Trash2 className="mr-1.5 h-3.5 w-3.5" />{t('remove', { defaultValue: 'Remove' })}
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-muted-foreground mt-3 rounded-lg border border-dashed px-3 py-4 text-center text-xs">
                          {t('admins.passkeyEmptyHint', { defaultValue: 'No passkeys have been added yet.' })}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                )}
                <AccordionItem className="rounded-md border px-4 [&_[data-state=closed]]:no-underline [&_[data-state=open]]:no-underline" value="profile">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <IdCard className="h-4 w-4" />
                      <span>{t('admins.profileSection', { defaultValue: 'Profile & contact' })}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-1 pt-1">
                    <div className="grid grid-cols-1 gap-4 pb-2 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="telegram_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('admins.telegramId')}</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder={t('Telegram ID (e.g. 36548974)')}
                                autoComplete="off"
                                onChange={e => {
                                  const value = e.target.value
                                  field.onChange(value ? parseInt(value) : 0)
                                }}
                                value={field.value ? field.value : ''}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="discord_webhook"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('admins.discord')}</FormLabel>
                            <FormControl>
                              <Input placeholder={t('admins.discord')} autoComplete="off" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="support_url"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('admins.supportUrl')}</FormLabel>
                            <FormControl>
                              <Input placeholder={t('admins.supportUrl')} autoComplete="off" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="profile_title"
                        render={({ field }) => (
                          <FormItem>
                            <div className="flex items-center gap-2">
                              <FormLabel>{t('admins.profile')}</FormLabel>
                              <VariablesPopover customVariables={typedCustomVariables} />
                            </div>
                            <FormControl>
                              <Input placeholder={t('admins.profile')} autoComplete="off" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="sub_domain"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('admins.subDomain')}</FormLabel>
                            <FormControl>
                              <Input placeholder={t('admins.subDomain')} autoComplete="off" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="sub_template"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('admins.subTemplate')}</FormLabel>
                            <FormControl>
                              <Input placeholder={t('admins.subTemplate')} autoComplete="off" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="note"
                        render={({ field }) => (
                          <FormItem className="sm:col-span-2">
                            <FormLabel>{t('fields.note')}</FormLabel>
                            <FormControl>
                              <Textarea placeholder={t('fields.note')} rows={3} autoComplete="off" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="space-y-3 sm:col-span-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-1.5">
                              <FormLabel>{t('admins.customVariables.title', { defaultValue: 'Custom Variables' })}</FormLabel>
                              <CustomVariablesPopover customVariables={typedCustomVariables} />
                            </div>
                            <p className="text-muted-foreground text-xs">
                              {t('admins.customVariables.description', {
                                defaultValue: 'Override global custom variables for users owned by this admin.',
                              })}
                            </p>
                          </div>
                          <Button type="button" variant="outline" size="sm" onClick={addCustomVariable}>
                            <Plus className="mr-1.5 h-3.5 w-3.5" />
                            {t('admins.customVariables.addVariable', { defaultValue: 'Add Variable' })}
                          </Button>
                        </div>
                        <div className="space-y-2">
                          {customVariables.length > 0 ? (
                            customVariables.map((variable, index) => {
                              const duplicate = !!variable.key && customVariables.some((candidate, candidateIndex) => candidateIndex !== index && candidate.key === variable.key)
                              const conflictsWithBuiltIn = !!variable.key && builtInKeys.has(variable.key)
                              const hasKeyError = duplicate || conflictsWithBuiltIn
                              return (
                                <div key={`admin-custom-variable-${index}`} className="bg-card/50 space-y-2 rounded-lg border p-3">
                                  <div className="flex flex-col gap-2 sm:flex-row">
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <Input
                                        value={variable.key}
                                        onChange={event => updateCustomVariable(index, { key: normalizeCustomVariableKey(event.target.value) })}
                                        placeholder="CUSTOM_HOST"
                                        className="font-mono text-xs"
                                        aria-invalid={hasKeyError}
                                      />
                                      {hasKeyError ? (
                                        <p className="text-destructive text-xs">
                                          {duplicate
                                            ? t('admins.customVariables.duplicateKey', { defaultValue: 'Duplicate custom variable key.' })
                                            : t('admins.customVariables.builtinConflict', { defaultValue: 'This key is reserved for a built-in variable.' })}
                                        </p>
                                      ) : null}
                                    </div>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="text-destructive hover:bg-destructive/10 h-8 w-8 shrink-0"
                                      onClick={() => removeCustomVariable(index)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                  <Textarea
                                    value={variable.value}
                                    onChange={event => updateCustomVariable(index, { value: event.target.value })}
                                    placeholder="{USERNAME}.example.com"
                                    className="min-h-[60px] resize-none font-mono text-xs"
                                    rows={2}
                                  />
                                </div>
                              )
                            })
                          ) : (
                            <div className="border-border/70 rounded-lg border border-dashed px-4 py-6 text-center">
                              <p className="text-muted-foreground text-sm">{t('admins.customVariables.empty', { defaultValue: 'No custom variables configured.' })}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem className="rounded-md border px-4 [&_[data-state=closed]]:no-underline [&_[data-state=open]]:no-underline" value="notifications">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4" />
                      <span>{t('settings.notifications.filterTitle')}</span>
                      <span className="text-muted-foreground text-xs">{notificationEnabledCount}/7</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-1 pt-1">
                    <div className="bg-muted/30 flex items-center justify-between gap-3 rounded-md px-3 py-2">
                      <span className="text-muted-foreground text-xs">{t('settings.notifications.toggleAll', { defaultValue: 'Toggle all notifications' })}</span>
                      <Switch
                        checked={allNotificationsEnabled}
                        onCheckedChange={checked => {
                          form.setValue(
                            'notification_enable',
                            {
                              create: checked,
                              modify: checked,
                              delete: checked,
                              status_change: checked,
                              reset_data_usage: checked,
                              data_reset_by_next: checked,
                              subscription_revoked: checked,
                            },
                            { shouldDirty: true },
                          )
                        }}
                        className="shrink-0"
                      />
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="notification_enable.create"
                        render={({ field }) => (
                          <FormItem className="hover:bg-muted/40 flex items-center space-y-0 gap-x-2 rounded-sm px-2 py-1.5 transition-colors">
                            <FormControl>
                              <Checkbox checked={field.value || false} onCheckedChange={field.onChange} className="h-4 w-4" />
                            </FormControl>
                            <FormLabel className="cursor-pointer text-xs leading-none font-normal">{t('settings.notifications.subPermissions.create')}</FormLabel>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="notification_enable.modify"
                        render={({ field }) => (
                          <FormItem className="hover:bg-muted/40 flex items-center space-y-0 gap-x-2 rounded-sm px-2 py-1.5 transition-colors">
                            <FormControl>
                              <Checkbox checked={field.value || false} onCheckedChange={field.onChange} className="h-4 w-4" />
                            </FormControl>
                            <FormLabel className="cursor-pointer text-xs leading-none font-normal">{t('settings.notifications.subPermissions.modify')}</FormLabel>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="notification_enable.delete"
                        render={({ field }) => (
                          <FormItem className="hover:bg-muted/40 flex items-center space-y-0 gap-x-2 rounded-sm px-2 py-1.5 transition-colors">
                            <FormControl>
                              <Checkbox checked={field.value || false} onCheckedChange={field.onChange} className="h-4 w-4" />
                            </FormControl>
                            <FormLabel className="cursor-pointer text-xs leading-none font-normal">{t('settings.notifications.subPermissions.delete')}</FormLabel>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="notification_enable.status_change"
                        render={({ field }) => (
                          <FormItem className="hover:bg-muted/40 flex items-center space-y-0 gap-x-2 rounded-sm px-2 py-1.5 transition-colors">
                            <FormControl>
                              <Checkbox checked={field.value || false} onCheckedChange={field.onChange} className="h-4 w-4" />
                            </FormControl>
                            <FormLabel className="cursor-pointer text-xs leading-none font-normal">{t('settings.notifications.subPermissions.statusChange')}</FormLabel>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="notification_enable.reset_data_usage"
                        render={({ field }) => (
                          <FormItem className="hover:bg-muted/40 flex items-center space-y-0 gap-x-2 rounded-sm px-2 py-1.5 transition-colors">
                            <FormControl>
                              <Checkbox checked={field.value || false} onCheckedChange={field.onChange} className="h-4 w-4" />
                            </FormControl>
                            <FormLabel className="cursor-pointer text-xs leading-none font-normal">{t('settings.notifications.subPermissions.resetDataUsage')}</FormLabel>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="notification_enable.data_reset_by_next"
                        render={({ field }) => (
                          <FormItem className="hover:bg-muted/40 flex items-center space-y-0 gap-x-2 rounded-sm px-2 py-1.5 transition-colors">
                            <FormControl>
                              <Checkbox checked={field.value || false} onCheckedChange={field.onChange} className="h-4 w-4" />
                            </FormControl>
                            <FormLabel className="cursor-pointer text-xs leading-none font-normal">{t('settings.notifications.subPermissions.dataResetByNext')}</FormLabel>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="notification_enable.subscription_revoked"
                        render={({ field }) => (
                          <FormItem className="hover:bg-muted/40 flex items-center space-y-0 gap-x-2 rounded-sm px-2 py-1.5 transition-colors">
                            <FormControl>
                              <Checkbox checked={field.value || false} onCheckedChange={field.onChange} className="h-4 w-4" />
                            </FormControl>
                            <FormLabel className="cursor-pointer text-xs leading-none font-normal">{t('settings.notifications.subPermissions.subscriptionRevoked')}</FormLabel>
                          </FormItem>
                        )}
                      />
                    </div>
                  </AccordionContent>
                </AccordionItem>

                {!inheritsRole && (
                <AccordionItem className="rounded-md border px-4 [&_[data-state=closed]]:no-underline [&_[data-state=open]]:no-underline" value="overrides">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <Sliders className="h-4 w-4" />
                      <span>{t('admins.permissionOverrides', { defaultValue: 'Permission overrides' })}</span>
                      <span className="text-muted-foreground text-xs">{permissionOverridesCount}/9</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-1 pt-1">
                    <p className="text-muted-foreground mb-3 text-xs">
                      {t('admins.permissionOverridesHint', { defaultValue: 'Leave empty to inherit limits from the selected role. Set to 0 to disable.' })}
                    </p>
                    <PermissionOverridesFields form={form} />
                  </AccordionContent>
                </AccordionItem>
                )}
              </Accordion>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t('cancel')}
              </Button>
              <LoaderButton type="submit" isLoading={addAdminMutation.isPending || modifyAdminMutation.isPending} loadingText={editingAdmin ? t('modifying') : t('creating')}>
                {editingAdmin ? t('modify') : t('create')}
              </LoaderButton>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

type AdminForm = UseFormReturn<AdminFormValuesInput>

function AdminUserCountField({ form }: { form: AdminForm }) {
  const { t } = useTranslation()
  return (
      <FormField
        control={form.control}
        name="permission_overrides.max_users"
        render={({ field }) => (
          <FormItem className="col-span-full">
            <FormLabel className="text-xs">{t('admins.userCountLimit')}</FormLabel>
            <FormControl>
              <DecimalInput
                placeholder={t('admins.inheritRoleLimit')}
                value={typeof field.value === 'number' ? field.value : null}
                emptyValue={null as any}
                zeroValue={0}
                onValueChange={value => field.onChange(value ?? null)}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
  )
}

function PermissionOverridesFields({ form }: { form: AdminForm }) {

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <BytesLimitField form={form} name="permission_overrides.data_limit_min" labelKey="adminRoles.limitFields.data_limit_min" />
        <BytesLimitField form={form} name="permission_overrides.data_limit_max" labelKey="adminRoles.limitFields.data_limit_max" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <NumberLimitField form={form} name="permission_overrides.expire_days_min" labelKey="adminRoles.limitFields.expire_days_min" />
        <NumberLimitField form={form} name="permission_overrides.expire_days_max" labelKey="adminRoles.limitFields.expire_days_max" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <NumberLimitField form={form} name="permission_overrides.min_hwid_per_user" labelKey="adminRoles.limitFields.min_hwid_per_user" />
        <NumberLimitField form={form} name="permission_overrides.max_hwid_per_user" labelKey="adminRoles.limitFields.max_hwid_per_user" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <NumberLimitField form={form} name="permission_overrides.on_hold_timeout_days_min" labelKey="adminRoles.limitFields.on_hold_timeout_days_min" />
        <NumberLimitField form={form} name="permission_overrides.on_hold_timeout_days_max" labelKey="adminRoles.limitFields.on_hold_timeout_days_max" />
      </div>
    </div>
  )
}

function AdminDataLimitField({ form, requiresAssignedQuota }: { form: AdminForm; requiresAssignedQuota: boolean }) {
  const { t } = useTranslation()

  return (
    <FormField
      control={form.control}
      name="data_limit"
      render={({ field }) => {
        const numericValue = typeof field.value === 'number' ? field.value : null
        return (
          <FormItem className="relative">
            <FormLabel>{t('admins.dataLimit', { defaultValue: 'Admin data limit' })}</FormLabel>
            <div className="fp-admin-quick fp-quota" dir="ltr">
              {[{"label": "500 GB", "value": 536870912000}, {"label": "1 TB", "value": 1099511627776}, {"label": "2 TB", "value": 2199023255552}, {"label": "3 TB", "value": 3298534883328}, {"label": "4 TB", "value": 4398046511104}, {"label": "5 TB", "value": 5497558138880}].map(({ label, value }) => (
                <button key={label} type="button" onClick={() => field.onChange((Number(field.value) || 0) + value)}>
                  +{label}
                </button>
              ))}
            </div>
            <FormControl>
              <div className="relative">
                <DecimalInput
                  placeholder={requiresAssignedQuota ? t('admins.delegation.quotaPlaceholder') : t('adminRoles.unlimited', { defaultValue: 'Unlimited' })}
                  value={numericValue == null ? null : bytesToFormGigabytes(numericValue)}
                  onValueChange={value => {
                    if (value == null) {
                      field.onChange(null)
                      return
                    }
                    field.onChange(gbToBytes(value))
                  }}
                  emptyValue={undefined}
                  className="pr-10"
                />
                <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium">{t('userDialog.gb', { defaultValue: 'GB' })}</span>
              </div>
            </FormControl>
            {requiresAssignedQuota && <FormDescription>{t('admins.delegation.quotaRequired')}</FormDescription>}
            {numericValue != null && numericValue > 0 && numericValue < ONE_GB_IN_BYTES && (
              <p dir="ltr" className="text-muted-foreground mt-1 w-full text-end text-[11px]">
                {formatBytes(numericValue)}
              </p>
            )}
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}

function NumberLimitField({ form, name, labelKey }: { form: AdminForm; name: any; labelKey: string }) {
  const { t } = useTranslation()
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-xs">{t(labelKey)}</FormLabel>
          <FormControl>
            <DecimalInput
              placeholder={t('adminRoles.unlimited', { defaultValue: 'Unlimited' })}
              value={typeof field.value === 'number' ? field.value : null}
              emptyValue={null as any}
              zeroValue={0}
              onValueChange={value => field.onChange(value ?? null)}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function BytesLimitField({ form, name, labelKey }: { form: AdminForm; name: any; labelKey: string }) {
  const { t } = useTranslation()
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => {
        const numericValue = typeof field.value === 'number' ? field.value : null
        return (
          <FormItem className="relative">
            <FormLabel className="text-xs">{t(labelKey)}</FormLabel>
            <FormControl>
              <div className="relative">
                <DecimalInput
                  placeholder={t('adminRoles.unlimited', { defaultValue: 'Unlimited' })}
                  value={numericValue == null ? null : bytesToFormGigabytes(numericValue)}
                  onValueChange={value => {
                    if (value == null) {
                      field.onChange(null)
                      return
                    }
                    field.onChange(gbToBytes(value))
                  }}
                  emptyValue={undefined}
                  className="pr-10"
                />
                <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium">{t('userDialog.gb', { defaultValue: 'GB' })}</span>
              </div>
            </FormControl>
            {numericValue != null && numericValue > 0 && numericValue < ONE_GB_IN_BYTES && (
              <p dir="ltr" className="text-muted-foreground mt-1 w-full text-end text-[11px]">
                {formatBytes(numericValue)}
              </p>
            )}
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}
