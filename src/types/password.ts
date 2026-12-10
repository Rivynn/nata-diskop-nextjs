export type PasswordForm = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export type PasswordFormErrors = Partial<Record<keyof PasswordForm, string>>

export const PASSWORD_API = '/api/account/password'

export const INITIAL_PASSWORD_FORM: PasswordForm = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
}
