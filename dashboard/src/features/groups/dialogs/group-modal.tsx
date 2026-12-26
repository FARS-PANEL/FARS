import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { LoaderButton } from '@/components/ui/loader-button'
import { useTranslation } from 'react-i18next'
import { UseFormReturn } from 'react-hook-form'
import { useCreateGroup, useModifyGroup, useGetInbounds } from '@/service/api'
import { toast } from 'sonner'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Pencil, X, Group } from 'lucide-react'
import { cn } from '@/lib/utils'
import { queryClient } from '@/utils/query-client'
import useDynamicErrorHandler from '@/hooks/use-dynamic-errors.ts'
import type { GroupFormValues } from '@/features/groups/forms/group-form'
import { useEffect, useState } from 'react'

interface GroupModalProps {
  isDialogOpen: boolean
  onOpenChange: (open: boolean) => void
  form: UseFormReturn<GroupFormValues>
  editingGroup: boolean
  editingGroupId?: number
}

export default function GroupModal({ isDialogOpen, onOpenChange, form, editingGroup, editingGroupId }: GroupModalProps) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const handleError = useDynamicErrorHandler()
  const addGroupMutation = useCreateGroup()
  const modifyGroupMutation = useModifyGroup()
  const { data: inbounds, isLoading: isLoadingInbounds } = useGetInbounds({
    query: {
      enabled: isDialogOpen,
    },
  })

  useEffect(() => {
    if (!isDialogOpen || isLoadingInbounds || !inbounds) return

    const currentTags = form.getValues('inbound_tags') || []
    const availableInbounds = new Set(inbounds)
    const validTags = currentTags.filter(tag => availableInbounds.has(tag))

    if (validTags.length === currentTags.length) return

    form.setValue('inbound_tags', validTags, {
      shouldDirty: false,
      shouldValidate: true,
    })
  }, [form, inbounds, isDialogOpen, isLoadingInbounds])

  const onSubmit = async (values: GroupFormValues) => {
    try {
      if (editingGroup && editingGroupId) {
        await modifyGroupMutation.mutateAsync({
          groupId: editingGroupId,
          data: values,
        })
        toast.success(
          t('group.editSuccess', {
            name: values.name,
          }),
        )
      } else {
        await addGroupMutation.mutateAsync({
          data: values,
        })
        toast.success(
          t('group.createSuccess', {
            name: values.name,
          }),
        )
      }
      // Invalidate groups queries after successful action
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] })
      onOpenChange(false)
      form.reset()
    } catch (error: any) {
      const fields = ['name', 'inbound_tags']
      handleError({ error, fields, form, contextKey: 'groups' })
    }
  }

  return (
    <Dialog open={isDialogOpen} onOpenChange={onOpenChange}>
      <DialogContent onOpenAutoFocus={e => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {editingGroup ? <Pencil className="h-5 w-5" /> : <Group className="h-5 w-5" />}
            <span>{editingGroup ? t('editGroup', { defaultValue: 'Edit Group' }) : t('createGroup')}</span>
          </DialogTitle>
          <DialogDescription className="sr-only">Modify the group settings below</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="-mr-4 max-h-[75dvh] space-y-4 overflow-y-auto px-2 pr-4 sm:max-h-[70dvh]">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('name')}</FormLabel>
                    <FormControl>
                      <Input isError={!!form.formState.errors.name} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <button type="button" className="fp-split" role="switch"
                aria-checked={!!form.watch('split_inbounds')}
                onClick={() => form.setValue('split_inbounds', !form.getValues('split_inbounds'), { shouldDirty: true })}>
                <strong className="fp-split-label">{document.documentElement.dir === 'rtl' ? 'تقسیم مساوی اینباندها' : 'Distribute inbounds evenly'}
                  <small>{document.documentElement.dir === 'rtl' ? 'هر عضو فقط یک اینباند از این گروه می‌گیرد.' : 'Each member gets one inbound from this group.'}</small>
                </strong>
                <i aria-hidden="true" />
              </button>
              <FormField
                control={form.control}
                name="inbound_tags"
                render={({ field }) => {
                  const currentTags = field.value || []
                  const selected = new Set(currentTags)
                  const matches = (inbounds || []).filter(tag => tag.toLowerCase().includes(search.toLowerCase()))
                  const last = Math.max(0, Math.ceil(matches.length / 100) - 1)
                  const pos = Math.min(page, last)
                  const allSelected = inbounds && inbounds.length > 0 && inbounds.every(inbound => selected.has(inbound))
                  const handleSelectAll = () => {
                    if (allSelected) {
                      field.onChange([])
                    } else {
                      field.onChange(inbounds || [])
                    }
                  }
                  return (
                    <FormItem>
                      <FormLabel>{t('inboundTags')}</FormLabel>
                      <div className="space-y-2">
                        {inbounds && inbounds.length > 0 && (
                          <div className="mb-2 flex justify-end">
                            <Button type="button" variant="ghost" size="sm" onClick={handleSelectAll} className="h-7 text-xs" disabled={isLoadingInbounds}>
                              {allSelected ? t('deselectAll') : t('selectAll')}
                            </Button>
                          </div>
                        )}
                        <Command shouldFilter={false} className="mb-3 rounded-md border">
                          <CommandInput value={search} onValueChange={value => { setSearch(value); setPage(0) }} placeholder={t('searchInbounds')} disabled={isLoadingInbounds} />
                          {!isLoadingInbounds && <CommandEmpty>{t('noInboundsFound')}</CommandEmpty>}
                          <CommandGroup dir="ltr" className="max-h-40 overflow-auto">
                            {isLoadingInbounds ? (
                              <div className="space-y-2 px-2 py-3">
                                {Array.from({ length: 4 }).map((_, index) => (
                                  <div key={index} className="flex items-center gap-2">
                                    <Skeleton className="h-4 w-4 rounded-sm" />
                                    <Skeleton className="h-4 w-full max-w-[220px]" />
                                  </div>
                                ))}
                              </div>
                            ) : (
                              matches.slice(pos * 100, pos * 100 + 100).map(inbound => (
                                <CommandItem
                                  key={inbound}
                                  onSelect={() => {
                                    const newTags = selected.has(inbound) ? currentTags.filter(tag => tag !== inbound) : [...currentTags, inbound]
                                    field.onChange(newTags)
                                  }}
                                >
                                  <div className={cn('mr-2 h-4 w-4 rounded-sm border', selected.has(inbound) ? 'border-primary bg-primary' : 'border-muted')} />
                                  {inbound}
                                </CommandItem>
                              ))
                            )}
                          </CommandGroup>
                        </Command>
                        {last > 0 && <div dir="ltr" className="flex items-center justify-between">
                          <button type="button" disabled={!pos} onClick={() => setPage(pos - 1)}>‹</button>
                          <span>{pos + 1} / {last + 1}</span>
                          <button type="button" disabled={pos === last} onClick={() => setPage(pos + 1)}>›</button>
                        </div>}
                        <div className="flex flex-wrap gap-2">
                          {currentTags.length > 12 && <span>+{currentTags.length - 12}</span>}
                          {currentTags.slice(0, 12).map(tag => (
                            <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                              {tag}
                              <X
                                className="h-3 w-3 cursor-pointer"
                                onClick={() => {
                                  field.onChange(currentTags.filter(t => t !== tag))
                                }}
                              />
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )
                }}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {t('cancel')}
              </Button>
              <LoaderButton
                type="submit"
                isLoading={addGroupMutation.isPending || modifyGroupMutation.isPending}
                loadingText={editingGroup ? t('modifying') : t('creating')}
                className="bg-primary hover:bg-primary/90"
              >
                {editingGroup ? t('edit') : t('create')}
              </LoaderButton>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
