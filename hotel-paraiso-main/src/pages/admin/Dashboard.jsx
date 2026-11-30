import { useEffect, useState } from 'react'
import Swal from 'sweetalert2'
import DataTable from 'react-data-table-component'
import Sidebar from '../../components/Sidebar'
import './Dashboard.css'
import TablaReservas from '../../components/TablaReservas'
import TablaHabitaciones from '../../components/TablaHabitaciones'
import TablaHuespedes from '../../components/TablaHuespedes'
import TablaEmpleados from '../../components/TablaEmpleados'
import TablaTareas from '../../components/TablaTareas'
import { consultarClientes } from '../../services/clientesServices'
import { consultarReservas } from '../../services/reservasService'
import { listarHabitacionesAPI } from '../../services/habitaciones.Service'
import Reportes from '../../components/Reportes';
 
const secciones = [
  'Resumen',
  'Habitaciones',
  'Reservas',
  'Huéspedes',
  'Empleados',
  'Tareas',
  'Reportes'
];
 
const estilosTablaReservas = {
  headRow: {
    style: {
      minHeight: '48px',
      backgroundColor: '#faf8f5',
      borderBottomColor: '#ebe6df'
    }
  },
  headCells: {
    style: {
      color: '#777',
      fontSize: '13px',
      fontWeight: 600,
      paddingLeft: '12px',
      paddingRight: '12px'
    }
  },
  rows: {
    style: {
      minHeight: '52px',
      color: '#292d31',
      fontSize: '14px'
    },
    highlightOnHoverStyle: {
      backgroundColor: '#faf8f5',
      outline: 'none'
    }
  },
  cells: {
    style: {
      paddingLeft: '12px',
      paddingRight: '12px'
    }
  },
  pagination: {
    style: {
      borderTopColor: '#f0ece6',
      color: '#777'
    }
  }
}
 
function Dashboard({ onLogout }) {
  const [seccion, setSeccion] = useState('Resumen')
 
  const [reservasClientes, setReservas] = useState([])
  const [clientes, setClientes] = useState([])
  const [habitaciones, setHabitaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)
 
  // Volver a consultar MySQL al regresar al resumen.
  useEffect(() => {
    if (seccion !== 'Resumen') return
    let vigente = true
    setCargando(true)
    setError('')
    Promise.all([consultarReservas(true), consultarClientes(), listarHabitacionesAPI()])
      .then(([reservas, datosClientes, datosHabitaciones]) => {
        if (!vigente) return
        setReservas(reservas)
        setClientes(datosClientes.clientes)
        setHabitaciones(datosHabitaciones)
      })
      .catch(e => { if (vigente) setError(e.message) })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [seccion, intento])
 
  const confirmadas = reservasClientes.filter(r => r.estado === 'Confirmada').length
  const pendientes = reservasClientes.filter(r => r.estado === 'Pendiente').length
  const disponibles = habitaciones.filter(h => h.estado === 'Disponible').length
  const reservasRecientes = reservasClientes.map(r => ({
    ...r, tableKey: r.id, huesped: r.cliente, fecha: String(r.fecha_entrada || '').slice(0, 10)
  }))
 
  const columnasReservasRecientes = [
    {
      name: "Código",
      selector: fila => fila.id,
      sortable: true
    },
    {
      name: "Huésped",
      selector: fila => fila.huesped || "Sin asignar",
      sortable: true
    },
    {
      name: "Habitación",
      selector: fila => fila.habitacion || "—",
      sortable: true
    },
    {
      name: "Ingreso",
      selector: fila => fila.fecha || "—",
      sortable: true
    },
    {
      name: "Estado",
      selector: fila => fila.estado || "Sin estado",
      sortable: true,
      cell: fila => (
        <span className={`hp-status ${fila.estado === "Confirmada" ? "confirmed" : "pending"}`}>
          {fila.estado || "Sin estado"}
        </span>
      )
    }
  ]
 
  const confirmarSalida = () => {
 
    Swal.fire({
      title: "¿Deseas cerrar Sesión?",
      text: "Regresaras a la pagina principal",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Si, salir",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#344c5c"
    }).then((resultado) => {
      if (resultado.isConfirmed) {
        onLogout()
      }
    })
  }
  return (
    <div className="hp-dashboard">
 
      <Sidebar
        titulo='Administración'
        opciones={secciones}
        seccion={seccion}
        cambiarSeccion={setSeccion}
        cerrarSesion={confirmarSalida}
      />
 
      <main className="hp-main">
        <header className="hp-header">
          <div>
            <p className="hp-eyebrow">PANEL ADMINISTRATIVO</p>
            <h1>{seccion === 'Resumen' ? 'Bienvenido al Hotel Paraíso' : seccion}</h1>
            <p className="hp-subtitle">
              {seccion === 'Resumen'
                ? 'Resumen general de la operación del hotel'
                : seccion === 'Huéspedes'
                  ? 'Consulta de huéspedes y sus reservas asociadas'
                  : seccion === 'Empleados'
                    ? 'Registro y administración del personal del hotel'
                    : seccion === 'Tareas'
                      ? 'Asignación y seguimiento de tareas del personal'
                      : 'Consulta y gestión de reservas del hotel'}
            </p>
          </div>
          <div className="hp-user"><span className="hp-avatar">A</span><span>Administrador</span></div>
        </header>
 
        {seccion === 'Resumen' ? (
          <>
            {error ? <div className="alert alert-danger">{error} <button className="btn btn-sm btn-outline-danger" onClick={() => setIntento(n => n + 1)}>Reintentar</button></div> : cargando ? <p>Cargando resumen...</p> : <>
            <section className="hp-stats" aria-label="Indicadores del hotel">
              {[
                { titulo: 'Habitaciones', valor: habitaciones.length, detalle: 'Habitaciones activas', icono: '▤' },
                { titulo: 'Reservas', valor: reservasClientes.length, detalle: 'Total de reservas', icono: '▣' },
                { titulo: 'Confirmadas', valor: confirmadas, detalle: 'Reservas confirmadas', icono: '✔️' },
                { titulo: 'Pendientes', valor: pendientes, detalle: 'Reservas pendientes', icono: '⏳' },
                { titulo: 'Huéspedes', valor: clientes.length, detalle: 'Huéspedes registrados', icono: '♙' },
                { titulo: 'Disponibles', valor: disponibles, detalle: 'Según estado de habitación', icono: '◕' },
              ].map((dato) => (
                <article className="hp-stat" key={dato.titulo}>
                  <div className="hp-stat-top"><span>{dato.titulo}</span><span className="hp-stat-icon">{dato.icono}</span></div>
                  <strong>{dato.valor}</strong>
                  <small>{dato.detalle}</small>
                </article>
              ))}
            </section>
 
            <section className="hp-panel">
              <div className="hp-panel-header">
                <div>
                  <h2>Reservas recientes</h2>
                  <p>Últimos registros del hotel</p>
                </div>
                <span className="hp-demo-tag">{reservasRecientes.length} reservas</span>
              </div>
              <DataTable
                columns={columnasReservasRecientes}
                data={reservasRecientes}
                keyField="tableKey"
                customStyles={estilosTablaReservas}
                pagination
                paginationPerPage={5}
                paginationRowsPerPageOptions={[5, 10, 15]}
                highlightOnHover
                striped
                responsive
                noDataComponent="No hay reservas recientes para mostrar."
              />
            </section>
            </>}
          </>
        ) : seccion === "Habitaciones" ? (
          <TablaHabitaciones />
 
        ) : seccion === "Reservas" ? (
          <TablaReservas esAdmin />
 
        ) : seccion === "Huéspedes" ? (
          <TablaHuespedes />
 
        ) : seccion === "Empleados" ? (
          <TablaEmpleados />
 
        ) : seccion === "Tareas" ? (
          <TablaTareas />
 
        ) : seccion === "Reportes" ? (
          <Reportes />
 
        ) : (
          <section className="hp-panel hp-placeholder">
            <span className="hp-placeholder-icon">✦</span>
            <h2>Gestión de {seccion.toLowerCase()}</h2>
            <p>En las próximas clases construiremos las funcionalidades de este módulo.</p>
            <button type="button" onClick={() => setSeccion('Resumen')}>Volver al resumen</button>
          </section>
        )}
        <footer className="hp-footer">Hotel Paraíso · Proyecto académico React</footer>
      </main>
    </div>
  )
}
 
export default Dashboard
 