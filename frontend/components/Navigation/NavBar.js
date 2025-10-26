import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import CandidateNavBar from './CandidateNavBar';
import RecruiterNavBar from './RecruiterNavBar';
import AdminNavBar from './AdminNavBar';

export default function NavBar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout, isCandidate, isRecruiter, isAdmin } = useAuth();

  const handleLogout = async () => {
    await logout();
  };

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  // Render role-specific navigation
  if (user) {
    if (isCandidate()) {
      return <CandidateNavBar user={user} onLogout={handleLogout} />;
    }
    if (isRecruiter()) {
      return <RecruiterNavBar user={user} onLogout={handleLogout} />;
    }
    if (isAdmin()) {
      return <AdminNavBar user={user} onLogout={handleLogout} />;
    }
  }

  // Public navigation for non-authenticated users
  return (
    <nav className="bg-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <Link href="/">
                <span className="text-blue-600 font-bold text-xl">ATS System</span>
              </Link>
            </div>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
              <Link href="/jobs">
                <span className="border-transparent text-gray-500 hover:border-blue-500 hover:text-blue-600 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  Browse Jobs
                </span>
              </Link>
              <Link href="/companies">
                <span className="border-transparent text-gray-500 hover:border-blue-500 hover:text-blue-600 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  Companies
                </span>
              </Link>
              <Link href="/about">
                <span className="border-transparent text-gray-500 hover:border-blue-500 hover:text-blue-600 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  About Us
                </span>
              </Link>
            </div>
          </div>
          
          <div className="hidden sm:ml-6 sm:flex sm:items-center">
            <div className="ml-3 relative">
              <div className="flex space-x-4">
                <Link href="/login">
                  <span className="text-gray-500 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                    Login
                  </span>
                </Link>
                <Link href="/signup">
                  <span className="bg-blue-600 text-white hover:bg-blue-700 px-3 py-2 rounded-md text-sm font-medium">
                    Sign Up
                  </span>
                </Link>
              </div>
            </div>
          </div>
          
          <div className="-mr-2 flex items-center sm:hidden">
            <button
              onClick={toggleMenu}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
              aria-expanded="false"
            >
              <span className="sr-only">Open main menu</span>
              {!isOpen ? (
                <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              ) : (
                <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <div className="sm:hidden">
          <div className="pt-2 pb-3 space-y-1">
            <Link href="/jobs">
              <span className="bg-white text-blue-600 block pl-3 pr-4 py-2 border-l-4 border-blue-500 text-base font-medium">
                Browse Jobs
              </span>
            </Link>
            <Link href="/companies">
              <span className="border-transparent text-gray-600 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-800 block pl-3 pr-4 py-2 border-l-4 text-base font-medium">
                Companies
              </span>
            </Link>
            <Link href="/about">
              <span className="border-transparent text-gray-600 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-800 block pl-3 pr-4 py-2 border-l-4 text-base font-medium">
                About Us
              </span>
            </Link>
          </div>
          <div className="pt-4 pb-3 border-t border-gray-200">
            <div className="mt-3 space-y-1">
              <Link href="/login">
                <span className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100">
                  Login
                </span>
              </Link>
              <Link href="/signup">
                <span className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100">
                  Sign Up
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
} 