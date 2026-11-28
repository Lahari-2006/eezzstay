import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { hostelApi } from '../services/api';
import HostelCard from '../components/HostelCard';
import {
  Building,
  Search,
  GraduationCap,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';

const HostelExplorer = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedUniversity, setSelectedUniversity] = useState(searchParams.get('university') || '');
  const [genderType, setGenderType] = useState(searchParams.get('gender_type') || '');
  const [maxPrice, setMaxPrice] = useState(Number(searchParams.get('max_price')) || 25000);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');

  useEffect(() => {
    let active = true;
    hostelApi.list({ verified_only: true })
      .then((response) => {
        if (active) setHostels(response.data);
      })
      .catch((error) => {
        console.error('Failed to load verified hostel listings:', error);
        if (active) setLoadError('Unable to load hostel listings. Please try again later.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const universityOptions = useMemo(
    () => [...new Set(hostels.flatMap((hostel) =>
      (hostel.nearby_universities || []).map((university) => university.university_name)
    ).filter(Boolean))],
    [hostels]
  );

  const filteredHostels = useMemo(() => {
    let result = hostels;

    if (selectedUniversity) {
      result = result.filter((hostel) =>
        hostel.nearby_universities?.some((university) =>
          university.university_name?.toLowerCase().includes(selectedUniversity.toLowerCase())
        )
      );
    }

    if (genderType) {
      result = result.filter((hostel) => hostel.gender_type?.toLowerCase() === genderType.toLowerCase());
    }

    result = result.filter((hostel) => {
      const prices = hostel.room_options?.map((room) => room.price_monthly) || [];
      return prices.length > 0 && Math.min(...prices) <= maxPrice;
    });

    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      result = result.filter((hostel) =>
        [hostel.name, hostel.address, hostel.locality, hostel.city, hostel.description]
          .some((value) => value?.toLowerCase().includes(query)) ||
        hostel.nearby_universities?.some((university) =>
          university.university_name?.toLowerCase().includes(query)
        )
      );
    }

    return result;
  }, [hostels, selectedUniversity, genderType, maxPrice, searchQuery]);

  const resetFilters = () => {
    setSelectedUniversity('');
    setGenderType('');
    setMaxPrice(25000);
    setSearchQuery('');
    setSearchParams({});
  };

  const updateUniversity = (value) => {
    setSelectedUniversity(value);
    const params = new URLSearchParams(searchParams);
    if (value) params.set('university', value);
    else params.delete('university');
    setSearchParams(params);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-brand-500/30 text-brand-300 text-xs font-semibold">
          <Building className="w-3.5 h-3.5" />
          <span>Student Accommodations</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
          Verified Student Hostels &amp; PGs
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
          Listings and room availability are loaded from the platform database. Choose a verified address to open directions in Google Maps.
        </p>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">University Campus</label>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800">
              <GraduationCap className="w-4 h-4 text-brand-400 shrink-0" />
              <select
                value={selectedUniversity}
                onChange={(event) => updateUniversity(event.target.value)}
                className="bg-transparent text-xs text-white focus:outline-none w-full cursor-pointer"
              >
                <option value="" className="bg-slate-900 text-white">All Universities</option>
                {universityOptions.map((university) => (
                  <option key={university} value={university} className="bg-slate-900 text-white">
                    {university}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Hostel Type</label>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800">
              <select
                value={genderType}
                onChange={(event) => setGenderType(event.target.value)}
                className="bg-transparent text-xs text-white focus:outline-none w-full cursor-pointer"
              >
                <option value="" className="bg-slate-900 text-white">All (Boys / Girls)</option>
                <option value="Boys" className="bg-slate-900 text-white">Boys Hostel</option>
                <option value="Girls" className="bg-slate-900 text-white">Girls Hostel</option>
                <option value="Co-ed" className="bg-slate-900 text-white">Co-ed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Search by Name or Area</label>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Hostel, address, area..."
                className="bg-transparent text-xs text-white focus:outline-none w-full placeholder-slate-500"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
              <span>Max Budget</span>
              <span className="text-brand-400">₹{maxPrice.toLocaleString('en-IN')}/mo</span>
            </div>
            <input
              type="range"
              min="1000"
              max="25000"
              step="500"
              value={maxPrice}
              onChange={(event) => setMaxPrice(Number(event.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-brand-500 mt-2"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="text-white font-bold">{loading ? '…' : filteredHostels.length}</span>
            <span>verified hostels found</span>
          </div>
          <button onClick={resetFilters} className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset filters</span>
          </button>
        </div>
      </div>

      {loadError ? (
        <div role="alert" className="text-center py-16 bg-slate-900/60 rounded-2xl border border-rose-900/60 space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="text-base font-bold text-white">Hostel Listings Unavailable</h2>
          <p className="text-xs text-slate-400">{loadError}</p>
        </div>
      ) : loading ? (
        <div className="text-center py-16 text-slate-400 text-sm">Loading verified listings…</div>
      ) : filteredHostels.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHostels.map((hostel) => (
            <HostelCard key={hostel.id} hostel={hostel} targetUniversity={selectedUniversity} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-slate-900/60 rounded-2xl border border-slate-800 space-y-3">
          <Building className="w-10 h-10 text-slate-600 mx-auto" />
          <h2 className="text-base font-bold text-white">
            {hostels.length ? 'No Hostels Match Your Search' : 'No Verified Hostel Listings Yet'}
          </h2>
          <p className="text-xs text-slate-400 max-w-lg mx-auto">
            {hostels.length
              ? 'Try adjusting your budget or search filters.'
              : 'Verified hostel listings will appear here after they are added to the connected database. No sample listings are shown as real.'}
          </p>
          {hostels.length > 0 && (
            <button onClick={resetFilters} className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold">
              Reset All Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default HostelExplorer;
