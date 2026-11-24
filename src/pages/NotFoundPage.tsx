import { Link } from 'react-router'

function NotFoundPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Sayfa bulunamadı (404)</h1>
      <p className="mt-2 text-slate-400">Bu adreste bir sayfa yok.</p>
      <Link to="/" className="mt-4 inline-block text-sky-400 hover:underline">
        Genel Bakış'a dön
      </Link>
    </>
  )
}

export default NotFoundPage
