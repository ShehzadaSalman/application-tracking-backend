import { z } from 'zod'

export const authCredentialsSchema = z.object({
  email: z.string().trim().email('email must be a valid email address'),
  password: z.string().min(1, 'password is required'),
})

export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(1, 'refreshToken is required'),
})

export const createApplicationSchema = z.object({
  company: z.string().trim().min(1, 'company is required'),
  role: z.string().trim().min(1, 'role is required'),
  status: z.enum(['applied', 'interviewing', 'offer', 'rejected']).optional(),
})

export type AuthCredentialsBody = z.infer<typeof authCredentialsSchema>
export type RefreshTokenBody = z.infer<typeof refreshTokenSchema>
export type CreateApplicationBody = z.infer<typeof createApplicationSchema>
