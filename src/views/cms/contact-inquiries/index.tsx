'use client'

import { useCallback } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'

// Hook Imports
import { useContactInquiries } from '@/hooks/cms/useContactInquiries'

// Component Imports
import ContactInquiryCards from './ContactInquiryCards'
import ContactInquiryTable, { type ContactInquiryItem } from './ContactInquiryTable'

type ContactInquiriesViewProps = {
  initialData?: ContactInquiryItem[]
  canDelete?: boolean
}

const ContactInquiriesView = ({ initialData, canDelete: initialCanDelete }: ContactInquiriesViewProps) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const targetInquiryId =
    searchParams.get('id')?.trim() || searchParams.get('inquiryId')?.trim() || undefined

  const {
    inquiries,
    canDelete,
    loading,
    errorMessage,
    refetchInquiries,
    patchInquiry,
    deleteInquiry
  } = useContactInquiries({
    initialData,
    initialCanDelete,
    inquiryId: targetInquiryId
  })

  const handleClearInquiryFilter = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('id')
    params.delete('inquiryId')
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname)
    void refetchInquiries('')
  }, [searchParams, router, pathname, refetchInquiries])

  return (
    <Grid container spacing={6}>
      {errorMessage && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            action={
              <Button color='inherit' size='small' onClick={() => void refetchInquiries()}>
                Muat Ulang
              </Button>
            }
          >
            {errorMessage}
          </Alert>
        </Grid>
      )}

      <Grid size={{ xs: 12 }}>
        <ContactInquiryCards inquiries={inquiries} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <ContactInquiryTable
          tableData={inquiries}
          loading={loading}
          canDelete={canDelete}
          activeFilterId={targetInquiryId}
          onClearFilterId={handleClearInquiryFilter}
          onRefresh={() => refetchInquiries()}
          onPatchInquiry={patchInquiry}
          onDeleteInquiry={deleteInquiry}
        />
      </Grid>
    </Grid>
  )
}

export default ContactInquiriesView
