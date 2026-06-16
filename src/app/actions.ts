'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

// 1. Yeni İş Başvurusu Ekleme Fonksiyonu
export async function addApplication(formData: FormData) {
  const supabase = await createClient()

  // Giriş yapmış mevcut kullanıcının bilgilerini alalım
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return redirect('/login?error=Oturum süresi dolmuş.')
  }

  // Form alanlarını şemaya uygun şekilde yakalayalım
  const company_name = formData.get('company_name') as string
  const job_title = formData.get('job_title') as string
  const status = formData.get('status') as string
  const job_url = formData.get('job_url') as string
  const salary_range = formData.get('salary_range') as string
  const notes = formData.get('notes') as string

  // Veritabanına (Supabase) ekleme yapalım
  const { error } = await supabase.from('applications').insert({
    user_id: user.id, // RLS kuralına takılmamak için zorunlu alan
    company_name,
    job_title,
    status,
    job_url: job_url || null,
    salary_range: salary_range || null,
    notes: notes || null
  })

  if (error) {
    return redirect('/?error=' + encodeURIComponent(error.message))
  }

  // Ekleme işleminden sonra ana sayfadaki verileri anında tazele (revalidate)
  revalidatePath('/')
}

// 2. Güvenli Çıkış Yapma (Logout) Fonksiyonu
export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  return redirect('/login')
}