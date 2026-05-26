import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SignOut, MagnifyingGlass } from '@phosphor-icons/react';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Search = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [jobTitle, setJobTitle] = useState('');
  const [location, setLocation] = useState('');
  const [keywords, setKeywords] = useState('');
  const [websites, setWebsites] = useState({
    linkedin: false,
    indeed: false,
    glassdoor: false,
    jobhai: false
  });
  const [loading, setLoading] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [searchId, setSearchId] = useState(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleWebsiteToggle = (site) => {
    setWebsites(prev => ({ ...prev, [site]: !prev[site] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const selectedWebsites = Object.keys(websites).filter(key => websites[key]);
    
    if (selectedWebsites.length === 0) {
      toast.error('Please select at least one website');
      return;
    }
    
    setLoading(true);
    
    try {
      const { data } = await axios.post(
        `${API}/search`,
        {
          job_title: jobTitle,
          location: location,
          websites: selectedWebsites,
          keywords: keywords || null
        },
        { withCredentials: true }
      );
      
      toast.success('Search created successfully');
      setSearchId(data.id);
      
      setScraping(true);
      await axios.post(`${API}/scrape/start/${data.id}`, {}, { withCredentials: true });
      toast.success('Scraping completed! Check candidates page.');
      setScraping(false);
      
      setTimeout(() => {
        navigate('/candidates');
      }, 1500);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create search');
      setScraping(false);
    } finally {
      setLoading(false);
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
            <Link to="/search" className="text-sm font-semibold text-[#002FA7]" data-testid="nav-search-link">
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

      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-950" data-testid="search-page-title">
            Create New Search
          </h1>
          <p className="text-base text-slate-600 mt-2">Define your criteria to find the perfect candidates</p>
        </div>

        <div className="bg-white border border-slate-200 p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Job Title
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                required
                placeholder="e.g. Software Engineer, Product Manager"
                data-testid="search-job-title-input"
                className="w-full px-4 py-3 border border-slate-200 focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] outline-none text-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                placeholder="e.g. San Francisco, Remote, New York"
                data-testid="search-location-input"
                className="w-full px-4 py-3 border border-slate-200 focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] outline-none text-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Keywords (Optional)
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="e.g. React, Python, AWS"
                data-testid="search-keywords-input"
                className="w-full px-4 py-3 border border-slate-200 focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] outline-none text-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Select Websites
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => handleWebsiteToggle('linkedin')}
                  data-testid="website-toggle-linkedin"
                  className={`p-4 border-2 text-center font-semibold transition-all ${
                    websites.linkedin
                      ? 'border-[#002FA7] bg-[#002FA7] text-white'
                      : 'border-slate-200 text-slate-950 hover:border-slate-300'
                  }`}
                >
                  LinkedIn
                </button>
                <button
                  type="button"
                  onClick={() => handleWebsiteToggle('indeed')}
                  data-testid="website-toggle-indeed"
                  className={`p-4 border-2 text-center font-semibold transition-all ${
                    websites.indeed
                      ? 'border-[#002FA7] bg-[#002FA7] text-white'
                      : 'border-slate-200 text-slate-950 hover:border-slate-300'
                  }`}
                >
                  Indeed
                </button>
                <button
                  type="button"
                  onClick={() => handleWebsiteToggle('glassdoor')}
                  data-testid="website-toggle-glassdoor"
                  className={`p-4 border-2 text-center font-semibold transition-all ${
                    websites.glassdoor
                      ? 'border-[#002FA7] bg-[#002FA7] text-white'
                      : 'border-slate-200 text-slate-950 hover:border-slate-300'
                  }`}
                >
                  Glassdoor
                </button>
                <button
                  type="button"
                  onClick={() => handleWebsiteToggle('jobhai')}
                  data-testid="website-toggle-jobhai"
                  className={`p-4 border-2 text-center font-semibold transition-all ${
                    websites.jobhai
                      ? 'border-[#002FA7] bg-[#002FA7] text-white'
                      : 'border-slate-200 text-slate-950 hover:border-slate-300'
                  }`}
                >
                  JobHai
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || scraping}
              data-testid="search-submit-button"
              className="w-full px-8 py-4 text-base font-semibold bg-[#002FA7] text-white hover:bg-[#002FA7]/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <MagnifyingGlass size={20} weight="bold" />
              {loading ? 'Creating search...' : scraping ? 'Scraping candidates...' : 'Start Search'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Search;