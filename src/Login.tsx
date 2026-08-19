import React, { useState } from 'react';
import { supabase } from './Lib/supabase';

export default function Login({ onLoginSuccess }: { onLoginSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [esRegistro, setEsRegistro] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setMensaje('');

    if (esRegistro) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setMensaje('❌ Erro: ' + error.message);
      else setMensaje('✅ Conta criada! Faça login agora.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMensaje('❌ Erro: ' + error.message);
      else onLoginSuccess();
    }
    setCargando(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md border border-gray-100">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-red-600 rounded-xl flex items-center justify-center shadow-lg mb-4">
            <span className="text-white font-black text-4xl">R</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">REDEFRETE</h1>
          <p className="text-sm text-gray-500">Sistema de Facilities</p>
        </div>

        <h2 className="text-xl font-bold text-center text-gray-800 mb-6">
          {esRegistro ? 'Criar nova conta' : 'Acessar o sistema'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">E-mail</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-red-500 outline-none transition-colors"
              placeholder="seu@email.com"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Senha</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-red-500 outline-none transition-colors"
              placeholder="••••••••"
            />
          </div>

          {mensaje && (
            <div className={`p-3 rounded-lg text-sm text-center ${mensaje.includes('❌') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
              {mensaje}
            </div>
          )}

          <button 
            type="submit" 
            disabled={cargando}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg shadow-md transition-all disabled:opacity-50"
          >
            {cargando ? 'Processando...' : (esRegistro ? 'Criar Conta' : 'Entrar')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => { setEsRegistro(!esRegistro); setMensaje(''); }}
            className="text-sm text-red-600 hover:text-red-800 font-semibold"
          >
            {esRegistro ? 'Já tem conta? Faça login' : 'Não tem conta? Crie aqui'}
          </button>
        </div>
      </div>
    </div>
  );
}