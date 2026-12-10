import ContactInquiriesView from '@/views/cms/contact-inquiries'

const ContactInquiriesPage = () => {
  // Sesuaikan dengan session / permission user yang sedang login (mis. true jika role ADMIN)
  return <ContactInquiriesView canDelete={false} />
}

export default ContactInquiriesPage
