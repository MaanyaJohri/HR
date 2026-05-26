import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Users, Phone, MagnifyingGlass, ChartBar, SignOut } from '@phosphor-icons/react';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentCandidates, setRecentCandidates] = useState([]);
  const [recentCalls, setRecentCalls] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, candidatesRes, callsRes] = await Promise.all([
        axios.get(`${API}/stats`, { withCredentials: true }),
        axios.get(`${API}/candidates`, { withCredentials: true }),
        axios.get(`${API}/calls`, { withCredentials: true })
      ]);
      
      setStats(statsRes.data);
      setRecentCandidates(candidatesRes.data.slice(0, 5));
      setRecentCalls(callsRes.data.slice(0, 5));
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-lg text-slate-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="text-2xl font-black tracking-tighter text-slate-950">
            TalentScout AI
          </div>
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="text-sm font-semibold text-[#002FA7]" data-testid="nav-dashboard-link">
              Dashboard
            </Link>
            <Link to="/search" className="text-sm font-semibold text-slate-600 hover:text-slate-950" data-testid="nav-search-link">
              Search
            </Link>
            <Link to="/candidates" className="text-sm font-semibold text-slate-600 hover:text-slate-950" data-testid="nav-candidates-link">
              Candidates
            </Link>
            <Link to="/calls" className="text-sm font-semibold text-slate-600 hover:text-slate-950" data-testid="nav-calls-link">
              Calls
            </Link>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950"
              data-testid="nav-logout-button"
            >
              <SignOut size={20} />
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-950" data-testid="dashboard-title">
            Welcome back, {user?.name}
          </h1>
          <p className="text-base text-slate-600 mt-2">Here's your recruitment overview</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="stat-card bg-white border border-slate-200 p-6" data-testid="stat-card-candidates">
            <div className="flex items-center justify-between mb-4">
              <Users size={32} weight="bold" className="text-[#002FA7]" />
              <ChartBar size={20} className="text-slate-400" />
            </div>
            <div className="text-3xl font-bold text-slate-950">{stats?.total_candidates || 0}</div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-1">Total Candidates</div>
          </div>

          <div className="stat-card bg-white border border-slate-200 p-6" data-testid="stat-card-calls">
            <div className="flex items-center justify-between mb-4">
              <Phone size={32} weight="bold" className="text-[#002FA7]" />
              <ChartBar size={20} className="text-slate-400" />
            </div>
            <div className="text-3xl font-bold text-slate-950">{stats?.total_calls || 0}</div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-1">Total Calls</div>
          </div>

          <div className="stat-card bg-white border border-slate-200 p-6" data-testid="stat-card-searches">
            <div className="flex items-center justify-between mb-4">
              <MagnifyingGlass size={32} weight="bold" className="text-[#002FA7]" />
              <ChartBar size={20} className="text-slate-400" />
            </div>
            <div className="text-3xl font-bold text-slate-950">{stats?.total_searches || 0}</div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-1">Total Searches</div>
          </div>

          <div className="stat-card bg-white border border-slate-200 p-6" data-testid="stat-card-interested">
            <div className="flex items-center justify-between mb-4">
              <Users size={32} weight="bold" className="text-emerald-600" />
              <ChartBar size={20} className="text-slate-400" />
            </div>
            <div className="text-3xl font-bold text-slate-950">{stats?.interested_candidates || 0}</div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-1">Interested</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200">
            <div className="border-b border-slate-200 p-6">
              <h2 className="text-xl font-bold text-slate-950" data-testid="recent-candidates-title">Recent Candidates</h2>
            </div>
            <div className="p-6">
              {recentCandidates.length === 0 ? (
                <p className="text-sm text-slate-600">No candidates yet. Start a search to find candidates.</p>
              ) : (
                <div className="space-y-3">
                  {recentCandidates.map((candidate) => (
                    <div key={candidate.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0" data-testid={`candidate-item-${candidate.id}`}>
                      <div>
                        <div className="font-semibold text-slate-950">{candidate.name}</div>
                        <div className="text-sm text-slate-600">{candidate.current_position}</div>
                      </div>
                      <div className="text-xs text-slate-500">{candidate.source_website}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200">
            <div className="border-b border-slate-200 p-6">
              <h2 className="text-xl font-bold text-slate-950" data-testid="recent-calls-title">Recent Calls</h2>
            </div>
            <div className="p-6">
              {recentCalls.length === 0 ? (
                <p className="text-sm text-slate-600">No calls yet. Start calling candidates from the candidates page.</p>
              ) : (
                <div className="space-y-3">
                  {recentCalls.map((call) => (
                    <div key={call.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0" data-testid={`call-item-${call.id}`}>
                      <div>
                        <div className="font-semibold text-slate-950">Call {call.call_sid.slice(0, 8)}...</div>
                        <div className="text-sm text-slate-600">Candidate ID: {call.candidate_id.slice(0, 8)}...</div>
                      </div>
                      <div className="text-xs font-semibold uppercase px-2 py-1 bg-amber-100 text-amber-800">{call.status}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;