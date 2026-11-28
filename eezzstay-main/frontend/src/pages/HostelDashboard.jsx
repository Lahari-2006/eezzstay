import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookingApi, hostelApi } from '../services/api';
import {
  Building2,
  CheckCircle2,
  Clock,
  LogOut,
  Bed,
  MapPin,
  Phone,
  RefreshCw,
  AlertCircle,
  XCircle,
} from 'lucide-react';

const HostelDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [hostels, setHostels] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionLoading, setActionLoading] = useState({});

  const loadData = useCallback(async () => {
    try {
      setRefreshing(true);
      setError('');
      const [hostelsResponse, bookingsResponse] = await Promise.all([
        hostelApi.getMyListings(),
        bookingApi.getOwnerRequests(),
      ]);
      setHostels(hostelsResponse.data);
      setBookings(bookingsResponse.data);
    } catch (requestError) {
      console.error('Failed to load hostel dashboard data:', requestError);
      setError(requestError.response?.data?.detail || 'Unable to load current hostel and booking records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateBookingStatus = async (bookingId, status) => {
    try {
      setActionLoading((current) => ({ ...current, [bookingId]: true }));
      setActionError('');
      await bookingApi.updateStatus(bookingId, { status });
      await loadData();
    } catch (requestError) {
      console.error('Failed to update booking status:', requestError);
      setActionError(requestError.response?.data?.detail || 'Unable to update this booking.');
    } finally {
      setActionLoading((current) => ({ ...current, [bookingId]: false }));
    }
  };

  const logoutAndReturn = () => {
    logout();
    navigate('/hostel-login');
  };

  const pendingCount = bookings.filter((booking) => booking.status === 'pending').length;
  const confirmedCount = bookings.filter((booking) => booking.status === 'confirmed').length;
  const availableBeds = useMemo(
    () => hostels.reduce((total, hostel) =>
      total + (hostel.room_options || []).reduce((roomTotal, room) => roomTotal + (room.available_beds || 0), 0), 0),
    [hostels]
  );
  const visibleBookings = bookings.filter((booking) => filter === 'all' || booking.status === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-slate-900/90 rounded-2xl p-6 border border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Hostel Partner Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Hostel Management Dashboard</h1>
          <p className="text-xs text-slate-400">
            Logged in as: <span className="text-slate-200 font-semibold">{user?.full_name}</span> ({user?.email})
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={logoutAndReturn}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-slate-700 text-xs font-bold"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300 flex gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}
      {actionError && (
        <div role="alert" className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: 'Your Properties', value: `${hostels.length} Hostels`, icon: Building2, color: 'text-amber-400' },
          { label: 'Confirmed Bookings', value: confirmedCount, icon: CheckCircle2, color: 'text-emerald-400' },
          { label: 'Pending Requests', value: pendingCount, icon: Clock, color: 'text-amber-400' },
          { label: 'Beds Listed Available', value: availableBeds, icon: Bed, color: 'text-sky-400' },
        ].map((stat) => (
          <div key={stat.label} className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">{stat.label}</span>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
            <div className={`text-2xl font-extrabold mt-2 ${stat.color}`}>
              {loading ? '…' : stat.value}
            </div>
            <span className="text-[11px] text-slate-500 block mt-1">Current database records</span>
          </div>
        ))}
      </div>

      <section className="bg-slate-900/90 rounded-2xl p-6 border border-slate-800 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Bed className="w-5 h-5 text-amber-400" />
              Booking Requests
            </h2>
            <p className="text-xs text-slate-400">Requests are associated with your registered hostel listings.</p>
          </div>
          <div className="flex gap-2">
            {['all', 'pending', 'confirmed', 'rejected'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${
                  filter === status ? 'bg-amber-400 text-slate-950' : 'bg-slate-950 text-slate-400 border border-slate-800'
                }`}
              >
                {status === 'all' ? `All (${bookings.length})` : `${status} (${bookings.filter((booking) => booking.status === status).length})`}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-400">Loading bookings…</p>
        ) : visibleBookings.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">No matching booking requests.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-3 font-semibold">Student</th>
                  <th className="pb-3 font-semibold">Phone</th>
                  <th className="pb-3 font-semibold">Hostel / Room</th>
                  <th className="pb-3 font-semibold">Move-in</th>
                  <th className="pb-3 font-semibold">Deposit</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {visibleBookings.map((booking) => (
                  <tr key={booking.id} className="text-slate-300">
                    <td className="py-3.5 font-bold text-white">
                      {booking.student_name}
                      <span className="block text-[11px] font-normal text-slate-500">{booking.booking_reference}</span>
                    </td>
                    <td className="py-3.5">
                      <span className="inline-flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-amber-400" />{booking.student_phone || 'Not provided'}</span>
                    </td>
                    <td className="py-3.5">
                      <span className="block font-medium text-slate-200">{booking.hostel_name}</span>
                      <span className="text-[11px] text-slate-400">{booking.room_type}</span>
                    </td>
                    <td className="py-3.5">{booking.move_in_date}</td>
                    <td className="py-3.5">₹{booking.security_deposit?.toLocaleString('en-IN')}</td>
                    <td className="py-3.5">
                      <span className={`capitalize ${booking.status === 'confirmed' ? 'text-emerald-400' : booking.status === 'pending' ? 'text-amber-400' : 'text-slate-400'}`}>
                        {booking.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      {booking.status === 'pending' ? (
                        <>
                          <button
                            onClick={() => updateBookingStatus(booking.id, 'confirmed')}
                            disabled={actionLoading[booking.id]}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold disabled:opacity-50"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => updateBookingStatus(booking.id, 'rejected')}
                            disabled={actionLoading[booking.id]}
                            className="ml-2 px-2.5 py-1 rounded-lg bg-rose-600/30 hover:bg-rose-600/50 text-rose-300 text-[11px] font-bold disabled:opacity-50"
                          >
                            <XCircle className="w-3 h-3 inline mr-1" />Decline
                          </button>
                        </>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="bg-slate-900/90 rounded-2xl p-6 border border-slate-800 shadow-xl space-y-4">
        <h2 className="text-lg font-bold text-white">Your Registered Hostels</h2>
        {loading ? (
          <p className="text-sm text-slate-400">Loading listings…</p>
        ) : hostels.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hostels.map((hostel) => (
              <article key={hostel.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">{hostel.name}</h3>
                    <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-400" />
                      {hostel.locality}, {hostel.city}
                    </div>
                  </div>
                  <span className="text-xs capitalize text-slate-300">{hostel.verification_status}</span>
                </div>
                <p className="text-xs text-slate-400">{hostel.address}</p>
                <div className="pt-2 border-t border-slate-800 flex justify-between text-xs text-slate-300">
                  <span>{hostel.contact_phone || 'No contact provided'}</span>
                  <span>{hostel.room_options?.length || 0} room types</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No hostel listings are registered to this account yet.</p>
        )}
      </section>
    </div>
  );
};

export default HostelDashboard;
