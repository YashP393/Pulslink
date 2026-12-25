import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileText,
  HeartPulse,
  History,
  LogOut,
  Pencil,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X
} from 'lucide-react';

const API_BASE = `http://${window.location.hostname}:5000`;

export default function AdminDashboard({ switchToHome }) {
  const [token, setToken] = useState(() => localStorage.getItem('pulselink_admin_token') || '');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [activeTab, setActiveTab] = useState('requests');
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [stats, setStats] = useState({
    totalDonors: 0,
    verifiedDonors: 0,
    totalRequests: 0,
    matchedRequests: 0
  });
  const [donors, setDonors] = useState([]);
  const [requests, setRequests] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [editingDonor, setEditingDonor] = useState(null);
  const [certificateModal, setCertificateModal] = useState(null);
  const [actionBanner, setActionBanner] = useState('');

  const loadData = async (includeHistory = showAllHistory) => {
    try {
      const [statsRes, donorsRes, reqRes] = await Promise.all([
        fetch(`${API_BASE}/api/admin/stats`),
        fetch(`${API_BASE}/api/donors?includeDeleted=${includeHistory}`),
        fetch(`${API_BASE}/api/requests?includeExpired=${includeHistory}`)
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (donorsRes.ok) setDonors(await donorsRes.json());
      if (reqRes.ok) setRequests(await reqRes.json());
    } catch (err) {
      console.error('Admin load error:', err);
    }
  };

  useEffect(() => {
    if (token) {
      loadData(showAllHistory);
    }
  }, [token, showAllHistory]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('pulselink_admin_token', data.token);
      setToken(data.token);
    } catch (err) {
      setLoginError(err.message);
    }
  }

  function handleLogout() {
    localStorage.removeItem('pulselink_admin_token');
    setToken('');
  }

  function showNotice(msg) {
    setActionBanner(msg);
    setTimeout(() => setActionBanner(''), 4500);
  }

  async function toggleVerify(id) {
    await fetch(`${API_BASE}/api/donors/${id}/verify`, { method: 'PATCH' });
    loadData();
  }

  async function toggleAvailability(id) {
    await fetch(`${API_BASE}/api/donors/${id}/availability`, { method: 'PATCH' });
    loadData();
  }

  async function restoreDonor(id) {
    await fetch(`${API_BASE}/api/donors/${id}/restore`, { method: 'PATCH' });
    showNotice('Donor restored to active directory.');
    loadData();
  }

  async function deleteDonor(id) {
    await fetch(`${API_BASE}/api/donors/${id}`, { method: 'DELETE' });
    showNotice('Donor archived. Click "See All History" anytime to inspect or restore.');
    loadData();
  }

  async function saveEditedDonor(e) {
    e.preventDefault();
    if (!editingDonor) return;
    try {
      const res = await fetch(`${API_BASE}/api/donors/${editingDonor._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingDonor)
      });
      if (res.ok) {
        setEditingDonor(null);
        showNotice('Donor details updated.');
        loadData();
      }
    } catch (err) {
      console.error('Update donor failed:', err);
    }
  }

  async function reopenRequest(id) {
    try {
      const res = await fetch(`${API_BASE}/api/requests/${id}/reopen`, { method: 'PATCH' });
      const data = await res.json();
      if (res.ok) {
        if (data?.acceptedDonorId) {
          showNotice('Request reopened and next Standby donor was automatically promoted to #1!');
        } else {
          showNotice('Request reopened and reset to active.');
        }
        loadData();
      }
    } catch (err) {
      console.error('Reopen failed:', err);
    }
  }

  async function deleteRequest(id) {
    await fetch(`${API_BASE}/api/requests/${id}`, { method: 'DELETE' });
    showNotice('Request archived. Click "See All History" anytime to view all details.');
    loadData();
  }

  function getDaysSinceDonation(lastDonationDate) {
    if (!lastDonationDate) return null;
    const diff = Date.now() - new Date(lastDonationDate).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  }

  if (!token) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#faf8f5', padding: '20px' }}>
        <form onSubmit={handleLogin} style={{ background: '#fff', padding: '32px', borderRadius: '16px', border: '1px solid #e2e8f0', width: '100%', maxWidth: '380px', boxShadow: '0 10px 25px rgba(15,23,42,0.06)' }}>
          <h2 style={{ margin: '0 0 6px', color: '#0f172a' }}>PulseLink Admin</h2>
          <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: '14px' }}>Sign in to manage donors, standby queues, and emergency requests.</p>
          {loginError && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px', borderRadius: '8px', fontSize: '13px', marginBottom: '14px' }}>{loginError}</div>}
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', marginBottom: '12px', boxSizing: 'border-box' }} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', marginBottom: '18px', boxSizing: 'border-box' }} />
          <button type="submit" style={{ width: '100%', background: '#e56254', color: '#fff', border: 'none', padding: '11px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}>Login</button>
          <button type="button" onClick={switchToHome} style={{ width: '100%', background: 'none', border: 'none', color: '#64748b', marginTop: '12px', cursor: 'pointer', fontSize: '13px' }}>← Back to Home</button>
        </form>
      </div>
    );
  }

  const q = searchQuery.toLowerCase().trim();
  const filteredDonors = donors.filter(d =>
    !q || [d.name, d.blood, d.city, d.area, d.phone, d.email].some(v => String(v || '').toLowerCase().includes(q))
  );
  const filteredRequests = requests.filter(r =>
    !q || [
      r.patientName,
      r.blood,
      r.hospital,
      r.city,
      r.area,
      r.contactPhone,
      r.contactEmail,
      r.acceptedDonorId?.name
    ].some(v => String(v || '').toLowerCase().includes(q))
  );

  return (
    <div style={{ minHeight: '100vh', background: '#faf8f5', padding: '28px 24px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
        {/* Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '24px', color: '#0f172a' }}>PulseLink Admin Control</h1>
            <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#64748b' }}>
              {showAllHistory
                ? 'Viewing complete archive (active, expired, matched, standby history & deleted records)'
                : 'Viewing live active requests & confirmed matches from the last 24 hours'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => setShowAllHistory((prev) => !prev)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 16px',
                borderRadius: '10px',
                border: showAllHistory ? '1px solid #0f172a' : '1px solid #cbd5e1',
                background: showAllHistory ? '#0f172a' : '#ffffff',
                color: showAllHistory ? '#ffffff' : '#0f172a',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer'
              }}
            >
              <History size={16} />
              {showAllHistory ? 'Viewing All History (Back to Live)' : 'See All History (Even Deleted)'}
            </button>

            <button onClick={switchToHome} style={{ padding: '9px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 600, cursor: 'pointer' }}>
              Home
            </button>

            <button onClick={handleLogout} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 14px', borderRadius: '10px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontWeight: 700, cursor: 'pointer' }}>
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>

        {actionBanner && (
          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', padding: '11px 16px', borderRadius: '10px', marginBottom: '16px', fontSize: '13.5px', fontWeight: 600 }}>
            {actionBanner}
          </div>
        )}

        {/* 4 Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div
            onClick={() => { setActiveTab('donors'); setShowAllHistory(true); }}
            title="Click to see all registered donors (including deleted)"
            style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px', fontWeight: 600 }}>
              <Users size={16} color="#e56254" /> Total Registered Donors
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#0f172a', marginTop: '8px' }}>{stats.totalDonors}</div>
          </div>

          <div
            onClick={() => { setActiveTab('donors'); setShowAllHistory(true); }}
            title="Click to see all donors"
            style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px', fontWeight: 600 }}>
              <ShieldCheck size={16} color="#16a34a" /> Verified Donors
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#16a34a', marginTop: '8px' }}>{stats.verifiedDonors}</div>
          </div>

          <div
            onClick={() => { setActiveTab('requests'); setShowAllHistory(true); }}
            title="Click to see all emergency requests (even expired & deleted)"
            style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px', fontWeight: 600 }}>
              <HeartPulse size={16} color="#e56254" /> Emergency Requests
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#0f172a', marginTop: '8px' }}>{stats.totalRequests}</div>
          </div>

          <div
            onClick={() => { setActiveTab('requests'); setShowAllHistory(true); }}
            title="Click to see all confirmed donor matches"
            style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px', fontWeight: 600 }}>
              <CheckCircle2 size={16} color="#16a34a" /> Donor Matches Confirmed
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#16a34a', marginTop: '8px' }}>{stats.matchedRequests}</div>
          </div>
        </div>

        {/* Tabs & Search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => setActiveTab('donors')}
              style={{
                padding: '9px 18px',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                background: activeTab === 'donors' ? '#e56254' : '#fff',
                color: activeTab === 'donors' ? '#fff' : '#0f172a',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Donors ({filteredDonors.length})
            </button>
            <button
              onClick={() => setActiveTab('requests')}
              style={{
                padding: '9px 18px',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                background: activeTab === 'requests' ? '#e56254' : '#fff',
                color: activeTab === 'requests' ? '#fff' : '#0f172a',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Emergency Requests ({filteredRequests.length})
            </button>
          </div>

          <div style={{ position: 'relative', width: '300px' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patient, hospital, donor, city..."
              style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '13.5px', boxSizing: 'border-box' }}
            />
          </div>
        </div>

        {/* Table Container */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', overflowX: 'auto' }}>
          {activeTab === 'requests' ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                  <th style={{ padding: '14px 18px' }}>Patient</th>
                  <th style={{ padding: '14px 12px' }}>Blood</th>
                  <th style={{ padding: '14px 12px' }}>Hospital & Location</th>
                  <th style={{ padding: '14px 12px' }}>Attendant Contact</th>
                  <th style={{ padding: '14px 12px' }}>Match & Standby Queue</th>
                  <th style={{ padding: '14px 18px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                      No requests found in this view. Click <strong>"See All History"</strong> above to inspect archived or expired requests.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req) => (
                    <tr key={req._id} style={{ borderBottom: '1px solid #f1f5f9', opacity: req.isDeleted ? 0.7 : 1, background: req.isDeleted ? '#f8fafc' : '#fff' }}>
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {req.patientName}{' '}
                          {req.isDeleted && (
                            <span style={{ fontSize: '11px', background: '#fee2e2', color: '#b91c1c', padding: '2px 7px', borderRadius: '6px' }}>
                              Deleted
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>{new Date(req.createdAt).toLocaleString()}</div>
                      </td>

                      <td style={{ padding: '14px 12px' }}>
                        <span style={{ background: '#fef2f2', color: '#e56254', border: '1px solid #fecdd3', padding: '4px 10px', borderRadius: '999px', fontWeight: 800 }}>
                          {req.blood}
                        </span>
                      </td>

                      <td style={{ padding: '14px 12px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{req.hospital}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>{req.area}, {req.city}, {req.state} - {req.pincode}</div>
                      </td>

                      <td style={{ padding: '14px 12px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{req.contactPhone}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>{req.contactEmail}</div>
                      </td>

                      <td style={{ padding: '14px 12px' }}>
                        {req.acceptedDonorId ? (
                          <div>
                            <div style={{ background: '#dcfce7', color: '#15803d', padding: '6px 10px', borderRadius: '8px', display: 'inline-block', fontSize: '12px', fontWeight: 700 }}>
                              #1 Confirmed: {req.acceptedDonorId.name}<br />
                              <span style={{ fontWeight: 500 }}>{req.acceptedDonorId.phone} ({req.acceptedDonorId.area})</span>
                            </div>

                            {req.standbyDonorIds?.length > 0 && (
                              <div style={{ marginTop: '6px', background: '#fef3c7', color: '#b45309', padding: '5px 9px', borderRadius: '8px', fontSize: '11.5px', fontWeight: 700 }}>
                                Standby Queue ({req.standbyDonorIds.length}):{' '}
                                {req.standbyDonorIds
                                  .map((s, idx) => (s.donor ? `#${idx + 1} ${s.donor.name}` : null))
                                  .filter(Boolean)
                                  .join(', ')}
                              </div>
                            )}
                          </div>
                        ) : req.status === 'expired' ? (
                          <span style={{ background: '#f1f5f9', color: '#475569', padding: '5px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 700 }}>
                            Expired (No Donor)
                          </span>
                        ) : (
                          <span style={{ background: '#fef3c7', color: '#b45309', padding: '5px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 700 }}>
                            Awaiting Donor
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                          <button
                            onClick={() => setSelectedRecord({ type: 'request', data: req })}
                            title="See Full Details & Standby Queue"
                            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a', fontWeight: 700, fontSize: '12px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Eye size={13} /> See
                          </button>

                          {(req.acceptedDonorId || req.status === 'expired' || req.isDeleted) && (
                            <button
                              onClick={() => reopenRequest(req._id)}
                              title={req.standbyDonorIds?.length > 0 ? 'Reopen & Promote Standby #1 to Primary' : 'Reopen Request'}
                              style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #fde68a', background: '#fffbeb', color: '#b45309', fontWeight: 700, fontSize: '12px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <RotateCcw size={13} /> Reopen
                            </button>
                          )}

                          {!req.isDeleted && (
                            <button
                              onClick={() => deleteRequest(req._id)}
                              title="Archive / Soft Delete"
                              style={{ padding: '6px 8px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                  <th style={{ padding: '14px 18px' }}>Donor</th>
                  <th style={{ padding: '14px 12px' }}>Blood</th>
                  <th style={{ padding: '14px 12px' }}>Location</th>
                  <th style={{ padding: '14px 12px' }}>Contact</th>
                  <th style={{ padding: '14px 12px' }}>Status</th>
                  <th style={{ padding: '14px 18px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDonors.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                      No donors found.
                    </td>
                  </tr>
                ) : (
                  filteredDonors.map((d) => {
                    const daysAgo = getDaysSinceDonation(d.lastDonationDate);
                    return (
                      <tr key={d._id} style={{ borderBottom: '1px solid #f1f5f9', opacity: d.isDeleted ? 0.7 : 1, background: d.isDeleted ? '#f8fafc' : '#fff' }}>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>
                            {d.name}{' '}
                            {d.isDeleted && (
                              <span style={{ fontSize: '11px', background: '#fee2e2', color: '#b91c1c', padding: '2px 7px', borderRadius: '6px' }}>
                                Deleted
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>{d.age} yrs &bull; {d.gender} &bull; {d.weight} kg</div>

                          {(daysAgo !== null || d.medicalCertificate) && (
                            <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                              {daysAgo !== null && (
                                <span style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 700 }}>
                                  Donated {daysAgo}d ago {daysAgo < 90 ? '(<90d)' : ''}
                                </span>
                              )}
                              {d.medicalCertificate && (
                                <button
                                  onClick={() => setCertificateModal(d)}
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                                >
                                  <FileText size={11} /> View Certificate
                                </button>
                              )}
                            </div>
                          )}
                        </td>

                        <td style={{ padding: '14px 12px' }}>
                          <span style={{ background: '#fef2f2', color: '#e56254', border: '1px solid #fecdd3', padding: '4px 10px', borderRadius: '999px', fontWeight: 800 }}>
                            {d.blood}
                          </span>
                        </td>

                        <td style={{ padding: '14px 12px' }}>
                          <div style={{ fontWeight: 600 }}>{d.area}, {d.city} ({d.pincode})</div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>{d.state}</div>
                        </td>

                        <td style={{ padding: '14px 12px' }}>
                          <div style={{ fontWeight: 700 }}>{d.phone}</div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>{d.email}</div>
                        </td>

                        <td style={{ padding: '14px 12px' }}>
                          <div>
                            <span style={{ background: d.verified ? '#dcfce7' : '#fef3c7', color: d.verified ? '#15803d' : '#b45309', padding: '3px 9px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 700 }}>
                              {d.verified ? 'Verified' : 'Pending'}
                            </span>
                          </div>
                          <div style={{ marginTop: '4px', color: d.available ? '#16a34a' : '#dc2626', fontWeight: 700, fontSize: '12px' }}>
                            {d.available ? 'Active' : 'Inactive'}
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                            <button
                              onClick={() => setSelectedRecord({ type: 'donor', data: d })}
                              title="See Full Details"
                              style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a', fontWeight: 700, fontSize: '12px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <Eye size={13} /> See
                            </button>

                            {d.isDeleted ? (
                              <button
                                onClick={() => restoreDonor(d._id)}
                                style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #bbf7d0', background: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: '12px', cursor: 'pointer' }}
                              >
                                Restore
                              </button>
                            ) : (
                              <>
                                <button onClick={() => toggleVerify(d._id)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 600, fontSize: '12px', cursor: 'pointer' }}>
                                  {d.verified ? 'Unverify' : 'Verify'}
                                </button>
                                <button onClick={() => toggleAvailability(d._id)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #fde68a', background: '#fffbeb', color: '#b45309', fontWeight: 600, fontSize: '12px', cursor: 'pointer' }}>
                                  {d.available ? 'Make Inactive' : 'Make Active'}
                                </button>
                                <button onClick={() => setEditingDonor({ ...d })} title="Edit Donor" style={{ padding: '6px 8px', borderRadius: '8px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', cursor: 'pointer' }}>
                                  <Pencil size={14} />
                                </button>
                                <button onClick={() => deleteDonor(d._id)} title="Archive / Soft Delete" style={{ padding: '6px 8px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}>
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Full Record Inspection Modal ("See" Button) */}
      {selectedRecord && (
        <div
          onClick={() => setSelectedRecord(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 100 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: '16px', maxWidth: '580px', width: '100%', padding: '24px', boxShadow: '0 20px 35px rgba(15,23,42,0.2)', maxHeight: '85vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, color: '#0f172a' }}>
                {selectedRecord.type === 'request'
                  ? `Emergency Request: ${selectedRecord.data.patientName}`
                  : `Donor Profile: ${selectedRecord.data.name}`}
              </h3>
              <button onClick={() => setSelectedRecord(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>

            {selectedRecord.type === 'request' ? (
              <div style={{ display: 'grid', gap: '11px', fontSize: '13.5px', color: '#334155' }}>
                <div>
                  <strong>Status:</strong> {selectedRecord.data.status.toUpperCase()}{' '}
                  {selectedRecord.data.isDeleted ? '(Deleted / Archived)' : ''}
                </div>
                <div><strong>Blood Group:</strong> {selectedRecord.data.blood}</div>
                <div><strong>Hospital:</strong> {selectedRecord.data.hospital}</div>
                <div><strong>Full Address:</strong> {selectedRecord.data.area}, {selectedRecord.data.city}, {selectedRecord.data.state} - {selectedRecord.data.pincode}</div>
                <div><strong>Attendant Phone:</strong> {selectedRecord.data.contactPhone}</div>
                <div><strong>Attendant Email:</strong> {selectedRecord.data.contactEmail}</div>
                <div><strong>Submitted At:</strong> {new Date(selectedRecord.data.createdAt).toLocaleString()}</div>
                {selectedRecord.data.deletedAt && (
                  <div><strong>Deleted At:</strong> {new Date(selectedRecord.data.deletedAt).toLocaleString()}</div>
                )}

                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '10px 12px', borderRadius: '10px' }}>
                  <strong>#1 Primary Confirmed Donor:</strong>{' '}
                  {selectedRecord.data.acceptedDonorId
                    ? `${selectedRecord.data.acceptedDonorId.name} (${selectedRecord.data.acceptedDonorId.phone} • ${selectedRecord.data.acceptedDonorId.area})`
                    : 'None yet'}
                </div>

                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: '10px 12px', borderRadius: '10px' }}>
                  <strong>Standby Priority Queue ({selectedRecord.data.standbyDonorIds?.length || 0}):</strong>
                  {selectedRecord.data.standbyDonorIds?.length > 0 ? (
                    <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
                      {selectedRecord.data.standbyDonorIds.map((s, idx) => (
                        <li key={s._id || idx}>
                          <strong>#{idx + 1}:</strong>{' '}
                          {s.donor
                            ? `${s.donor.name} (${s.donor.phone} • ${s.donor.area}) — joined ${new Date(s.joinedAt).toLocaleTimeString()}`
                            : 'Donor record unavailable'}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span> None</span>
                  )}
                </div>

                <div>
                  <strong>Previous Donors (Backed Out):</strong>{' '}
                  {selectedRecord.data.previousDonorIds?.length > 0
                    ? selectedRecord.data.previousDonorIds.map(d => `${d.name} (${d.phone})`).join(', ')
                    : 'None'}
                </div>

                <div>
                  <strong>Alerted Donors ({selectedRecord.data.alertedDonorIds?.length || 0}):</strong>{' '}
                  {selectedRecord.data.alertedDonorIds?.length > 0
                    ? selectedRecord.data.alertedDonorIds.map(d => `${d.name} (${d.phone})`).join(', ')
                    : 'None'}
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '10px', fontSize: '13.5px', color: '#334155' }}>
                <div><strong>Name:</strong> {selectedRecord.data.name} {selectedRecord.data.isDeleted ? '(Deleted / Archived)' : ''}</div>
                <div><strong>Age / Gender / Weight:</strong> {selectedRecord.data.age} yrs &bull; {selectedRecord.data.gender} &bull; {selectedRecord.data.weight} kg</div>
                <div><strong>Blood Group:</strong> {selectedRecord.data.blood}</div>
                <div><strong>Phone / Email:</strong> {selectedRecord.data.phone} &bull; {selectedRecord.data.email}</div>
                <div><strong>Address:</strong> {selectedRecord.data.area}, {selectedRecord.data.city}, {selectedRecord.data.state} - {selectedRecord.data.pincode}</div>
                <div><strong>Verified:</strong> {selectedRecord.data.verified ? 'Yes' : 'No'} | <strong>Available:</strong> {selectedRecord.data.available ? 'Active' : 'Inactive'}</div>
                <div><strong>Last Donation Date:</strong> {selectedRecord.data.lastDonationDate ? new Date(selectedRecord.data.lastDonationDate).toLocaleDateString() : 'Never / Not recorded'}</div>
                {selectedRecord.data.deletedAt && <div><strong>Deleted At:</strong> {new Date(selectedRecord.data.deletedAt).toLocaleString()}</div>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Medical Certificate Viewer Modal */}
      {certificateModal && (
        <div
          onClick={() => setCertificateModal(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 110 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: '16px', maxWidth: '640px', width: '100%', padding: '20px', maxHeight: '88vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0 }}>Medical Certificate — {certificateModal.name}</h3>
              <button onClick={() => setCertificateModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            {certificateModal.medicalCertificate?.startsWith('data:application/pdf') ? (
              <iframe src={certificateModal.medicalCertificate} title="Medical Certificate" style={{ width: '100%', height: '500px', border: '1px solid #e2e8f0', borderRadius: '8px' }} />
            ) : (
              <img src={certificateModal.medicalCertificate} alt="Medical Certificate" style={{ width: '100%', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
            )}
          </div>
        </div>
      )}

      {/* Edit Donor Modal */}
      {editingDonor && (
        <div
          onClick={() => setEditingDonor(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 110 }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveEditedDonor}
            style={{ background: '#fff', borderRadius: '16px', maxWidth: '480px', width: '100%', padding: '24px', display: 'grid', gap: '12px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Edit Donor: {editingDonor.name}</h3>
              <button type="button" onClick={() => setEditingDonor(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <input value={editingDonor.name} onChange={(e) => setEditingDonor({ ...editingDonor, name: e.target.value })} placeholder="Name" style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <input type="number" value={editingDonor.age} onChange={(e) => setEditingDonor({ ...editingDonor, age: Number(e.target.value) })} placeholder="Age" style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input type="number" value={editingDonor.weight} onChange={(e) => setEditingDonor({ ...editingDonor, weight: Number(e.target.value) })} placeholder="Weight (kg)" style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>
            <input value={editingDonor.phone} onChange={(e) => setEditingDonor({ ...editingDonor, phone: e.target.value })} placeholder="Phone" style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <input value={editingDonor.email} onChange={(e) => setEditingDonor({ ...editingDonor, email: e.target.value })} placeholder="Email" style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <input value={editingDonor.area} onChange={(e) => setEditingDonor({ ...editingDonor, area: e.target.value })} placeholder="Area" style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input value={editingDonor.city} onChange={(e) => setEditingDonor({ ...editingDonor, city: e.target.value })} placeholder="City" style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>
            <button type="submit" style={{ background: '#e56254', color: '#fff', border: 'none', padding: '11px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', marginTop: '4px' }}>
              Save Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
}