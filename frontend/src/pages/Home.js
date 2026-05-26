import React from 'react';
import { Link } from 'react-router-dom';
import { MagnifyingGlass, Phone, Users, Lightning } from '@phosphor-icons/react';

const Home = () => {
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="text-2xl font-black tracking-tighter text-slate-950">
            TalentScout AI
          </div>
          <div className="flex gap-4">
            <Link to="/login" data-testid="nav-login-link">
              <button className="px-6 py-2 text-sm font-semibold text-slate-950 hover:text-[#002FA7] transition-colors">
                Login
              </button>
            </Link>
            <Link to="/register" data-testid="nav-register-link">
              <button className="px-6 py-2 text-sm font-semibold bg-[#002FA7] text-white hover:bg-[#002FA7]/90 transition-colors">
                Get Started
              </button>
            </Link>
          </div>
        </div>
      </nav>

      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter leading-none text-slate-950 mb-6" data-testid="hero-title">
              Find. Call. <br />Hire Better.
            </h1>
            <p className="text-base leading-relaxed text-slate-700 mb-8">
              Automate candidate sourcing from LinkedIn, Indeed, Glassdoor, and JobHai. 
              Let AI call and screen candidates while you focus on closing the best talent.
            </p>
            <Link to="/register" data-testid="hero-cta-button">
              <button className="px-8 py-4 text-base font-semibold bg-[#002FA7] text-white hover:bg-[#002FA7]/90 transition-colors">
                Start Sourcing Now
              </button>
            </Link>
          </div>
          <div>
            <img 
              src="https://static.prod-images.emergentagent.com/jobs/ad372039-ed29-4a55-b9a4-bd7d73d3e211/images/a98ca6c9c3d32d29d928d9034b9a00004adc6f6d0200ad265810f475970241f7.png" 
              alt="AI Calling" 
              className="w-full"
            />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 p-6" data-testid="feature-card-search">
            <MagnifyingGlass size={32} weight="bold" className="text-[#002FA7] mb-4" />
            <h3 className="text-xl font-bold mb-2 text-slate-950">Smart Search</h3>
            <p className="text-sm text-slate-600">
              Define your criteria and let our scraper find candidates across multiple job platforms.
            </p>
          </div>

          <div className="bg-white border border-slate-200 p-6" data-testid="feature-card-ai">
            <Lightning size={32} weight="bold" className="text-[#002FA7] mb-4" />
            <h3 className="text-xl font-bold mb-2 text-slate-950">AI Calling</h3>
            <p className="text-sm text-slate-600">
              Automated voice calls powered by GPT-5.2 to screen and schedule interviews.
            </p>
          </div>

          <div className="bg-white border border-slate-200 p-6" data-testid="feature-card-candidates">
            <Users size={32} weight="bold" className="text-[#002FA7] mb-4" />
            <h3 className="text-xl font-bold mb-2 text-slate-950">Candidate Profiles</h3>
            <p className="text-sm text-slate-600">
              View detailed profiles with skills, experience, and contact information.
            </p>
          </div>

          <div className="bg-white border border-slate-200 p-6" data-testid="feature-card-calls">
            <Phone size={32} weight="bold" className="text-[#002FA7] mb-4" />
            <h3 className="text-xl font-bold mb-2 text-slate-950">Call Tracking</h3>
            <p className="text-sm text-slate-600">
              Monitor all calls, track responses, and manage interview scheduling.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 mt-24">
        <div className="max-w-7xl mx-auto px-6 py-8 text-center text-sm text-slate-600">
          © 2026 TalentScout AI. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default Home;