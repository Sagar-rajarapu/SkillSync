import { useState } from 'react';
import Link from 'next/link';

export default function RecruiterNavBar({ user, onLogout }) {
  const [isOpen, setIsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const toggleProfileMenu = () => {
    setProfileMenuOpen(!profileMenuOpen);
  };

  return (
    <nav className="bg-green-600 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <Link href="/recruiter/dashboard">
                <span className="text-white font-bold text-xl">ATS System</span>
              </Link>
            </div>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
              {/* Home */}
              <Link href="/recruiter/dashboard">
                <span className="text-white hover:bg-green-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Home
                </span>
              </Link>
              
              {/* Dashboard */}
              <Link href="/recruiter/dashboard">
                <span className="text-white hover:bg-green-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Dashboard
                </span>
              </Link>
              
              {/* Post Jobs */}
              <Link href="/recruiter/post-job">
                <span className="text-white hover:bg-green-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Post Jobs
                </span>
              </Link>
              
              {/* Manage Jobs */}
              <Link href="/recruiter/manage-jobs">
                <span className="text-white hover:bg-green-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Manage Jobs
                </span>
              </Link>
              
              {/* Candidate Search */}
              <Link href="/recruiter/candidate-search">
                <span className="text-white hover:bg-green-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Candidate Search
                </span>
              </Link>
              
              {/* Messages */}
              <Link href="/recruiter/messages">
                <span className="text-white hover:bg-green-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Messages
                </span>
              </Link>
              
              {/* Interview Scheduling */}
              <Link href="/recruiter/interviews">
                <span className="text-white hover:bg-green-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Interview Scheduling
                </span>
              </Link>
              
              {/* Reports */}
              <Link href="/recruiter/reports">
                <span className="text-white hover:bg-green-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Reports
                </span>
              </Link>
            </div>
          </div>
          
          {/* Profile dropdown - desktop */}
          <div className="hidden sm:ml-6 sm:flex sm:items-center">
            <div className="ml-3 relative">
              <button
                onClick={toggleProfileMenu}
                className="bg-green-600 flex text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-green-600 focus:ring-white"
                id="user-menu-button"
                aria-expanded="false"
                aria-haspopup="true"
              >
                <span className="sr-only">Open user menu</span>
                <div className="h-8 w-8 rounded-full bg-green-800 flex items-center justify-center text-white font-medium">
                  {user.name?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              </button>
              
              {profileMenuOpen && (
                <div
                  className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 focus:outline-none"
                  role="menu"
                  aria-orientation="vertical"
                  aria-labelledby="user-menu-button"
                  tabIndex="-1"
                >
                  <div className="px-4 py-2 text-xs text-gray-500">
                    Signed in as <span className="font-medium">{user.email}</span>
                  </div>
                  <div className="border-t border-gray-100"></div>
                  <Link href="/recruiter/profile">
                    <span className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" role="menuitem">Your Profile</span>
                  </Link>
                  <Link href="/recruiter/company-profile">
                    <span className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" role="menuitem">Company Profile</span>
                  </Link>
                  <Link href="/recruiter/settings">
                    <span className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" role="menuitem">Settings</span>
                  </Link>
                  <button
                    onClick={onLogout}
                    className="w-full text-left block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    role="menuitem"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
          
          {/* Mobile menu button */}
          <div className="-mr-2 flex items-center sm:hidden">
            <button
              onClick={toggleMenu}
              className="inline-flex items-center justify-center p-2 rounded-md text-green-200 hover:text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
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
            <Link href="/recruiter/dashboard">
              <span className="bg-green-700 text-white block px-3 py-2 rounded-md text-base font-medium">Dashboard</span>
            </Link>
            <Link href="/recruiter/post-job">
              <span className="text-white hover:bg-green-700 block px-3 py-2 rounded-md text-base font-medium">Post Jobs</span>
            </Link>
            <Link href="/recruiter/manage-jobs">
              <span className="text-white hover:bg-green-700 block px-3 py-2 rounded-md text-base font-medium">Manage Jobs</span>
            </Link>
            <Link href="/recruiter/candidate-search">
              <span className="text-white hover:bg-green-700 block px-3 py-2 rounded-md text-base font-medium">Candidate Search</span>
            </Link>
            <Link href="/recruiter/messages">
              <span className="text-white hover:bg-green-700 block px-3 py-2 rounded-md text-base font-medium">Messages</span>
            </Link>
            <Link href="/recruiter/interviews">
              <span className="text-white hover:bg-green-700 block px-3 py-2 rounded-md text-base font-medium">Interview Scheduling</span>
            </Link>
            <Link href="/recruiter/reports">
              <span className="text-white hover:bg-green-700 block px-3 py-2 rounded-md text-base font-medium">Reports</span>
            </Link>
          </div>
          
          {/* Mobile profile section */}
          <div className="pt-4 pb-3 border-t border-green-700">
            <div className="flex items-center px-5">
              <div className="flex-shrink-0">
                <div className="h-10 w-10 rounded-full bg-green-800 flex items-center justify-center text-white font-medium">
                  {user.name?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              </div>
              <div className="ml-3">
                <div className="text-base font-medium text-white">{user.name || 'Recruiter'}</div>
                <div className="text-sm font-medium text-green-200">{user.email}</div>
              </div>
            </div>
            <div className="mt-3 space-y-1">
              <Link href="/recruiter/profile">
                <span className="block px-4 py-2 text-base font-medium text-white hover:bg-green-700">Your Profile</span>
              </Link>
              <Link href="/recruiter/company-profile">
                <span className="block px-4 py-2 text-base font-medium text-white hover:bg-green-700">Company Profile</span>
              </Link>
              <Link href="/recruiter/settings">
                <span className="block px-4 py-2 text-base font-medium text-white hover:bg-green-700">Settings</span>
              </Link>
              <button
                onClick={onLogout}
                className="w-full text-left block px-4 py-2 text-base font-medium text-white hover:bg-green-700"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
} 