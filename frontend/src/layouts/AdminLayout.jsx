import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import {
  ClipboardList,
  LayoutDashboard,
  UserPlus,
  Users,
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/requests', label: 'Manage Requests', icon: ClipboardList, end: true },
  { to: '/admin/employees', label: 'Employees', icon: Users, end: true },
  { to: '/register', label: 'Register Employee', icon: UserPlus, end: true },
]

function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        links={ADMIN_LINKS}
        portalLabel="Admin Portal"
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          title="Employee Service Portal"
          onMenuToggle={() => setIsSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
