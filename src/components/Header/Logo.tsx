import { NotebookPen } from 'lucide-react'
import { Link } from 'react-router-dom'

function Logo() {
    return (
        <Link to="/" className="flex items-center gap-2 font-semibold text-zinc-900">
            <NotebookPen size={18} /> NoteShare
        </Link>
    )
}

export default Logo;