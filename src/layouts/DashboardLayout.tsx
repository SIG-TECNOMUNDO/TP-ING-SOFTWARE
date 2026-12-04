import React, { useState, useRef, useEffect } from "react"
import useBodyScrollLock from "../hooks/useBodyScrollLock"
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom"
import {
  LayoutDashboard,
  BarChart3,
  Package,
  ShoppingCart,
  Wrench,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  MapPin,
  WalletCards,
  AlertTriangle,
  CheckCircle2,
  AlertOctagon,
  Check,
  Clock,
} from "lucide-react"
import { useAuth } from "../context/AuthContext"
import { useBranch } from "../context/BranchContext"
import { canAccessRoute, type ModuleRoute } from "../auth/permissions"
import logo from "../assets/logo.png"

const navItems: {
  to: ModuleRoute
  label: string
  icon: React.ComponentType<{ className?: string }>
}[] = [
  { to: "/", label: "Panel General", icon: LayoutDashboard },
  { to: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { to: "/inventario", label: "Inventario", icon: Package },
  { to: "/ventas", label: "Ventas", icon: ShoppingCart },
  { to: "/servicio-tecnico", label: "Servicio Técnico", icon: Wrench },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/caja", label: "Caja", icon: WalletCards },
  { to: "/administracion", label: "Administración", icon: Settings },
]

interface NotificationItem {
  id: string
  title: string
  description: string
  time: string
  type: "critical" | "warning" | "success"
  read: boolean
  link: string
}

const initialNotifications: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Stock Agotado: Batería Motorola G22",
    description: "Quedan 0 unidades en Casa Central (Mínimo: 3 un.)",
    time: "Hace 5 min",
    type: "critical",
    read: false,
    link: "/inventario",
  },
  {
    id: "notif-2",
    title: "Alerta de Stock: Módulo iPhone 13",
    description: "Quedan solo 2 unidades disponibles (Mínimo: 5 un.)",
    time: "Hace 18 min",
    type: "warning",
    read: false,
    link: "/inventario",
  },
  {
    id: "notif-3",
    title: "Orden OT-10451 Lista para Entrega",
    description: "iPhone 13 Pro de Laura Gómez finalizado por taller",
    time: "Hace 42 min",
    type: "success",
    read: false,
    link: "/servicio-tecnico",
  },
  {
    id: "notif-4",
    title: "Stock Crítico: Pin de Carga Tipo C",
    description: "Quedan 4 unidades sobre un punto de reorden de 20 un.",
    time: "Hace 2 horas",
    type: "warning",
    read: true,
    link: "/inventario",
  },
]

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  useBodyScrollLock(sidebarOpen)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications)

  const notificationRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { branches, branchId, setBranchId } = useBranch()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  if (location.pathname === "/login") {
    return <Outlet />
  }

  const handleLogout = async () => {
    await logout()
    navigate("/login")
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const handleNotificationClick = (notif: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)),
    )
    setNotificationsOpen(false)
    navigate(notif.link)
  }

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : "U"
  const visibleNavItems = navItems.filter((item) =>
    canAccessRoute(user?.role, item.to),
  )

  return (
    <div className="min-h-screen bg-[#0B2B4C] text-slate-900 overflow-x-clip">
      {/* Marco izquierdo: Menú Lateral en azul oscuro corporativo (#0B2B4C) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B2B4C] text-white flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        } xl:translate-x-0 xl:shadow-none`}
      >
        {/* Top: Logotipo transparente plano y limpio sin efectos ni sombras */}
        <div className="shrink-0 flex items-center justify-between h-16 sm:h-20 px-5">
          <div className="w-full flex items-center justify-center">
            <img
              src={logo}
              alt="TecnoMundo"
              className="w-full max-w-[185px] sm:max-w-[205px] h-auto object-contain"
            />
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="xl:hidden p-2 text-slate-300 hover:text-white rounded-xl hover:bg-white/10 ml-2 shrink-0 cursor-pointer"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Middle: Navegación con alto contraste */}
        <div className="flex-1 overflow-y-auto py-4 px-3.5 space-y-1">
          <p className="px-3.5 text-2xs uppercase tracking-wider text-blue-200/70 font-bold mb-3 font-heading">
            Menú Principal
          </p>
          <nav className="space-y-1.5">
            {visibleNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center px-3.5 py-2.5 text-sm rounded-xl transition-all duration-150 ${
                    isActive
                      ? "bg-white/15 text-white font-semibold border-l-4 border-[#F56C00] pl-3"
                      : "text-slate-100/85 font-medium hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon
                      className={`mr-3 h-4 w-4 shrink-0 transition-colors ${
                        isActive ? "text-[#F56C00]" : "text-blue-200/80"
                      }`}
                    />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom: Cerrar sesión */}
        <div className="shrink-0 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center px-3.5 py-2.5 text-xs font-semibold rounded-xl bg-white/8 text-slate-100 hover:bg-rose-500/20 hover:text-white transition-colors group cursor-pointer border border-white/10 hover:border-rose-400/30"
          >
            <LogOut className="mr-2 h-4 w-4 text-blue-200 group-hover:text-rose-300 transition-colors" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Marco superior oscuro + Área de Contenido Principal clara */}
      <div className="xl:pl-64 flex flex-col min-h-screen min-w-0 bg-[#0B2B4C]">
        {/* Header Superior unificado en el mismo azul oscuro (#0B2B4C) */}
        <header className="sticky top-0 z-30 h-16 sm:h-20 px-3 sm:px-6 lg:px-8 flex items-center bg-[#0B2B4C] text-white">
          <div className="w-full flex items-center justify-between gap-2 sm:gap-4 min-w-0">
            {/* Izquierda: Menú drawer (móvil/tablet) + Selector de Sucursal */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 sm:flex-initial">
              <button
                className="xl:hidden p-2 sm:p-2.5 text-slate-100 hover:text-white rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 cursor-pointer shrink-0"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-label="Abrir menú"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="flex items-center bg-white/10 hover:bg-white/15 rounded-2xl px-2.5 sm:px-3.5 py-2 text-xs text-white border border-white/15 transition-colors min-w-0 max-w-[190px] sm:max-w-[240px]">
                <MapPin className="h-3.5 w-3.5 mr-1.5 sm:mr-2 text-[#F56C00] shrink-0" />
                {user?.branchId ? (
                  <span className="font-semibold text-white truncate">
                    {user.branchName || "Mi Sucursal"}
                  </span>
                ) : (
                  <select
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    aria-label="Seleccionar sucursal"
                    className="bg-transparent border-none focus:outline-none focus:ring-0 text-xs font-semibold text-white cursor-pointer pr-1 min-w-0 w-full truncate"
                  >
                    <option value="" className="bg-[#0B2B4C] text-white">
                      Todas las sucursales
                    </option>
                    {branches.map((b) => (
                      <option
                        key={b.id}
                        value={b.id}
                        className="bg-[#0B2B4C] text-white"
                      >
                        {b.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Centro: Buscador oscuro translúcido (visible en desktop/tablet grande) */}
            <div className="flex-1 max-w-md hidden lg:block">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-200/70">
                  <Search className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  placeholder="Buscar..."
                  className="w-full pl-10 pr-4 py-2 text-xs rounded-2xl bg-white/10 border border-white/15 text-white placeholder-blue-200/60 focus:outline-none focus:bg-white/15 focus:ring-2 focus:ring-white/20 focus:border-white/30 transition-all"
                />
              </div>
            </div>

            {/* Derecha: Notificaciones y Perfil en versión clara sobre fondo oscuro */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Botón buscador en móvil y tablet */}
              <button
                onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
                className="lg:hidden p-2 sm:p-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 transition-colors cursor-pointer"
                aria-label="Buscar"
              >
                <Search className="h-4 w-4" />
              </button>

              {/* Notificaciones funcionales con Dropdown */}
              <div className="relative" ref={notificationRef}>
                <button
                  onClick={() => setNotificationsOpen((prev) => !prev)}
                  className="p-2 sm:p-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 transition-colors relative cursor-pointer"
                  aria-label="Notificaciones"
                  aria-expanded={notificationsOpen}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F56C00] px-1 text-[10px] font-bold text-white ring-2 ring-[#0B2B4C]">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[4.25rem] sm:top-auto sm:mt-2.5 w-auto sm:w-96 rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden z-50 animate-fadeIn">
                    <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-bold text-slate-900 font-heading">
                          Notificaciones
                        </h3>
                        {unreadCount > 0 && (
                          <span className="px-2 py-0.5 text-3xs font-bold rounded-full bg-orange-100 text-[#F56C00]">
                            {unreadCount} nuevas
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllAsRead}
                          className="text-2xs font-semibold text-primary hover:text-primary-dark flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          Marcar leídas
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => handleNotificationClick(notif)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 cursor-pointer ${
                            !notif.read ? "bg-blue-50/40" : "bg-white"
                          }`}
                        >
                          <div
                            className={`mt-0.5 p-2 rounded-xl shrink-0 ${
                              notif.type === "critical"
                                ? "bg-rose-50 text-rose-600 border border-rose-200/60"
                                : notif.type === "warning"
                                  ? "bg-amber-50 text-amber-600 border border-amber-200/60"
                                  : "bg-emerald-50 text-emerald-600 border border-emerald-200/60"
                            }`}
                          >
                            {notif.type === "critical" ? (
                              <AlertOctagon className="w-4 h-4" />
                            ) : notif.type === "warning" ? (
                              <AlertTriangle className="w-4 h-4" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={`text-xs truncate ${
                                  !notif.read
                                    ? "font-bold text-slate-900"
                                    : "font-semibold text-slate-700"
                                }`}
                              >
                                {notif.title}
                              </p>
                              {!notif.read && (
                                <span className="w-2 h-2 rounded-full bg-[#F56C00] shrink-0" />
                              )}
                            </div>
                            <p className="text-2xs text-slate-500 mt-0.5 line-clamp-2">
                              {notif.description}
                            </p>
                            <p className="text-3xs text-slate-400 mt-1 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              {notif.time}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationsOpen(false)
                          navigate("/inventario")
                        }}
                        className="text-2xs font-bold text-primary hover:text-primary-dark cursor-pointer"
                      >
                        Ver todas las alertas de inventario →
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Perfil de usuario */}
              <div className="flex items-center bg-white/10 rounded-2xl p-1.5 sm:px-3 sm:py-1.5 border border-white/15">
                <div className="h-7 w-7 rounded-xl bg-[#F56C00] text-white flex items-center justify-center font-bold text-xs">
                  {userInitial}
                </div>
                <div className="ml-2.5 hidden sm:block text-left pr-1">
                  <span className="block text-xs font-bold text-white leading-tight truncate max-w-[130px]">
                    {user?.name || "Administrador"}
                  </span>
                  <span className="block text-3xs text-blue-200/80 font-medium leading-none mt-0.5">
                    {user?.role || "ADMIN"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Buscador desplegable en móvil y tablet */}
        {mobileSearchOpen && (
          <div className="px-3 sm:px-6 pb-3 lg:hidden bg-[#0B2B4C] animate-fadeIn">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-200/70">
                <Search className="h-4 w-4" />
              </div>
              <input
                type="text"
                placeholder="Buscar..."
                autoFocus
                className="w-full pl-10 pr-4 py-2 text-xs rounded-2xl bg-white/10 border border-white/15 text-white placeholder-blue-200/60 focus:outline-none focus:bg-white/15 focus:border-white/30"
              />
            </div>
          </div>
        )}

        {/* Área de Contenido Principal: conserva su fondo gris claro (bg-slate-100) y tarjetas blancas */}
        <main className="flex-1 min-w-0 bg-slate-100 text-slate-900 xl:rounded-tl-3xl p-4 sm:p-6 lg:p-8 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>

      {/* Overlay para drawer en móvil y tablet */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 xl:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}
    </div>
  )
}
