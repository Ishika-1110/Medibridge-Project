import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ShieldCheck, ArrowRight, CheckCircle2, Hospital, Building2, Stethoscope, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Landing = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-white font-sans">
      {/* Hero Section */}
      <nav className="flex items-center justify-between px-12 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded flex items-center justify-center text-white font-bold">M</div>
          <span className="text-xl font-display font-bold text-primary">MediBridge</span>
        </div>
        <div className="flex items-center gap-8 font-medium text-gray-600">
          <a href="#" className="hover:text-primary">How it Works</a>
          <a href="#" className="hover:text-primary">Compliance</a>
          <a href="#" className="hover:text-primary">NGO Partners</a>
          {user ? (
            <Link 
              to={user.role === 'admin' ? "/admin/dashboard" : `/dashboard/${user.role}`}
              className="bg-primary text-white px-6 py-2.5 rounded-full hover:bg-secondary transition-colors"
            >
              Dashboard
            </Link>
          ) : (
            <Link 
              to="/login"
              className="bg-primary text-white px-6 py-2.5 rounded-full hover:bg-secondary transition-colors"
            >
              Login / Sign Up
            </Link>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-12 py-20 grid grid-cols-2 gap-20 items-center">
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 bg-primary/5 text-primary px-4 py-2 rounded-full text-sm font-bold mb-6">
            <ShieldCheck size={16} />
            WHO-Compliant Redistribution
          </div>
          <h1 className="text-7xl font-display font-bold text-primary leading-tight mb-8">
            Bridging the Gap in <span className="text-accent italic">Medicine</span> Redistribution.
          </h1>
          <p className="text-xl text-gray-600 mb-10 leading-relaxed max-w-lg">
            Connecting hospitals with surplus inventory to NGOs and clinics in need. Safe, legal, and life-saving transfers.
          </p>
          <div className="flex items-center gap-4">
            <Link 
              to="/register?role=seller"
              className="bg-primary text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-secondary transition-all flex items-center gap-2 group"
            >
              I have Surplus
              <ArrowRight className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link 
              to="/register?role=buyer"
              className="bg-white border-2 border-primary text-primary px-8 py-4 rounded-2xl font-bold text-lg hover:bg-primary/5 transition-all"
            >
              I need Medicine
            </Link>
          </div>

          <div className="mt-16 flex items-center gap-12">
            <div>
              <p className="text-4xl font-display font-bold text-primary">1.2M+</p>
              <p className="text-gray-500 font-medium">Units Redistributed</p>
            </div>
            <div className="w-px h-12 bg-gray-200"></div>
            <div>
              <p className="text-4xl font-display font-bold text-primary">12</p>
              <p className="text-gray-500 font-medium">Countries Active</p>
            </div>
            <div className="w-px h-12 bg-gray-200"></div>
            <div>
              <p className="text-4xl font-display font-bold text-primary">450+</p>
              <p className="text-gray-500 font-medium">Partner Facilities</p>
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="relative"
        >
          <div className="absolute -top-10 -left-10 w-40 h-40 bg-accent/10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-10 -right-10 w-60 h-60 bg-primary/10 rounded-full blur-3xl"></div>
          <img 
            src="https://picsum.photos/seed/medical/800/1000" 
            alt="Medical Supplies" 
            className="rounded-[40px] shadow-2xl relative z-10 w-full object-cover aspect-[4/5]"
            referrerPolicy="no-referrer"
          />
          <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-3xl shadow-xl z-20 flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">Last Verification</p>
              <p className="text-lg font-bold">2 mins ago</p>
            </div>
          </div>
        </motion.div>
      </main>

      <section className="bg-gray-50 py-24">
        <div className="max-w-7xl mx-auto px-12">
          <p className="text-center text-gray-400 font-bold uppercase tracking-widest text-sm mb-12">Trusted by Global Healthcare Leaders</p>
          <div className="flex justify-between items-center opacity-50 grayscale">
            <Hospital size={48} />
            <Building2 size={48} />
            <Stethoscope size={48} />
            <Globe size={48} />
            <ShieldCheck size={48} />
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;
