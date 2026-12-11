
// Next Imports
import { notFound } from 'next/navigation'

// Component Imports
import EmployeeDetails from '@/views/admin/employees/details'

// DB & Service Imports
import { prisma } from '@/libs/prisma'
import { getEmployeeViewRecordService } from '@/services/employee.service'

export const dynamic = 'force-dynamic'

const EmployeeDetailsPage = async (props: {
  params: Promise<{ id: string }>
}) => {
  const params = await props.params
  const employeeRecord = await getEmployeeViewRecordService(prisma, params.id)

  if (!employeeRecord) {
    notFound()
  }

  return (
    <EmployeeDetails
      employeeData={employeeRecord}
      employeeId={String(employeeRecord.id)}
    />
  )
}

export default EmployeeDetailsPage
