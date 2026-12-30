import { useCallback, useEffect, useState } from 'react';
import { Trash2, Loader2, RefreshCw } from 'lucide-react';
import api from '../lib/api';
import { formatDate } from '../utils/format';

const PLAN_LABEL = {
  free: 'Gratuito',
  monthly: 'Premium mensal',
  annual: 'Premium anual',
};

/** Controle de usuários do painel: plano (gratuito/mensal/anual) e exclusão. */
export default function AdminUsers() {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const r = await api.adminUsers();
      setUsers(r?.users || []);
    } catch (err) {
      setError(err?.payload?.error || 'Não foi possível carregar os usuários.');
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const changePlan = async (user, plan) => {
    setBusyId(user.id);
    try {
      await api.adminSetUserPlan(user.id, plan);
      await load();
    } catch (err) {
      setError(err?.payload?.error || 'Não foi possível mudar o plano.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (user) => {
    if (!window.confirm(`Excluir a conta de ${user.email}? Isso apaga favoritos, playlists, aluguéis e assinatura dela.`)) {
      return;
    }
    setBusyId(user.id);
    try {
      await api.adminDeleteUser(user.id);
      await load();
    } catch (err) {
      setError(err?.payload?.error || 'Não foi possível excluir o usuário.');
    } finally {
      setBusyId(null);
    }
  };

  if (users === null) {
    return (
      <p className="text-xs text-zinc-400 inline-flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Carregando usuários…
      </p>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs text-zinc-400">{users.length} conta(s) cadastrada(s)</p>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white transition"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Atualizar
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-400 mb-4">
          {error}
        </p>
      )}

      <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-[#1f1f24] text-[11px] text-zinc-400">
              <th className="px-4 py-3 font-medium">Usuário</th>
              <th className="px-4 py-3 font-medium">Plano</th>
              <th className="px-4 py-3 font-medium">Mudar plano</th>
              <th className="px-4 py-3 font-medium text-right">Excluir</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const plan = u.plano || 'free';
              return (
                <tr key={u.id} className="border-b border-[#1a1a20] text-xs">
                  <td className="px-4 py-3">
                    <span className="block text-white font-medium">{u.display_name || '—'}</span>
                    <span className="block text-zinc-400">{u.email}</span>
                    <span className="block text-[10px] text-zinc-500">
                      {u.role === 'admin' ? 'Administrador · ' : ''}
                      desde {u.created_at ? formatDate(u.created_at) : '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        plan === 'free'
                          ? 'bg-zinc-700/40 text-zinc-300'
                          : 'bg-purple-600/30 text-purple-300'
                      }`}
                    >
                      {PLAN_LABEL[plan] || plan}
                    </span>
                    {u.plano_expira && (
                      <span className="block text-[10px] text-zinc-500 mt-1">
                        até {formatDate(u.plano_expira)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Plano de ${u.email}`}
                      value={plan}
                      disabled={busyId === u.id}
                      onChange={(e) => changePlan(u, e.target.value)}
                      className="bg-[#0d0d10] border border-[#27272e] rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="free">Gratuito</option>
                      <option value="monthly">Premium mensal</option>
                      <option value="annual">Premium anual</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => remove(u)}
                      aria-label={`Excluir ${u.email}`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-400 border border-red-500/40 hover:bg-red-500/10 rounded-full px-2.5 py-1 transition disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" /> Excluir
                    </button>
                  </td>
                </tr>
              );
            })}
            {users.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                  Nenhum usuário cadastrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
