import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { addApplication, signOut } from './actions'

type SearchParams = Promise<{ error?: string }>

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const supabase = await createClient()
  const params = await searchParams

  // Kullanıcının oturumunu kontrol et, giriş yapmadıysa login'e şutla
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  // Kullanıcı profil bilgisini çekelim
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()

  // Kullanıcının sadece KENDİ iş başvurularını tarihe göre tersten çekelim (RLS sayesinde güvende)
  const { data: applications } = await supabase
    .from('applications')
    .select('*')
    .order('created_at', { ascending: false })

  // Durumlara göre şık Tailwind renk badge'leri ayarlayalım
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Applied': return 'bg-blue-100 text-blue-800'
      case 'Interviewing': return 'bg-amber-100 text-amber-800'
      case 'Offered': return 'bg-green-100 text-green-800'
      case 'Rejected': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Üst Navigasyon Barı */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Pursuit</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600 font-medium">
              Merhaba, {profile?.full_name || user.email}
            </span>
            <form action={signOut}>
              <button type="submit" className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-md font-medium transition">
                Çıkış Yap
              </button>
            </form>
          </div>
        </div>
      </nav>

      {/* Ana İçerik Alanı */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Sol Sütun: Başvuru Ekleme Formu */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Yeni Başvuru Takibi</h2>
          
          {params.error && (
            <div className="mb-4 rounded-md bg-red-50 p-3 text-xs text-red-700">{params.error}</div>
          )}

          <form action={addApplication} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase">Şirket Adı *</label>
              <input name="company_name" type="text" required placeholder="Örn: Aselsan, Getir..." className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase">Pozisyon / Rol *</label>
              <input name="job_title" type="text" required placeholder="Örn: Frontend Developer..." className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase">Süreç Durumu</label>
              <select name="status" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white">
                <option value="Applied">Başvuru Yapıldı (Applied)</option>
                <option value="Interviewing">Mülakat Süreci (Interviewing)</option>
                <option value="Offered">Teklif Alındı (Offered)</option>
                <option value="Rejected">Reddedildi (Rejected)</option>
                <option value="Ignored">Yanıt Gelmedi (Ignored)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase">İlan Linki (URL)</label>
              <input name="job_url" type="url" placeholder="https://linkedin.com/..." className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase">Maaş Skalası / Beklenti</label>
              <input name="salary_range" type="text" placeholder="Örn: 45,000 - 55,000 TL" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase">Notlar</label>
              <textarea name="notes" rows={3} placeholder="Mülakat detayları, teknoloji stack'i..." className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
            </div>

            <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md text-sm transition">
              Sürece Ekle
            </button>
          </form>
        </div>

        {/* Sağ Sütun (Geniş alan): Başvuru Listesi Tablosu */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Başvurularım ({applications?.length || 0})</h2>
          
          {!applications || applications.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
              <p className="text-sm text-gray-500">Henüz eklenmiş bir başvuru bulunmuyor. İlkini sol taraftan ekleyebilirsin!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3">Şirket & Pozisyon</th>
                    <th className="px-4 py-3">Durum</th>
                    <th className="px-4 py-3">Maaş / Beklenti</th>
                    <th className="px-4 py-3">Tarih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 text-gray-700">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-4">
                        <div className="font-bold text-gray-900">{app.company_name}</div>
                        <div className="text-xs text-gray-500">{app.job_title}</div>
                        {app.job_url && (
                          <a href={app.job_url} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-600 hover:underline mt-1 inline-block">
                            İlanı Gör →
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(app.status)}`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs font-medium text-gray-600">
                        {app.salary_range || '—'}
                      </td>
                      <td className="px-4 py-4 text-xs text-gray-500">
                        {new Date(app.applied_at).toLocaleDateString('tr-TR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </main>
    </div>
  )
}