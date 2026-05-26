import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SignOut, Phone } from '@phosphor-icons/react';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Calls = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [calls, setCalls] = useState([]);
  const [candidates, setCandidates] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [callsRes, candidatesRes] = await Promise.all([
        axios.get(`${API}/calls`, { withCredentials: true }),
        axios.get(`${API}/candidates`, { withCredentials: true })
      ]);
      
      setCalls(callsRes.data);
      
      const candidatesMap = {};
      candidatesRes.data.forEach(c => {
        candidatesMap[c.id] = c;
      });
      setCandidates(candidatesMap);
    } catch (error) {
      toast.error('Failed to load call data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'bg-emerald-100 text-emerald-800';
      case 'in-progress':
      case 'ringing':
        return 'bg-[#002FA7] text-white';
      case 'failed':
      case 'no-answer':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-amber-100 text-amber-800';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="text-2xl font-black tracking-tighter text-slate-950">
            TalentScout AI
          </div>
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="text-sm font-semibold text-slate-600 hover:text-slate-950" data-testid="nav-dashboard-link">
              Dashboard
            </Link>
            <Link to="/search" className="text-sm font-semibold text-slate-600 hover:text-slate-950" data-testid="nav-search-link">
              Search
            </Link>
            <Link to="/candidates" className="text-sm font-semibold text-slate-600 hover:text-slate-950" data-testid="nav-candidates-link">
              Candidates
            </Link>
            <Link to="/calls" className="text-sm font-semibold text-[#002FA7]" data-testid="nav-calls-link">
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
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-950" data-testid="calls-page-title">
            Call History
          </h1>
          <p className="text-base text-slate-600 mt-2">{calls.length} total calls</p>
        </div>

        {loading ? (
          <div className="text-center py-12 text-slate-600">Loading calls...</div>
        ) : calls.length === 0 ? (
          <div className="bg-white border border-slate-200 p-12 text-center">
            <Phone size={48} className="mx-auto mb-4 text-slate-300" />
            <p className="text-lg text-slate-600 mb-4">No calls yet</p>
            <p className="text-sm text-slate-500 mb-6">Start calling candidates from the candidates page</p>
            <Link to="/candidates">
              <button className="px-6 py-3 text-base font-semibold bg-[#002FA7] text-white hover:bg-[#002FA7]/90 transition-colors">
                View Candidates
              </button>
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-slate-200">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Call SID</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Candidate</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Position</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {calls.map((call) => {
                    const candidate = candidates[call.candidate_id];
                    return (
                      <tr key={call.id} className="table-row" data-testid={`call-row-${call.id}`}>
                        <td className="px-6 py-4">
                          <div className="font-mono text-sm text-slate-700">{call.call_sid.slice(0, 20)}...</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-950">{candidate?.name || 'Unknown'}</div>
                          <div className="text-sm text-slate-600">{candidate?.phone || 'N/A'}</div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-700">
                          {candidate?.current_position || 'N/A'}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-xs font-semibold uppercase px-2 py-1 ${getStatusColor(call.status)}`}>
                            {call.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {new Date(call.created_at).toLocaleDateString()} {new Date(call.created_at).toLocaleTimeString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Calls;