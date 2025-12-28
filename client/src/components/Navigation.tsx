import { Link, useLocation } from 'react-router-dom';

export default function Navigation() {
  const location = useLocation();

  const navItems = [
    { path: '/roster', label: 'Roster' },
    { path: '/upload', label: 'Upload' },
    { path: '/review', label: 'Review' },
  ];

  const isActive = (path: string) => {
    if (path === '/upload' && location.pathname.startsWith('/tag')) {
      return true;
    }
    return location.pathname === path;
  };

  return (
    <nav className="bg-dark-card border-b border-dark-border">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/" className="text-xl font-bold text-accent">
              Sports Tryout Review
            </Link>
            <div className="flex space-x-4">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive(item.path)
                      ? 'bg-accent text-white'
                      : 'text-gray-300 hover:bg-dark-bg hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
