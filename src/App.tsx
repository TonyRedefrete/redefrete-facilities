import React, { useState, useEffect, useRef } from 'react';
import { 
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { supabase } from './Lib/supabase';
import Login from './Login';

const COLORS = ['#D31E27', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'];

interface Solicitud {
  id: number;
  Solicitante: string;
  Area: string;
  Item: string;
  Tipo: string;
  Aprovador: string;
  Data: string;
  Status: string;
}

interface Perfil {
  id: string;
  email: string;
  role: 'admin' | 'gestor' | 'empleado';
  area: string;
}

function App() {
  const [usuario, setUsuario] = useState<any>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);

  useEffect(() => {
    const cargarSesion = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUsuario(session.user);
        const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
        setPerfil(data);
      }
      setCargandoSesion(false);
    };
    cargarSesion();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        setUsuario(session.user);
        const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
        setPerfil(data);
      } else {
        setUsuario(null);
        setPerfil(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  if (cargandoSesion) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 text-gray-500">Carregando...</div>;
  }

  if (!usuario) {
    return <Login onLoginSuccess={() => window.location.reload()} />;
  }

  return <Dashboard usuario={usuario} perfil={perfil} />;
}

function Dashboard({ usuario, perfil }: { usuario: any; perfil: Perfil | null }) {
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  const [mostrarMenuPerfil, setMostrarMenuPerfil] = useState(false);
  const [mostrarModalSenha, setMostrarModalSenha] = useState(false);
  const [novaSenha, setNovaSenha] = useState('');
  const [cargandoSenha, setCargandoSenha] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    Solicitante: usuario?.email || '', Area: '', Item: '', Tipo: '', Aprovador: '', Data: ''
  });

  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMostrarMenuPerfil(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => { cargarSolicitudes(); }, []);

  const cargarSolicitudes = async () => {
    setCargando(true);
    let query = supabase.from('Solicitacoes').select('*').order('id', { ascending: false });
    
    // Filtrar según el rol
    if (perfil?.role === 'empleado') {
      query = query.eq('Solicitante', usuario.email);
    } else if (perfil?.role === 'gestor' && perfil.area) {
      query = query.eq('Area', perfil.area);
    }

    const { data, error } = await query;
    if (!error) setSolicitudes(data || []);
    setCargando(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editandoId !== null) {
      await supabase.from('Solicitacoes').update(formData).eq('id', editandoId);
    } else {
      await supabase.from('Solicitacoes').insert([{ ...formData, Status: 'Pendente' }]);
    }
    setFormData({ Solicitante: usuario?.email || '', Area: '', Item: '', Tipo: '', Aprovador: '', Data: '' });
    setEditandoId(null);
    await cargarSolicitudes();
  };

  const handleEditar = (sol: Solicitud) => {
    setFormData({ Solicitante: sol.Solicitante, Area: sol.Area, Item: sol.Item, Tipo: sol.Tipo, Aprovador: sol.Aprovador, Data: sol.Data });
    setEditandoId(sol.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEliminar = async (id: number) => {
    if (window.confirm('Tem certeza que deseja excluir?')) {
      await supabase.from('Solicitacoes').delete().eq('id', id);
      await cargarSolicitudes();
    }
  };

  const handleCambiarStatus = async (id: number, nuevoStatus: string) => {
    await supabase.from('Solicitacoes').update({ Status: nuevoStatus }).eq('id', id);
    await cargarSolicitudes();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleTrocarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (novaSenha.length < 6) {
      alert('A senha deve ter no mínimo 6 caracteres.');
      return;
    }
    setCargandoSenha(true);
    const { error } = await supabase.auth.updateUser({ password: novaSenha });
    if (error) alert('Erro: ' + error.message);
    else {
      alert('Senha atualizada com sucesso!');
      setMostrarModalSenha(false);
      setNovaSenha('');
    }
    setCargandoSenha(false);
  };

  // Permisos
  const puedeEditar = perfil?.role === 'admin' || perfil?.role === 'gestor';
  const puedeEliminar = perfil?.role === 'admin';
  const puedeCambiarStatus = perfil?.role === 'admin' || perfil?.role === 'gestor';

  const ativas = solicitudes.filter(s => s.Status === 'Em Processo').length;
  const resolvidas = solicitudes.filter(s => s.Status === 'Aprovado').length;
  const pendentes = solicitudes.filter(s => s.Status === 'Pendente').length;

  const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const datosMensuales = meses.map((mes, index) => {
    const total = solicitudes.filter(s => s.Data && new Date(s.Data).getMonth() === index).length;
    return { mes, total };
  });

  const datosPorArea = Object.entries(
    solicitudes.reduce((acc: any, curr) => {
      if (curr.Area) acc[curr.Area] = (acc[curr.Area] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const badgeRol = {
    admin: { color: 'bg-red-100 text-red-700', texto: 'Administrador' },
    gestor: { color: 'bg-blue-100 text-blue-700', texto: `Gestor - ${perfil?.area}` },
    empleado: { color: 'bg-gray-100 text-gray-700', texto: 'Empleado' }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 relative">
      {/* Header */}
      <header className="bg-red-600 text-white shadow-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-700 border-2 border-white rounded flex items-center justify-center">
              <span className="text-white font-black text-2xl">R</span>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">REDEFRETE</h1>
              <p className="text-[10px] text-red-100 uppercase tracking-wider">Facilities Management</p>
            </div>
          </div>

          <div className="relative" ref={menuRef}>
            <button 
              onClick={() => setMostrarMenuPerfil(!mostrarMenuPerfil)}
              className="flex items-center gap-3 hover:bg-red-700 p-2 rounded-lg transition-colors"
            >
              <div className="text-right hidden sm:block">
                <span className="text-sm font-semibold block truncate max-w-[150px]">{usuario?.email}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${badgeRol[perfil?.role || 'empleado'].color}`}>
                  {badgeRol[perfil?.role || 'empleado'].texto}
                </span>
              </div>
              <div className="w-9 h-9 bg-white text-red-600 rounded-full flex items-center justify-center text-sm font-bold border-2 border-red-500">
                {usuario?.email ? usuario.email.substring(0, 2).toUpperCase() : 'U'}
              </div>
            </button>

            {mostrarMenuPerfil && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50 text-gray-800">
                <div className="px-4 py-2 border-b border-gray-100">
                  <p className="text-xs text-gray-500">Logado como</p>
                  <p className="text-sm font-bold truncate">{usuario?.email}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${badgeRol[perfil?.role || 'empleado'].color}`}>
                    {badgeRol[perfil?.role || 'empleado'].texto}
                  </span>
                </div>
                <button 
                  onClick={() => { setMostrarModalSenha(true); setMostrarMenuPerfil(false); }}
                  className="w-full text-left px-4 py-3 text-sm hover:bg-gray-50 flex items-center gap-2"
                >
                  🔒 Trocar Senha
                </button>
                <button 
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 border-t border-gray-100"
                >
                  🚪 Sair do Sistema
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Modal Cambiar Contraseña */}
      {mostrarModalSenha && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
            <h3 className="text-xl font-bold text-gray-800 mb-6">🔒 Trocar Senha</h3>
            <form onSubmit={handleTrocarSenha}>
              <input 
                type="password" 
                value={novaSenha} 
                onChange={(e) => setNovaSenha(e.target.value)} 
                required 
                autoFocus
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-red-500 outline-none mb-4"
                placeholder="Nova senha (mínimo 6 caracteres)"
              />
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setMostrarModalSenha(false)} className="px-6 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg">Cancelar</button>
                <button type="submit" disabled={cargandoSenha} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50">
                  {cargandoSenha ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-800">Dashboard Executivo</h2>
          <p className="text-gray-500 mt-1 text-sm">
            {perfil?.role === 'admin' && 'Visão completa do sistema'}
            {perfil?.role === 'gestor' && `Gestão da área: ${perfil.area}`}
            {perfil?.role === 'empleado' && 'Suas solicitações'}
          </p>
        </div>

        {/* Formulario */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
          <h3 className="text-lg font-bold text-gray-800 mb-4"> {editandoId !== null ? 'Editar' : 'Nova'} Solicitação</h3>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Quem solicitou *</label>
                <input type="text" name="Solicitante" value={formData.Solicitante} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:border-red-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Área *</label>
                <select name="Area" value={formData.Area} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:border-red-500 outline-none bg-white">
                  <option value="">Selecione a área</option>
                  <option>Recursos Humanos</option><option>Financeiro</option><option>TI</option><option>Operações</option><option>Comercial</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Item / Descrição *</label>
                <input type="text" name="Item" value={formData.Item} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:border-red-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Tipo *</label>
                <select name="Tipo" value={formData.Tipo} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:border-red-500 outline-none bg-white">
                  <option value="">Selecione o tipo</option><option>Produto</option><option>Serviço</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Aprovador *</label>
                <input type="text" name="Aprovador" value={formData.Aprovador} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:border-red-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Data *</label>
                <input type="date" name="Data" value={formData.Data} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:border-red-500 outline-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
              <button type="submit" className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-6 rounded text-sm">
                {editandoId !== null ? 'Salvar Alterações' : 'Enviar Solicitação'}
              </button>
              {editandoId !== null && (
                <button type="button" onClick={() => { setEditandoId(null); setFormData({ Solicitante: usuario?.email || '', Area: '', Item: '', Tipo: '', Aprovador: '', Data: '' }); }} className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2 px-6 rounded text-sm">
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-5 rounded-lg shadow-md text-white">
            <div className="flex justify-between items-center">
              <div><p className="text-white/90 text-xs font-bold uppercase">Em Processo</p><p className="text-4xl font-black mt-2">{ativas}</p></div>
              <div className="text-5xl opacity-30">⏳</div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-emerald-400 to-green-600 p-5 rounded-lg shadow-md text-white">
            <div className="flex justify-between items-center">
              <div><p className="text-white/90 text-xs font-bold uppercase">Aprovadas</p><p className="text-4xl font-black mt-2">{resolvidas}</p></div>
              <div className="text-5xl opacity-30">✅</div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-red-400 to-red-600 p-5 rounded-lg shadow-md text-white">
            <div className="flex justify-between items-center">
              <div><p className="text-white/90 text-xs font-bold uppercase">Pendentes</p><p className="text-4xl font-black mt-2">{pendentes}</p></div>
              <div className="text-5xl opacity-30">⚠️</div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-blue-400 to-blue-600 p-5 rounded-lg shadow-md text-white">
            <div className="flex justify-between items-center">
              <div><p className="text-white/90 text-xs font-bold uppercase">Total</p><p className="text-4xl font-black mt-2">{solicitudes.length}</p></div>
              <div className="text-5xl opacity-30">📊</div>
            </div>
          </div>
        </div>

        {/* Gráficos */}
        {solicitudes.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2"><span className="w-1 h-6 bg-red-600 rounded-full inline-block"></span> Solicitações por Mês</h3>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={datosMensuales}>
                  <defs>
                    <linearGradient id="colorRed" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D31E27" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#D31E27" stopOpacity={0.05}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="mes" stroke="#9ca3af" fontSize={12} />
                  <YAxis stroke="#9ca3af" fontSize={12} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                  <Area type="monotone" dataKey="total" stroke="#D31E27" strokeWidth={2} fill="url(#colorRed)" name="Total" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2"><span className="w-1 h-6 bg-blue-600 rounded-full inline-block"></span> Por Área</h3>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={datosPorArea} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                    {datosPorArea.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                  <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Tabla */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-800">📋 Solicitações Recentes</h3>
            <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold">{solicitudes.length} registros</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 font-semibold">Solicitante</th>
                  <th className="px-6 py-3 font-semibold">Área</th>
                  <th className="px-6 py-3 font-semibold">Item</th>
                  <th className="px-6 py-3 font-semibold">Tipo</th>
                  <th className="px-6 py-3 font-semibold">Data</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {cargando ? (
                  <tr><td colSpan={7} className="px-6 py-8 text-center text-gray-500 text-sm">Carregando...</td></tr>
                ) : solicitudes.length === 0 ? (
                  <tr><td colSpan={7} className="px-6 py-8 text-center text-gray-400 text-sm">Nenhuma solicitação encontrada.</td></tr>
                ) : (
                  solicitudes.map((sol) => (
                    <tr key={sol.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3 text-sm font-semibold text-gray-800">{sol.Solicitante}</td>
                      <td className="px-6 py-3 text-sm text-gray-600">{sol.Area}</td>
                      <td className="px-6 py-3 text-sm text-gray-800">{sol.Item}</td>
                      <td className="px-6 py-3 text-sm">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${sol.Tipo === 'Produto' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>{sol.Tipo}</span>
                      </td>
                      <td className="px-6 py-3 text-sm text-gray-600">{sol.Data}</td>
                      <td className="px-6 py-3 text-sm">
                        {puedeCambiarStatus ? (
                          <select 
                            value={sol.Status}
                            onChange={(e) => handleCambiarStatus(sol.id, e.target.value)}
                            className={`px-2 py-1 rounded text-xs font-semibold border-0 cursor-pointer ${
                              sol.Status === 'Aprovado' ? 'bg-green-100 text-green-700' : 
                              sol.Status === 'Em Processo' ? 'bg-amber-100 text-amber-700' : 
                              'bg-red-100 text-red-700'
                            }`}
                          >
                            <option>Pendente</option>
                            <option>Em Processo</option>
                            <option>Aprovado</option>
                          </select>
                        ) : (
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${
                            sol.Status === 'Aprovado' ? 'bg-green-100 text-green-700' : 
                            sol.Status === 'Em Processo' ? 'bg-amber-100 text-amber-700' : 
                            'bg-red-100 text-red-700'
                          }`}>{sol.Status}</span>
                        )}
                      </td>
                      <td className="px-6 py-3 text-sm text-right">
                        <div className="flex justify-end gap-2">
                          {puedeEditar && (
                            <button onClick={() => handleEditar(sol)} className="text-blue-600 hover:text-blue-800 font-semibold text-xs">Editar</button>
                          )}
                          {puedeEliminar && (
                            <button onClick={() => handleEliminar(sol.id)} className="text-red-600 hover:text-red-800 font-semibold text-xs">Excluir</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;