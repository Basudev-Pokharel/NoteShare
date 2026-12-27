import Logo from './Logo';
import { ArrowLeft, LogOut, MessagesSquare } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth';

function Header() {
    const location = useLocation();
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const isChatPage = location.pathname.startsWith('/chat');

    return (
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
            <Logo />
            {user && <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-sm">
                {isChatPage ? null : <Link to="/chat" className="flex items-center gap-1.5 text-zinc-600 hover:text-zinc-900 transition-colors">
                    <MessagesSquare size={15} /> <span className="hidden sm:inline">Messages</span>
                </Link>}
                <span className="text-zinc-500 hidden sm:inline">{user?.display_name}</span>
                <button
                    onClick={async () => { await handleLogout(); }}
                    className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-900 transition-colors"
                >
                    <LogOut size={15} /> <span className="hidden sm:inline">Log out</span>
                </button>
                {isChatPage && (
                    <Link to="/" className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 transition-colors">
                        <ArrowLeft size={16} /> <span className="hidden sm:inline">Back to Notes</span>
                    </Link>
                )}

            </div>}
        </div>
    )
}

export default Header