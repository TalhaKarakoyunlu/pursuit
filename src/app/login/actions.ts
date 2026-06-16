'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  // Supabase ile e-posta ve şifre üzerinden giriş yapıyoruz
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return redirect('/login?error=' + encodeURIComponent(error.message))
  }

  // Giriş başarılıysa ana sayfayı tazele ve yönlendir
  revalidatePath('/', 'layout')
  return redirect('/')
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const fullName = formData.get('fullName') as string

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Buradaki nesne yapısını SQL tetikleyicisiyle birebir eşitlemeliyiz
      data: {
        full_name: fullName,
        avatar_url: ''
      },
    },
  })

  // Eğer bir hata varsa nesneyi değil, doğrudan string mesajı güvenli şekilde URL'e gömelim
  if (error) {
    return redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  return redirect(`/login?message=${encodeURIComponent('Kayıt başarılı! Lütfen e-posta adresinizi doğrulayın.')}`)
}