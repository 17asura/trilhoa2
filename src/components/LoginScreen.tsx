import React, { useState } from 'react';
import { Sparkles, Trees, UserCheck } from 'lucide-react';
import { UserProfile } from '../types/game';
import { loginAccount, loginAsGuest, registerAccount } from '../utils/api';
import { CharacterPortrait } from './CharacterArt';
import { sound } from '../utils/sound';

interface LoginScreenProps {
  inviteRoomCode?: string;
  onAuthenticated: (user: UserProfile) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ inviteRoomCode, onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await loginAccount({ username, password })
          : await registerAccount({ username, displayName, password });
      sound.playApprove();
      onAuthenticated(user);
    } catch (err) {
      sound.playReject();
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError('');
    setLoading(true);
    try {
      const user = await loginAsGuest(displayName.trim() || 'Casal Explorador');
      sound.playApprove();
      onAuthenticated(user);
    } catch (err) {
      sound.playReject();
      setError(err instanceof Error ? err.message : 'Erro ao entrar como convidado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="storybook-card modal-enter w-full max-w-md p-4 sm:p-8 my-auto">
      <div className="flex items-center justify-center gap-3 mb-4">
        <CharacterPortrait who="boy" mood="happy" size={68} />
        <div className="flex flex-col items-center">
          <div className="w-10 h-10 rounded-full bg-[#5B8E2D] border-2 border-[#3B2313] flex items-center justify-center text-[#FFFDF5] shadow-sm">
            <Trees size={20} />
          </div>
        </div>
        <CharacterPortrait who="girl" mood="happy" size={68} />
      </div>

      <h1 className="text-3xl font-extrabold text-center text-[#3B2313] leading-tight">
        Trilho a 2
      </h1>
      <p className="text-center text-sm text-[#5C4028] mt-1.5 mb-4 font-semibold">
        Aventura cooperativa na floresta para dois jogadores
      </p>

      {inviteRoomCode && (
        <div className="mb-4 p-3 rounded-xl bg-[#E1F1CE] border-2 border-[#5B8E2D] text-center">
          <p className="text-xs font-extrabold text-[#224215]">
            Convite recebido para a Sala Online <span className="px-1.5 py-0.5 rounded bg-[#FFFDF5] border border-[#3B2313]">{inviteRoomCode}</span>!
          </p>
          <p className="text-[11px] font-bold text-[#3E5C2A] mt-0.5">
            Inicia sessão ou entra como convidado para te ligares ao teu par à distância.
          </p>
        </div>
      )}

      <div className="flex gap-2 p-1 bg-[#E5DAB7] border-2 border-[#3B2313] rounded-xl mb-5">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setMode('login');
            setError('');
          }}
          className={`flex-1 py-2 rounded-lg text-sm font-extrabold transition-colors cursor-pointer ${
            mode === 'login'
              ? 'bg-[#5B8E2D] text-[#FFFDF5]'
              : 'text-[#3B2313] hover:bg-[#DDD0A6]'
          }`}
        >
          Iniciar Sessão
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setMode('register');
            setError('');
          }}
          className={`flex-1 py-2 rounded-lg text-sm font-extrabold transition-colors cursor-pointer ${
            mode === 'register'
              ? 'bg-[#5B8E2D] text-[#FFFDF5]'
              : 'text-[#3B2313] hover:bg-[#DDD0A6]'
          }`}
        >
          Criar Conta
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="auth-username" className="block text-xs font-extrabold text-[#492A0F] mb-1">
            Nome de utilizador
          </label>
          <input
            id="auth-username"
            type="text"
            required
            minLength={3}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="ex: lucas.clara"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF5] border-2 border-[#3B2313] text-[#3B2313] font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#5B8E2D]"
          />
        </div>

        {mode === 'register' && (
          <div>
            <label htmlFor="auth-display" className="block text-xs font-extrabold text-[#492A0F] mb-1">
              Nome da equipa / casal
            </label>
            <input
              id="auth-display"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="ex: Aventura de Lucas & Clara"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF5] border-2 border-[#3B2313] text-[#3B2313] font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#5B8E2D]"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-pass" className="block text-xs font-extrabold text-[#492A0F] mb-1">
            Palavra-passe
          </label>
          <input
            id="auth-pass"
            type="password"
            required
            minLength={4}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 4 caracteres"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF5] border-2 border-[#3B2313] text-[#3B2313] font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#5B8E2D]"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="p-2.5 rounded-xl bg-[#FDE2E1] border-2 border-[#C9332B] text-[#8F1D17] text-xs font-bold"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="wood-btn wood-btn-primary w-full py-3 text-base"
        >
          <UserCheck size={18} />
          {loading
            ? 'A entrar...'
            : mode === 'login'
            ? 'Entrar na Floresta'
            : 'Criar Conta e Começar'}
        </button>
      </form>

      <div className="mt-4 pt-4 border-t-2 border-[#D9CCA4]">
        <button
          type="button"
          onClick={handleGuest}
          disabled={loading}
          className="wood-btn wood-btn-amber w-full py-2.5 text-sm"
        >
          <Sparkles size={16} />
          Entrar Rápido como Convidado
        </button>
      </div>
    </div>
  );
};
