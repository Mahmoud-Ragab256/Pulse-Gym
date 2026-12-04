'use client'
import Link from 'next/link'
import { ArrowUpLeft } from 'lucide-react'
import { api } from './store'
export function AccountLink() {
  const { data } = api.useReadQuery('auth/status')
  return (
    <Link
      className="login"
      href={
        data
          ? data.role === 'MEMBER'
            ? '/dashboard'
            : data.role === 'ADMIN'
              ? '/admin'
              : '/staff/check-in'
          : '/login'
      }
    >
      {data ? 'حسابي' : 'تسجيل الدخول'} <ArrowUpLeft size={16} />
    </Link>
  )
}
