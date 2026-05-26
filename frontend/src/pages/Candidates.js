import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SignOut, Phone, MagnifyingGlass, MapPin, Briefcase } from '@phosphor-icons/react';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Candidates = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [callingCandidate, setCallingCandidate] = useState(null);

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      const { data } = await axios.get(`${API}/candidates`, { withCredentials: true });
      setCandidates(data);
    } catch (error) {
      toast.error('Failed to load candidates');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleCall = async (candidateId) => {
    setCallingCandidate(candidateId);
    
    try {
      await axios.post(`${API}/calls`, { candidate_id: candidateId }, { withCredentials: true });
      toast.success('Call initiated successfully');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to initiate call');
    } finally {
      setCallingCandidate(null);
    }
  };

  const filteredCandidates = candidates.filter(c => 
    c.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    c.current_position?.toLowerCase().includes(searchFilter.toLowerCase()) ||
    c.location?.toLowerCase().includes(searchFilter.toLowerCase())
  );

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
            <Link to="/candidates" className="text-sm font-semibold text-[#002FA7]" data-testid="nav-candidates-link">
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
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-950" data-testid="candidates-page-title">
              Candidates
            </h1>
            <p className="text-base text-slate-600 mt-2">{filteredCandidates.length} candidates found</p>
          </div>
          <Link to="/search">
            <button className="px-6 py-3 text-base font-semibold bg-[#002FA7] text-white hover:bg-[#002FA7]/90 transition-colors" data-testid="new-search-button">
              New Search
            </button>
          </Link>
        </div>

        <div className="bg-white border border-slate-200 mb-6 p-4">
          <div className="relative">
            <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Filter by name, position, or location..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              data-testid="candidates-search-filter"
              className="w-full pl-10 pr-4 py-3 border border-slate-200 focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] outline-none text-slate-950"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-slate-600">Loading candidates...</div>
        ) : filteredCandidates.length === 0 ? (
          <div className="bg-white border border-slate-200 p-12 text-center">
            <p className="text-lg text-slate-600 mb-4">No candidates found</p>
            <Link to="/search">
              <button className="px-6 py-3 text-base font-semibold bg-[#002FA7] text-white hover:bg-[#002FA7]/90 transition-colors">
                Create a Search
              </button>
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-slate-200">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Name</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Position</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Company</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Location</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Source</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Contact</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCandidates.map((candidate) => (
                    <tr key={candidate.id} className="table-row" data-testid={`candidate-row-${candidate.id}`}>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-950">{candidate.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Briefcase size={16} className="text-slate-400" />
                          {candidate.current_position || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-700">{candidate.company || 'N/A'}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <MapPin size={16} className="text-slate-400" />
                          {candidate.location || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-semibold uppercase px-2 py-1 bg-slate-100 text-slate-700">
                          {candidate.source_website}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-700">
                        <div>{candidate.email || 'N/A'}</div>
                        <div className="text-xs text-slate-500">{candidate.phone || 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleCall(candidate.id)}
                          disabled={callingCandidate === candidate.id || !candidate.phone}
                          data-testid={`call-button-${candidate.id}`}
                          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#002FA7] text-white hover:bg-[#002FA7]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Phone size={16} weight="bold" />
                          {callingCandidate === candidate.id ? 'Calling...' : 'Call'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Candidates;